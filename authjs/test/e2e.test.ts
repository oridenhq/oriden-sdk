/**
 * End to end through Auth.js itself: @auth/core's Auth() handler runs the whole sign-in (CSRF, redirect to Oriden with
 * PKCE + state + nonce) and callback (discovery, code exchange, id_token checks, session) against a mock Oriden issuer.
 * The mock answers at the real issuer URL (https://oriden.xyz/) through Auth.js' own `customFetch` hook, so no network
 * is used and the provider's default issuer is what gets tested. The mock checks what Hydra checks: client
 * authentication, redirect_uri, and the PKCE verifier against the S256 challenge.
 */
import { createHash, randomUUID } from 'node:crypto'
import { Auth, customFetch, type AuthConfig } from '@auth/core'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { beforeAll, describe, expect, it } from 'vitest'
import Oriden, { ORIDEN_ISSUER, type OridenOptions } from '../src/index'

const APP = 'http://localhost:3000'
const CLIENT_ID = 'oriden-test-app'
const CLIENT_SECRET = 'test-secret-not-real'
const SUB = '3f6c1d2e-0000-4000-8000-000000000001'
const WALLET = { chainId: 8453, address: '0x1234567890abcdef1234567890abcdef12345678', kind: 'kernel-v3.3' }

type Pending = { challenge: string; nonce: string; redirectUri: string; scope: string; clientId: string }
let keys: Awaited<ReturnType<typeof generateKeyPair>>
let jwk: Record<string, unknown>
const codes = new Map<string, Pending>()
const tokenRequests: { auth: string | null; body: URLSearchParams }[] = []
let tamperNonce = false

beforeAll(async () => {
  keys = await generateKeyPair('RS256', { extractable: true })
  jwk = { ...(await exportJWK(keys.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const s256 = (v: string) => createHash('sha256').update(v).digest('base64url')

/** The mock Oriden issuer (what Hydra serves at https://oriden.xyz/). */
async function oriden(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const req = input instanceof Request ? input : new Request(input, init)
  const url = new URL(req.url)
  if (url.origin + '/' !== ORIDEN_ISSUER) return new Response('wrong host ' + url.origin, { status: 599 })
  if (url.pathname === '/.well-known/openid-configuration')
    return json({
      issuer: ORIDEN_ISSUER,
      authorization_endpoint: `${ORIDEN_ISSUER}oauth2/auth`,
      token_endpoint: `${ORIDEN_ISSUER}oauth2/token`,
      userinfo_endpoint: `${ORIDEN_ISSUER}userinfo`,
      jwks_uri: `${ORIDEN_ISSUER}.well-known/jwks.json`,
      response_types_supported: ['code'],
      subject_types_supported: ['public'],
      id_token_signing_alg_values_supported: ['RS256'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post', 'none'],
      scopes_supported: ['openid', 'profile', 'email', 'wallet', 'gully_name', 'reputation', 'offline_access'],
      claims_supported: ['sub', 'amr', 'name', 'picture', 'email', 'email_verified', 'wallet', 'gully_name', 'reputation'],
    })
  if (url.pathname === '/.well-known/jwks.json') return json({ keys: [jwk] })
  if (url.pathname === '/oauth2/token' && req.method === 'POST') {
    const body = new URLSearchParams(await req.text())
    const auth = req.headers.get('authorization')
    tokenRequests.push({ auth, body })
    const p = codes.get(body.get('code') ?? '')
    if (!p) return json({ error: 'invalid_grant' }, 400)
    codes.delete(body.get('code')!)
    const basic = auth?.startsWith('Basic ') ? Buffer.from(auth.slice(6), 'base64').toString() : null
    const clientId = basic ? decodeURIComponent(basic.split(':')[0]!) : body.get('client_id')
    if (clientId !== p.clientId) return json({ error: 'invalid_client' }, 401)
    if (basic && decodeURIComponent(basic.split(':')[1]!) !== CLIENT_SECRET) return json({ error: 'invalid_client' }, 401)
    if (!basic && clientId === CLIENT_ID) return json({ error: 'invalid_client', error_description: 'confidential client needs its secret' }, 401)
    if (body.get('redirect_uri') !== p.redirectUri) return json({ error: 'invalid_grant', error_description: 'redirect_uri' }, 400)
    if (s256(body.get('code_verifier') ?? '') !== p.challenge) return json({ error: 'invalid_grant', error_description: 'pkce' }, 400)
    const scopes = p.scope.split(' ')
    const claims: Record<string, unknown> = { amr: ['passkey'] }
    if (scopes.includes('profile')) Object.assign(claims, { name: 'Maya Beats', picture: 'https://oriden.xyz/v1/avatars/maya.webp' })
    if (scopes.includes('email')) Object.assign(claims, { email: 'maya@example.com', email_verified: true })
    if (scopes.includes('wallet')) claims.wallet = WALLET
    const idToken = await new SignJWT({ ...claims, nonce: tamperNonce ? 'not-the-nonce' : p.nonce })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer(ORIDEN_ISSUER)
      .setSubject(SUB)
      .setAudience(p.clientId)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(keys.privateKey)
    return json({ access_token: 'ory_at_test', token_type: 'bearer', expires_in: 3600, scope: p.scope, id_token: idToken })
  }
  return new Response('not found', { status: 404 })
}

/** The browser: keeps cookies and calls Auth() like a framework route handler would. */
function browser(config: AuthConfig) {
  const jar = new Map<string, string>()
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
  const take = (res: Response) => {
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';')
      const i = pair!.indexOf('=')
      const v = pair!.slice(i + 1)
      if (v) jar.set(pair!.slice(0, i), v)
      else jar.delete(pair!.slice(0, i))
    }
    return res
  }
  return {
    jar,
    get: async (path: string) => take(await Auth(new Request(path.startsWith('http') ? path : APP + path, { headers: { cookie: cookie() } }), config)),
    post: async (path: string, form: Record<string, string>) =>
      take(await Auth(new Request(APP + path, { method: 'POST', body: new URLSearchParams(form), headers: { cookie: cookie(), 'content-type': 'application/x-www-form-urlencoded' } }), config)),
  }
}

function config(o: OridenOptions = {}): AuthConfig {
  return {
    basePath: '/auth',
    secret: 'a-32-character-test-secret-value!!',
    trustHost: true,
    providers: [Oriden({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET, [customFetch]: oriden, ...o } as OridenOptions)],
    callbacks: {
      jwt({ token, user }) {
        if (user && 'oriden' in user) token.oriden = (user as { oriden: unknown }).oriden
        return token
      },
      session({ session, token }) {
        return { ...session, oriden: token.oriden }
      },
    },
  }
}

/** Sign-in up to Oriden's authorize URL; then Oriden "approves" and the browser follows the redirect back. */
async function signIn(b: ReturnType<typeof browser>, clientId = CLIENT_ID) {
  const { csrfToken } = (await (await b.get('/auth/csrf')).json()) as { csrfToken: string }
  const start = await b.post('/auth/signin/oriden', { csrfToken, callbackUrl: `${APP}/dashboard` })
  expect(start.status).toBe(302)
  const auth = new URL(start.headers.get('location')!)
  const q = auth.searchParams
  codes.set('code-1', { challenge: q.get('code_challenge')!, nonce: q.get('nonce')!, redirectUri: q.get('redirect_uri')!, scope: q.get('scope')!, clientId })
  const back = new URL(q.get('redirect_uri')!)
  back.search = new URLSearchParams({ code: 'code-1', state: q.get('state')!, iss: ORIDEN_ISSUER, scope: q.get('scope')! }).toString()
  return { auth, done: await b.get(back.toString()) }
}

describe('Auth.js sign-in with Oriden, end to end', () => {
  it('confidential client: PKCE + state + nonce, code exchange, verified id_token, session with Oriden claims', async () => {
    tokenRequests.length = 0
    const b = browser(config({ scopes: ['openid', 'profile', 'email', 'wallet'] }))
    const { auth, done } = await signIn(b)
    expect(auth.origin + auth.pathname).toBe('https://oriden.xyz/oauth2/auth')
    expect(auth.searchParams.get('client_id')).toBe(CLIENT_ID)
    expect(auth.searchParams.get('response_type')).toBe('code')
    expect(auth.searchParams.get('scope')).toBe('openid profile email wallet')
    expect(auth.searchParams.get('code_challenge_method')).toBe('S256')
    expect(auth.searchParams.get('state')).toBeTruthy()
    expect(auth.searchParams.get('nonce')).toBeTruthy()
    expect(auth.searchParams.get('redirect_uri')).toBe(`${APP}/auth/callback/oriden`)

    expect(done.status).toBe(302)
    expect(done.headers.get('location')).toBe(`${APP}/dashboard`)
    expect(tokenRequests).toHaveLength(1)
    expect(tokenRequests[0]!.auth).toMatch(/^Basic /)

    const session = (await (await b.get('/auth/session')).json()) as any
    expect(session.user).toEqual({ name: 'Maya Beats', email: 'maya@example.com', image: 'https://oriden.xyz/v1/avatars/maya.webp' })
    expect(session.oriden).toEqual({ sub: SUB, amr: ['passkey'], emailVerified: true, wallet: WALLET, name: null, reputation: null })
  })

  it('public client: no secret is sent, PKCE alone protects the code', async () => {
    tokenRequests.length = 0
    const b = browser(config({ clientId: 'oriden-public-app', clientSecret: undefined, publicClient: true }))
    const { auth, done } = await signIn(b, 'oriden-public-app')
    expect(auth.searchParams.get('scope')).toBe('openid profile email')
    expect(done.headers.get('location')).toBe(`${APP}/dashboard`)
    expect(tokenRequests[0]!.auth).toBeNull()
    expect(tokenRequests[0]!.body.get('client_id')).toBe('oriden-public-app')
    expect(tokenRequests[0]!.body.get('client_secret')).toBeNull()
    const session = (await (await b.get('/auth/session')).json()) as any
    expect(session.user.email).toBe('maya@example.com')
  })

  it('an id_token with the wrong nonce is refused: no session', async () => {
    tamperNonce = true
    try {
      const b = browser(config())
      const { done } = await signIn(b)
      expect(done.status).toBe(302)
      expect(done.headers.get('location')).toContain('/auth/error')
      expect(await (await b.get('/auth/session')).json()).toBeNull()
    } finally {
      tamperNonce = false
    }
  })

  it('a callback whose state does not match the sign-in is refused', async () => {
    const b = browser(config())
    const { csrfToken } = (await (await b.get('/auth/csrf')).json()) as { csrfToken: string }
    const start = await b.post('/auth/signin/oriden', { csrfToken, callbackUrl: `${APP}/dashboard` })
    const q = new URL(start.headers.get('location')!).searchParams
    codes.set('code-2', { challenge: q.get('code_challenge')!, nonce: q.get('nonce')!, redirectUri: q.get('redirect_uri')!, scope: q.get('scope')!, clientId: CLIENT_ID })
    const done = await b.get(`${APP}/auth/callback/oriden?code=code-2&state=${randomUUID()}&iss=${encodeURIComponent(ORIDEN_ISSUER)}`)
    expect(done.headers.get('location')).toContain('/auth/error')
    expect(await (await b.get('/auth/session')).json()).toBeNull()
  })
})
