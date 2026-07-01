import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileUp, Users } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { fn } from 'storybook/test';
import { DocCenterQuickAccessItem } from './DocCenterQuickAccessItem';

const meta = {
  component: DocCenterQuickAccessItem,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-96 p-6">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DocCenterQuickAccessItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ConLink: Story = {
  args: {
    icon: Users,
    title: 'Listado de Proveedores',
    description:
      'Consulta y gestiona el cumplimiento de toda tu base de proveedores',
    to: '/proveedores',
  },
};

export const ConOnClick: Story = {
  args: {
    icon: FileUp,
    title: 'Cargar Documento',
    description: 'Sube nuevos archivos para validación técnica',
    onClick: fn(),
  },
};
