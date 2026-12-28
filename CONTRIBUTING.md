# Contributing

| Stack                                       | Paths                                                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| [Ansible](#ansible)                         | [`nodes/`](nodes/)                                                             |
| [Kubernetes](#kubernetes)                   | [`cluster/`](cluster/), [`apps/`](apps/), [`infra/`](infra/), [`jobs/`](jobs/) |
| [Terraform (OpenTofu)](#terraform-opentofu) | [`opentofu/`](opentofu/)                                                       |

## Local setup

On macOS, `brew bundle` from the repo root installs the tools listed in the [Brewfile](Brewfile). On other platforms, install Bun and the tools for the stack you plan to edit.

From the repo root, install the pinned development dependencies and enable the Husky pre-commit hook.

```sh
bun install --frozen-lockfile
```

The hook runs Prettier in check mode on staged YAML, JSON, and Markdown. CI checks formatting across the repo. Run `bun run format:check` to reproduce that check locally. To fix formatting, run `bun run format` for the repo or `bun run prettier --write path/to/file.yaml` for one file, then stage the intended changes.

## Ansible

Use [`nodes/inventory.yaml`](nodes/inventory.yaml) to locate a host or group. Edit `nodes/host_vars/` for settings specific to one machine, `nodes/group_vars/` for shared settings, and `nodes/roles/` for reusable tasks and defaults. The K3s version pin lives in [`nodes/roles/k3s/defaults/main.yaml`](nodes/roles/k3s/defaults/main.yaml).

Install the collections and check the playbook from the `nodes/` directory.

```sh
cd nodes
ansible-galaxy collection install -r requirements.yaml
ANSIBLE_VARS_ENABLED=host_group_vars ansible-playbook --syntax-check playbook.yaml
```

The syntax check uses ordinary inventory variables so it can run without the SOPS identity. Use [BOOTSTRAP.md](BOOTSTRAP.md) for provisioning and running the playbook against hosts.

## Kubernetes

- Put shared application changes in the app's base and environment-specific changes in its overlay. Use `infra/` for shared services and `jobs/` for scheduled workloads.
- When adding or moving a resource, update the relevant Kustomize `kustomization.yaml`. For a new deployment, follow the Flux wiring under `cluster/` so the target environment actually reconciles it.
- The [Flux source](cluster/flux-system/gotk-sync.yaml) watches `main` and starts reconciliation at [`cluster/flux/`](cluster/flux/). Follow each Flux `Kustomization`'s `spec.path` to find the resources it deploys.

Render the affected path for a quick check, then run the same validation as CI from the repo root.

```sh
kustomize build apps/dimp/overlays/staging
bun run lint:k8s
```

`lint:k8s` renders paths reachable from Flux and checks the results with Kubeconform in strict mode against the Kubernetes version from the K3s pin. Review the reported skips for encrypted Secrets and resources without a schema. For changes to custom resources or `HelmRelease` values, review the fields against the relevant controller or chart version as well.

### Secrets

Use `.sops.yaml` for encrypted files and match the path rules in [`.sops.yaml`](.sops.yaml). To update an existing encrypted file, use `sops edit path/to/secret.sops.yaml` with the appropriate age identity. Commit only ciphertext for secret values. Flux decrypts Kubernetes secrets during reconciliation. Host and group secrets are read by Ansible's SOPS vars plugin when running the playbook.

## Terraform (OpenTofu)

[`opentofu/bootstrap/`](opentofu/bootstrap/) manages the GCP project and bucket for remote state. [`opentofu/cloudflare/`](opentofu/cloudflare/) manages DNS. Use the version in [`.opentofu-version`](.opentofu-version) to match CI.

Check formatting and validate the affected root. The example uses `cloudflare`. Use `bootstrap` for state storage changes.

```sh
bun run format:opentofu:check
tofu -chdir=opentofu/cloudflare init -backend=false -input=false -lockfile=readonly
tofu -chdir=opentofu/cloudflare validate
```

These are the same checks CI runs for both roots. If working on provider dependencies, update the affected root's `.terraform.lock.hcl` alongside the configuration. Keep local inputs, state, and plan files out of Git. When you need an authenticated plan, follow the [OpenTofu setup guide](opentofu/README.md) and use a working directory initialized with the remote backend.

## Tooling and CI

- When changing dependencies in [`package.json`](package.json), include the updated [`bun.lock`](bun.lock) and verify `bun install --frozen-lockfile`.
- When editing [`renovate.json`](renovate.json), run `bun run renovate:check`. Renovate tracks Ansible Galaxy collections, Bun, Flux, GitHub Actions, K3s, OpenTofu, and selected workload images. When adding images to Renovate's file allowlists, check whether Flux Image Automation already writes the deployed tag or digest.
- When changing workstation tools, update the [`Brewfile`](Brewfile). When changing the Kubernetes validation tool pins, update the [Kubernetes workflow](.github/workflows/kubeconform.yaml).

In your pull request, include the affected hosts, Flux environments, or OpenTofu roots, along with the checks you ran. Call out any manual steps needed after merge.
