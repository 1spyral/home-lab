provider "sops" {}

ephemeral "sops_file" "secrets" {
  source_file = "${path.module}/secrets.sops.yaml"
}

provider "cloudflare" {
  api_token = ephemeral.sops_file.secrets.data["api_token"]
}
