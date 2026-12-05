import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'neutro';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variante?: VarianteBoton;
  pequeno?: boolean;
  /** While true the button is disabled and shows the waiting label instead of its children. */
  cargando?: boolean;
  etiquetaCargando?: string;
  children: ReactNode;
}

const CLASES: Record<VarianteBoton, string> = {
  primario: 'btn btn-primario',
  secundario: 'btn btn-secundario',
  peligro: 'btn btn-peligro',
  neutro: 'btn',
};

/**
 * The single button of the application. Before this, "secondary" buttons used a
 * `btn-secundario` class that no CSS defined, so they looked exactly like the default one.
 * `type` defaults to "button": a button inside a form that submits by accident is worse
 * than one that does nothing.
 */
export function Boton({
  variante = 'neutro',
  pequeno = false,
  cargando = false,
  etiquetaCargando = 'Guardando…',
  disabled,
  type = 'button',
  children,
  ...resto
}: Props) {
  const clases = [CLASES[variante], pequeno ? 'btn-pequeno' : ''].filter(Boolean).join(' ');

  return (
    <button
      {...resto}
      type={type}
      className={clases}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
    >
      {cargando ? etiquetaCargando : children}
    </button>
  );
}
