# OpenTofu

- [Bootstrap](bootstrap/) manages the Google Cloud project and bucket used for remote state.
- [Cloudflare](cloudflare/) manages DNS records.
- [Tailscale](tailscale/) manages tailnet configuration.

## Local checks

Use the version in [`.opentofu-version`](../.opentofu-version) to match CI. Run these commands from the repo root.

Check formatting and validate the affected root. The example uses `cloudflare`. Use `bootstrap` for state storage changes.

```sh
bun run format:opentofu:check
tofu -chdir=opentofu/cloudflare init -backend=false -input=false -lockfile=readonly
tofu -chdir=opentofu/cloudflare validate
```

CI runs these checks for each OpenTofu root. If working on provider dependencies, update the affected root's `.terraform.lock.hcl` alongside the configuration. Keep local inputs, state, and plan files out of Git.

## Authentication and planning

For authenticated runs, use Google Application Default Credentials with access to the GCS state bucket. If you need local credentials, install the Google Cloud CLI and run `gcloud auth application-default login`.

The Cloudflare root reads `api_token` from `opentofu/cloudflare/secrets.sops.yaml`. From the repo root, run `sops encrypt --in-place opentofu/cloudflare/secrets.sops.yaml` once to encrypt the empty template. Then run `sops edit opentofu/cloudflare/secrets.sops.yaml` with the OpenTofu age identity available and enter a token with DNS Write access to the managed zones. OpenTofu decrypts the file during plan and apply.

Supply root-specific inputs through an ignored `terraform.tfvars` file (see each root's `terraform.tfvars.example`, if present) or `TF_VAR_*` environment variables. Initialize the remote backend before planning. For Cloudflare, run the following commands from the repo root.

```sh
tofu -chdir=opentofu/cloudflare init
tofu -chdir=opentofu/cloudflare plan
```
