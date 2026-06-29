import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './badge';

const meta = {
  component: Badge,
  tags: ['ai-generated'],
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'Activo' },
};

export const Secondary: Story = {
  args: { children: 'Pendiente', variant: 'secondary' },
};

export const Destructive: Story = {
  args: { children: 'Error', variant: 'destructive' },
};

export const Outline: Story = {
  args: { children: 'Borrador', variant: 'outline' },
};
