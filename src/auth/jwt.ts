/** Claims the backend puts in its JWT (decoded client-side for display + expiry only). */
export interface TokenClaims {
  sub: string
  email: string
  name?: string
  role?: string
  /** Expiry, epoch seconds. */
  exp: number
}

/**
 * Reads the JWT payload without verifying it. Verification is the server's job;
 * the client only needs `exp` to log out on time and `name` for the avatar.
 * Returns null for anything malformed.
 */
export function decodeToken(token: string): TokenClaims | null {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const claims = JSON.parse(json) as TokenClaims
    return typeof claims.exp === 'number' ? claims : null
  } catch {
    return null
  }
}

export function isExpired(claims: TokenClaims, now = Date.now()): boolean {
  return claims.exp * 1000 <= now
}
