import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pencil, Upload, X } from 'lucide-react';
import { DocCenterActivityItem } from './DocCenterActivityItem';

const meta = {
  component: DocCenterActivityItem,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <div className="w-[480px] p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DocCenterActivityItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Carga: Story = {
  args: {
    icon: Upload,
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    companyName: 'Sacyr Chile',
    text: "cargó 12 documentos de 'Pólizas de Seguro'.",
    timestamp: 'Hace 14 minutos • Pendiente revisión',
  },
};

export const Rechazo: Story = {
  args: {
    icon: X,
    iconBg: 'bg-destructive/10',
    iconColor: 'text-destructive',
    companyName: 'Andes Logística',
    text: ": 'Certificado de Antecedentes' rechazado.",
    timestamp: 'Hace 2 horas • Motivo: Fecha vencida',
  },
};

export const SinEmpresa: Story = {
  args: {
    icon: Pencil,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    text: "Matriz de Riesgos actualizada para 'Trabajos en Altura'.",
    timestamp: 'Ayer, 16:45 • Autor: Admin Central',
  },
};
