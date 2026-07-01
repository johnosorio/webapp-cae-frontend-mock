import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import {
  CargarDocumentoPage,
  type CargarDocumentoPageProps,
} from './CargarDocumentoPage'

function Wrapper(props: CargarDocumentoPageProps) {
  return (
    <MemoryRouter initialEntries={['/proveedores/S-001/documentos/nuevo']}>
      <Routes>
        <Route
          path="/proveedores/:id/documentos/nuevo"
          element={<CargarDocumentoPage {...props} />}
        />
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

// ── 1. Standalone — sin contexto ──────────────────────────────────────────────

export const Standalone_Vacio: Story = {
  args: {},
  play: async ({ canvas }) => {
    // El Wrapper monta la ruta anidada /proveedores/:id/documentos/nuevo, así que
    // useParams().id resuelve el proveedorId y la sección "Tipo de asunto" (chips)
    // se renderiza desde el arranque — incluido el chip "Trabajador". Es el
    // comportamiento correcto: llegar por la ruta de proveedor implica proveedor en contexto.
    await expect(canvas.getByText('Selecciona un proveedor')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Trabajador' })).toBeVisible()
    // Sin tipo de documento ni archivo, el botón de subir sigue deshabilitado.
    await expect(canvas.getByRole('button', { name: /subir documento/i })).toBeDisabled()
  },
}

// ── 2. Contexto proveedor pre-poblado (dimensión Proveedor) ───────────────────

export const ConContexto_DimProveedor: Story = {
  args: {
    contexto: {
      proveedorId: 'p03',
      proveedorNombre: 'Construcciones Levante S.A.',
      proveedorNivelRiesgo: 'B',
      tipoAsunto: 'proveedor',
      esObligatorio: false,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Construcciones Levante S.A.')[0]).toBeVisible()
    // El tipo documental de proveedor no se muestra hasta abrir el Select (Radix
    // monta las opciones en un portal bajo document.body sólo al desplegarlo).
    // Abrir el combo verifica que el filtrado por tipoAsunto='proveedor' expone
    // la opción correcta ("Póliza de Responsabilidad Civil").
    // Dos comboboxes con name vacío: el de proveedor (disabled por contexto fijo) y
    // el Select de tipo de documento. Abrimos el habilitado.
    const tipoDocCombo = canvas
      .getAllByRole('combobox')
      .find((el) => !(el as HTMLButtonElement).disabled)!
    await userEvent.click(tipoDocCombo)
    // El item visible del dropdown es un role="option"; findByText matchearía
    // también el <span> oculto que Radix mantiene para el cálculo de ancho.
    const listbox = within(document.body)
    // toBeInTheDocument (no toBeVisible): el portal de Radix deja los options con
    // estilo no-visible en el entorno de test; basta comprobar que la opción existe.
    await expect(
      await listbox.findByRole('option', { name: 'Póliza de Responsabilidad Civil' }),
    ).toBeInTheDocument()
  },
}

// ── 3. Contexto trabajador riesgo A — OBLIGATORIO ────────────────────────────

export const ConContextoTrabajador_RiesgoA: Story = {
  args: {
    contexto: {
      proveedorId: 'p04',
      proveedorNombre: 'Logística Norte S.L.',
      proveedorNivelRiesgo: 'C',
      tipoAsunto: 'trabajador',
      entidadId: 'W-002',
      entidadNombre: 'Laura Martínez Ruiz',
      nivelRiesgo: 'A',
      nivelRiesgoHeredado: true,
      contratoNombre: 'Contrato Mantenimiento Sur',
      esObligatorio: true,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('NIVEL A')).toBeVisible()
    await expect(canvas.getByText('OBLIGATORIO')).toBeVisible()
    await expect(canvas.getByText(/Heredado de:/)).toBeVisible()
  },
}

// ── 4. Contexto maquinaria ───────────────────────────────────────────────────

export const ConContextoMaquinaria: Story = {
  args: {
    contexto: {
      proveedorId: 'p02',
      proveedorNombre: 'Transportes Centrales S.A.',
      proveedorNivelRiesgo: 'B',
      tipoAsunto: 'maquinaria',
      entidadId: 'M-001',
      entidadNombre: 'Camión Volvo FH · 4872-KLP',
      nivelRiesgo: 'B',
      nivelRiesgoHeredado: true,
      contratoNombre: 'Contrato Obra Norte 2026',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Camión Volvo FH · 4872-KLP')).toBeVisible()
    await expect(canvas.getByText('NIVEL B')).toBeVisible()
    // El tipo documental de maquinaria vive dentro del Select (portal de Radix);
    // sólo aparece al desplegarlo. Abrirlo confirma que el filtrado por
    // tipoAsunto='maquinaria' expone "Certificado ITV".
    // Dos comboboxes con name vacío: el de proveedor (disabled por contexto fijo) y
    // el Select de tipo de documento. Abrimos el habilitado.
    const tipoDocCombo = canvas
      .getAllByRole('combobox')
      .find((el) => !(el as HTMLButtonElement).disabled)!
    await userEvent.click(tipoDocCombo)
    // El item visible del dropdown es un role="option"; findByText matchearía
    // también el <span> oculto que Radix mantiene para el cálculo de ancho.
    const listbox = within(document.body)
    // toBeInTheDocument (no toBeVisible): el portal de Radix deja los options con
    // estilo no-visible en el entorno de test; basta comprobar que la opción existe.
    await expect(
      await listbox.findByRole('option', { name: 'Certificado ITV' }),
    ).toBeInTheDocument()
  },
}

// ── 5. Tipo documental pre-seleccionado (certificado médico) ─────────────────

export const ConContextoTrabajador_TipoDocPreseleccionado: Story = {
  args: {
    contexto: {
      proveedorId: 'p03',
      proveedorNombre: 'Construcciones Levante S.A.',
      proveedorNivelRiesgo: 'B',
      tipoAsunto: 'trabajador',
      entidadId: 'W-001',
      entidadNombre: 'Juan García Pérez',
      nivelRiesgo: 'B',
      nivelRiesgoHeredado: true,
      contratoNombre: 'Contrato Obra Norte 2026',
      tipoDocumentalSlug: 'medical-fitness-certificate',
      esObligatorio: true,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Requiere aprobación del equipo PRL')).toBeVisible()
    await expect(canvas.getByText('OBLIGATORIO')).toBeVisible()
  },
}

// ── 6. Standalone con tipo seleccionado — metadatos dinámicos ────────────────

export const Standalone_TipoSeleccionado_ConMetadatos: Story = {
  args: {
    contexto: {
      proveedorId: 'p03',
      tipoAsunto: 'trabajador',
      tipoDocumentalSlug: 'prl-basic-training',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Metadatos adicionales')).toBeVisible()
  },
}

// ── 7. Archivo ya seleccionado ────────────────────────────────────────────────

export const ArchivoSeleccionado: Story = {
  args: {
    contexto: {
      proveedorId: 'p03',
      tipoAsunto: 'trabajador',
      entidadId: 'W-001',
      entidadNombre: 'Juan García Pérez',
    },
    archivoSimuladoNombre: 'Certificado_Aptitud_v2.pdf',
    archivoSimuladoTamano: '2.4 MB',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Certificado_Aptitud_v2.pdf')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Cambiar archivo' })).toBeVisible()
  },
}

// ── 8. Formulario completo — botón habilitado ────────────────────────────────

export const FormCompleto_ListoParaSubir: Story = {
  args: {
    contexto: {
      proveedorId: 'p02',
      proveedorNombre: 'Transportes Centrales S.A.',
      proveedorNivelRiesgo: 'B',
      tipoAsunto: 'maquinaria',
      entidadId: 'M-001',
      entidadNombre: 'Camión Volvo FH · 4872-KLP',
      nivelRiesgo: 'B',
      nivelRiesgoHeredado: true,
      contratoNombre: 'Contrato Obra Norte 2026',
      tipoDocumentalSlug: 'conformity-certificate',
    },
    archivoSimuladoNombre: 'Declaracion_CE.pdf',
    archivoSimuladoTamano: '1.1 MB',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /subir documento/i })).not.toBeDisabled()
    await expect(canvas.getByText('Declaracion_CE.pdf')).toBeVisible()
  },
}

// ── 9. Estado: subiendo en progreso ──────────────────────────────────────────

export const Subiendo_EnProgreso: Story = {
  args: {
    contexto: {
      proveedorId: 'p03',
      tipoAsunto: 'trabajador',
      entidadId: 'W-001',
      entidadNombre: 'Juan García Pérez',
    },
    estadoUploadInicial: 'uploading',
    archivoSimuladoNombre: 'Certificado_Aptitud_v2.pdf',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Subiendo…')).toBeVisible()
    const btn = canvas.getByRole('button', { name: /subiendo/i })
    await expect(btn).toBeDisabled()
  },
}

// ── 10. Error: archivo demasiado grande ──────────────────────────────────────

export const Error_TamanioArchivo: Story = {
  args: {
    errorArchivoInicial: 'tamano',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('El archivo supera el límite de 25 MB.')).toBeVisible()
  },
}

// ── 11. Error: tipo de archivo no permitido ──────────────────────────────────

export const Error_TipoArchivo: Story = {
  args: {
    errorArchivoInicial: 'tipo',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Formato no permitido. Usa PDF, JPG o PNG.')).toBeVisible()
  },
}
