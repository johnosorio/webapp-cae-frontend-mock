import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CategoriaDocBadge } from './categoria-doc-badge';

const meta = {
  component: CategoriaDocBadge,
  tags: ['ai-generated'],
} satisfies Meta<typeof CategoriaDocBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Certificado: Story = {
  args: { categoria: 'CERTIFICADO' },
  play: async ({ canvas }) => {
    const badge = canvas.getByText('Certificado');
    await expect(badge).toBeVisible();
  },
};

export const Trabajador: Story = {
  args: { categoria: 'TRABAJADOR' },
};

export const Vehiculo: Story = {
  args: { categoria: 'VEHICULO' },
};

export const Unknown: Story = {
  args: { categoria: 'DESCONOCIDO' },
  play: async ({ canvas }) => {
    // Categoría desconocida: el componente devuelve null, nada se renderiza.
    await expect(canvas.queryByRole('generic')).toBeNull();
  },
};

export const Null: Story = {
  args: { categoria: null },
};
