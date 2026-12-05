import { mensajePassword } from '../auth/politicaPassword';

export interface ErroresRegistro {
  nombre?: string;
  correo?: string;
  password?: string;
  confirmacion?: string;
}

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mirrors the backend rules of HU-02 so the user gets feedback before sending. */
export function validarRegistro(
  nombre: string,
  correo: string,
  password: string,
  confirmacion = password,
): ErroresRegistro {
  const errores: ErroresRegistro = {};
  if (!nombre.trim()) {
    errores.nombre = 'Ingrese su nombre.';
  } else if (nombre.trim().length > 120) {
    errores.nombre = 'El nombre admite hasta 120 caracteres.';
  }
  if (!correo.trim()) {
    errores.correo = 'Ingrese su correo.';
  } else if (!CORREO_VALIDO.test(correo.trim())) {
    errores.correo = 'Ingrese un correo válido.';
  }
  const problemaPassword = mensajePassword(password, correo, nombre);
  if (problemaPassword) {
    errores.password = problemaPassword;
  }
  if (confirmacion !== password) {
    errores.confirmacion = 'Las contraseñas no coinciden.';
  }
  return errores;
}
