export const ROLES = ['SOLICITANTE', 'TECNICO', 'PERSONAL_AREA', 'SUPERVISOR', 'ADMIN'] as const;

export type Rol = (typeof ROLES)[number];

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
  areaId: number | null;
  /** True while the user still has a password somebody else chose for them. */
  debeCambiarPassword?: boolean;
}

export interface Sesion {
  token: string;
  usuario: Usuario;
}
