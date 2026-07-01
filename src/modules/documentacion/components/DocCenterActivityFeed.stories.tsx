import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pencil, Upload, X } from 'lucide-react';
import { fn } from 'storybook/test';
import { DocCenterActivityFeed } from './DocCenterActivityFeed';
import type { ActivityItemData } from './DocCenterActivityItem';

const ACTIVITY_ITEMS: ActivityItemData[] = [
  {
    icon: Upload,
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    companyName: 'Sacyr Chile',
    text: "cargó 12 documentos de 'Pólizas de Seguro'.",
    timestamp: 'Hace 14 minutos • Pendiente revisión',
  },
  {
    icon: X,
    iconBg: 'bg-destructive/10',
    iconColor: 'text-destructive',
    companyName: 'Andes Logística',
    text: ": 'Certificado de Antecedentes' rechazado.",
    timestamp: 'Hace 2 horas • Motivo: Fecha vencida',
  },
  {
    icon: Pencil,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    text: "Matriz de Riesgos actualizada para 'Trabajos en Altura'.",
    timestamp: 'Ayer, 16:45 • Autor: Admin Central',
  },
];

const meta = {
  component: DocCenterActivityFeed,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <div className="max-w-2xl p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DocCenterActivityFeed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    items: ACTIVITY_ITEMS,
    onVerTodo: fn(),
  },
};

export const SinActividad: Story = {
  args: {
    items: [],
    onVerTodo: fn(),
  },
};
