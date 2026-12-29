<!-- org-header: generated; do not edit by hand -->
<a href="https://oriden.xyz/"><img src="https://raw.githubusercontent.com/oridenhq/.github/main/profile/assets/banner-dark.png" alt="Oriden. One passkey for every app." width="100%"></a>

<p align="center"><b>Sign in with Oriden for Auth.js (NextAuth.js v5 and every @auth/* package).</b></p>
<p align="center"><a href="https://oriden.xyz/">Website</a> · <a href="https://docs.oriden.xyz/">Docs</a> · <a href="https://status.gullylabs.xyz/">Status</a> · <a href="https://t.me/oridenhq">Telegram</a> · <a href="https://github.com/oridenhq">GitHub</a></p>
<p align="center"><code>@oriden/authjs</code> · <code>MIT</code></p>
<!-- /org-header -->
<!-- npm-readme: generated; do not edit by hand -->

## Install

```sh
npm i @oriden/authjs next-auth@beta
```

## Quickstart

```ts
// auth.ts
import NextAuth from 'next-auth'
import Oriden from '@oriden/authjs'

export const { handlers, auth, signIn, signOut } = NextAuth({ providers: [Oriden] })

// .env.local: AUTH_SECRET, AUTH_ORIDEN_ID, AUTH_ORIDEN_SECRET
```

Create your app and add the redirect URI `https://<your app>/api/auth/callback/oriden` in the [developer console](https://oriden.xyz/developers/console).

The issuer is `https://oriden.xyz/` from 0.1.2. Existing passkeys keep working. To keep the earlier issuer, pass `issuer: ORIDEN_LEGACY_ISSUER`. <!-- oriden-issuer-note -->

## What you can do

- A ready Auth.js provider with PKCE, state and nonce on
- Oriden claims typed; the `wallet` scope adds the wallet address
- Public (PKCE only) and confidential apps

Docs: [docs.oriden.xyz](https://docs.oriden.xyz/)

<!-- /npm-readme -->

<details>
<summary>Full reference</summary>

```ts
// app/api/auth/[...nextauth]/route.ts
import { handlers } from '@/auth'
export const { GET, POST } = handlers
```

```sh
# .env.local
AUTH_SECRET=...            # npx auth secret
AUTH_ORIDEN_ID=...         # your app in the Oriden developer console
AUTH_ORIDEN_SECRET=...     # confidential app only
```

1. Create an app in the [Oriden developer console](https://oriden.xyz/developers/console).
2. Register the redirect URI `https://<your app>/api/auth/callback/oriden` (`http://localhost:3000/...` works for local
   development).
3. Put its id (and secret) in the environment as above. Auth.js reads `AUTH_ORIDEN_ID`, `AUTH_ORIDEN_SECRET` and, with
   `providers: [Oriden]`, `AUTH_ORIDEN_ISSUER`.

## Options

```ts
Oriden({
  clientId: '...',            // default: AUTH_ORIDEN_ID
  clientSecret: '...',        // default: AUTH_ORIDEN_SECRET
  scopes: ['openid', 'profile', 'email', 'wallet'], // default: openid profile email
  publicClient: true,         // an app made as "public" (no secret): PKCE only
  userClaims: false,          // keep only id, name, email, image on the user (see "Database adapters")
  issuer: 'https://...',      // default: https://oriden.xyz/
})
```

| Scope | Claims | |
|---|---|---|
| `openid` | `sub`, `amr` | always asked for |
| `profile` | `name`, `picture` | |
| `email` | `email`, `email_verified` | only a verified address, else `null` |
| `wallet` | `wallet` `{ chainId, address, kind }` | the public smart-account address; it can not move funds |
| `gully_name` | `gully_name` | |
| `reputation` | `reputation` | |
| `offline_access` | a refresh token | |

An app may ask only for scopes switched on for it in the console.

## The user and the Oriden claims

`profile()` gives Auth.js `{ id, name, email, image }` (from `sub`, `name`, `email`, `picture`) and `oriden`:

```ts
user.oriden // { sub, amr: ['passkey'], emailVerified: true, wallet: { chainId, address, kind } | null, name, reputation }
```

To have them in the session (JWT sessions):

```ts
import type { OridenClaims } from '@oriden/authjs'

NextAuth({
  providers: [Oriden],
  callbacks: {
    jwt({ token, user }) {
      if (user && 'oriden' in user) token.oriden = user.oriden as OridenClaims
      return token
    },
    session({ session, token }) {
      return { ...session, oriden: token.oriden as OridenClaims | undefined }
    },
  },
})
```

## Database adapters

With an adapter, Auth.js stores what `profile()` returns. If your user table has no `oriden` column, pass
`userClaims: false` and read the claims from `profile` in the `jwt` callback instead
(`oridenClaims(profile)` picks them out).

## CommonJS

`const Oriden = require('@oriden/authjs').default` (also exported as `Oriden`).

MIT.

</details>
