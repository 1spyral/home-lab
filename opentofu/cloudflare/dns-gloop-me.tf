resource "cloudflare_dns_record" "gloop_me_grafana_a" {
  content  = var.home_lab_ip
  name     = "grafana.gloop.me"
  proxied  = true
  tags     = []
  ttl      = 1
  type     = "A"
  zone_id  = "cba583fae68e8117fe84bf12589c8112"
  settings = {}
}

resource "cloudflare_dns_record" "gloop_me_sig1_domainkey_cname" {
  content = "sig1.dkim.gloop.me.at.icloudmailadmin.com"
  name    = "sig1._domainkey.gloop.me"
  proxied = false
  tags    = []
  ttl     = 3600
  type    = "CNAME"
  zone_id = "cba583fae68e8117fe84bf12589c8112"
  settings = {
    flatten_cname = false
  }
}

resource "cloudflare_dns_record" "gloop_me_apex_mx_icloud_mx02" {
  content  = "mx02.mail.icloud.com"
  name     = "gloop.me"
  priority = 10
  proxied  = false
  tags     = []
  ttl      = 3600
  type     = "MX"
  zone_id  = "cba583fae68e8117fe84bf12589c8112"
  settings = {}
}

resource "cloudflare_dns_record" "gloop_me_apex_mx_icloud_mx01" {
  content  = "mx01.mail.icloud.com"
  name     = "gloop.me"
  priority = 10
  proxied  = false
  tags     = []
  ttl      = 3600
  type     = "MX"
  zone_id  = "cba583fae68e8117fe84bf12589c8112"
  settings = {}
}

resource "cloudflare_dns_record" "gloop_me_apex_txt_apple_verification" {
  content  = "\"apple-domain=oKE0uJdx4HYlUdvH\""
  name     = "gloop.me"
  proxied  = false
  tags     = []
  ttl      = 3600
  type     = "TXT"
  zone_id  = "cba583fae68e8117fe84bf12589c8112"
  settings = {}
}

resource "cloudflare_dns_record" "gloop_me_apex_txt_spf" {
  content  = "\"v=spf1 include:icloud.com ~all\""
  name     = "gloop.me"
  proxied  = false
  tags     = []
  ttl      = 3600
  type     = "TXT"
  zone_id  = "cba583fae68e8117fe84bf12589c8112"
  settings = {}
}

