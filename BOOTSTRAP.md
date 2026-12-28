# Bootstrap the K3s cluster

## 1. Prepare the hosts

- On a macOS workstation, run `brew bundle` from the repository root. On other workstations, install Ansible, `kubectl`, `kustomize`, `sops`, `age`, `bun`, and `flux`.
- Install [KSOPS as a legacy Kustomize plugin](https://github.com/viaduct-ai/kustomize-sops/blob/master/README-legacy.md) on the workstation.
- On each Ubuntu node, install Python 3 and set up SSH public-key access and sudo for the Ansible user. Run a test SSH login to verify the host key before running Ansible.
- Review [the inventory](nodes/inventory.yaml) for SSH users, aliases, and host groups. K3s uses the inventory hostname as the node name by default. Set `k3s_node_ip` in the corresponding `nodes/host_vars/<node>/k3s.yaml` file.
- Review the host firewall rules for [the server](nodes/host_vars/gloo-server/firewall.yaml) and [the laptop](nodes/host_vars/gloo-laptop/firewall.yaml), plus the [shared K3s rules](nodes/group_vars/k3s_nodes/firewall.yaml). The server allows TCP 2222 for SSH and TCP 6443 for the API. The laptop allows TCP 22 for SSH from `10.0.0.0/24`. Update the peer IPs for Flannel VXLAN and kubelet traffic if the node addresses change.
- Mount the Longhorn filesystem persistently on `gloo-server`. Run `findmnt -n -o UUID --mountpoint /var/lib/longhorn` on the server and match its output to `longhorn_filesystem_uuid` in [the server's host variables](nodes/host_vars/gloo-server/main.yaml).
- Make the Ansible age identity available to SOPS on the workstation. If you use an identity file, set `SOPS_AGE_KEY_FILE` to its absolute path before changing directories. Ansible loads `ansible_become_password` from each host's `secrets.sops.yaml` under `nodes/host_vars/`. To change a password, run `sops edit nodes/host_vars/<node>/secrets.sops.yaml` from the repo root.

## 2. Configure the K3s server

From the repository root, install the collections and run the server plays.

```sh
cd nodes
ansible-galaxy collection install -r requirements.yaml
ansible-playbook playbook.yaml --limit k3s_servers
cd ..
```

The playbook installs common packages and configures power management, SSH, UFW, and Fail2Ban. On `gloo-server`, it also validates the Longhorn mount, starts `iscsid`, and installs Intel GPU support. The K3s role renders `/etc/rancher/k3s/config.yaml` from the server group variables and the host's `k3s.yaml`, then starts K3s and waits for the node to become ready.

Copy `/etc/rancher/k3s/k3s.yaml` from the server with sudo to `~/.kube/home-lab.yaml` on your workstation. Keep the file private. With the default loopback address in the kubeconfig, run `./scripts/kube-tunnel.sh --target gloo` in a separate terminal using your server's SSH alias.

```sh
chmod 600 ~/.kube/home-lab.yaml
export KUBECONFIG="$HOME/.kube/home-lab.yaml"
kubectl get nodes
```

## 3. Deploy CoreDNS

The [server group variables](nodes/group_vars/k3s_servers.yaml) disable the bundled K3s CoreDNS. Apply the repository's CoreDNS manifests.

```sh
kubectl apply -k infra/coredns
kubectl -n kube-system rollout status deployment/coredns --timeout=180s
```

## 4. Prepare SOPS secrets

Restore the age identities for the existing secrets and point `SOPS_AGE_KEY_FILE` at the identity file. For a new cluster identity, generate it with `age-keygen`, update the recipients in [`.sops.yaml`](.sops.yaml), and run `sops updatekeys <file>` on each affected file using an existing identity. If you lack that identity, recreate the secrets with your own values and encrypt them with SOPS.

Use the `.sops.yaml` suffix for encrypted secrets and `sops edit <file>` to update existing secrets.

| File                                                       | Required values                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------- |
| `cluster/flux-system/sops-age-secret.sops.yaml`            | Cluster decryption identity in `age.agekey`                   |
| `cluster/flux-system/flux-system-secret.sops.yaml`         | GitHub SSH deploy key, public key, and verified `known_hosts` |
| `cluster/flux-system/github-token-secret.sops.yaml`        | GitHub App ID, installation ID, and private key               |
| `cluster/flux-system/images/*/ghcr-pull-secret.sops.yaml`  | Registry credentials for the configured image repositories    |
| `infra/cert-manager/cloudflare-api-token-secret.sops.yaml` | Cloudflare DNS API token                                      |

If using a different repo or branch, update [`gotk-sync.yaml`](cluster/flux-system/gotk-sync.yaml). Push any GitOps manifest and encrypted secret changes to the branch Flux watches before bootstrapping.

## 5. Bootstrap Flux

From the repository root, install the bundled Flux components and wait for their CRDs before applying the sync resources and secrets:

```sh
kubectl apply -f cluster/flux-system/gotk-components.yaml
kubectl wait --for=condition=Established crd -l app.kubernetes.io/part-of=flux --timeout=120s
bun run apply cluster/flux-system
flux check
flux get sources git
flux get kustomizations
```

Check that the Git source and Kustomizations report `Ready=True`. The
`image-automation` Kustomization applies the image repositories, policies, and
update automations from [`cluster/flux-system/images/`](cluster/flux-system/images/).
It decrypts their registry credentials using the bootstrapped `sops-age` secret.

## 6. Join `gloo-laptop` as a K3s agent

With the server running, confirm that `k3s_server_url` in [the agent group variables](nodes/group_vars/k3s_agents.yaml) is reachable from `gloo-laptop`. The current endpoint is `https://10.0.0.14:6443`. Review the node IP, label, and taint in [the laptop's K3s variables](nodes/host_vars/gloo-laptop/k3s.yaml).

Run the playbook from `nodes/`. Keep SSH and sudo access to `gloo-server` available because Ansible delegates token creation and readiness checks to it even when the play targets only the laptop. The NVIDIA role installs the driver and Container Toolkit and may reboot the laptop after a driver change.

```sh
ansible-playbook playbook.yaml --limit gloo-laptop
kubectl get nodes -o wide
```

On first join, Ansible generates a bootstrap token on the server with a one-hour lifetime and writes it to `/etc/rancher/k3s/agent-token` on the laptop. If an initial join fails and the token expires, rerun the play with `--extra-vars k3s_force_bootstrap_token=true` to generate a fresh token. The play waits for the node to become ready. Confirm that `gloo-laptop` reports `Ready` in the output.
