# home-lab

<!-- Keep this README a project overview for all readers. Put contributor setup and commands in CONTRIBUTING.md. -->

This repository contains the declarative configuration for my home lab:

- **[Ansible](nodes/)** configures my machines and installs K3s.
- **[Kubernetes](cluster/)** runs workloads declared and managed via GitOps.
- **[Terraform (OpenTofu)](opentofu/)** manages cloud infrastructure and services.

**[Bootstrapping](BOOTSTRAP.md)**

<img width="256" alt="image" src="https://github.com/user-attachments/assets/99cca473-14ba-4864-a25a-581a74091949" />

---

## Features

### Cluster

- Two-node K3s: one always-on server and one intermittent agent
- Ansible manages host setup, GPU dependencies, and K3s node deployment

### GitOps

- Flux for reconciliation
- All day-2 changes applied via Git
- Renovate opens dependency update PRs for Bun, GitHub Actions, and OpenTofu, and CI validates its configuration

### Ingress

- Traefik ingress controller
- TLS termination at ingress

### External Access

- Public IP
- Cloudflare DNS (no Tunnel)

### Databases

- CloudNativePG for PostgreSQL
- Operator-managed clusters support both shared and per-application PostgreSQL instances

---

## Node Info

| Name        | Roles                              | OS                 | CPU                               | RAM   | Storage     | Discrete GPU                              | Integrated GPU                                |
| ----------- | ---------------------------------- | ------------------ | --------------------------------- | ----- | ----------- | ----------------------------------------- | --------------------------------------------- |
| gloo-server | control plane, ingress, storage    | Ubuntu 24.04.5 LTS | Intel i9-13900 (32 threads)       | 64 GB | 3.6 TB NVMe | Intel Arc A380                            | Intel UHD Graphics 770                        |
| gloo-laptop | intermittent agent, CUDA workloads | Ubuntu 26.04.1 LTS | Intel Core i7-10750H (12 threads) | 16 GB | 500 GB NVMe | NVIDIA GeForce GTX 1660 Ti Mobile (6 GiB) | Intel UHD Graphics (Comet Lake-H GT2, unused) |
