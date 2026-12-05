import { useId, useState } from 'react';

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  autoComplete: 'current-password' | 'new-password';
  error?: string;
  ayuda?: string;
  required?: boolean;
}

/**
 * Password field with a show/hide toggle, reused by login, sign-up and password change.
 * The toggle is a real button so it is reachable with the keyboard, and it announces its
 * state with aria-pressed instead of only changing the icon.
 */
export function CampoPassword({
  id,
  label,
  value,
  onChange,
  autoComplete,
  error,
  ayuda,
  required = true,
}: Props) {
  const [visible, setVisible] = useState(false);
  const idAyuda = useId();
  const descripcion = error ?? ayuda;

  return (
    <div className="campo">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="campo-password">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={descripcion ? idAyuda : undefined}
        />
        <button
          type="button"
          className="campo-password-toggle"
          onClick={() => setVisible((previo) => !previo)}
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {descripcion && (
        <span id={idAyuda} className={error ? 'campo-error' : 'campo-ayuda'}>
          {descripcion}
        </span>
      )}
    </div>
  );
}
