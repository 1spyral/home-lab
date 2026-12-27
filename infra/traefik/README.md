# Traefik

[Website](https://traefik.io) | [Helm Repo](https://traefik.github.io/charts)

Traefik is the cluster ingress controller that fronts all HTTP/S traffic, exposes the dashboard, and serves metrics.

**Components**

| Component           | Port   | Path               | Notes                                        |
| ------------------- | ------ | ------------------ | -------------------------------------------- |
| Traefik HelmRelease | 80/443 | `helmrelease.yaml` | Installs `traefik/traefik` into `networking` |

**Apply**

```sh
kubectl apply -k infra/traefik
```

**Dashboard**

- `bun run traefik` (alias for `scripts/traefik-dashboard.sh`) port-forwards Traefik and opens the dashboard; pass `-p` to pick a different local port.

**Placement and host ports**

- [Traefik values](values.yaml) select nodes labeled `homelab.local/ingress=true`. [`gloo-server`](../../nodes/host_vars/gloo-server/k3s.yaml) carries that label.
- Traefik uses a ClusterIP service and binds host ports 80 and 443 on the ingress node. Rollouts allow one unavailable pod and zero surge pods so the replacement can bind those ports after the previous pod exits.
