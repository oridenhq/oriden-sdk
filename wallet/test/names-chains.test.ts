// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WALLET_NAMES, WALLET_SDK_CHAINS } from '../src/core/assets.generated'

const HERE = dirname(fileURLToPath(import.meta.url))

// capture the config the package hands to the shared provider core
const seen: { cfg: any }[] = []
vi.mock('../src/core/gully-wallet.generated.js', async (orig) => {
  const real: any = await orig()
  return { gullyWalletFactory: (root: unknown, cfg: unknown) => (seen.push({ cfg }), real.gullyWalletFactory(root, cfg)) }
})
const { createGullyWallet } = await import('../src/index')

beforeEach(() => {
  seen.length = 0
  delete (window as any).GullyWallet
  delete (window as any).gully
})

describe('what the package hands to the provider core', () => {
  it('the generated chain rows unchanged, and the registry names', () => {
    createGullyWallet({ appName: 'T' }).getProvider()
    expect(seen).toHaveLength(1)
    expect(seen[0]!.cfg.chains).toEqual(WALLET_SDK_CHAINS)
    expect(seen[0]!.cfg.productName).toBe(WALLET_NAMES.productName)
    expect(seen[0]!.cfg.walletName).toBe(WALLET_NAMES.walletName)
  })

  // the hosted core reads the names from its config from SDK 1.6.0 on; 1.5.0 still types its own, so this runs once
  // `npm run sync` has pulled a core that reads them
  const core = readFileSync(join(HERE, '../src/core/gully-wallet.generated.js'), 'utf8')
  it.runIf(/CFG\.walletName/.test(core))('EIP-6963 announces the registry wallet name', () => {
    const names: string[] = []
    window.addEventListener('eip6963:announceProvider', (e: any) => names.push(e.detail.info.name))
    createGullyWallet({ appName: 'T' }).getProvider()
    expect(names.at(-1)).toBe(WALLET_NAMES.walletName)
  })
})

describe('no retired name in the package source', () => {
  const root = join(HERE, '../src')
  const files = (d: string): string[] =>
    readdirSync(d).flatMap((n) => {
      const p = join(d, n)
      if (statSync(p).isDirectory()) return n === 'core' ? [] : files(p)
      return /\.(ts|tsx)$/.test(n) ? [p] : []
    })
  it('no string a person reads says "Gully"', () => {
    const hits: string[] = []
    for (const f of files(root)) {
      const src = readFileSync(f, 'utf8')
      // string and template literals only: code names (createGullyWallet, GullyProvider, window.gully) stay for apps
      for (const m of src.matchAll(/(['"`])(?:(?!\1)[^\\\n]|\\.)*\1/g)) if (/\bGully\b/.test(m[0])) hits.push(`${f}: ${m[0]}`)
    }
    expect(hits).toEqual([])
  })
})
