provider "sops" {}

ephemeral "sops_file" "secrets" {
  source_file = "${path.module}/secrets.sops.yaml"
}

provider "tailscale" {
  tailnet             = "-"
  oauth_client_id     = ephemeral.sops_file.secrets.data["oauth_client_id"]
  oauth_client_secret = ephemeral.sops_file.secrets.data["oauth_client_secret"]

}
