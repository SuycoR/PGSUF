import type { ReactNode } from 'react';

interface Props {
  /** Column headings, in order. They get scope="col" so screen readers can relate cells. */
  cabeceras: readonly string[];
  /** Describes the table for assistive technology and for the scrollable region. */
  descripcion: string;
  children: ReactNode;
}

/**
 * Table with an accessible scroll container: the wrapper scrolls sideways on narrow
 * screens, so it needs to be focusable to be reachable with the keyboard alone.
 */
export function Tabla({ cabeceras, descripcion, children }: Props) {
  return (
    <div className="tabla-contenedor" tabIndex={0} role="region" aria-label={descripcion}>
      <table className="tabla">
        <caption className="visualmente-oculto">{descripcion}</caption>
        <thead>
          <tr>
            {cabeceras.map((cabecera) => (
              <th key={cabecera} scope="col">
                {cabecera}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
