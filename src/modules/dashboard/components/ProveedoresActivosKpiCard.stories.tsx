import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProveedoresActivosKpiCard } from './ProveedoresActivosKpiCard';

const meta = {
  component: ProveedoresActivosKpiCard,
  tags: ['ai-generated'],
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProveedoresActivosKpiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { count: 145 },
};

export const Cero: Story = {
  args: { count: 0 },
};
