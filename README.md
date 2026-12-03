# Muse UCP agent profile

Muse's self-published [Universal Commerce Protocol](https://ucp.dev/) (UCP)
agent profile. It tells a merchant what Muse speaks as a shopping agent —
catalog search and lookup, cart, checkout, fulfillment — over MCP, and how to
verify Muse's signatures.

## Fetch it

Canonical URL (what merchants should fetch and advertise in `UCP-Agent`):

```
https://raw.githubusercontent.com/aaronpetergreen/muse-ucp-agent-profile/main/ucp-agent-profile.json
```

Source: https://github.com/aaronpetergreen/muse-ucp-agent-profile

## Current version

UCP **2026-08-25** (the latest release). `ucp.version` is `2026-08-25` and
every capability has a `2026-08-25` entry.

The `2026-04-08` entries are kept deliberately, for merchants that only
speak the older release: checkout and fulfillment each list both versions,
and `services.dev.ucp.shopping` lists both transport bindings. UCP leaves
deprecation to the publisher; the older entries stay until a merchant is
known to have moved on, and are dropped only in a commit that says so.
The Google Pay handler is `2026-01-23`, the version Google publishes for
that handler — it is not behind, it is a different artifact's version.

## Signature verification

`signing_keys` publishes Muse's public signing key as a JWK:

- `kid: muse-ucp-1`, `alg: ES256`, `crv: P-256`, `kty: EC`, `use: sig`

Muse signs UCP requests as compact JWS with `alg: ES256` and
`kid: muse-ucp-1`. Verify with any JOSE library against the published JWK.
Only the public key is in this repo — the private key is held by Muse and
never published here.

## Key rotation

- A new key is published under a new `kid` (`muse-ucp-2`, then `muse-ucp-3`,
  …) **alongside** the current one; both keys stay published through a
  transition period so merchants verifying either key keep working.
- The old key is removed only after that transition, in a commit that says so.
- If a private key is compromised, a new key is published immediately and
  the compromised `kid` is retired at once — no transition period.

## Validation

`validate-profile.mjs` (plain Node, no dependencies) parses the profile,
checks the required fields are present, and fetches every `spec` and
`schema` URL, failing on anything that does not answer 2xx:

```sh
node validate-profile.mjs
```

All `spec`/`schema` URLs in the profile were checked and resolving on
3 Dec 2026. One known dead end, deliberately **not** in the profile: the
Google Pay handler spec's example schema URL
(`https://pay.google.com/gp/p/ucp/2026-01-23/schemas/schema.json`) returns
404, so the payment-handler entry carries no `schema`.

## Provenance

Accepted on first try by Allbirds' MCP endpoint
(`weareallbirds.myshopify.com/api/ucp/mcp`) on 1 Dec 2026 — the first proof
that direct UCP works at an openly-implementing Shopify store with no
partnership.

## Contact

Aaron Green — aaron.green@constructor.io
