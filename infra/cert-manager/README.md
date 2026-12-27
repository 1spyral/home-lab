# Cert-Manager

[Website](https://cert-manager.io) | [Helm Chart](https://artifacthub.io/packages/helm/cert-manager/cert-manager)

Cert-Manager keeps certificates current via ACME; ClusterIssuers use Cloudflare DNS challenges backed by the shared API token.

**Components**

| Component         | Path                                    | Notes                                                      |
| ----------------- | --------------------------------------- | ---------------------------------------------------------- |
| HelmChart         | `helmchart.yaml`                        | Installs Cert-Manager and CRDs into `cert-manager`.        |
| ClusterIssuers    | `clusterissuers.yaml`                   | Defines staging + prod issuers that call Cloudflare DNS.   |
| Cloudflare secret | `cloudflare-api-token-secret.sops.yaml` | SOPS-encrypted `cloudflare-api-token` used by the solvers. |

**Apply**

For a standalone deployment, decrypt the Cloudflare Secret with SOPS in your build input before running this command. In this home lab, the Flux `infra` Kustomization handles decryption.

```sh
kubectl apply -k infra/cert-manager
```

**Notes**

- Cloudflare is the DNS provider for the ACME solvers, and the API token secret is stored encrypted with SOPS (see `cloudflare-api-token-secret.sops.yaml`).
