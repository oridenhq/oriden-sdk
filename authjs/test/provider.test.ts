import type { Provider } from '@auth/core/providers'
import { describe, expect, expectTypeOf, it } from 'vitest'
import Oriden, { ORIDEN_DEFAULT_SCOPES, ORIDEN_ISSUER, ORIDEN_MARK_SVG, oridenClaims, type OridenProfile } from '../src/index'

const profile: OridenProfile = {
  sub: '3f6c1d2e-0000-4000-8000-000000000001',
  amr: ['passkey'],
  name: 'Maya Beats',
  picture: 'https://oriden.xyz/v1/avatars/abc.webp',
  email: 'maya@example.com',
  email_verified: true,
  wallet: { chainId: 8453, address: '0x1234567890abcdef1234567890abcdef12345678', kind: 'kernel-v3.3' },
}

describe('Oriden provider shape', () => {
  it('is an OIDC provider with the Oriden issuer and every check on', () => {
    const p = Oriden({ clientId: 'app', clientSecret: 's' })
    expect(p.id).toBe('oriden')
    expect(p.name).toBe('Oriden')
    expect(p.type).toBe('oidc')
    expect(p.issuer).toBe('https://oriden.xyz/')
    expect(ORIDEN_ISSUER).toBe('https://oriden.xyz/')
    expect(p.checks).toEqual(['pkce', 'state', 'nonce'])
    expect(p.authorization).toEqual({ params: { scope: 'openid profile email' } })
    expect(p.options).toEqual({ clientId: 'app', clientSecret: 's' })
    expect(p.client).toBeUndefined()
    expect([...ORIDEN_DEFAULT_SCOPES]).toEqual(['openid', 'profile', 'email'])
  })
  it('works with no options (Auth.js then reads AUTH_ORIDEN_ID / _SECRET / _ISSUER)', () => {
    const p = Oriden()
    expect(p.options).toEqual({})
    expect(p.issuer).toBe(ORIDEN_ISSUER)
  })
  it('passes an issuer override through options (Auth.js merges options over the defaults)', () => {
    const p = Oriden({ issuer: 'http://localhost:4444/' })
    expect(p.options?.issuer).toBe('http://localhost:4444/')
  })
  it('scopes: given ones are used and openid is always first', () => {
    expect(Oriden({ scopes: ['openid', 'profile', 'wallet', 'offline_access'] }).authorization).toEqual({ params: { scope: 'openid profile wallet offline_access' } })
    expect(Oriden({ scopes: ['email'] }).authorization).toEqual({ params: { scope: 'openid email' } })
  })
  it('a public client sends no secret (PKCE only)', () => {
    expect(Oriden({ clientId: 'pub', publicClient: true }).client).toEqual({ token_endpoint_auth_method: 'none' })
  })
  it('the sign-in button uses the official small Oriden mark, unchanged', () => {
    const p = Oriden()
    expect(p.style?.logo).toBe(`data:image/svg+xml,${encodeURIComponent(ORIDEN_MARK_SVG)}`)
  })
})

describe('profile mapping', () => {
  it('maps the id_token claims to the Auth.js user plus the Oriden claims', async () => {
    const user = await Oriden().profile!(profile, {} as any)
    expect(user).toEqual({
      id: profile.sub,
      name: 'Maya Beats',
      email: 'maya@example.com',
      image: 'https://oriden.xyz/v1/avatars/abc.webp',
      oriden: { sub: profile.sub, amr: ['passkey'], emailVerified: true, wallet: profile.wallet, name: null, reputation: null },
    })
  })
  it('claims missing from the granted scopes become null, never invented', async () => {
    const user = await Oriden().profile!({ sub: 'u1' }, {} as any)
    expect(user).toEqual({ id: 'u1', name: null, email: null, image: null, oriden: { sub: 'u1', amr: [], emailVerified: false, wallet: null, name: null, reputation: null } })
  })
  it('userClaims: false keeps only the four standard fields (for database adapters)', async () => {
    expect(await Oriden({ userClaims: false }).profile!(profile, {} as any)).toEqual({ id: profile.sub, name: 'Maya Beats', email: 'maya@example.com', image: profile.picture })
  })
  it('oridenClaims reads the .gully name and reputation', () => {
    const c = oridenClaims({ sub: 'u', gully_name: 'maya.gully', reputation: { available: true, verified: true, xp: 100 } })
    expect(c.name).toBe('maya.gully')
    expect(c.reputation).toEqual({ available: true, verified: true, xp: 100 })
  })
})

describe('types', () => {
  it('is assignable to the Auth.js Provider type', () => {
    expectTypeOf(Oriden()).toMatchTypeOf<Provider>()
    const providers: Provider[] = [Oriden, Oriden({ clientId: 'x' })]
    expect(providers).toHaveLength(2)
  })
  it('a custom profile type flows through', () => {
    interface Mine extends OridenProfile { tenant: string }
    const p = Oriden<Mine>({ clientId: 'x' })
    expectTypeOf(p.profile).parameter(0).toEqualTypeOf<Mine>()
  })
})
