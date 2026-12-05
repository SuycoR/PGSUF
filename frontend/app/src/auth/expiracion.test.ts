import { describe, expect, it } from 'vitest';

import { expiracionDe, milisegundosHasta } from './expiracion';

/** Builds a token with the shape the backend emits; the signature is irrelevant here. */
function tokenCon(payload: Record<string, unknown>): string {
  const base64 = btoa(JSON.stringify(payload)).replace(/=+$/, '');
  return `encabezado.${base64}.firma`;
}

describe('expiracionDe', () => {
  it('lee el claim exp en milisegundos', () => {
    expect(expiracionDe(tokenCon({ exp: 1_800_000_000 }))).toBe(1_800_000_000_000);
  });

  it('devuelve null cuando el token no tiene tres partes', () => {
    expect(expiracionDe('solo-una-parte')).toBeNull();
    expect(expiracionDe('dos.partes')).toBeNull();
  });

  it('devuelve null cuando el payload no es legible o no trae exp', () => {
    expect(expiracionDe('a.no-es-base64-valido!!.c')).toBeNull();
    expect(expiracionDe(tokenCon({ correo: 'ana@unmsm.edu.pe' }))).toBeNull();
  });
});

describe('milisegundosHasta', () => {
  it('calcula lo que falta respecto del momento indicado', () => {
    const token = tokenCon({ exp: 1_000 });

    expect(milisegundosHasta(token, 400_000)).toBe(600_000);
  });

  it('es negativo cuando el token ya expiró', () => {
    expect(milisegundosHasta(tokenCon({ exp: 1_000 }), 2_000_000)).toBeLessThan(0);
  });

  it('devuelve null si no se puede saber', () => {
    expect(milisegundosHasta('invalido')).toBeNull();
  });
});
