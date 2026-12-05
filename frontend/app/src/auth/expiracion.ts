/** Warn this long before the token expires, so the user can finish what they were doing. */
export const AVISO_PREVIO_MS = 2 * 60 * 1000;

interface PayloadJwt {
  exp?: number;
}

/**
 * Reads the "exp" claim of the JWT. The signature is NOT verified: the value is only used to
 * schedule the warning and the local sign-out. The backend remains the authority on expiry.
 */
export function expiracionDe(token: string): number | null {
  const partes = token.split('.');
  if (partes.length !== 3) {
    return null;
  }
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64)) as PayloadJwt;
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

/** Milliseconds left before the token expires, or null when the token carries no usable expiry. */
export function milisegundosHasta(token: string, ahora: number = Date.now()): number | null {
  const expiracion = expiracionDe(token);
  return expiracion === null ? null : expiracion - ahora;
}
