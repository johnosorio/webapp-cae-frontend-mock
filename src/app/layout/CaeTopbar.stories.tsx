import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import { mswHandlers } from '../../../.storybook/msw-handlers';
import { CaeTopbar } from './CaeTopbar';

const withRouter = (initialPath: string) =>
  (Story: React.ComponentType) => (
    <MemoryRouter initialEntries={[initialPath]}>
      <SidebarProvider>
        <div className="w-full">
          <Routes>
            <Route path="*" element={<Story />} />
          </Routes>
        </div>
      </SidebarProvider>
    </MemoryRouter>
  );

const meta = {
  component: CaeTopbar,
  tags: ['ai-generated'],
  parameters: {
    msw: { handlers: [...mswHandlers.auth, ...mswHandlers.notificaciones] },
  },
} satisfies Meta<typeof CaeTopbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Topbar completo en ruta /dashboard — título, buscador, campana, perfil. */
export const Dashboard: Story = {
  decorators: [withRouter('/dashboard')],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('combobox')).toBeVisible();
  },
};

/** Topbar en ruta /proveedores — el título cambia automáticamente. */
export const Proveedores: Story = {
  decorators: [withRouter('/proveedores')],
};

/** Topbar en ficha de proveedor. */
export const FichaProveedor: Story = {
  decorators: [withRouter('/proveedores/p1')],
};

/** Sin notificaciones — campana sin badge. */
export const SinNotificaciones: Story = {
  decorators: [withRouter('/dashboard')],
  parameters: {
    msw: { handlers: [...mswHandlers.auth, ...mswHandlers.notificacionesVacio] },
  },
};
