# Changelog

## 0.5.0 - 2026-12-21

- The main entry is mainnet only: no test network id is in `@oriden/wallet` (or `/chains`, `/react`, `/wagmi`,
  `/rainbowkit`), so apps with a no-test-network release check can ship it. The build fails if one appears.
- Test networks are opt-in: `import { solanaTestnets } from '@oriden/wallet/testnets'`, then
  `createOridenWallet({ appName, testnets: solanaTestnets })` adds Solana devnet.
- The wallet's name in every message is Oriden Wallet.
- The provider inside is the hosted Wallet SDK 1.6.0 (https://oriden.xyz/wallet-sdk/v1.6.0.js), the same as in 0.4.1. The npm number counts
  this package, not the hosted file.

## 0.4.2 - 2026-12-20

- The wallet window opens on `https://oriden.xyz` by default (the same service; passkeys do not change). Pass
  `issuer` to choose another origin.

## 0.4.1 - 2026-12-20

- Shipped text uses the current names and domains. The chain list uses Railhaus (`rpc.railhaus.xyz`, the same service).
  The chain types are now `OridenChain` and `OridenChainInfo` (types only; no runtime change).

## 0.4.0 - 2026-12-20

- New primary names: `createOridenWallet`, `OridenWalletError`, `OridenErrorCode` and the `OridenWallet`,
  `OridenWalletOptions`, `OridenWalletState` types. The Gully names stay as aliases. `@gullylabs/wallet` 0.4.0 re-exports
  this package exactly.

## 0.3.0 - 2026-12-19

- The package is now `@oriden/wallet` (the product is now Oriden). `@gullylabs/wallet` 0.3.0 is a thin alias that
  re-exports every entry point of this package.
- Provider core = the hosted Wallet SDK 1.6.0 (the pinned hosted file stays v1.5.0 until the server release).
- `ConnectButton` draws the official Oriden mark with the hosted sign-in button's mark colours.
- `embeddedChains` is the hosted Wallet SDK list, the same list the hosted
  `wallet.js` uses: Base 8453, BNB Chain 56, Robinhood Chain 4663, Kinetiq Elysium 99901,
  Ethereum 1 (Soon for apps: connect only). The provider starts on Base when no chain is picked; switching to the retired
  485590 fails with 4902.
- Breaking: `gullyChainTestnet` (485590, deleted 2026-12-17) is removed from the exports, `gullyChains` and `embeddedChains`.
- Names people read come from the registry (`WALLET_NAMES`, generated): "Connect Oriden Wallet", the EIP-6963 name, the
  wagmi and RainbowKit name "Oriden Wallet", and the error messages (the 1.6.0 core reads them from its config). Code names (`createGullyWallet`, `isGullyWallet`, rdns, `window.gully`, `window.GullyWallet`) are unchanged.

## 0.2.0 - 2026-12-06

- Provider core = the hosted Wallet SDK 1.2.0 .
- `ethereum` chain definition (read-only; Railhaus (formerly Gully RPC) keyless does not serve chain 1, so the public endpoints are listed).
- `gullyChains` lists the production chains first, the test network last.

## 0.1.0

First release: typed provider, chain definitions, stable error codes, React components, wagmi connector, RainbowKit entry.
