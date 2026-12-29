/**
 * Chain definitions for the Oriden wallet, in the shape viem and wagmi expect (no viem import needed).
 * RPC order: Railhaus keyless first (rpc.railhaus.xyz, 25 req/s per visitor IP, cached), the chain's public endpoint second.
 *
 * Which chains the embedded provider (popup approvals from your app) offers is not typed here: it is the chain list the
 * hosted wallet.js embeds, copied into core/assets.generated.ts. `gully.embeddedProvider` on each
 * chain says whether it is on that list. The retired testnet 485590 is on no list.
 */
import { WALLET_NAMES, WALLET_SDK_CHAINS } from './core/assets.generated'

export interface OridenChainInfo {
  /** the embedded provider offers this chain to your app (the hosted wallet.js list) */
  embeddedProvider: boolean
  /** the Oriden wallet app can send and receive here */
  walletApp: boolean
  gas: 'sponsored' | 'user-pays'
  /** one line on what differs on this chain */
  note: string
}

export interface OridenChain {
  id: number
  name: string
  nativeCurrency: { name: string; symbol: string; decimals: 18 }
  rpcUrls: { default: { http: readonly [string, ...string[]] } }
  blockExplorers: { default: { name: string; url: string } }
  contracts?: { multicall3: { address: `0x${string}` } }
  testnet: boolean
  gully: OridenChainInfo
}

export const gullyRpcUrl = (chainId: number) => `https://rpc.railhaus.xyz/gullychain/evm/${chainId}`
const MULTICALL3 = { multicall3: { address: '0xcA11bde05977b3631167028862bE2a173976CA11' as const } }

const EMBEDDED_IDS: readonly number[] = WALLET_SDK_CHAINS.map((c) => c.id)
const onList = (id: number) => EMBEDDED_IDS.includes(id)
const W = WALLET_NAMES.walletName
const appNote = (coin: string) =>
  `Your app can connect and read here; the ${W} window signs only what it can check on this chain (such as a verified checkout payment). The account pays ${coin}.`

export const base = {
  id: 8453,
  name: 'Base',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.railhaus.xyz/gullychain/evm/8453', 'https://mainnet.base.org'] } },
  blockExplorers: { default: { name: 'BaseScan', url: 'https://basescan.org' } },
  contracts: MULTICALL3,
  testnet: false,
  gully: { embeddedProvider: onList(8453), walletApp: true, gas: 'user-pays', note: appNote('ETH') },
} as const satisfies OridenChain

export const bnb = {
  id: 56,
  name: 'BNB Chain',
  nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.railhaus.xyz/gullychain/evm/56', 'https://bsc-rpc.publicnode.com'] } },
  blockExplorers: { default: { name: 'BscScan', url: 'https://bscscan.com' } },
  contracts: MULTICALL3,
  testnet: false,
  gully: { embeddedProvider: onList(56), walletApp: true, gas: 'user-pays', note: appNote('BNB') },
} as const satisfies OridenChain

export const robinhood = {
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.railhaus.xyz/gullychain/evm/4663', 'https://rpc.mainnet.chain.robinhood.com'] } },
  blockExplorers: { default: { name: 'Robinhood Explorer', url: 'https://robinhoodchain.blockscout.com' } },
  testnet: false,
  gully: { embeddedProvider: onList(4663), walletApp: true, gas: 'user-pays', note: appNote('ETH') },
} as const satisfies OridenChain

export const elysium = {
  id: 99901,
  name: 'Kinetiq Elysium',
  nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.railhaus.xyz/gullychain/evm/99901', 'https://rpc.elysium.kinetiq.xyz'] } },
  blockExplorers: { default: { name: 'Kinetiq Explorer', url: 'https://elysium.kinetiq.xyz/explorer' } },
  testnet: false,
  gully: { embeddedProvider: onList(99901), walletApp: true, gas: 'user-pays', note: `${appNote('HYPE')} In the ${W} app only the root passkey signs here.` },
} as const satisfies OridenChain

export const ethereum = {
  id: 1,
  name: 'Ethereum',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  // Railhaus's keyless project does not serve Ethereum yet: the public endpoints only
  rpcUrls: { default: { http: ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'] } },
  blockExplorers: { default: { name: 'Etherscan', url: 'https://etherscan.io' } },
  contracts: MULTICALL3,
  testnet: false,
  gully: {
    embeddedProvider: onList(1),
    walletApp: true,
    gas: 'user-pays',
    // Soon for apps (hosted SDK 1.6.0): an app can connect (address only); signing answers 4902 until payments open here
    note: onList(1)
      ? `Soon for apps: your app can connect here (address only); signing is not open yet. The account pays ETH, and Ethereum fees are higher.`
      : `Soon for apps: read-only from your app today. Sending happens in the ${W} app; the account pays ETH, and Ethereum fees are higher.`,
  },
} as const satisfies OridenChain

/** every chain this package defines, production chains only (Anubis 6714 is left out: the account contracts are not deployed there) */
export const gullyChains = [base, bnb, robinhood, elysium, ethereum] as const
/** the chains the embedded provider offers, in the hosted wallet.js order; the first (Base) is where it starts with no chain picked */
export const embeddedChains: readonly OridenChain[] = EMBEDDED_IDS.map((id) => {
  const c = gullyChains.find((x) => x.id === id)
  if (!c) throw new Error(`chain ${id} is on the hosted wallet.js list but has no definition in @oriden/wallet chains.ts`)
  return c
})
export const isEmbeddedChain = (chainId: number) => onList(chainId)
