import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { CampoPassword } from './CampoPassword';
import { MedidorFortaleza } from './MedidorFortaleza';

function CampoControlado({ error }: { error?: string }) {
  const [valor, setValor] = useState('');
  return (
    <CampoPassword
      id="password"
      label="Contraseña"
      value={valor}
      onChange={setValor}
      autoComplete="new-password"
      error={error}
      ayuda="Al menos 12 caracteres."
    />
  );
}

describe('CampoPassword', () => {
  it('oculta la contraseña y la muestra al pulsar el botón', async () => {
    render(<CampoControlado />);
    const input = screen.getByLabelText(/Contraseña/);

    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('informa el estado del botón para lectores de pantalla', async () => {
    render(<CampoControlado />);

    const boton = screen.getByRole('button', { name: 'Mostrar contraseña' });
    expect(boton).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(boton);
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('muestra la ayuda cuando no hay error', () => {
    render(<CampoControlado />);

    expect(screen.getByText('Al menos 12 caracteres.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Contraseña/)).toHaveAttribute('aria-invalid', 'false');
  });

  it('reemplaza la ayuda por el error y marca el campo como inválido', () => {
    render(<CampoControlado error="La contraseña es obligatoria." />);

    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(screen.queryByText('Al menos 12 caracteres.')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Contraseña/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('escribe en el campo lo que teclea el usuario', async () => {
    render(<CampoControlado />);

    await userEvent.type(screen.getByLabelText(/Contraseña/), 'Clave2026#segura');

    expect(screen.getByLabelText(/Contraseña/)).toHaveValue('Clave2026#segura');
  });
});

describe('MedidorFortaleza', () => {
  it('no evalúa nada cuando el campo está vacío', () => {
    render(<MedidorFortaleza password="" />);

    expect(screen.getByText('Fortaleza: sin evaluar')).toBeInTheDocument();
  });

  it('describe la fortaleza de una contraseña débil y de una fuerte', () => {
    const { unmount } = render(<MedidorFortaleza password="abc" />);
    expect(screen.getByText(/Fortaleza: Muy débil|Fortaleza: Débil/)).toBeInTheDocument();
    unmount();

    render(<MedidorFortaleza password="Clave2026#abcdefgh" />);
    expect(screen.getByText('Fortaleza: Muy fuerte')).toBeInTheDocument();
  });

  it('baja la fortaleza si la contraseña contiene el nombre del usuario', () => {
    render(<MedidorFortaleza password="Rodriguez2026#" nombre="Rodriguez" />);

    expect(screen.getByText(/Fortaleza: (Muy débil|Débil|Aceptable|Fuerte)/)).toBeInTheDocument();
  });
});
