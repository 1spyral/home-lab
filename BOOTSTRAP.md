# Bootstrap the K3s cluster

## 1. Prepare the hosts

- On the workstation, install Ansible, `kubectl`, `kustomize`, [KSOPS as a legacy Kustomize plugin](https://github.com/viaduct-ai/kustomize-sops/blob/master/README-legacy.md), `sops`, `age`, `bun`, and `flux`.
- On each Ubuntu node, install Python 3 and enable SSH and sudo for the Ansible user.
- Review [the inventory](nodes/inventory.yaml). Set the SSH user and host aliases, match the inventory names to the K3s node names, and make sure `firewall_rules` allows your SSH port before running Ansible. The server rules allow TCP 2222 for SSH and TCP 6443 for the API.
- Review the [K3s UFW rules](https://docs.k3s.io/installation/requirements#ufw) for pod and service traffic.
- Mount each Longhorn filesystem persistently before running Ansible. On the server, run `findmnt -n -o UUID --mountpoint /var/lib/longhorn` and match its output to `longhorn_filesystem_uuid` in the inventory.

## 2. Configure the K3s server

From the repository root, install the collections and run the server plays:

```sh
cd nodes
ansible-galaxy collection install -r requirements.yaml
ansible-playbook playbook.yaml --limit k3s_servers
cd ..
```

Add `--ask-become-pass` if sudo requires a password. Ansible configures the firewall, validates the Longhorn mount, installs storage dependencies, starts `iscsid`, and brings up K3s.

Copy `/etc/rancher/k3s/k3s.yaml` from the server with sudo to `~/.kube/home-lab.yaml` on your workstation. Keep the file private. With the default loopback address in the kubeconfig, run `./scripts/kube-tunnel.sh --target gloo` in a separate terminal using your server's SSH alias.

```sh
chmod 600 ~/.kube/home-lab.yaml
export KUBECONFIG="$HOME/.kube/home-lab.yaml"
kubectl get nodes
```

## 3. Deploy CoreDNS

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

Check that the Git source and Kustomizations report `Ready=True`.

## 6. Join the optional K3s agent

1. Set `server:` in [`laptop-config.yaml`](nodes/k3s/files/laptop-config.yaml) to the API endpoint reachable from the agent. Add the agent's SSH allow rule in the inventory and review [K3s network requirements](https://docs.k3s.io/installation/requirements#networking) for traffic between nodes.
2. Read the join token on the server with `sudo cat /var/lib/rancher/k3s/server/agent-token`. From the repository root, open the encrypted file using the Ansible age identity configured in [`.sops.yaml`](.sops.yaml):

   ```sh
   mkdir -p nodes/secrets
   sops edit nodes/secrets/k3s.sops.yaml
   ```

3. Save `k3s_agent_token: "<join token>"` in the editor, then from `nodes/` run:

   ```sh
   ansible-playbook playbook.yaml --limit k3s_agents
   kubectl get nodes
   ```

   Check that the agent reports `Ready`.
