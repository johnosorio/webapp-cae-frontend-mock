import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ProveedoresPage } from './ProveedoresPage';

const meta = {
  component: ProveedoresPage,
  tags: ['ai-generated'],
} satisfies Meta<typeof ProveedoresPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /proveedores/i })).toBeVisible();
  },
};
