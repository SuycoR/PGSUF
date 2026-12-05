import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../routes/AppRoutes';
import { fakeApi, json } from '../test/fakeApi';
import { AuthProvider } from './AuthContext';
import { AVISO_PREVIO_MS } from './expiracion';

const UN_MINUTO = 60_000;

const USUARIO = {
  id: 4,
  nombre: 'Ana Torres',
  correo: 'ana.torres@unmsm.edu.pe',
  rol: 'SOLICITANTE' as const,
  areaId: null,
};

/** Token with the shape the backend emits: only "exp" matters to the frontend. */
function tokenQueExpiraEn(milisegundos: number): string {
  const exp = Math.floor((Date.now() + milisegundos) / 1000);
  const payload = btoa(JSON.stringify({ sub: '4', exp })).replace(/=+$/, '');
  return `encabezado.${payload}.firma`;
}

function iniciarSesion(token: string) {
  sessionStorage.setItem('servicios.sesion', JSON.stringify({ token, usuario: USUARIO }));
}

function renderApp() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/solicitudes']}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  fakeApi({
    'GET /api/notificaciones/no-leidas/cantidad': () => json(200, { cantidad: 0 }),
    'GET /api/solicitudes/mis-solicitudes': () =>
      json(200, { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('expiración de la sesión', () => {
  it('avisa antes de que el token expire', async () => {
    iniciarSesion(tokenQueExpiraEn(10 * UN_MINUTO));
    renderApp();

    expect(screen.queryByText(/Su sesión está por expirar/)).not.toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(10 * UN_MINUTO - AVISO_PREVIO_MS);
    });

    expect(screen.getByText(/Su sesión está por expirar/)).toBeInTheDocument();
  });

  it('cierra la sesión al expirar y explica el motivo en el login', async () => {
    iniciarSesion(tokenQueExpiraEn(5 * UN_MINUTO));
    renderApp();

    await act(async () => {
      vi.advanceTimersByTime(5 * UN_MINUTO);
    });

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.getByText('Su sesión expiró. Vuelva a iniciar sesión.')).toBeInTheDocument();
    expect(sessionStorage.getItem('servicios.sesion')).toBeNull();
  });

  it('cierra de inmediato una sesión cuyo token ya venció', async () => {
    iniciarSesion(tokenQueExpiraEn(-UN_MINUTO));
    renderApp();

    await act(async () => {
      vi.advanceTimersByTime(0);
    });

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('mantiene la sesión abierta cuando el token no declara expiración', async () => {
    iniciarSesion('encabezado.sin-exp.firma');
    renderApp();

    await act(async () => {
      vi.advanceTimersByTime(60 * UN_MINUTO);
    });

    expect(screen.queryByRole('heading', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
  });
});
