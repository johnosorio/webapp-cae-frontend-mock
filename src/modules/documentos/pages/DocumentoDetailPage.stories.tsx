import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import {
  DocumentoDetailPage,
  type DocumentoDetailPageProps,
  type DocumentoDetalle,
} from './DocumentoDetailPage'

function Wrapper(props: DocumentoDetailPageProps) {
  return (
    <MemoryRouter initialEntries={['/documentos/DOC-EP-001']}>
      <Routes>
        <Route path="/documentos/:id" element={<DocumentoDetailPage {...props} />} />
      </Routes>
    </MemoryRouter>
  )
}

const meta = {
  component: Wrapper,
  tags: ['autodocs'],
} satisfies Meta<typeof Wrapper>

export default meta
type Story = StoryObj<typeof meta>

// TODO: reemplazar con useQuery
const DOC_APROBADO: DocumentoDetalle = {
  id: 'DOC-EP-001',
  codigo: 'DOC-EP-001',
  tipoDocumento: 'Certificado de Aptitud Médica',
  tipoRequiereAprobacion: 'S',
  estado: 'APROBADO',
  sujetoNombre: 'Juan García Pérez',
  tipoSujeto: 'Trabajador',
  entidadId: 'W-001',
  tipoDocumentalSlug: 'medical-fitness-certificate',
  contratista: 'Construcciones Levante S.A.',
  proveedorId: 'p03',
  nivelRiesgo: 'B',
  origenCarga: 'usuario',
  subidoPor: 'María López',
  versionActual: 'v2',
  nombreArchivo: 'Certificado_Aptitud_Medica_v2.pdf',
  tipoContenido: 'pdf',
  metadatos: [
    { key: 'Versión actual', value: 'v2', mono: true },
    { key: 'Tamaño', value: '2.4 MB', mono: true },
    { key: 'Válido hasta', value: '15/06/2027', vigencia: true },
    { key: 'Fecha subida', value: '15/06/2026' },
  ],
  historialVersiones: [
    {
      version: 'v2',
      estado: 'APROBADO',
      fecha: '15/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: true,
      revisor: 'Carlos Mendoza',
      fechaRevision: '17/06/2026',
    },
    {
      version: 'v1',
      estado: 'RECHAZADO',
      fecha: '02/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: false,
      revisor: 'Carlos Mendoza',
      fechaRevision: '05/06/2026',
      motivoVersion: 'La firma del médico no es legible',
    },
  ],
}

// TODO: reemplazar con useQuery
const DOC_PENDIENTE: DocumentoDetalle = {
  ...DOC_APROBADO,
  estado: 'PENDIENTE',
  historialVersiones: [
    {
      version: 'v2',
      estado: 'PENDIENTE',
      fecha: '15/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: true,
    },
    {
      version: 'v1',
      estado: 'RECHAZADO',
      fecha: '02/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: false,
      revisor: 'Carlos Mendoza',
      fechaRevision: '05/06/2026',
      motivoVersion: 'La firma del médico no es legible',
    },
  ],
}

// TODO: reemplazar con useQuery
// tipoRequiereAprobacion: 'N' → los botones Aprobar/Rechazar no deben aparecer.
const DOC_RECHAZADO: DocumentoDetalle = {
  ...DOC_APROBADO,
  estado: 'RECHAZADO',
  tipoRequiereAprobacion: 'N',
  motivoRechazo: 'El certificado presenta una fecha de emisión ilegible y carece de firma del facultativo.',
  revisorRechazo: 'Carlos Ruiz',
  historialVersiones: [
    {
      version: 'v2',
      estado: 'RECHAZADO',
      fecha: '15/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: true,
      revisor: 'Carlos Ruiz',
      fechaRevision: '18/06/2026',
      motivoVersion: 'El certificado presenta una fecha de emisión ilegible y carece de firma del facultativo.',
    },
    {
      version: 'v1',
      estado: 'CADUCADO',
      fecha: '02/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: false,
    },
  ],
}

// TODO: reemplazar con useQuery
const DOC_CADUCADO: DocumentoDetalle = {
  ...DOC_APROBADO,
  estado: 'CADUCADO',
  metadatos: [
    { key: 'Versión actual', value: 'v2', mono: true },
    { key: 'Tamaño', value: '2.4 MB', mono: true },
    { key: 'Válido hasta', value: '01/05/2026', vigencia: true },
    { key: 'Fecha subida', value: '15/06/2025' },
  ],
  historialVersiones: [
    {
      version: 'v2',
      estado: 'CADUCADO',
      fecha: '15/06/2025',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: true,
    },
  ],
}

// TODO: reemplazar con useQuery
// origenCarga: 'api' + subidoPor: null → muestra el badge "Subido vía API".
const DOC_ZIP: DocumentoDetalle = {
  ...DOC_APROBADO,
  tipoContenido: 'no-previsualizable',
  nombreArchivo: 'Documentacion_Tecnica.zip',
  origenCarga: 'api',
  subidoPor: null,
  metadatos: [
    { key: 'Versión actual', value: 'v2', mono: true },
    { key: 'Tamaño', value: '18.7 MB', mono: true },
    { key: 'Válido hasta', value: '15/06/2027', vigencia: true },
    { key: 'Fecha subida', value: '15/06/2026' },
  ],
  historialVersiones: [
    {
      version: 'v2',
      estado: 'APROBADO',
      fecha: '15/06/2026',
      origenCarga: 'api',
      autor: null,
      esActiva: true,
    },
  ],
}

// TODO: reemplazar con useQuery
const DOC_CARGANDO: DocumentoDetalle = { ...DOC_APROBADO, tipoContenido: 'cargando' }

// TODO: reemplazar con useQuery
const DOC_ERROR: DocumentoDetalle = { ...DOC_APROBADO, tipoContenido: 'error' }

export const RolPrl_Aprobado: Story = {
  args: { doc: DOC_APROBADO, isAdmin: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Certificado de Aptitud Médica')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Aprobar' })).toBeNull()
  },
}

export const Admin_Pendiente: Story = {
  args: { doc: DOC_PENDIENTE, isAdmin: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Aprobar' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Rechazar' })).toBeVisible()
  },
}

export const Modal_Aprobar: Story = {
  args: { doc: DOC_PENDIENTE, isAdmin: true, defaultModal: 'aprobar' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: /confirmar aprobación/i })).toBeVisible()
  },
}

export const Modal_Rechazar_Error: Story = {
  args: { doc: DOC_PENDIENTE, isAdmin: true, defaultModal: 'rechazar' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Confirmar rechazo' }))
    await expect(canvas.getByText('El motivo es obligatorio')).toBeVisible()
  },
}

export const Aprobado_Con_Historial: Story = {
  args: { doc: DOC_APROBADO, isAdmin: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Historial de versiones')).toBeVisible()
    await expect(canvas.getByText('Revisado por Carlos Mendoza · 17/06/2026')).toBeVisible()
    await expect(canvas.getByText('activa')).toBeVisible()
  },
}

export const Rechazado: Story = {
  args: { doc: DOC_RECHAZADO, isAdmin: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/carece de firma del facultativo/i)).toBeVisible()
    // tipoRequiereAprobacion: 'N' → sin botones de aprobación pese a ser admin.
    await expect(canvas.queryByRole('button', { name: 'Aprobar' })).toBeNull()
    await expect(canvas.queryByRole('button', { name: 'Rechazar' })).toBeNull()
  },
}

export const Caducado: Story = {
  args: { doc: DOC_CADUCADO, isAdmin: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Este documento ha caducado y requiere renovación inmediata'),
    ).toBeVisible()
  },
}

export const No_Previsualizable: Story = {
  args: { doc: DOC_ZIP, isAdmin: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Formato no previsualizable')).toBeVisible()
    await expect(canvas.getByText('Documentacion_Tecnica.zip')).toBeVisible()
    await expect(canvas.getAllByText('Subido vía API')[0]).toBeVisible()
  },
}

export const Loading_Skeleton: Story = {
  args: { doc: DOC_CARGANDO, isAdmin: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Certificado de Aptitud Médica')).toBeVisible()
  },
}

export const Error_Carga: Story = {
  args: { doc: DOC_ERROR, isAdmin: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No se pudo cargar el documento')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Reintentar' })).toBeVisible()
  },
}
