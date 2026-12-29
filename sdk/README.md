<!-- org-header: generated; do not edit by hand -->
<a href="https://oriden.xyz/"><img src="https://raw.githubusercontent.com/oridenhq/.github/main/profile/assets/banner-dark.png" alt="Oriden. One passkey for every app." width="100%"></a>

<p align="center"><b>Sign in with Oriden: passkeys, email, wallets and social accounts, over standard OpenID Connect.</b></p>
<p align="center"><a href="https://oriden.xyz/">Website</a> · <a href="https://docs.oriden.xyz/">Docs</a> · <a href="https://status.gullylabs.xyz/">Status</a> · <a href="https://t.me/oridenhq">Telegram</a> · <a href="https://github.com/oridenhq">GitHub</a></p>
<p align="center"><code>@oriden/sdk</code> · <code>MIT</code></p>
<!-- /org-header -->
<!-- npm-readme: generated; do not edit by hand -->

## Install

```sh
npm i @oriden/sdk
```

## Quickstart

```ts
import { oidc } from '@oriden/sdk'

const cfg = {
  issuer: process.env.ORIDEN_ISSUER,
  clientId: 'your-client-id',
  redirectUri: 'https://yourapp.example/callback',
  scopes: ['openid', 'profile', 'email'],
}
const { url, state, verifier } = await oidc.authorizeUrl(cfg)
// keep state and verifier, then send the user to url

// on your callback page
const tokens = await oidc.exchangeCode(cfg, code, verifier)
```

Apps sign in at oriden.xyz (issuer https://oriden.xyz/); existing passkeys keep working.

## What you can do

- Sign in with Oriden: OpenID Connect with PKCE
- Passkeys, email, wallets and social sign-in in one flow
- One wallet address on every supported chain
- A typed client for the Oriden API, no runtime dependencies
- Runs in browsers, Node 20+, Bun, Deno and edge runtimes

Docs: [docs.oriden.xyz](https://docs.oriden.xyz/)

Old names still work: `@gullylabs/id`, `GullyId`, `GullyIdError`.

<!-- /npm-readme -->

<details>
<summary>Full reference</summary>

## Chains

| Chain | Id | Gas |
|---|---|---|
| Base | 8453 | ETH |
| BNB Chain | 56 | BNB |
| Robinhood Chain | 4663 | ETH |
| Kinetiq Elysium | 99901 | HYPE |
| Ethereum | 1 | ETH. Apps can connect; signing is Soon |
| Solana | mainnet | read only: balances and Receive for a linked Solana wallet |

The same EVM address works on every EVM chain above.

## Sign in with Oriden

1. Create an app in the [developer console](https://oriden.xyz/developers/console): **public** for browser or mobile code (PKCE, no secret), **confidential** for a server. Redirect URIs are `https` and match exactly (`http` only for `localhost`).
2. Send the user to `oidc.authorizeUrl(cfg)`. Add the `wallet` scope for the wallet address. To open one sign-in option: `oidc.authorizeUrl(cfg, { gully_method: 'google' })`.
3. On the callback, check `state`, then `oidc.exchangeCode(cfg, code, verifier)` (a server passes its client secret as the 4th argument). `oidc.decodeIdToken(id_token)` is for display only: verify on a backend with the issuer's JWKS.

On a backend, `oidc.fetchProfile(issuer, accessToken, { clientId })` reads the user and refuses a token issued to another app.

## Sign-in options

```ts
import { Oriden } from '@oriden/sdk'

const id = new Oriden() // calls https://oriden.xyz; pass { baseUrl } for another host
const { methods } = await id.methods() // public, no token
for (const m of methods) console.log(m.label, m.enabled ? 'on' : 'Coming soon')
```

An option whose keys are not set comes back with `enabled: false`: show it as "Coming soon". Draw `icon.light` / `icon.dark` as they are.

## Profile, connected apps, wallet chip

```ts
const me = await id.profile()
await id.updateProfile({ displayName: 'Maya Beats' })
await id.uploadAvatar(file) // JPEG, PNG, WebP or GIF, max 5 MB
const anyone = await id.publicProfile('0x1234...') // public, no token
const { apps } = await id.connectedApps()
await id.revokeApp({ kind: 'wallet', origin: 'https://app.example' })
const chip = await id.walletChip() // { address, totalUsd, unpriced, unreadable }
```

Render text with textContent, never as HTML, and add `https://oriden.xyz` to your CSP `img-src`.

## Passkeys and email

The first passkey of an account opens its wallet, and only that one pays from it. More passkeys sign in; they can not pay
yet. Tell people to keep the first one in a password manager that syncs: if it is lost, the money in the wallet can not be moved.

```ts
import { Oriden, passkeysSupported } from '@oriden/sdk'

const id = new Oriden({ baseUrl: 'https://oriden.xyz' })
if (passkeysSupported()) id.setToken((await id.signInWithPasskey()).token)
// or: await id.emailStart(email); await id.emailVerify(email, code)
```

The SDK never sees a private key.

## No build step

```html
<script src="https://oriden.xyz/sdk/v1.17.0.js" integrity="sha384-qCf84fRHG+VS6vMo/rRgN9ZMMihFuWXfkWNNDA/pMb6QT601FU3alhDTUEBJolNt" crossorigin="anonymous"></script>
<oriden-signin></oriden-signin>

<script src="https://oriden.xyz/wallet-sdk/v1.6.0.js" integrity="sha384-qIIDRDvZnrcPwwKmSNizaX3UrJT377lcIOpsxcN9Ens8yslrNXAWw63xrlLJDUmz" crossorigin="anonymous"></script>
```

Every version and its hash: [sdk](https://oriden.xyz/sdk/manifest.json), [wallet](https://oriden.xyz/wallet-sdk/manifest.json).

## Errors

Every API failure is an `OridenError` with `status`, `code` and `message` from the server.

## Test networks

Solana devnet is on a separate test list. The wallet shows it only when a test app opens it.

API reference: [docs.oriden.xyz/api](https://docs.oriden.xyz/api). MIT.

</details>
