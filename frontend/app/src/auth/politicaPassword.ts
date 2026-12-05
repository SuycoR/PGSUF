/**
 * Mirror of backend PoliticaPassword (auth/password/PoliticaPassword.java) so the user gets
 * feedback before sending. The backend is still the authority: it answers 422 PASSWORD_INSEGURA.
 */
export const LONGITUD_MINIMA = 12;
export const LONGITUD_MAXIMA = 72;

/** Shortest fragment of the name or the email that is still recognisable inside a password. */
const MINIMO_FRAGMENTO = 4;

const COMUNES = new Set([
  '12345678',
  '123456789',
  '1234567890',
  '11111111',
  'password',
  'password1',
  'passw0rd',
  'contrasena',
  'qwerty123',
  'admin123',
  'admin1234',
  'admin123!',
  'bienvenido',
  'universidad',
  'sanmarcos',
  'unmsm2026',
  'iloveyou',
  'letmein',
  'welcome1',
  'serviciosuniversitarios',
]);

/** Lowercases and strips accents, so "José" also matches "jose". */
function simplificar(texto: string): string {
  return texto
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function fragmentos(correo: string, nombre: string): string[] {
  const partes: string[] = [];
  const correoSimple = simplificar(correo);
  if (correoSimple) {
    partes.push(correoSimple, correoSimple.split('@')[0]);
  }
  partes.push(...simplificar(nombre).split(/[^a-z0-9]+/));
  return partes.filter((parte) => parte.length >= MINIMO_FRAGMENTO);
}

function esComun(password: string): boolean {
  const simple = simplificar(password);
  return COMUNES.has(simple) || COMUNES.has(simple.replace(/[^a-z0-9]/g, ''));
}

/** Rules broken by the password, in reading order; empty means it is acceptable. */
export function revisarPassword(password: string, correo = '', nombre = ''): string[] {
  if (!password) {
    return ['es obligatoria'];
  }
  const faltas: string[] = [];
  if (password.length < LONGITUD_MINIMA) {
    faltas.push(`debe tener al menos ${LONGITUD_MINIMA} caracteres`);
  }
  if (password.length > LONGITUD_MAXIMA) {
    faltas.push(`admite hasta ${LONGITUD_MAXIMA} caracteres`);
  }
  if (!/[A-ZÁÉÍÓÚÑ]/.test(password)) {
    faltas.push('debe incluir una letra mayúscula');
  }
  if (!/[a-záéíóúñ]/.test(password)) {
    faltas.push('debe incluir una letra minúscula');
  }
  if (!/[0-9]/.test(password)) {
    faltas.push('debe incluir un número');
  }
  if (!/[^\p{L}\p{N}\s]/u.test(password)) {
    faltas.push('debe incluir un símbolo');
  }
  const candidata = simplificar(password);
  if (fragmentos(correo, nombre).some((parte) => candidata.includes(parte))) {
    faltas.push('no puede contener su nombre ni su correo');
  }
  if (esComun(password)) {
    faltas.push('es demasiado común');
  }
  return faltas;
}

/** Single message for the password field: the first unmet rule is the one worth showing. */
export function mensajePassword(password: string, correo = '', nombre = ''): string | undefined {
  const faltas = revisarPassword(password, correo, nombre);
  return faltas.length === 0 ? undefined : `La contraseña ${faltas[0]}.`;
}

export interface Fortaleza {
  nivel: 0 | 1 | 2 | 3 | 4;
  etiqueta: string;
}

const ETIQUETAS = ['Muy débil', 'Débil', 'Aceptable', 'Fuerte', 'Muy fuerte'] as const;

/**
 * Live strength indicator. It counts the rules already met plus a bonus for extra length,
 * so the bar keeps moving once the minimum is reached.
 */
export function fortalezaPassword(password: string, correo = '', nombre = ''): Fortaleza {
  if (!password) {
    return { nivel: 0, etiqueta: ETIQUETAS[0] };
  }
  const cumplidas = 8 - revisarPassword(password, correo, nombre).length;
  let nivel = Math.max(0, Math.min(4, cumplidas - 4));
  if (nivel === 4 && password.length < LONGITUD_MINIMA + 4) {
    nivel = 3;
  }
  return { nivel: nivel as Fortaleza['nivel'], etiqueta: ETIQUETAS[nivel] };
}
