import { useId, type ReactNode } from 'react';

interface Props {
  /** Must match the id of the control passed as children. */
  id: string;
  etiqueta: string;
  obligatorio?: boolean;
  error?: string;
  ayuda?: string;
  children: ReactNode;
}

/**
 * Label + control + message, so every form marks required fields and reports errors the
 * same way. The error replaces the help text instead of stacking with it, and the control
 * is linked to the message through aria-describedby.
 */
export function Campo({ id, etiqueta, obligatorio = false, error, ayuda, children }: Props) {
  const idMensaje = useId();
  const mensaje = error ?? ayuda;

  return (
    <div className="campo">
      <label htmlFor={id}>
        {etiqueta}
        {obligatorio && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {mensaje && (
        <span id={idMensaje} className={error ? 'campo-error' : 'campo-ayuda'}>
          {mensaje}
        </span>
      )}
    </div>
  );
}
