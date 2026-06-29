import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AlertasPage } from './AlertasPage';

const meta = {
  component: AlertasPage,
  tags: ['ai-generated'],
} satisfies Meta<typeof AlertasPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /alertas/i })).toBeVisible();
  },
};
