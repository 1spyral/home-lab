# Repository guidance

- Keep the root `README.md` a project overview for anyone browsing the repository, including readers who do not plan to contribute.
- Put contributor setup, development commands, and local checks in `CONTRIBUTING.md`. Keep cluster provisioning instructions in `BOOTSTRAP.md`.
- When adding or changing an image in a Kubernetes workload or a Kustomize `images` entry, check the base and overlays to find where the deployed tag or digest is set and whether Flux Image Automation writes it. If Renovate should update that field, allowlist its file in `renovate.json` under `kubernetes` for a direct workload image or under `kustomize` for an `images` entry.
