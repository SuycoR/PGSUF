import { fortalezaPassword } from '../auth/politicaPassword';

interface Props {
  password: string;
  correo?: string;
  nombre?: string;
}

const TRAMOS = [1, 2, 3, 4];

/**
 * Live strength meter drawn with four CSS bars: no chart library and no extra dependency.
 * The bars are decorative; the text next to them is what assistive technology reads.
 */
export function MedidorFortaleza({ password, correo = '', nombre = '' }: Props) {
  const { nivel, etiqueta } = fortalezaPassword(password, correo, nombre);

  return (
    <div className="medidor">
      <div className="medidor-barras" aria-hidden="true">
        {TRAMOS.map((tramo) => (
          <span
            key={tramo}
            className={`medidor-barra ${tramo <= nivel ? `medidor-barra-n${nivel}` : ''}`}
          />
        ))}
      </div>
      {/* aria-live announces changes without taking the "status" role, which pages use for alerts. */}
      <span className="medidor-etiqueta" aria-live="polite">
        {password ? `Fortaleza: ${etiqueta}` : 'Fortaleza: sin evaluar'}
      </span>
    </div>
  );
}
