import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { MemoryRouter } from 'react-router-dom';
import { GlobalSearch } from './GlobalSearch';
import { MOCK_SEARCH_RESULTS } from './GlobalSearch.mock';

const meta = {
  component: GlobalSearch,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="p-6 w-96">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof GlobalSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Todos los tipos de entidad (default). */
export const TodosLosTipos: Story = {
  args: { resultados: MOCK_SEARCH_RESULTS },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('combobox');
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute('aria-expanded', 'false');
  },
};

/** Solo proveedores — el placeholder y resultados se limitan al tipo. */
export const SoloProveedores: Story = {
  args: {
    tiposBusqueda: ['proveedor'],
    resultados: MOCK_SEARCH_RESULTS,
  },
};

/** Proveedores y trabajadores — combinación habitual en vista de proveedor. */
export const ProveedoresYTrabajadores: Story = {
  args: {
    tiposBusqueda: ['proveedor', 'trabajador'],
    resultados: MOCK_SEARCH_RESULTS,
  },
};

/** Búsqueda sin resultados — muestra el estado vacío. */
export const SinResultados: Story = {
  args: { resultados: [] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'xyz');
    await expect(canvas.getByText(/sin resultados/i)).toBeVisible();
  },
};

/** Muestra resultados al escribir. */
export const ConResultadosAbierto: Story = {
  args: { resultados: MOCK_SEARCH_RESULTS },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'log');
    await expect(canvas.getByRole('listbox')).toBeVisible();
  },
};
