import { describe, expect, it } from 'vitest';

import {
  fortalezaPassword,
  LONGITUD_MINIMA,
  mensajePassword,
  revisarPassword,
} from './politicaPassword';

const CORREO = 'ana.torres@unmsm.edu.pe';
const NOMBRE = 'Ana Torres';

describe('revisarPassword', () => {
  it('acepta una contraseña que cumple todas las reglas', () => {
    expect(revisarPassword('Clave2026#segura', CORREO, NOMBRE)).toEqual([]);
  });

  it('exige el mínimo de caracteres del backend', () => {
    expect(LONGITUD_MINIMA).toBe(12);
    expect(revisarPassword('Corta1#aa', CORREO, NOMBRE)).toEqual([
      'debe tener al menos 12 caracteres',
    ]);
  });

  it('exige las cuatro clases de caracteres', () => {
    expect(revisarPassword('clave2026#segura', CORREO, NOMBRE)).toEqual([
      'debe incluir una letra mayúscula',
    ]);
    expect(revisarPassword('CLAVE2026#SEGURA', CORREO, NOMBRE)).toEqual([
      'debe incluir una letra minúscula',
    ]);
    expect(revisarPassword('ClaveSegura#xyz', CORREO, NOMBRE)).toEqual(['debe incluir un número']);
    expect(revisarPassword('ClaveSegura2026', CORREO, NOMBRE)).toEqual(['debe incluir un símbolo']);
  });

  it('rechaza que contenga el nombre o el correo, ignorando acentos', () => {
    expect(revisarPassword('AnaTorres#2026', CORREO, NOMBRE)).toContain(
      'no puede contener su nombre ni su correo',
    );
    expect(revisarPassword('JOSE#maria2026', 'jm@unmsm.edu.pe', 'José María')).toContain(
      'no puede contener su nombre ni su correo',
    );
  });

  it('no toma fragmentos de menos de cuatro letras como dato personal', () => {
    expect(revisarPassword('Jmclave2026#ok', 'jm@unmsm.edu.pe', 'Luis Paz')).toEqual([]);
  });

  it('rechaza las contraseñas comunes', () => {
    expect(revisarPassword('Admin123!', CORREO, NOMBRE)).toContain('es demasiado común');
    expect(revisarPassword('Password1', CORREO, NOMBRE)).toContain('es demasiado común');
  });

  it('acumula todas las reglas incumplidas', () => {
    expect(revisarPassword('abc', CORREO, NOMBRE)).toEqual([
      'debe tener al menos 12 caracteres',
      'debe incluir una letra mayúscula',
      'debe incluir un número',
      'debe incluir un símbolo',
    ]);
  });

  it('trata la contraseña vacía como obligatoria', () => {
    expect(revisarPassword('', CORREO, NOMBRE)).toEqual(['es obligatoria']);
  });
});

describe('mensajePassword', () => {
  it('no devuelve mensaje cuando la contraseña es válida', () => {
    expect(mensajePassword('Clave2026#segura', CORREO, NOMBRE)).toBeUndefined();
  });

  it('muestra la primera regla incumplida en una frase', () => {
    expect(mensajePassword('abc', CORREO, NOMBRE)).toBe(
      'La contraseña debe tener al menos 12 caracteres.',
    );
  });
});

describe('fortalezaPassword', () => {
  it('es el nivel más bajo sin contraseña', () => {
    expect(fortalezaPassword('')).toEqual({ nivel: 0, etiqueta: 'Muy débil' });
  });

  it('crece a medida que la contraseña cumple más reglas', () => {
    const debil = fortalezaPassword('abc', CORREO, NOMBRE).nivel;
    const media = fortalezaPassword('Clave2026', CORREO, NOMBRE).nivel;
    const fuerte = fortalezaPassword('Clave2026#segura', CORREO, NOMBRE).nivel;

    expect(debil).toBeLessThan(media);
    expect(media).toBeLessThan(fuerte);
  });

  it('reserva el nivel máximo para las contraseñas largas', () => {
    expect(fortalezaPassword('Clave2026#ab', CORREO, NOMBRE).nivel).toBe(3);
    expect(fortalezaPassword('Clave2026#abcdefgh', CORREO, NOMBRE).nivel).toBe(4);
  });
});
