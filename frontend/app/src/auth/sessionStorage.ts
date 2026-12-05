import type { Sesion } from './types';

// sessionStorage is cleared when the tab closes (decision in docs/04-arquitectura.md).
const KEY = 'servicios.sesion';
const KEY_MOTIVO = 'servicios.motivo-cierre';

export function leerSesion(): Sesion | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Sesion) : null;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion: Sesion): void {
  sessionStorage.setItem(KEY, JSON.stringify(sesion));
}

export function borrarSesion(): void {
  sessionStorage.removeItem(KEY);
}

export function leerToken(): string | null {
  return leerSesion()?.token ?? null;
}

/** Why the session ended, so the login page can explain it instead of just appearing. */
export function guardarMotivoCierre(motivo: string): void {
  try {
    sessionStorage.setItem(KEY_MOTIVO, motivo);
  } catch {
    // A session without its reason is still usable: the user simply sees no explanation.
  }
}

/** Reads the reason and clears it, so the message is shown only once. */
export function tomarMotivoCierre(): string | null {
  try {
    const motivo = sessionStorage.getItem(KEY_MOTIVO);
    sessionStorage.removeItem(KEY_MOTIVO);
    return motivo;
  } catch {
    return null;
  }
}
