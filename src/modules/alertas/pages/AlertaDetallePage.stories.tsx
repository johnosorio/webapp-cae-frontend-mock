import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AlertaDetallePage } from './AlertaDetallePage';

const meta = {
  component: AlertaDetallePage,
  tags: ['ai-generated'],
} satisfies Meta<typeof AlertaDetallePage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /detalle de alerta/i })).toBeVisible();
  },
};
