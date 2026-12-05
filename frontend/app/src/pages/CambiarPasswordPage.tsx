import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { ApiError, apiFetch } from '../api/client';
import { mensajePassword } from '../auth/politicaPassword';
import { useAuth } from '../auth/useAuth';
import { CampoPassword } from '../components/CampoPassword';
import { MedidorFortaleza } from '../components/MedidorFortaleza';
import { inicioPara } from '../routes/menu';
import './LoginPage.css';

interface Errores {
  actual?: string;
  nueva?: string;
  confirmacion?: string;
}

export function CambiarPasswordPage() {
  const { usuario, actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const obligatorio = Boolean(usuario?.debeCambiarPassword);

  function validar(): Errores {
    const encontrados: Errores = {};
    if (!actual) {
      encontrados.actual = 'Ingrese su contraseña actual.';
    }
    encontrados.nueva = mensajePassword(nueva, usuario?.correo, usuario?.nombre);
    if (!encontrados.nueva && nueva === actual) {
      encontrados.nueva = 'La nueva contraseña debe ser distinta de la actual.';
    }
    if (confirmacion !== nueva) {
      encontrados.confirmacion = 'Las contraseñas no coinciden.';
    }
    // Keys with undefined values would count as errors, so they are dropped here.
    return Object.fromEntries(Object.entries(encontrados).filter(([, valor]) => valor)) as Errores;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorServidor(null);

    const encontrados = validar();
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) {
      return;
    }

    setEnviando(true);
    try {
      await apiFetch<void>('/usuarios/me/password', {
        method: 'PUT',
        body: JSON.stringify({ passwordActual: actual, passwordNueva: nueva }),
      });
      if (usuario) {
        actualizarUsuario({ ...usuario, debeCambiarPassword: false });
      }
      navigate(usuario ? inicioPara(usuario.rol) : '/login', {
        replace: true,
        state: { mensaje: 'Contraseña actualizada.' },
      });
    } catch (error) {
      if (error instanceof ApiError && error.codigo === 'PASSWORD_ACTUAL_INVALIDA') {
        setErrores({ actual: error.message });
      } else if (error instanceof ApiError && error.codigo === 'PASSWORD_INSEGURA') {
        setErrores({ nueva: error.message });
      } else {
        setErrorServidor(error instanceof ApiError ? error.message : 'Ocurrió un error inesperado.');
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta login-tarjeta">
      <form onSubmit={onSubmit} noValidate>
        <h1>Cambiar contraseña</h1>

        {obligatorio && (
          <div className="alerta-exito" role="status">
            Su contraseña fue asignada por el administrador. Elija una nueva para continuar.
          </div>
        )}

        {errorServidor && (
          <div className="alerta-error" role="alert">
            {errorServidor}
          </div>
        )}

        <CampoPassword
          id="password-actual"
          label="Contraseña actual"
          value={actual}
          onChange={setActual}
          autoComplete="current-password"
          error={errores.actual}
        />

        <CampoPassword
          id="password-nueva"
          label="Contraseña nueva"
          value={nueva}
          onChange={setNueva}
          autoComplete="new-password"
          error={errores.nueva}
          ayuda="Al menos 12 caracteres, con mayúscula, minúscula, número y símbolo."
        />
        <MedidorFortaleza password={nueva} correo={usuario?.correo} nombre={usuario?.nombre} />

        <CampoPassword
          id="password-confirmacion"
          label="Repita la contraseña nueva"
          value={confirmacion}
          onChange={setConfirmacion}
          autoComplete="new-password"
          error={errores.confirmacion}
        />

        <button type="submit" className="btn btn-primario login-boton" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </section>
  );
}
