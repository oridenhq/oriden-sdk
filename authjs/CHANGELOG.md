# Changelog

## 0.1.2 - 2026-12-20

- The default issuer is `https://oriden.xyz/`. `ORIDEN_LEGACY_ISSUER` keeps the earlier one.
  Passkeys do not change. Publish only after the oriden.xyz issuer is live.

## 0.1.1 - 2026-12-20

- Shipped text uses the current domains (docs.oriden.xyz). The issuer does not change, so existing passkeys keep
  working.

## 0.1.0 - 2026-12-19

- First release: the `Oriden` provider for Auth.js (NextAuth.js v5, `@auth/core` 0.37 or newer). OpenID Connect with
  PKCE, state and nonce; the Oriden issuer; default scopes `openid profile email`; `publicClient` for
  apps without a secret; the Oriden claims (`wallet`, `amr`, verified email) on `user.oriden`, typed.
