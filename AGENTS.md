# Repository guidance

- Keep the root `README.md` a project overview for anyone browsing the repository, including readers who do not plan to contribute.
- Put contributor setup, development commands, and local checks in `CONTRIBUTING.md`. Keep cluster provisioning instructions in `BOOTSTRAP.md`.
- When adding or changing a Kubernetes image reference, check where its deployed tag or digest is set and whether Flux Image Automation writes it. Add the reference to the allowlist in `renovate.json` only if Renovate should update that field.
