import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PATHS } from '@app/routes/paths'
import {
  ListadoProveedoresTable,
  type FiltrosProveedores,
  type ProveedorListItem,
} from '../components/ListadoProveedoresTable'

// TODO: reemplazar con useQuery → GET /bff/suppliers?page=&q=&dimension=&nivelRiesgo=
const PROVEEDORES_MOCK: ProveedorListItem[] = [
  { id: 'p01', razonSocial: 'Iberia Automoción S.L.', cif: 'B12345678', nivelRiesgo: 'A', cumplimiento: 'no_cumple' },
  { id: 'p02', razonSocial: 'Transportes Centrales S.A.', cif: 'A87654321', nivelRiesgo: 'B', cumplimiento: 'cumple' },
  { id: 'p03', razonSocial: 'Soluciones Logísticas Levante', cif: 'B99887766', nivelRiesgo: 'C', cumplimiento: 'cumple' },
  { id: 'p04', razonSocial: 'Extintores del Cabo', cif: 'A11223344', nivelRiesgo: 'D', cumplimiento: 'no_cumple' },
  { id: 'p05', razonSocial: 'Mantenimientos Metalúrgicos', cif: 'B55443322', nivelRiesgo: 'B', cumplimiento: 'cumple' },
  { id: 'p06', razonSocial: 'Logística Global S.A.', cif: 'B12345679', nivelRiesgo: 'A', cumplimiento: 'no_cumple' },
  { id: 'p07', razonSocial: 'Transportes Rápidos S.L.', cif: 'B98765432', nivelRiesgo: 'B', cumplimiento: 'cumple' },
  { id: 'p08', razonSocial: 'Obras y Reformas Norte S.A.', cif: 'A11223345', nivelRiesgo: 'A', cumplimiento: 'no_cumple' },
  { id: 'p09', razonSocial: 'Servicios Integrales del Sur', cif: 'B55667788', nivelRiesgo: 'C', cumplimiento: 'cumple' },
  { id: 'p10', razonSocial: 'Grúas Portátiles S.L.', cif: 'B66778899', nivelRiesgo: 'B', cumplimiento: 'no_cumple' },
  { id: 'p11', razonSocial: 'Electricidad Industrial Muñoz', cif: 'A22334455', nivelRiesgo: 'D', cumplimiento: 'cumple' },
  { id: 'p12', razonSocial: 'Construcciones Aranda S.A.', cif: 'B33445566', nivelRiesgo: 'A', cumplimiento: 'no_cumple' },
  { id: 'p13', razonSocial: 'Seguridad Integral Norte', cif: 'A44556677', nivelRiesgo: 'B', cumplimiento: 'cumple' },
  { id: 'p14', razonSocial: 'Mantenimientos Generales Pérez', cif: 'B77889900', nivelRiesgo: 'C', cumplimiento: 'cumple' },
  { id: 'p15', razonSocial: 'Distribuciones Almería S.L.', cif: 'B88990011', nivelRiesgo: 'B', cumplimiento: 'no_cumple' },
]

const PAGE_SIZE = 5

function applyFiltros(items: ProveedorListItem[], filtros: FiltrosProveedores): ProveedorListItem[] {
  return items.filter((p) => {
    const texto = filtros.texto.toLowerCase()
    if (texto && !p.razonSocial.toLowerCase().includes(texto) && !p.cif.toLowerCase().includes(texto)) {
      return false
    }
    if (filtros.cumplimiento && p.cumplimiento !== filtros.cumplimiento) return false
    if (filtros.nivelRiesgo && p.nivelRiesgo !== filtros.nivelRiesgo) return false
    return true
  })
}

export function ProveedoresPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const qInicial = searchParams.get('q') ?? ''

  const [filtros, setFiltros] = useState<FiltrosProveedores>({
    texto: qInicial,
    cumplimiento: '',
    nivelRiesgo: '',
  })
  const [paginaActual, setPaginaActual] = useState(1)

  const filtrados = applyFiltros(PROVEEDORES_MOCK, filtros)
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE))
  const pagina = Math.min(paginaActual, totalPaginas)
  const proveedoresPagina = filtrados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE)

  function handleBuscar(f: FiltrosProveedores) {
    setFiltros(f)
    setPaginaActual(1)
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Cabecera */}
      <div>
        <nav className="mb-1 flex items-center gap-1 text-sm text-muted-foreground">
          <span>Documentación</span>
          <span>/</span>
          <span className="font-medium text-foreground">Listado de Proveedores</span>
        </nav>
        <h1 className="text-3xl font-bold">Listado de Proveedores</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitorización y gestión del cumplimiento normativo de la cadena de suministro.
        </p>
      </div>

      {/* Tabla con filtros */}
      <ListadoProveedoresTable
        proveedores={proveedoresPagina}
        total={filtrados.length}
        paginaActual={pagina}
        totalPaginas={totalPaginas}
        filtroTexto={filtros.texto}
        filtroCumplimiento={filtros.cumplimiento}
        filtroNivelRiesgo={filtros.nivelRiesgo}
        onBuscar={handleBuscar}
        onPaginaChange={setPaginaActual}
        onVerFicha={(id) => navigate(PATHS.PROVEEDOR_DETAIL.replace(':id', id))}
      />
    </div>
  )
}
