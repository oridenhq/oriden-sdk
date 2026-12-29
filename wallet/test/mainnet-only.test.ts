/**
 * The main entry is mainnet only; test networks are the opt-in entry
 * @oriden/wallet/testnets.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { offenders, TESTNET_IDS } from '../scripts/mainnet-only.mjs'
import { solanaTestnets } from '../src/testnets'

const HERE = dirname(fileURLToPath(import.meta.url))
const read = (p: string) => readFileSync(join(HERE, '..', p), 'utf8')
// every source the main entries ('.', './chains', './react', './wagmi', './rainbowkit') are built from
const MAIN = ['src/index.ts', 'src/client.ts', 'src/chains.ts', 'src/errors.ts', 'src/wagmi.ts', 'src/rainbowkit.ts', 'src/react/index.tsx', 'src/core/gully-wallet.generated.js', 'src/core/assets.generated.ts']

describe('@oriden/wallet main entry is mainnet only', () => {
  it('no main-entry source names a test network', () => {
    for (const f of MAIN) expect(TESTNET_IDS.test(read(f)), f).toBe(false)
  })

  it('test networks come only from the opt-in entry', () => {
    expect(solanaTestnets).toEqual(['solana:devnet'])
    const pkg = JSON.parse(read('package.json'))
    expect(pkg.exports['./testnets'].import.default).toBe('./dist/testnets.js')
    expect(read('tsup.config.ts')).toContain("testnets: 'src/testnets.ts'")
    expect(pkg.scripts.build).toContain('scripts/mainnet-only.mjs')
  })

  it.runIf(existsSync(join(HERE, '../dist/index.js')))('the built files pass the release check', () => {
    expect(offenders(join(HERE, '../dist'))).toEqual([])
  })
})
