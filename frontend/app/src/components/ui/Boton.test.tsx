import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Boton } from './Boton';

describe('Boton', () => {
  it('cada variante lleva su clase y todas comparten .btn', () => {
    render(
      <>
        <Boton variante="primario">Guardar</Boton>
        <Boton variante="secundario">Limpiar</Boton>
        <Boton variante="peligro">Rechazar</Boton>
        <Boton>Cancelar</Boton>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Guardar' })).toHaveClass('btn', 'btn-primario');
    expect(screen.getByRole('button', { name: 'Limpiar' })).toHaveClass('btn', 'btn-secundario');
    expect(screen.getByRole('button', { name: 'Rechazar' })).toHaveClass('btn', 'btn-peligro');
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveClass('btn');
  });

  it('es type=button salvo que se pida otro', () => {
    render(
      <>
        <Boton>Normal</Boton>
        <Boton type="submit">Enviar</Boton>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Normal' })).toHaveAttribute('type', 'button');
    expect(screen.getByRole('button', { name: 'Enviar' })).toHaveAttribute('type', 'submit');
  });

  it('al cargar se deshabilita, cambia el texto y lo anuncia', () => {
    render(<Boton cargando etiquetaCargando="Guardando">Guardar</Boton>);

    const boton = screen.getByRole('button');
    expect(boton).toBeDisabled();
    expect(boton).toHaveAttribute('aria-busy', 'true');
    expect(boton).toHaveTextContent('Guardando');
  });

  it('aplica el tamano pequeno y no llama onClick si esta deshabilitado', async () => {
    const alPulsar = vi.fn();
    render(<Boton pequeno disabled onClick={alPulsar}>Quitar</Boton>);

    const boton = screen.getByRole('button', { name: 'Quitar' });
    expect(boton).toHaveClass('btn-pequeno');
    await userEvent.click(boton);
    expect(alPulsar).not.toHaveBeenCalled();
  });
});
