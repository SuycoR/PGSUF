import type { ReactNode } from 'react';

interface Props {
  /** Rendered as the card heading. Omit it for a card that is only a surface. */
  titulo?: string;
  acciones?: ReactNode;
  children: ReactNode;
}

/**
 * The card surface of the application. `kpi-card`, `desglose-card`, `ambiente-card` and
 * `modal-content` each re-implemented the same border, radius and shadow.
 */
export function Tarjeta({ titulo, acciones, children }: Props) {
  return (
    <section className="tarjeta">
      {(titulo || acciones) && (
        <div className="tarjeta-cabecera">
          {titulo && <h2>{titulo}</h2>}
          {acciones}
        </div>
      )}
      {children}
    </section>
  );
}
