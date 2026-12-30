# Tailscale

[Website](https://tailscale.com) | [Helm Repo](https://pkgs.tailscale.com/helmcharts)

The Tailscale Kubernetes Operator lets the cluster expose selected services to the tailnet through Tailscale proxies.

**Components**

| Component      | Path                  | Notes                                                        |
| -------------- | --------------------- | ------------------------------------------------------------ |
| Namespace      | `namespace.yaml`      | Creates the `tailscale` namespace.                           |
| HelmRepository | `helmrepository.yaml` | Points Flux at Tailscale's Helm chart repository.            |
| HelmRelease    | `helmrelease.yaml`    | Installs `tailscale-operator` in the `tailscale` namespace.  |
| OAuth secret   | `secrets.sops.yaml`   | Stores the operator's OAuth credentials in `operator-oauth`. |

**Deploy**

The [cluster infrastructure bundle](../../cluster/infra/kustomization.yaml) includes the operator. The [Flux `infra` Kustomization](../../cluster/flux/infra.yaml) handles SOPS decryption.

**Notes**

- The operator joins the tailnet as `gloo-k8s-operator` with `tag:k8s-operator`. Proxies use `tag:k8s` by default. The [tailnet policy](../../opentofu/tailscale/policy.hujson) lets `tag:k8s-operator` assign `tag:k8s`.
- The Kubernetes API server proxy is disabled in [`helmrelease.yaml`](helmrelease.yaml).
