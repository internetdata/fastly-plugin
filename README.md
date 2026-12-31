# [<img src="https://s3.internetdata.io/internetdata-public/brand/mark.svg" alt="InternetData" height="28"/>](https://internetdata.io/?utm_source=readme&utm_medium=referral&utm_campaign=fastly-plugin) InternetData Fastly Compute Starter

[![release](https://img.shields.io/github/v/release/internetdata/fastly-plugin)](CHANGELOG.md)
[![license](https://img.shields.io/github/license/internetdata/fastly-plugin)](LICENSE)

The official [InternetData](https://internetdata.io/?utm_source=readme&utm_medium=referral&utm_campaign=fastly-plugin) starter for Fastly Compute: a service that looks up every visitor at Fastly's edge and hands your site who's behind the request. It can refuse visitors by country, network, company, or whether they come through a VPN, a proxy or Tor.

Fastly's own geolocation already gives a service the visitor's country and network, and a `proxyType`. InternetData adds the company and its abuse contact, which VPN or proxy service it is, home connections rented out as proxies, and when each was last seen.

## Getting Started

You need the [Fastly CLI](https://www.fastly.com/documentation/reference/tools/cli/), signed in to your account, and Node.js 22 or newer. The account needs Compute, which Fastly has you turn on first: **Products** > **Compute** > **Purchase now**. It asks a new account for a card, and its [pricing page](https://www.fastly.com/pricing) says how much of each month is free. Without Compute the publish ends in `Your current plan doesn't include Compute`.

1. Create a free API key, with no card, in the [InternetData console](https://app.internetdata.io/?utm_source=readme&utm_medium=referral&utm_campaign=fastly-plugin).
2. Start a project from this repository, in an empty folder:

   ```bash
   fastly compute init --from https://github.com/internetdata/fastly-plugin
   ```

3. Publish it:

   ```bash
   fastly compute publish
   ```

   The first time, the CLI creates the service and asks for your site's hostname, as the `origin` backend, and your API key. Keep the address it suggests for the `internetdata` backend.
4. Open the domain it prints. Your site answers there, with each visitor's record on the request. Once you're happy with it, point your own domain at the service.

## Read the visitor

Every request reaches your site with the visitor in the `X-InternetData` header, as JSON. The service deletes any copy a visitor sends, so your site can trust it, as long as your service is the only way in. Allowing Fastly's addresses alone doesn't make sure of that, since every Fastly customer shares them. A client certificate on the `origin` backend does.

The visitor's address comes in `Fastly-Client-IP` too, and at the end of `X-Forwarded-For`.

```json
{"ip":"185.65.134.1","matched":true,"signals":["vpn"],"result":{"ip":"185.65.134.1","is_vpn":true,"location":{"country":"NL","city":"Amsterdam"},"asn":{"asn":39351,"name":"31173 Services AB"}}}
```

`result` is the API's answer with the fields your plan includes, and a field it doesn't include is absent, never `false`. `matched` says whether the visitor matched your rules, and `signals` which ones. `exempt` is `verified-bot` for a crawler let through, and `error` says why a lookup failed.

```php
$visitor = json_decode($_SERVER['HTTP_X_INTERNETDATA'] ?? 'null', true);
$country = $visitor['result']['location']['country'] ?? null;
```

Fastly never caches what it fetched with a visitor's record on it, since the next visitor would be served theirs. Images, scripts, stylesheets and fonts carry no record and are cached as your site says, and so is everything else once `FORWARD` is `false`. If a routing header can select a different page, Fastly skips the cache and forwards the record even for an image URL, unless you turned forwarding off. Your rules apply to every path alike.

## Settings

Out of the box no one is refused. Your API key is `INTERNETDATA_API_KEY` in the `internetdata_secrets` secret store, and every other setting is an item of the `internetdata` config store. A change there reaches the edge in about half a minute, with no deploy:

```bash
fastly config-store-entry create --store-id=<the store's ID> --key=BLOCK_COUNTRIES --value=CU,IR,KP
```

| Item | Default | What it does |
| --- | --- | --- |
| `BLOCK` | | Signals to act on, from the table below, separated by commas |
| `BLOCK_COUNTRIES` | | Countries to act on, as two-letter codes, such as `CU, IR, KP` |
| `ALLOW_COUNTRIES` | | The only countries to let through; set this or `BLOCK_COUNTRIES` |
| `BLOCK_ASNS` | | Networks to act on by AS number, such as `AS9009, AS14061` |
| `BLOCK_COMPANIES` | | Companies to act on by domain or full name, separated by semicolons, such as `example.com; Example Hosting, Inc.` |
| `ACTION` | `block` | `block` answers a visitor who matches with a `403`; `log` lets them through marked |
| `ALLOW_IPS` | | Addresses and ranges never looked up, such as `203.0.113.7, 2001:db8::/32` |
| `ALLOW_PATHS` | | Skip lookups for paths starting with one of these prefixes, such as `/webhooks/, /api/health`. A path that can lead outside the prefix, or a request with `X-Original-URL`, `X-Rewrite-URL`, `X-Script-Name`, `SCRIPT_NAME` or `PATH_INFO`, still gets checked unless the address is in `ALLOW_IPS` |
| `BLOCK_MESSAGE` | | The sentence a refused visitor reads, in place of one naming what was found |
| `FAIL_CLOSED` | `false` | `true` refuses visitors while the API can't be reached, and asks them to try again in a minute |
| `FORWARD` | `true` | Whether the answer reaches your site |
| `TIMEOUT_MS` | `2500` | How long a lookup may hold a request before the visitor is let through |
| `CACHE_TTL` | `3600` | How long an answer is kept, in seconds |

## Signals

| Signal | Matches | Answered on |
| --- | --- | --- |
| `tor` | Any Tor node | a free key |
| `relay` | iCloud Private Relay and company web gateways, mostly ordinary people | a free key |
| `vpn` | Commercial and self-hosted VPN servers | a paid plan |
| `pubproxy` | Open proxies anyone can connect through | a paid plan that includes it |
| `resproxy` | Home connections rented out as proxies | a paid plan that includes it |
| `mobproxy` | Phone connections rented out as proxies | a paid plan that includes it |
| `dcproxy` | Proxies running in datacenters | a paid plan that includes it |
| `ispproxy` | Datacenter proxies on an internet provider's address space | a paid plan that includes it |
| `hosting` | Servers at hosting and cloud providers | a paid plan |
| `smtp` | Addresses that run a mail server | a paid plan that includes it |

Country and network rules work on a free key, and company rules on a paid plan that includes the company, at the volume you need. The [pricing page](https://internetdata.io/pricing?utm_source=readme&utm_medium=referral&utm_campaign=fastly-plugin) says which plan answers what. A rule on something your plan doesn't answer never matches, and that field is then missing from `result`.

A crawler whose operator vouches for its address, such as Googlebot, is never refused, where your plan answers `bot`. Without that, let the ranges your search engines publish through with `ALLOW_IPS` before you act on `hosting` or let in only some countries. A privacy relay is judged as a relay alone, even where it runs on a hosting network or its address is also seen in a proxy pool.

## Costs and failures

An address is looked up once an hour in each Fastly location, whatever it asks for, and the answer is kept in that location's cache. If the API doesn't answer within `TIMEOUT_MS`, or your quota is used up, the visitor goes through and the header says why, unless `FAIL_CLOSED` is `true`. That visitor isn't looked up again for ten seconds, so one slow lookup doesn't hold up every file on a page. A setting that's wrong stops the service checking anyone until it's fixed, and requests then reach your site without the `X-InternetData` header. Go by the header, since `fastly log-tail` can stay empty on a live service.

## What it sends

The visitor's IP address, with your API key, to `https://api.internetdata.io`. Nothing else about the visitor leaves your service.

## Development

`npm install`, set your site under `[local_server]` in `fastly.toml` and your key in the `INTERNETDATA_API_KEY` environment variable, then `npm start`. Every visitor is `127.0.0.1` there, a private address, so nothing is looked up. `npm run build:e2e && npm run e2e` runs the service in Fastly's local runtime, [Viceroy](https://github.com/fastly/Viceroy), against stand-ins for the API and your site.

## Other Libraries

There are official InternetData client libraries available for many languages including PHP, Python, Go, Java, and Ruby. See our GitHub at https://github.com/internetdata for more.

## About InternetData

Geolocation, anonymity, ownership, network, service and domain data for any IP address, AS or domain, by API or as databases you download.

[<picture><source media="(prefers-color-scheme: dark)" srcset="https://s3.internetdata.io/internetdata-public/brand/logo-dark.svg"><img src="https://s3.internetdata.io/internetdata-public/brand/logo.svg" alt="InternetData" height="40"/></picture>](https://internetdata.io/?utm_source=readme&utm_medium=referral&utm_campaign=fastly-plugin)

## License

This project is licensed under the [MIT License](LICENSE).
