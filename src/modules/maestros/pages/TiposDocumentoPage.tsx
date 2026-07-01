import { useState } from 'react'
import { useAuth } from '@app/providers/AuthProvider/useAuth'
import { TiposDocumentoTable, type TipoDocumental } from '../components/TiposDocumentoTable'

// TODO: reemplazar con useQuery (GET /document-types)
const TIPOS_INICIAL: TipoDocumental[] = [
  { id: 1,  codigo: 'DOC-EP-001', nombre: 'Declaración Responsable CAE',     dominio: 'Cumplimiento Legal',                bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 4 },
  { id: 2,  codigo: 'DOC-EP-005', nombre: 'Evaluación de Riesgos',            dominio: 'Prevención de Riesgos',             bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'S', renovacionDias: 730, activo: true,  documentosCargados: 4 },
  { id: 3,  codigo: 'DOC-EP-007', nombre: 'Planificación Preventiva',         dominio: 'Seguridad de Proyecto',             bloqueaInicio: 'S', aprobacion: 'N', ocrOpt: 'N', renovacionDias: 730, activo: true,  documentosCargados: 4 },
  { id: 4,  codigo: 'DOC-EP-012', nombre: 'Aptitud Médica (PRL)',             dominio: 'Salud Laboral',                     bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 4 },
  { id: 5,  codigo: 'DOC-EP-022', nombre: 'Mantenimiento de Vehículo',        dominio: 'Maquinaria y Equipos',              bloqueaInicio: 'N', aprobacion: 'N', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 4 },
  { id: 6,  codigo: 'DOC-EP-030', nombre: 'Certificado de Formación',         dominio: 'Formación y Competencias',          bloqueaInicio: 'N', aprobacion: 'S', ocrOpt: 'S', renovacionDias: 180, activo: true,  documentosCargados: 0 },
  { id: 7,  codigo: 'DOC-EP-031', nombre: 'Plan de Emergencia',               dominio: 'Seguridad de Proyecto',             bloqueaInicio: 'S', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 0 },
  { id: 8,  codigo: 'DOC-EP-032', nombre: 'Seguro de Responsabilidad Civil',  dominio: 'Seguros y Responsabilidad Civil',   bloqueaInicio: 'S', aprobacion: 'N', ocrOpt: 'N', renovacionDias: 365, activo: true,  documentosCargados: 0 },
  { id: 9,  codigo: 'DOC-EP-040', nombre: 'Ficha de Datos de Seguridad',      dominio: 'Prevención de Riesgos',             bloqueaInicio: 'N', aprobacion: 'N', ocrOpt: 'S', renovacionDias: 0,   activo: false, documentosCargados: 0 },
  { id: 10, codigo: 'DOC-EP-050', nombre: 'Protocolo de Coordinación',        dominio: 'Coordinación CAE',                  bloqueaInicio: 'N', aprobacion: 'S', ocrOpt: 'N', renovacionDias: 180, activo: true,  documentosCargados: 0 },
]

export function TiposDocumentoPage() {
  const { user } = useAuth()
  const isAdmin = user?.roles?.includes('cae-admin') ?? false

  // Catálogo editable en memoria. El guardado real irá contra el BFF futuro
  // (POST/PUT /document-types); aquí solo mutamos el estado local.
  const [tipos, setTipos] = useState<TipoDocumental[]>(TIPOS_INICIAL)
  const [paginaActual, setPaginaActual] = useState(1)
  const [filasPorPagina, setFilasPorPagina] = useState(15)

  // Alta o edición según el id ya exista en la lista: la tabla genera el id en
  // el alta, así que un id ausente significa elemento nuevo a añadir.
  const handleGuardar = (tipo: TipoDocumental) => {
    setTipos((prev) =>
      prev.some((t) => t.id === tipo.id)
        ? prev.map((t) => (t.id === tipo.id ? tipo : t))
        : [...prev, tipo],
    )
  }

  const handleToggleActivo = (id: number) => {
    setTipos((prev) => prev.map((t) => (t.id === id ? { ...t, activo: !t.activo } : t)))
  }

  const handleEliminar = (id: number) => {
    setTipos((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <TiposDocumentoTable
      tipos={tipos}
      totalTipos={tipos.length}
      paginaActual={paginaActual}
      totalPaginas={Math.max(1, Math.ceil(tipos.length / filasPorPagina))}
      filasPorPagina={filasPorPagina}
      onPaginaChange={setPaginaActual}
      onFilasPorPaginaChange={setFilasPorPagina}
      onGuardar={handleGuardar}
      onToggleActivo={handleToggleActivo}
      onEliminar={handleEliminar}
      readOnly={!isAdmin}
    />
  )
}
