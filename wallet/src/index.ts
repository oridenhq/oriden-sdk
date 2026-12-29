export { createGullyWallet } from './client'
export type { Address, Eip1193Provider, GullyCall, GullyCallsStatus, GullyIntent, GullyWallet, GullyWalletOptions, GullyWalletState, Hex } from './client'
export { GullyErrorCode, GullyWalletError, isUserRejection, toGullyWalletError } from './errors'
export { base, bnb, elysium, embeddedChains, ethereum, gullyChains, gullyRpcUrl, isEmbeddedChain, robinhood } from './chains'
export type { OridenChain, OridenChainInfo } from './chains'

// The current names (npm rename): the same functions and types under Oriden's name. The Gully names
// above stay as silent aliases so no app breaks.
export { createGullyWallet as createOridenWallet } from './client'
export type { GullyWallet as OridenWallet, GullyWalletOptions as OridenWalletOptions, GullyWalletState as OridenWalletState } from './client'
export { GullyErrorCode as OridenErrorCode, GullyWalletError as OridenWalletError } from './errors'
