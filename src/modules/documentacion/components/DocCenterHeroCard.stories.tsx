import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router-dom';
import { DocCenterHeroCard } from './DocCenterHeroCard';

const meta = {
  component: DocCenterHeroCard,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-[640px] p-6">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DocCenterHeroCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    badge: 'Módulo Principal',
    title: 'Repositorio de Documentos',
    description:
      'Consulta todos los documentos cargados, filtra por nombre, proveedor o fecha, y aprueba o rechaza directamente desde el repositorio central.',
    imageSrc: '/hero-documents.png',
    ctaLabel: 'Acceder al Gestor',
    ctaTo: '/proveedores',
  },
};

export const SinImagen: Story = {
  args: {
    badge: 'Módulo Principal',
    title: 'Repositorio de Documentos',
    description:
      'Consulta todos los documentos cargados, filtra por nombre, proveedor o fecha, y aprueba o rechaza directamente desde el repositorio central.',
    ctaLabel: 'Acceder al Gestor',
    ctaTo: '/proveedores',
  },
};
