import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { MemoryRouter } from 'react-router-dom';
import { mswHandlers } from '../../../.storybook/msw-handlers';
import { CaeNotificacionesBell } from './CaeNotificacionesBell';

const meta = {
  component: CaeNotificacionesBell,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="flex items-center justify-center p-8">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof CaeNotificacionesBell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Campana con notificaciones pendientes — muestra badge con conteo. */
export const ConNotificaciones: Story = {
  parameters: { msw: { handlers: mswHandlers.notificaciones } },
  play: async ({ canvas }) => {
    const btn = await canvas.findByRole('button');
    await expect(btn).toBeVisible();
  },
};

/** Campana sin notificaciones — sin badge. */
export const SinNotificaciones: Story = {
  parameters: { msw: { handlers: mswHandlers.notificacionesVacio } },
  play: async ({ canvas }) => {
    const btn = await canvas.findByRole('button');
    await expect(btn).toBeVisible();
  },
};
