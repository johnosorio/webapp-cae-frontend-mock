import type { Meta, StoryObj } from '@storybook/react-vite';
import { ComplianceKpiCard } from './DashboardKpiCard';

const meta = {
  component: ComplianceKpiCard,
  tags: ['ai-generated'],
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ComplianceKpiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Compliant: Story = {
  args: {
    label: 'Cumplimiento Global',
    value: 85,
    total: 100,
    variant: 'compliant',
  },
};

export const Warning: Story = {
  args: {
    label: 'Documentos Vigentes',
    value: 52,
    total: 100,
    variant: 'warning',
  },
};

export const Critical: Story = {
  args: {
    label: 'Alertas Críticas',
    value: 18,
    total: 100,
    variant: 'critical',
  },
};

export const WithTrend: Story = {
  args: {
    label: 'Cumplimiento Global',
    value: 85,
    total: 100,
    variant: 'compliant',
  },
};
