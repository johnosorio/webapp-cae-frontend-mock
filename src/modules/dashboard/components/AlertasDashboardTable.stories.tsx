import type { Meta, StoryObj } from '@storybook/react'
import { fn } from 'storybook/test'
import { AlertasDashboardTable, type ProveedorGroup } from './AlertasDashboardTable'

const meta: Meta<typeof AlertasDashboardTable> = {
  component: AlertasDashboardTable,
  decorators: [
    (Story) => (
      <div className="p-6 max-w-5xl">
        <Story />
      </div>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof AlertasDashboardTable>

const GRUPOS_MOCK: ProveedorGroup[] = [
  {
    id: 'logistica-global',
    nombre: 'Logística Global S.A.',
    alertas: [
      {
        n: 1,
        tipo: 'por_vencer',
        dominio: 'contrato',
        sujetoNombre: 'Contrato V-OUT-012',
        documento: 'Seguro RC',
        vencimiento: '15/11/2023',
        onCargarDocumento: fn(),
      },
      {
        n: 2,
        tipo: 'ausente',
        dominio: 'trabajador',
        sujetoNombre: 'Juan Pérez',
        sujetoDetalle: 'ID: 029384X',
        documento: 'Certificado Médico',
        onCargarDocumento: fn(),
      },
    ],
  },
  {
    id: 'transportes-rapidos',
    nombre: 'Transportes Rápidos S.L.',
    alertas: [
      {
        n: 3,
        tipo: 'caducado',
        dominio: 'maquinaria',
        sujetoNombre: '1234-BBB',
        sujetoDetalle: 'Volvo FH16',
        documento: 'ITV',
        vencimiento: '01/10/2023',
        onCargarDocumento: fn(),
      },
    ],
  },
]

export const Default: Story = {
  args: {
    grupos: GRUPOS_MOCK,
    totalAlertas: 24,
    paginaActual: 1,
    totalPaginas: 8,
  },
}

export const SoloCalucadas: Story = {
  name: 'Solo alertas caducadas',
  args: {
    grupos: [
      {
        id: 'servicios-integrales',
        nombre: 'Servicios Integrales S.L.',
        alertas: [
          {
            n: 1,
            tipo: 'caducado',
            dominio: 'maquinaria',
            sujetoNombre: '5678-XYZ',
            sujetoDetalle: 'Mercedes Sprinter',
            documento: 'Seguro de vehículo',
            vencimiento: '03/03/2023',
          },
          {
            n: 2,
            tipo: 'caducado',
            dominio: 'trabajador',
            sujetoNombre: 'María García',
            sujetoDetalle: 'ID: 112233A',
            documento: 'Formación PRL',
            vencimiento: '15/01/2023',
          },
        ],
      },
    ],
    totalAlertas: 2,
    paginaActual: 1,
    totalPaginas: 1,
  },
}

export const SinResultados: Story = {
  name: 'Sin resultados — búsqueda sin coincidencias',
  args: {
    grupos: [],
    totalAlertas: 0,
    paginaActual: 1,
    totalPaginas: 1,
    filtroProveedor: 'zzz-sin-coincidencias',
    onFiltroProveedorChange: fn(),
    onBuscar: fn(),
  },
}

export const ConFiltroProveedor: Story = {
  name: 'Con filtro de proveedor activo',
  args: {
    grupos: GRUPOS_MOCK,
    totalAlertas: 24,
    paginaActual: 1,
    totalPaginas: 8,
    filtroProveedor: 'Logística',
    onFiltroProveedorChange: fn(),
    onBuscar: fn(),
  },
}

export const SinPaginacion: Story = {
  name: 'Página única (sin paginación)',
  args: {
    grupos: [
      {
        id: 'obras-norte',
        nombre: 'Obras y Reformas Norte S.A.',
        alertas: [
          {
            n: 1,
            tipo: 'por_vencer',
            dominio: 'contrato',
            sujetoNombre: 'Contrato marco 2023',
            documento: 'Seguro RC',
            vencimiento: '30/12/2023',
          },
          {
            n: 2,
            tipo: 'ausente',
            dominio: 'trabajador',
            sujetoNombre: 'Pedro López',
            sujetoDetalle: 'ID: 998877B',
            documento: 'Reconocimiento médico',
          },
        ],
      },
    ],
    totalAlertas: 2,
    paginaActual: 1,
    totalPaginas: 1,
  },
}
