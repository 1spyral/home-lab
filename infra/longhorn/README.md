# Longhorn

[Website](https://longhorn.io) | [Helm Chart](https://artifacthub.io/packages/helm/longhorn/longhorn)

Longhorn supplies cluster-local block storage via the Flux-managed HelmRelease, so workloads can bind PVCs against the `longhorn` StorageClass for persistent volumes.

**Components**

| Component   | Path               | Notes                                                       |
| ----------- | ------------------ | ----------------------------------------------------------- |
| HelmRelease | `helmrelease.yaml` | Installs/updates Longhorn into `longhorn-system` namespace. |

**Apply**

```sh
kubectl apply -k infra/longhorn
```

**Notes**

- [Longhorn values](values.yaml) set the default disk path to `/var/lib/longhorn` and enable automatic disk creation only on nodes labeled `node.longhorn.io/create-default-disk=true`. [`gloo-server`](../../nodes/host_vars/gloo-server/k3s.yaml) carries that label.
- StorageClass parameters keep replica count at 1 and allow expanding volumes, with `WaitForFirstConsumer` volume binding.
