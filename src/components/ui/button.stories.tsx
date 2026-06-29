import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Button } from './button';

const meta = {
  component: Button,
  tags: ['ai-generated'],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'Guardar' },
  play: async ({ canvas }) => {
    const btn = canvas.getByRole('button', { name: /guardar/i });
    await expect(btn).toBeVisible();
    await expect(btn).not.toBeDisabled();
  },
};

// CssCheck: la variante default usa bg-primary → --primary: #003399 → rgb(0,51,153).
// Si el CSS global no cargó, getComputedStyle devuelve un valor vacío o distinto.
export const CssCheck: Story = {
  args: { children: 'Comprobar CSS' },
  play: async ({ canvas }) => {
    const btn = canvas.getByRole('button', { name: /comprobar css/i });
    const bg = getComputedStyle(btn).backgroundColor;
    await expect(bg).toBe('rgb(0, 51, 153)');
  },
};

export const Destructive: Story = {
  args: { children: 'Eliminar', variant: 'destructive' },
};

export const Outline: Story = {
  args: { children: 'Cancelar', variant: 'outline' },
};

export const Secondary: Story = {
  args: { children: 'Secundario', variant: 'secondary' },
};

export const Ghost: Story = {
  args: { children: 'Ghost', variant: 'ghost' },
};

export const Small: Story = {
  args: { children: 'Pequeño', size: 'sm' },
};

export const Large: Story = {
  args: { children: 'Grande', size: 'lg' },
};

export const Disabled: Story = {
  args: { children: 'Deshabilitado', disabled: true },
  play: async ({ canvas }) => {
    const btn = canvas.getByRole('button', { name: /deshabilitado/i });
    await expect(btn).toBeDisabled();
  },
};
