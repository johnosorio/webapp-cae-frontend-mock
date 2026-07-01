import type { Meta, StoryObj } from '@storybook/react-vite';
import { ClipboardCheck, ListChecks } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { DocCenterModuleCard } from './DocCenterModuleCard';

const meta = {
  component: DocCenterModuleCard,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-80 p-6">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DocCenterModuleCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ConLink: Story = {
  args: {
    icon: ListChecks,
    title: 'Matriz Normativa',
    description:
      'Motor de lógica legal para requisitos por nivel de riesgo y tipo de actividad.',
    linkLabel: 'Configurar Reglas',
    linkTo: '/maestros/matriz-normativa',
  },
};

export const ConBadgeUrgente: Story = {
  args: {
    icon: ClipboardCheck,
    title: 'Cola de Revisión',
    description:
      'Validación técnica de documentos pendientes. Flujo de aprobación para analistas.',
    urgentBadge: '8 Urgentes',
  },
};
