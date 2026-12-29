# Changelog

## Unreleased

- `guardianInstall`, `guardianConfirm`, `recoveryStart`, `recoveryVerify` and `recoveryRequest` are deprecated: account recovery
  is closed, the server answers 403 `recovery_closed` to every version of this package.

## 0.5.1 - 2026-12-25

- `new Oriden()` works with no options: the client calls https://oriden.xyz (exported as `ORIDEN_BASE_URL`). Before,
  a missing `baseUrl` threw "Cannot read properties of undefined (reading 'replace')". A given `baseUrl` is used as before;
  one that is not a string is refused with a plain message.
- `HOSTED.sdk` pins the hosted browser SDK 1.17.0: `signIn({ create: true })` opens Oriden on "Create your account", for a
  "Create account" button. Sign-in without it is unchanged.
- 1.16.0: `signIn({ need: 'email' })` asks for a verified email on Oriden's own
  page when the account has none. Everything else is unchanged; 1.15.0 keeps its bytes and SRI.

## 0.5.0 - 2026-12-21

- `HOSTED.sdk` pins the hosted browser SDK 1.15.0 (https://oriden.xyz/sdk/v1.15.0.js), which starts sign-in on the
  https://oriden.xyz issuer. Earlier hosted versions keep their bytes and SRI. Passkeys keep working (passkey domain
  unchanged). Tokens from the earlier issuer stay valid while apps move: accept both, see the docs.
## 0.4.1 - 2026-12-20

- Shipped text uses the current names and domains: Oriden, oriden.xyz and docs.oriden.xyz. The OIDC issuer and the
  passkey domain do not change, so existing passkeys keep working. No code change.

## 0.4.0 - 2026-12-20

- The package is now `@oriden/sdk`. `@gullylabs/id` 0.4.0 re-exports it exactly; `@gullylabs/id` is
  deprecated with "Moved to @oriden/sdk". `@oriden/id` was never published.
- New primary names `Oriden` and `OridenError`; `GullyId` and `GullyIdError` stay as aliases.

## 0.3.0 - 2026-12-19

- The package is now `@oriden/id` (the product is now Oriden). `@gullylabs/id` 0.3.0 is a thin alias that re-exports this
  package, so existing imports keep working. Exports, class names, the issuer, client ids and
  tokens are unchanged.
- README: Oriden names; the quickstart asks for the scopes a console app can be given (`openid profile email`).
- npm provenance on when published from CI (`publishConfig.provenance`).

## 0.2.0 - 2026-12-06

- `methods()`: every sign-in option from `GET /v1/auth/methods` (Google, Apple, X, Facebook, Telegram, email, wallet, Solana, passkey) with its on/off state and official icon.
- The shared profile: `profile()`, `updateProfile()`, `uploadAvatar()`, `removeAvatar()`, `publicProfile()`, `identiconUrl()`.
- Connected apps: `connectedApps()`, `revokeApp()`. Wallet chip: `walletChip()`.
- `GULLY_ID_CHAINS` (production: Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Ethereum, Solana read-only) and `GULLY_ID_TEST_NETWORKS` (only for testnet apps).
- `HOSTED`: the browser SDK 1.11.0 (the sign-in modal that fits: what works first, one Coming soon line; 2026-12-08) and Wallet SDK 1.2.0 pinned URLs; README carries their SRI hashes.
- `request()` accepts `PATCH` and raw bodies. `Discovery` gains `methods`, `signinOptions`, `sdkCurrent`.
- Docs: https://docs.oriden.xyz.

## 0.1.0 - 2026-11-11

- First public release of `@gullylabs/id` (previously the unpublished `@gully/id`): `GullyId` client (passkey and email sign-in, `/v1/me`, account directory, recovery), WebAuthn helpers and the `oidc` helpers for Sign in with Gully (authorization code + PKCE).
- ESM and CommonJS builds with TypeScript types. No runtime dependencies.
- Node 20 or newer.
