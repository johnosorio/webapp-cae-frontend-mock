import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from './DashboardPage';

const meta = {
  component: DashboardPage,
  // DashboardPage usa useNavigate() (onCargarDocumento) → necesita contexto de Router.
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="min-h-screen bg-background">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DashboardPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: /dashboard de alertas/i }),
    ).toBeVisible();
  },
};
