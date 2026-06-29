import type { Meta, StoryObj } from '@storybook/react-vite';
import { RevisionesPendientesKpiCard } from './RevisionesPendientesKpiCard';

const meta = {
  component: RevisionesPendientesKpiCard,
  tags: ['ai-generated'],
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RevisionesPendientesKpiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { count: 15 },
};

export const Cero: Story = {
  args: { count: 0 },
};
