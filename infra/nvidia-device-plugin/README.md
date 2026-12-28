# NVIDIA Device Plugin

[Upstream project](https://github.com/NVIDIA/k8s-device-plugin) | [Helm chart](https://github.com/NVIDIA/k8s-device-plugin#deployment-via-helm)

The NVIDIA device plugin advertises GPUs to Kubernetes as `nvidia.com/gpu` so workloads can request them.

**Components**

| Component      | Path                  | Notes                                                           |
| -------------- | --------------------- | --------------------------------------------------------------- |
| HelmRepository | `helmrepository.yaml` | Points Flux at NVIDIA's Helm chart repository.                  |
| HelmRelease    | `helmrelease.yaml`    | Installs the DaemonSet in the `nvidia-device-plugin` namespace. |

**Apply**

```sh
kubectl apply -k infra/nvidia-device-plugin
```

**Notes**

- The DaemonSet uses the `nvidia` RuntimeClass and runs on nodes with the `feature.node.kubernetes.io/pci-0300_10de.present=true` label from [Node Feature Discovery](../node-feature-discovery). It tolerates the intermittent-node taint on `gloo-laptop`.
- GPU nodes need the NVIDIA driver and Container Toolkit. See [Bootstrap](../../BOOTSTRAP.md#6-join-gloo-laptop-as-a-k3s-agent) for the host setup.
