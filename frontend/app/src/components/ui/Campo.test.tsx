import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Campo } from './Campo';
import { Tarjeta } from './Tarjeta';
import { Boton } from './Boton';

function campo(props: { error?: string; ayuda?: string; obligatorio?: boolean }) {
  return render(
    <Campo id="correo" etiqueta="Correo" {...props}>
      <input id="correo" />
    </Campo>,
  );
}

describe('Campo', () => {
  it('asocia la etiqueta con el control', () => {
    campo({});
    expect(screen.getByLabelText('Correo')).toBeInTheDocument();
  });

  it('marca los campos obligatorios', () => {
    campo({ obligatorio: true });
    expect(screen.getByText('Correo').textContent).toContain('*');
  });

  it('muestra la ayuda cuando no hay error', () => {
    campo({ ayuda: 'Use su correo institucional.' });
    expect(screen.getByText('Use su correo institucional.')).toHaveClass('campo-ayuda');
  });

  it('el error reemplaza la ayuda', () => {
    campo({ ayuda: 'Use su correo institucional.', error: 'Correo invalido.' });

    expect(screen.getByText('Correo invalido.')).toHaveClass('campo-error');
    expect(screen.queryByText('Use su correo institucional.')).not.toBeInTheDocument();
  });
});

describe('Tarjeta', () => {
  it('muestra el titulo y las acciones cuando se dan', () => {
    render(
      <Tarjeta titulo="Evidencias" acciones={<Boton pequeno>Subir</Boton>}>
        <p>Contenido</p>
      </Tarjeta>,
    );

    expect(screen.getByRole('heading', { name: 'Evidencias' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Subir' })).toBeInTheDocument();
  });

  it('sin titulo es solo una superficie', () => {
    render(
      <Tarjeta>
        <p>Contenido</p>
      </Tarjeta>,
    );

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByText('Contenido')).toBeInTheDocument();
  });
});
