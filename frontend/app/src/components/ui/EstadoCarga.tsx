import type { ReactNode } from 'react';

import { Boton } from './Boton';

interface Props {
  cargando: boolean;
  error?: string | null;
  /** True when the request already answered and brought nothing. */
  vacio?: boolean;
  mensajeVacio?: string;
  /** Offered next to the empty message, e.g. "New request" or "Clear filters". */
  accionVacio?: ReactNode;
  onReintentar?: () => void;
  /** Skeleton rows drawn while loading, matching the shape of the content. */
  filasEsqueleto?: number;
  children: ReactNode;
}

/**
 * The three states every screen needs and most of them were missing: while loading, the
 * lists used to render nothing at all, and an error had no way back other than reloading
 * the page by hand.
 */
export function EstadoCarga({
  cargando,
  error,
  vacio = false,
  mensajeVacio = 'No hay nada que mostrar.',
  accionVacio,
  onReintentar,
  filasEsqueleto = 4,
  children,
}: Props) {
  if (error) {
    return (
      <div className="estado-bloque" role="alert">
        <p>{error}</p>
        {onReintentar && (
          <Boton variante="secundario" onClick={onReintentar}>
            Reintentar
          </Boton>
        )}
      </div>
    );
  }

  if (cargando) {
    return (
      <div aria-busy="true" aria-live="polite">
        <span className="visualmente-oculto">Cargando…</span>
        {Array.from({ length: filasEsqueleto }, (_, i) => (
          <span key={i} className="esqueleto esqueleto-fila" aria-hidden="true" />
        ))}
      </div>
    );
  }

  if (vacio) {
    return (
      <div className="estado-bloque">
        <p className="vacio">{mensajeVacio}</p>
        {accionVacio}
      </div>
    );
  }

  return <>{children}</>;
}
