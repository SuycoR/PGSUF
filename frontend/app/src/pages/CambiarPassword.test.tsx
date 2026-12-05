import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from '../auth/AuthContext';
import { AppRoutes } from '../routes/AppRoutes';
import { fakeApi, json } from '../test/fakeApi';

const USUARIO = {
  id: 9,
  nombre: 'Ana Torres',
  correo: 'ana.torres@unmsm.edu.pe',
  rol: 'SOLICITANTE' as const,
  areaId: null,
};

const PASSWORD_NUEVA = 'Clave2026#segura';

function iniciarSesion(debeCambiarPassword: boolean) {
  sessionStorage.setItem(
    'servicios.sesion',
    JSON.stringify({ token: 'jwt-sin-exp', usuario: { ...USUARIO, debeCambiarPassword } }),
  );
}

/** The layout polls the notification bell, so only the password calls are counted here. */
function llamadasDeCambio(fetchMock: ReturnType<typeof fakeApi>) {
  return fetchMock.mock.calls.filter(([url]) => String(url).includes('/me/password'));
}

function renderEn(ruta: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[ruta]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CambiarPasswordPage', () => {
  it('valida la política antes de enviar y no llama a la API', async () => {
    iniciarSesion(false);
    const fetchMock = fakeApi({});
    renderEn('/cambiar-password');

    await userEvent.type(screen.getByLabelText(/Contraseña actual/), 'Vieja2026#clave');
    await userEvent.type(screen.getByLabelText(/^Contraseña nueva/), 'corta');
    await userEvent.type(screen.getByLabelText(/Repita la contraseña nueva/), 'corta');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(
      await screen.findByText('La contraseña debe tener al menos 12 caracteres.'),
    ).toBeInTheDocument();
    expect(llamadasDeCambio(fetchMock)).toHaveLength(0);
  });

  it('avisa cuando la confirmación no coincide', async () => {
    iniciarSesion(false);
    const fetchMock = fakeApi({});
    renderEn('/cambiar-password');

    await userEvent.type(screen.getByLabelText(/Contraseña actual/), 'Vieja2026#clave');
    await userEvent.type(screen.getByLabelText(/^Contraseña nueva/), PASSWORD_NUEVA);
    await userEvent.type(screen.getByLabelText(/Repita la contraseña nueva/), 'Otra2026#clave');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(llamadasDeCambio(fetchMock)).toHaveLength(0);
  });

  it('envía el cambio y vuelve al inicio del rol', async () => {
    iniciarSesion(false);
    const fetchMock = fakeApi({
      'PUT /api/usuarios/me/password': () => new Response(null, { status: 204 }),
      'GET /api/solicitudes/mis-solicitudes': () =>
        json(200, { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }),
      'GET /api/notificaciones/no-leidas/cantidad': () => json(200, { cantidad: 0 }),
    });
    renderEn('/cambiar-password');

    await userEvent.type(screen.getByLabelText(/Contraseña actual/), 'Vieja2026#clave');
    await userEvent.type(screen.getByLabelText(/^Contraseña nueva/), PASSWORD_NUEVA);
    await userEvent.type(screen.getByLabelText(/Repita la contraseña nueva/), PASSWORD_NUEVA);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByRole('heading', { name: 'Mis solicitudes' })).toBeInTheDocument();
    const [enviado] = llamadasDeCambio(fetchMock);
    expect(JSON.parse(String(enviado?.[1]?.body))).toEqual({
      passwordActual: 'Vieja2026#clave',
      passwordNueva: PASSWORD_NUEVA,
    });
  });

  it('muestra en el campo el error de contraseña actual incorrecta', async () => {
    iniciarSesion(false);
    fakeApi({
      'PUT /api/usuarios/me/password': () =>
        json(422, {
          detail: 'La contraseña actual no coincide.',
          codigo: 'PASSWORD_ACTUAL_INVALIDA',
        }),
    });
    renderEn('/cambiar-password');

    await userEvent.type(screen.getByLabelText(/Contraseña actual/), 'Vieja2026#clave');
    await userEvent.type(screen.getByLabelText(/^Contraseña nueva/), PASSWORD_NUEVA);
    await userEvent.type(screen.getByLabelText(/Repita la contraseña nueva/), PASSWORD_NUEVA);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByText('La contraseña actual no coincide.')).toBeInTheDocument();
  });

  it('obliga a cambiarla antes de usar el resto de la aplicación', async () => {
    iniciarSesion(true);
    fakeApi({ 'GET /api/notificaciones/no-leidas/cantidad': () => json(200, { cantidad: 0 }) });
    renderEn('/solicitudes');

    expect(await screen.findByRole('heading', { name: 'Cambiar contraseña' })).toBeInTheDocument();
    expect(
      screen.getByText(/Su contraseña fue asignada por el administrador/),
    ).toBeInTheDocument();
  });
});
