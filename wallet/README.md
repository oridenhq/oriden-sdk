<!-- org-header: generated; do not edit by hand -->
<a href="https://oriden.xyz/"><img src="https://raw.githubusercontent.com/oridenhq/.github/main/profile/assets/banner-dark.png" alt="Oriden. One passkey for every app." width="100%"></a>

<p align="center"><b>The Oriden wallet for web apps. People approve with a passkey; your app never sees a key.</b></p>
<p align="center"><a href="https://oriden.xyz/">Website</a> · <a href="https://docs.oriden.xyz/">Docs</a> · <a href="https://status.gullylabs.xyz/">Status</a> · <a href="https://t.me/oridenhq">Telegram</a> · <a href="https://github.com/oridenhq">GitHub</a></p>
<p align="center"><code>@oriden/wallet</code> · <code>MIT</code></p>
<!-- /org-header -->
<!-- npm-readme: generated; do not edit by hand -->

## Install

```sh
npm i @oriden/wallet
```

## Quickstart

```ts
import { createOridenWallet } from '@oriden/wallet'

const wallet = createOridenWallet({ appName: 'My app' })
button.onclick = async () => console.log(await wallet.connect())
```

## What you can do

- An EIP-1193 provider with EIP-6963 discovery
- One address on Base, BNB Chain, Robinhood Chain and Kinetiq Elysium
- React, wagmi and RainbowKit entries: `/react`, `/wagmi`, `/rainbowkit`
- Safe to import during server rendering

### Coming soon

- Signing on Ethereum (connecting works today)

Docs: [docs.oriden.xyz/wallet-sdk](https://docs.oriden.xyz/wallet-sdk)

Old names still work: `createGullyWallet`, `GullyWalletError`.

<!-- /npm-readme -->

<details>
<summary>Full reference</summary>

| Entry | What it has |
|---|---|
| `@oriden/wallet` | `createOridenWallet`, chains, typed errors |
| `@oriden/wallet/chains` | chain definitions only (viem and wagmi shape) |
| `@oriden/wallet/react` | `GullyProvider`, `ConnectButton` (`theme="auto"`, `"dark"` or `"light"`), `useGullyWallet`, `useSendCalls` |
| `@oriden/wallet/wagmi` | `gullyWallet()` connector (wagmi 2 and 3) |
| `@oriden/wallet/rainbowkit` | `gullyRainbowWallet()` entry (RainbowKit 2.2) |

```tsx
import { GullyProvider, ConnectButton } from '@oriden/wallet/react'

<GullyProvider appName="My app"><ConnectButton /></GullyProvider>
```

**Chains.** `embeddedChains`: Base (8453), BNB Chain (56), Robinhood Chain (4663), Kinetiq Elysium (99901) and Ethereum (1). With no chain picked the provider starts on Base. Ethereum is **Soon** for apps: connect works (address only), signing is not open yet. Other chains fail with 4902 (`UNSUPPORTED_CHAIN`).

**No build step.** The same provider is served at `https://oriden.xyz/wallet-sdk/v1.6.0.js` (SRI `sha384-qIIDRDvZnrcPwwKmSNizaX3UrJT377lcIOpsxcN9Ens8yslrNXAWw63xrlLJDUmz`). Every version: [manifest](https://oriden.xyz/wallet-sdk/manifest.json).

Guide, recipes, error codes and a playground: [docs.oriden.xyz/wallet-sdk](https://docs.oriden.xyz/wallet-sdk). MIT.

</details>
