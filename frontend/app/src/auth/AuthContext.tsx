import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { SESION_EXPIRADA } from '../api/client';
import { AuthContext, type AuthContextValue } from './authContextValue';
import { AVISO_PREVIO_MS, milisegundosHasta } from './expiracion';
import { borrarSesion, guardarMotivoCierre, guardarSesion, leerSesion } from './sessionStorage';
import type { Sesion, Usuario } from './types';

const MOTIVO_EXPIRADA = 'Su sesión expiró. Vuelva a iniciar sesión.';
const AVISO = 'Su sesión está por expirar. Guarde lo que esté haciendo y vuelva a iniciar sesión.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(() => leerSesion());
  const [avisoExpiracion, setAvisoExpiracion] = useState<string | null>(null);

  const iniciarSesion = useCallback((nueva: Sesion) => {
    guardarSesion(nueva);
    setSesion(nueva);
    setAvisoExpiracion(null);
  }, []);

  const cerrarSesion = useCallback((motivo?: string) => {
    if (motivo) {
      guardarMotivoCierre(motivo);
    }
    borrarSesion();
    setSesion(null);
    setAvisoExpiracion(null);
  }, []);

  const actualizarUsuario = useCallback((usuario: Usuario) => {
    setSesion((actual) => {
      if (!actual) {
        return actual;
      }
      const renovada = { ...actual, usuario };
      guardarSesion(renovada);
      return renovada;
    });
  }, []);

  const descartarAviso = useCallback(() => setAvisoExpiracion(null), []);

  // The API answered 401: the token is gone or no longer valid.
  useEffect(() => {
    const alExpirar = () => cerrarSesion(MOTIVO_EXPIRADA);
    window.addEventListener(SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(SESION_EXPIRADA, alExpirar);
  }, [cerrarSesion]);

  // Proactive close: without this, a user who is only reading finds out that the token expired
  // on their next click, with no explanation.
  useEffect(() => {
    if (!sesion) {
      return;
    }
    const restante = milisegundosHasta(sesion.token);
    if (restante === null) {
      return; // A token without "exp" is left to the backend: the 401 above handles it.
    }
    // Everything goes through a timer, even when it is already due: calling setState
    // synchronously inside the effect would trigger a cascading render.
    const temporizadores = [
      window.setTimeout(() => cerrarSesion(MOTIVO_EXPIRADA), Math.max(0, restante)),
    ];
    if (restante > 0) {
      temporizadores.push(
        window.setTimeout(() => setAvisoExpiracion(AVISO), Math.max(0, restante - AVISO_PREVIO_MS)),
      );
    }
    return () => temporizadores.forEach(window.clearTimeout);
  }, [sesion, cerrarSesion]);

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario: sesion?.usuario ?? null,
      iniciarSesion,
      cerrarSesion,
      avisoExpiracion,
      descartarAviso,
      actualizarUsuario,
    }),
    [sesion, iniciarSesion, cerrarSesion, avisoExpiracion, descartarAviso, actualizarUsuario],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
