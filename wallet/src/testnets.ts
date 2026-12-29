/**
 * Test networks, opt-in. The main entry of @oriden/wallet is mainnet only, so an app with a
 * no-test-network release gate can ship it. Apps that want Solana devnet import this entry:
 *   import { createOridenWallet } from '@oriden/wallet'
 *   import { solanaTestnets } from '@oriden/wallet/testnets'
 *   createOridenWallet({ appName: 'My app', testnets: solanaTestnets })
 * Test networks are labelled as such in the wallet; no real money moves on them.
 */
export const solanaTestnets: readonly string[] = Object.freeze(['solana:devnet'])
