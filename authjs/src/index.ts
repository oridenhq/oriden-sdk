/**
 * Oriden sign-in for Auth.js (NextAuth.js v5 and every @auth/* framework package).
 *
 * Oriden is a standard OpenID Connect provider. From 0.1.2 its issuer is https://oriden.xyz/ (ORIDEN_ISSUER below). The
 * passkey domain did not move, so existing passkeys keep working. An app that must keep the earlier issuer passes
 * `issuer: ORIDEN_LEGACY_ISSUER` (or sets AUTH_ORIDEN_ISSUER).
 *
 *   import Oriden from '@oriden/authjs'
 *   export const { handlers, auth, signIn, signOut } = NextAuth({ providers: [Oriden] })
 *
 * With no options Auth.js reads AUTH_ORIDEN_ID, AUTH_ORIDEN_SECRET and AUTH_ORIDEN_ISSUER from the environment.
 * Scopes and claims: https://docs.oriden.xyz (docs/claims.md in the Oriden repo).
 */
import type { OIDCConfig, OIDCUserConfig } from '@auth/core/providers'

/** The Oriden OpenID Connect issuer, exactly as discovery returns it (trailing slash included). */
export const ORIDEN_ISSUER = 'https://oriden.xyz/'

/** The issuer before 0.1.2. It keeps answering, so tokens it issued stay valid. */
export const ORIDEN_LEGACY_ISSUER = 'https://gullyid.xyz/' // oriden-issuer-note

/**
 * Scopes asked for when none are given. Every app made in the Oriden developer console may ask for these. Add `wallet`
 * for the wallet address, `offline_access` for a refresh token (the app must have them switched on in the console).
 */
export const ORIDEN_DEFAULT_SCOPES = ['openid', 'profile', 'email'] as const

/** Every scope an app made in the Oriden developer console can be given. */
export const ORIDEN_SCOPES = ['openid', 'profile', 'email', 'wallet', 'gully_name', 'reputation', 'offline_access'] as const
export type OridenScope = (typeof ORIDEN_SCOPES)[number] | (string & {})

/** The `wallet` claim: a public smart-account (or linked wallet) address. It can not move funds. */
export interface OridenWallet {
  chainId: number
  address: string
  kind: string
}

/** The `reputation` claim. `available: false` means it could not be read; the other fields are then empty. */
export interface OridenReputation {
  available: boolean
  verified: boolean
  hasGullyName?: boolean
  accountAgeBlocks?: number
  quests?: { completed: number; ids: number[] }
  xp?: number
  badges?: string[]
}

/** The claims of an Oriden id_token, limited to the scopes the person granted. */
export interface OridenProfile extends Record<string, unknown> {
  /** stable Oriden user id, the same for every app */
  sub: string
  /** how the person signed in, e.g. `passkey`, `siwe`, `email`, `social:google` */
  amr?: string[]
  /** scope `profile` */
  name?: string | null
  /** scope `profile`: an https picture URL, or null */
  picture?: string | null
  /** scope `email`: only a verified address, else null */
  email?: string | null
  email_verified?: boolean
  /** scope `wallet` */
  wallet?: OridenWallet | null
  /** scope `gully_name` (claim name kept for compatibility) */
  gully_name?: string | null
  /** scope `reputation` */
  reputation?: OridenReputation
}

/** The Oriden claims put on the Auth.js user as `user.oriden` (only those the scopes granted). */
export interface OridenClaims {
  sub: string
  amr: string[]
  emailVerified: boolean
  wallet: OridenWallet | null
  name: string | null
  reputation: OridenReputation | null
}

export interface OridenOptions<P extends OridenProfile = OridenProfile> extends Partial<OIDCUserConfig<P>> {
  /** Scopes to ask for. Default: `openid profile email`. */
  scopes?: readonly OridenScope[]
  /**
   * A public client (made as "public" in the console, no secret): the token request sends no client secret and relies
   * on PKCE. Default: false (a confidential client with `clientSecret`, sent as HTTP Basic).
   */
  publicClient?: boolean
  /**
   * Put the Oriden claims on the Auth.js user as `user.oriden`. Default: true. Set it to false when a database adapter
   * stores the user and its table has no `oriden` column (read the claims from `profile` in the `jwt` callback instead).
   */
  userClaims?: boolean
}

/** Picks the Oriden claims out of an id_token profile. Useful in the `jwt` callback (`profile` is set on sign-in). */
export function oridenClaims(p: OridenProfile): OridenClaims {
  return {
    sub: p.sub,
    amr: Array.isArray(p.amr) ? p.amr : [],
    emailVerified: p.email_verified === true,
    wallet: p.wallet ?? null,
    name: p.gully_name ?? null,
    reputation: p.reputation ?? null,
  }
}

/** The official small Oriden mark (logo/oriden-mark-small-on-light.svg of the Oriden kit, unchanged), for the Auth.js sign-in page. */
export const ORIDEN_MARK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Oriden"><title>Oriden</title><g><path fill="#0D0A10" d="M26 60.883A29.5 29.5 0 1 1 38 60.883L38 48.439A17.5 17.5 0 1 0 26 48.439Z"/><path fill="#7A2C8E" d="M23.5 27A8.5 8.5 0 1 1 40.5 27A8.5 8.5 0 1 1 23.5 27ZM28 30H36L38 42H26Z"/></g></svg>\n'

const MARK_DATA_URI = `data:image/svg+xml,${encodeURIComponent(ORIDEN_MARK_SVG)}`

/**
 * The Oriden provider for Auth.js.
 *
 * @example
 * import NextAuth from 'next-auth'
 * import Oriden from '@oriden/authjs'
 * export const { handlers, auth } = NextAuth({ providers: [Oriden({ scopes: ['openid', 'profile', 'email', 'wallet'] })] })
 */
export default function Oriden<P extends OridenProfile = OridenProfile>(options: OridenOptions<P> = {}): OIDCConfig<P> {
  const { scopes, publicClient = false, userClaims = true, ...rest } = options
  const scope = [...(scopes ?? ORIDEN_DEFAULT_SCOPES)]
  if (!scope.includes('openid')) scope.unshift('openid')
  return {
    id: 'oriden',
    name: 'Oriden',
    type: 'oidc',
    issuer: ORIDEN_ISSUER,
    checks: ['pkce', 'state', 'nonce'],
    authorization: { params: { scope: scope.join(' ') } },
    ...(publicClient ? { client: { token_endpoint_auth_method: 'none' as const } } : {}),
    profile(profile) {
      const user = {
        id: profile.sub,
        name: profile.name ?? null,
        email: profile.email ?? null,
        image: profile.picture ?? null,
      }
      return userClaims ? { ...user, oriden: oridenClaims(profile) } : user
    },
    style: { logo: MARK_DATA_URI, bg: '#0D0A10', text: '#F4EFF6', brandColor: '#7A2C8E' },
    options: rest as OIDCUserConfig<P>,
  }
}

export { Oriden }
