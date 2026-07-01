import type { SearchResult } from './GlobalSearch';

// Seleccionar un proveedor desde la búsqueda navega al Listado de Proveedores
// prefiltrado por nombre (?q=). Cuando exista el Detalle de Proveedor se puede
// cambiar a /proveedores/:id.
export const MOCK_SEARCH_RESULTS: SearchResult[] = [
  // Proveedores → listado prefiltrado por razón social
  { id: 'p1', tipo: 'proveedor', nombre: 'Logística Global S.A.', detalle: 'B12345678 · Nivel riesgo: Alto', href: '/proveedores?q=Log%C3%ADstica+Global' },
  { id: 'p2', tipo: 'proveedor', nombre: 'Transportes Rápidos S.L.', detalle: 'B98765432 · Nivel riesgo: Medio', href: '/proveedores?q=Transportes+R%C3%A1pidos' },
  { id: 'p3', tipo: 'proveedor', nombre: 'Obras y Reformas Norte S.A.', detalle: 'A11223344 · Nivel riesgo: Bajo', href: '/proveedores?q=Obras+y+Reformas' },
  { id: 'p4', tipo: 'proveedor', nombre: 'Servicios Integrales del Sur', detalle: 'B55667788 · Nivel riesgo: Alto', href: '/proveedores?q=Servicios+Integrales' },
  // Documentos → gestor prefiltrado por nombre de documento
  { id: 'doc1', tipo: 'documento', nombre: 'TC2 - Seguridad Social', detalle: 'DOC-88219 · Logistics Solutions SL · CADUCADO', href: '/documentos?q=TC2' },
  { id: 'doc2', tipo: 'documento', nombre: 'Póliza de Seguro Flota', detalle: 'DOC-77120 · Transportes Rápidos SA · RECHAZADO', href: '/documentos?q=P%C3%B3liza+de+Seguro' },
  { id: 'doc3', tipo: 'documento', nombre: 'Reconocimiento Médico', detalle: 'EMP-9901 · Lucía Martínez · CADUCADO', href: '/documentos?q=Reconocimiento+M%C3%A9dico' },
  // Contratos
  { id: 'c1', tipo: 'contrato', nombre: 'Contrato V-OUT-012', detalle: 'Logística Global · Vence 15/11/2024', href: '/proveedores?q=Log%C3%ADstica+Global' },
  { id: 'c2', tipo: 'contrato', nombre: 'Contrato Marco 2024', detalle: 'Obras Norte · Vence 30/12/2024', href: '/proveedores?q=Obras+y+Reformas' },
  // Trabajadores
  { id: 'w1', tipo: 'trabajador', nombre: 'Juan Pérez García', detalle: 'ID: 029384X · Logística Global', href: '/proveedores?q=Log%C3%ADstica+Global' },
  { id: 'w2', tipo: 'trabajador', nombre: 'María García López', detalle: 'ID: 112233A · Servicios Integrales', href: '/proveedores?q=Servicios+Integrales' },
  { id: 'w3', tipo: 'trabajador', nombre: 'Pedro López Martínez', detalle: 'ID: 998877B · Obras Norte', href: '/proveedores?q=Obras+y+Reformas' },
  // Maquinaria
  { id: 'm1', tipo: 'maquinaria', nombre: '1234-BBB — Volvo FH16', detalle: 'Transportes Rápidos · ITV caducada', href: '/proveedores?q=Transportes+R%C3%A1pidos' },
  { id: 'm2', tipo: 'maquinaria', nombre: '5678-XYZ — Mercedes Sprinter', detalle: 'Servicios Integrales · Seguro vence pronto', href: '/proveedores?q=Servicios+Integrales' },
];
