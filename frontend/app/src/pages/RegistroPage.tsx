import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';

import { ApiError, apiFetch } from '../api/client';
import type { Usuario } from '../auth/types';
import { useAuth } from '../auth/useAuth';
import { CampoPassword } from '../components/CampoPassword';
import { MedidorFortaleza } from '../components/MedidorFortaleza';
import { inicioPara } from '../routes/menu';
import './LoginPage.css';
import { validarRegistro, type ErroresRegistro } from './validarRegistro';

const CAMPOS_BACKEND: Record<string, keyof ErroresRegistro> = {
  nombre: 'nombre',
  correo: 'correo',
  password: 'password',
};

export function RegistroPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [errores, setErrores] = useState<ErroresRegistro>({});
  const [tocados, setTocados] = useState<Record<string, boolean>>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) {
    return <Navigate to={inicioPara(usuario.rol)} replace />;
  }

  // Live validation, but a field only complains once the user has left it or tried to send.
  const enVivo = validarRegistro(nombre, correo, password, confirmacion);
  const visible = (campo: keyof ErroresRegistro) =>
    errores[campo] ?? (tocados[campo] ? enVivo[campo] : undefined);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorServidor(null);
    setTocados({ nombre: true, correo: true, password: true, confirmacion: true });

    const encontrados = validarRegistro(nombre, correo, password, confirmacion);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) {
      return;
    }

    setEnviando(true);
    try {
      await apiFetch<Usuario>('/auth/registro', {
        method: 'POST',
        body: JSON.stringify({ nombre: nombre.trim(), correo: correo.trim(), password }),
      });
      navigate('/login', { replace: true, state: { mensaje: 'Cuenta creada. Ya puede iniciar sesión.' } });
    } catch (error) {
      if (error instanceof ApiError && error.errores.length > 0) {
        const delServidor: ErroresRegistro = {};
        for (const { campo, mensaje } of error.errores) {
          const clave = CAMPOS_BACKEND[campo];
          if (clave) {
            delServidor[clave] = mensaje;
          }
        }
        setErrores(delServidor);
      } else if (error instanceof ApiError && error.codigo === 'PASSWORD_INSEGURA') {
        // The policy is a business rule, so it arrives as 422 instead of a field error.
        setErrores({ password: error.message });
      }
      setErrorServidor(error instanceof ApiError ? error.message : 'Ocurrió un error inesperado.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <form className="tarjeta login-tarjeta" onSubmit={onSubmit} noValidate>
        <h1>Crear cuenta</h1>
        <p className="login-subtitulo">Para estudiantes, docentes y personal administrativo</p>

        {errorServidor && (
          <div className="alerta-error" role="alert">
            {errorServidor}
          </div>
        )}

        <div className="campo">
          <label htmlFor="nombre">
            Nombre completo<span aria-hidden="true"> *</span>
          </label>
          <input
            id="nombre"
            autoComplete="name"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onBlur={() => setTocados((previo) => ({ ...previo, nombre: true }))}
            aria-invalid={Boolean(visible('nombre'))}
            aria-describedby={visible('nombre') ? 'nombre-error' : undefined}
          />
          {visible('nombre') && <span id="nombre-error" className="campo-error">{visible('nombre')}</span>}
        </div>

        <div className="campo">
          <label htmlFor="correo">
            Correo institucional<span aria-hidden="true"> *</span>
          </label>
          <input
            id="correo"
            type="email"
            autoComplete="email"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            onBlur={() => setTocados((previo) => ({ ...previo, correo: true }))}
            aria-invalid={Boolean(visible('correo'))}
            aria-describedby={visible('correo') ? 'correo-error' : undefined}
          />
          {visible('correo') && <span id="correo-error" className="campo-error">{visible('correo')}</span>}
        </div>

        <CampoPassword
          id="password"
          label="Contraseña"
          value={password}
          onChange={(valor) => {
            setPassword(valor);
            setTocados((previo) => ({ ...previo, password: true }));
          }}
          autoComplete="new-password"
          error={visible('password')}
          ayuda="Al menos 12 caracteres, con mayúscula, minúscula, número y símbolo."
        />
        <MedidorFortaleza password={password} correo={correo} nombre={nombre} />

        <CampoPassword
          id="confirmacion"
          label="Repita la contraseña"
          value={confirmacion}
          onChange={(valor) => {
            setConfirmacion(valor);
            setTocados((previo) => ({ ...previo, confirmacion: true }));
          }}
          autoComplete="new-password"
          error={visible('confirmacion')}
        />

        <button type="submit" className="btn btn-primario login-boton" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>

        <p className="login-pie">
          ¿Ya tiene cuenta? <Link to="/login">Inicie sesión</Link>
        </p>
      </form>
    </div>
  );
}
