# Changelog

What each release changed for you, newest first. Each line is a commit's summary, linked to its full description and diff.

## 1.0.1 - 2026-12-24

### Fixes

- Never refuse a visitor on iCloud Private Relay, WARP or a company gateway as a proxy: `relay` alone decides about them ([`232a738`](https://github.com/internetdata/fastly-plugin/commit/232a7384989316c9e4eb9e978fd98a7e5bacbcf2))
- Log a failed lookup and a refused key once a minute, rather than once ([`232a738`](https://github.com/internetdata/fastly-plugin/commit/232a7384989316c9e4eb9e978fd98a7e5bacbcf2))

## 1.0.0 - 2026-12-23

### Features

- Look up every visitor in a Fastly Compute service, and refuse the ones your rules match ([`5556b96`](https://github.com/internetdata/fastly-plugin/commit/5556b96da49325c687ad56924018ad8c650f0d13))
