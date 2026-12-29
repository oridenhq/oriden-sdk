/** The README, hosted-pins.json and HOSTED name the same hosted versions and hashes. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HOSTED } from '../src/index.js'

describe('README pins', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const pins = JSON.parse(readFileSync(new URL('../hosted-pins.json', import.meta.url), 'utf8')) as Record<string, { version: string; url: string; integrity: string }>
  it('README and HOSTED name the same versions and SRI as hosted-pins.json', () => {
    for (const p of Object.values(pins)) {
      expect(readme).toContain(p.url)
      expect(readme).toContain(p.integrity)
    }
    expect(pins.sdk!.version).toBe(HOSTED.sdk.version)
    expect(pins.walletSdk!.version).toBe(HOSTED.walletSdk.version)
    // production first: no test network before the "Test networks" section
    expect(readme.split('## Test networks')[0]).not.toMatch(/485590|testnet/i)
  })
  it.skipIf(!process.env.LIVE_PINS)('hosted-pins.json equals the live manifests (LIVE_PINS=1)', async () => {
    const sdk = (await (await fetch('https://oriden.xyz/sdk/manifest.json')).json()) as { versions: Record<string, { integrity: string }> }
    expect(sdk.versions[pins.sdk!.version]!.integrity).toBe(pins.sdk!.integrity)
    const w = (await (await fetch('https://oriden.xyz/wallet-sdk/manifest.json')).json()) as { versions: Record<string, { js: { integrity: string } }> }
    expect(w.versions[pins.walletSdk!.version]!.js.integrity).toBe(pins.walletSdk!.integrity)
  })
})
