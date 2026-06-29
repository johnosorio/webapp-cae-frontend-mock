import type { SearchResult } from './GlobalSearch';

export const MOCK_SEARCH_RESULTS: SearchResult[] = [
  // Proveedores
  { id: 'p1', tipo: 'proveedor', nombre: 'Logística Global S.A.', detalle: 'B12345678 · Nivel riesgo: Alto', href: '/proveedores/p1' },
  { id: 'p2', tipo: 'proveedor', nombre: 'Transportes Rápidos S.L.', detalle: 'B98765432 · Nivel riesgo: Medio', href: '/proveedores/p2' },
  { id: 'p3', tipo: 'proveedor', nombre: 'Obras y Reformas Norte S.A.', detalle: 'A11223344 · Nivel riesgo: Bajo', href: '/proveedores/p3' },
  { id: 'p4', tipo: 'proveedor', nombre: 'Servicios Integrales del Sur', detalle: 'B55667788 · Nivel riesgo: Alto', href: '/proveedores/p4' },
  // Contratos
  { id: 'c1', tipo: 'contrato', nombre: 'Contrato V-OUT-012', detalle: 'Logística Global · Vence 15/11/2024', href: '/proveedores/p1?tab=contratos' },
  { id: 'c2', tipo: 'contrato', nombre: 'Contrato Marco 2024', detalle: 'Obras Norte · Vence 30/12/2024', href: '/proveedores/p3?tab=contratos' },
  // Trabajadores
  { id: 'w1', tipo: 'trabajador', nombre: 'Juan Pérez García', detalle: 'ID: 029384X · Logística Global', href: '/proveedores/p1?tab=trabajadores' },
  { id: 'w2', tipo: 'trabajador', nombre: 'María García López', detalle: 'ID: 112233A · Servicios Integrales', href: '/proveedores/p4?tab=trabajadores' },
  { id: 'w3', tipo: 'trabajador', nombre: 'Pedro López Martínez', detalle: 'ID: 998877B · Obras Norte', href: '/proveedores/p3?tab=trabajadores' },
  // Maquinaria
  { id: 'm1', tipo: 'maquinaria', nombre: '1234-BBB — Volvo FH16', detalle: 'Transportes Rápidos · ITV caducada', href: '/proveedores/p2?tab=maquinaria' },
  { id: 'm2', tipo: 'maquinaria', nombre: '5678-XYZ — Mercedes Sprinter', detalle: 'Servicios Integrales · Seguro vence pronto', href: '/proveedores/p4?tab=maquinaria' },
];
