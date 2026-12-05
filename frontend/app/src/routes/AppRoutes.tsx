import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { useAuth } from '../auth/useAuth';
import { AppLayout } from '../components/layout/AppLayout';
import { LoginPage } from '../pages/LoginPage';
import { NotificacionesPage } from '../pages/NotificacionesPage';
import { RegistroPage } from '../pages/RegistroPage';
import { MisSolicitudesPage } from '../pages/solicitudes/MisSolicitudesPage';
import { NuevaSolicitudPage } from '../pages/solicitudes/NuevaSolicitudPage';
import { AsignadasPage } from '../pages/solicitudes/AsignadasPage';
import { BandejaPage } from '../pages/solicitudes/BandejaPage';
import { SolicitudDetallePage } from '../pages/solicitudes/SolicitudDetallePage';
import { MisReservasPage } from '../pages/reservas/MisReservasPage';
import { AprobacionReservasPage } from '../pages/reservas/AprobacionReservasPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { AdminPage } from '../pages/admin/AdminPage';
import { CambiarPasswordPage } from '../pages/CambiarPasswordPage';
import { NoEncontradaPage, SinPermisoPage } from '../pages/SinPermisoPage';
import { inicioPara, rolesDe } from './menu';
import { RequireAuth } from './RequireAuth';

function Inicio() {
  const { usuario } = useAuth();
  return <Navigate to={usuario ? inicioPara(usuario.rol) : '/login'} replace />;
}

function protegida(ruta: string, elemento: ReactNode) {
  return <RequireAuth roles={rolesDe(ruta)}>{elemento}</RequireAuth>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegistroPage />} />
      <Route path="/" element={<Inicio />} />

      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/solicitudes" element={protegida('/solicitudes', <MisSolicitudesPage />)} />
        <Route path="/solicitudes/nueva" element={protegida('/solicitudes/nueva', <NuevaSolicitudPage />)} />
        {/* Any authenticated user may open a detail page; the backend decides visibility (RN-20). */}
        <Route path="/solicitudes/:id" element={<SolicitudDetallePage />} />
        <Route
          path="/reservas"
          element={protegida('/reservas', <MisReservasPage />)}
        />
        <Route
          path="/asignadas"
          element={protegida('/asignadas', <AsignadasPage />)}
        />
        <Route
          path="/bandeja"
          element={protegida('/bandeja', <BandejaPage />)}
        />
        <Route
          path="/reservas/aprobacion"
          element={protegida('/reservas/aprobacion', <AprobacionReservasPage />)}
        />
        <Route
          path="/dashboard"
          element={protegida('/dashboard', <DashboardPage />)}
        />
        <Route
          path="/admin"
          element={protegida('/admin', <AdminPage />)}
        />
        <Route path="/notificaciones" element={<NotificacionesPage />} />
        {/* Available to every role and not part of the menu: it is reached from the account. */}
        <Route path="/cambiar-password" element={<CambiarPasswordPage />} />
        <Route path="/sin-permiso" element={<SinPermisoPage />} />
        <Route path="*" element={<NoEncontradaPage />} />
      </Route>
    </Routes>
  );
}
