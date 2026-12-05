import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Boton } from './Boton';
import { EstadoCarga } from './EstadoCarga';
import { Tabla } from './Tabla';

describe('Tabla', () => {
  it('pone scope en las cabeceras y hace accesible el contenedor con scroll', () => {
    render(
      <Tabla cabeceras={['Codigo', 'Estado']} descripcion="Mis solicitudes">
        <tr>
          <td>SOL-2026-0001</td>
          <td>Registrada</td>
        </tr>
      </Tabla>,
    );

    for (const cabecera of ['Codigo', 'Estado']) {
      expect(screen.getByRole('columnheader', { name: cabecera })).toHaveAttribute('scope', 'col');
    }
    const region = screen.getByRole('region', { name: 'Mis solicitudes' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('cell', { name: 'SOL-2026-0001' })).toBeInTheDocument();
  });
});

describe('EstadoCarga', () => {
  it('muestra el esqueleto mientras carga, no el contenido', () => {
    const { container } = render(
      <EstadoCarga cargando filasEsqueleto={3}>
        <p>Contenido</p>
      </EstadoCarga>,
    );

    expect(screen.queryByText('Contenido')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.esqueleto')).toHaveLength(3);
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
  });

  it('el error se anuncia y se puede reintentar', async () => {
    const reintentar = vi.fn();
    render(
      <EstadoCarga cargando={false} error="No se pudo cargar." onReintentar={reintentar}>
        <p>Contenido</p>
      </EstadoCarga>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reintentar).toHaveBeenCalledOnce();
  });

  it('sin onReintentar no ofrece el boton', () => {
    render(
      <EstadoCarga cargando={false} error="Fallo.">
        <p>Contenido</p>
      </EstadoCarga>,
    );

    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });

  it('el vacio lleva mensaje y accion', () => {
    render(
      <EstadoCarga cargando={false} vacio mensajeVacio="Aun no tienes solicitudes." accionVacio={<Boton>Nueva</Boton>}>
        <p>Contenido</p>
      </EstadoCarga>,
    );

    expect(screen.getByText('Aun no tienes solicitudes.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva' })).toBeInTheDocument();
    expect(screen.queryByText('Contenido')).not.toBeInTheDocument();
  });

  it('el error tiene prioridad sobre el estado de carga', () => {
    render(
      <EstadoCarga cargando error="Fallo.">
        <p>Contenido</p>
      </EstadoCarga>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument();
  });

  it('con todo resuelto muestra el contenido', async () => {
    function Contenedor() {
      const [cargando, setCargando] = useState(true);
      return (
        <>
          <Boton onClick={() => setCargando(false)}>Terminar</Boton>
          <EstadoCarga cargando={cargando}>
            <p>Contenido</p>
          </EstadoCarga>
        </>
      );
    }
    render(<Contenedor />);

    expect(screen.queryByText('Contenido')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(screen.getByText('Contenido')).toBeInTheDocument();
  });
});
