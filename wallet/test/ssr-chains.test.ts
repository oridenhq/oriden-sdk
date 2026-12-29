import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WALLET_SDK_CHAINS } from '../src/core/assets.generated'
import * as pkg from '../src/index'
import { createGullyWallet, embeddedChains, gullyChains } from '../src/index'
import { ConnectButton, GullyProvider } from '../src/react/index'

describe('SSR', () => {
  it('imports and renders with no window', () => {
    expect(typeof window).toBe('undefined')
    const html = renderToString(createElement(GullyProvider, { appName: 'T', children: createElement(ConnectButton) }))
    expect(html).toContain('Connect Oriden Wallet')
    expect(html).not.toMatch(/Gully/)
  })
  it('state is signed out and browser calls fail with NO_BROWSER', async () => {
    const w = createGullyWallet({ appName: 'T' })
    expect(w.getState().connected).toBe(false)
    expect(() => w.getProvider()).toThrowError(/browser/)
    await expect(w.connect()).rejects.toMatchObject({ gullyCode: 'NO_BROWSER' })
  })
})

describe('chain list', () => {
  it('the retired chain 485590 is not claimed anywhere: live chains only, Base first', () => {
    expect(embeddedChains[0]?.id).toBe(8453)
    expect(embeddedChains.some((c) => (c.id as number) === 485590)).toBe(false)
    expect(gullyChains.some((c) => (c.id as number) === 485590)).toBe(false)
    expect(WALLET_SDK_CHAINS.some((c) => (c.id as number) === 485590)).toBe(false)
    expect('gullyChainTestnet' in pkg).toBe(false)
  })
})
