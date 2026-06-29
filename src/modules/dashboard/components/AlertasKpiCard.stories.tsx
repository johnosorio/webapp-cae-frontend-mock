import type { Meta, StoryObj } from '@storybook/react-vite';
import { AlertasKpiCard } from './AlertasKpiCard';

const meta = {
  component: AlertasKpiCard,
  tags: ['ai-generated'],
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AlertasKpiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Alertas Activas',
    total: 24,
    variant: 'default',
    items: [
      { label: 'caducados', value: 12, colorCls: 'text-muted-foreground' },
      { label: 'ausentes', value: 8, colorCls: 'text-muted-foreground' },
    ],
  },
};

export const Warning: Story = {
  args: {
    label: 'Alertas Activas',
    total: 24,
    variant: 'warning',
    items: [
      { label: 'caducados', value: 12, colorCls: 'text-amber-500' },
      { label: 'ausentes', value: 8, colorCls: 'text-amber-500' },
    ],
  },
};

export const Critical: Story = {
  args: {
    label: 'Alertas Activas',
    total: 24,
    variant: 'critical',
    items: [
      { label: 'caducados', value: 12, colorCls: 'text-destructive' },
      { label: 'ausentes', value: 8, colorCls: 'text-destructive' },
    ],
  },
};

export const SinAlertas: Story = {
  args: {
    label: 'Alertas Activas',
    total: 0,
    variant: 'default',
    items: [],
  },
};
