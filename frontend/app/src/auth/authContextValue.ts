import { createContext } from 'react';

import type { Sesion, Usuario } from './types';

export interface AuthContextValue {
  usuario: Usuario | null;
  iniciarSesion: (sesion: Sesion) => void;
  /** The reason is kept for the login page to explain why the session ended. */
  cerrarSesion: (motivo?: string) => void;
  /** Warning shown shortly before the token expires; null when there is nothing to warn about. */
  avisoExpiracion: string | null;
  descartarAviso: () => void;
  /** Refreshes the stored user after an action that changes it, such as a password change. */
  actualizarUsuario: (usuario: Usuario) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
