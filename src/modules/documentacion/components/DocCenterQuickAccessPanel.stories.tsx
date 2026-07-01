import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileUp, Users } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { DocCenterQuickAccessPanel } from './DocCenterQuickAccessPanel';
import type { QuickAccessItemData } from './DocCenterQuickAccessItem';

const QUICK_ACCESS_ITEMS: QuickAccessItemData[] = [
  {
    icon: Users,
    title: 'Listado de Proveedores',
    description:
      'Consulta y gestiona el cumplimiento de toda tu base de proveedores',
    to: '/proveedores',
  },
  {
    icon: FileUp,
    title: 'Cargar Documento',
    description: 'Sube nuevos archivos para validación técnica',
    to: '/proveedores',
  },
];

const meta = {
  component: DocCenterQuickAccessPanel,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="max-w-md p-6">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DocCenterQuickAccessPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    items: QUICK_ACCESS_ITEMS,
  },
};

export const SinAccesos: Story = {
  args: {
    items: [],
  },
};
