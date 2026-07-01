import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { MemoryRouter } from 'react-router-dom';
import { CentroDocumentacionPage } from './CentroDocumentacionPage';

const meta = {
  component: CentroDocumentacionPage,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="min-h-screen bg-background">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof CentroDocumentacionPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: /centro de documentación/i }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: /repositorio de documentos/i }),
    ).toBeVisible();
  },
};
