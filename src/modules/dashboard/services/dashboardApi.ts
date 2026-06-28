import { http } from '@shared/services/http';

export interface CaeProveedorRead {
  id: number;
  razonSocial: string | null;
  cif: string | null;
  email: string | null;
  estadoPortal: string | null;
  nivelRiesgo: string | null;
  nivelRiesgoDescripcion: string | null;
  situacionCae: string | null;
  puedeFacturar: boolean;
  bloqueoFacturacion: boolean;
  documentosPendientes: number;
}

export interface RiesgoDistribucion {
  a: number;
  b: number;
  c: number;
  d: number;
  sinRiesgo: number;
}

export interface CaeDashboardSummary {
  proveedoresTotal: number;
  proveedoresBloqueados: number;
  documentosPendientes: number;
  documentosCaducados: number;
  cumplimientoGlobal: number;
  alertasCaducado: number;
  alertasAusente: number;
  alertasPorVencer: number;
  alertasTotal: number;
  proveedoresPorRiesgo: RiesgoDistribucion;
  colaValidacion: CaeProveedorRead[];
}

interface CaeDashboardSummaryResponse {
  totalProveedores?: number;
  proveedoresConBloqueo?: number;
  documentosPendientes?: number;
  documentosCaducados?: number;
  cumplimientoGlobal?: number;
  alertasCaducado?: number;
  alertasAusente?: number;
  alertasPorVencer?: number;
  alertasTotal?: number;
  // El interceptor http aplica humps.camelizeKeys a toda la respuesta.
  // Las claves originales del backend son "A"/"B"/"C"/"D"/"SIN_RIESGO".
  // humps 2.x convierte "SIN_RIESGO" → "sINRIESGO" (bug conocido: solo
  // lowercasea el primer char tras eliminar el separador "_"). Por eso se
  // acepta Record<string, number> aquí y se normaliza en normalizarRiesgo().
  proveedoresPorRiesgo?: Record<string, number>;
  colaValidacion?: CaeProveedorRead[];
}

// Tolerante a las formas que produce humps según la versión y el caso del backend:
//   "sINRIESGO" — humps 2.x sobre SIN_RIESGO (comportamiento actual)
//   "sinRiesgo"  — si el backend algún día envía sin_riesgo
//   "SIN_RIESGO" — si el interceptor se desactiva para este endpoint
function normalizarRiesgo(raw: Record<string, number> | undefined): RiesgoDistribucion {
  const r = raw ?? {};
  return {
    a: r['a'] ?? r['A'] ?? 0,
    b: r['b'] ?? r['B'] ?? 0,
    c: r['c'] ?? r['C'] ?? 0,
    d: r['d'] ?? r['D'] ?? 0,
    sinRiesgo: r['sINRIESGO'] ?? r['sinRiesgo'] ?? r['SIN_RIESGO'] ?? 0,
  };
}

export async function getDashboardSummary(): Promise<CaeDashboardSummary> {
  const response = await http.get<CaeDashboardSummaryResponse>('/bff/api/dashboard/summary');
  const data = response.data;
  return {
    proveedoresTotal: data.totalProveedores ?? 0,
    proveedoresBloqueados: data.proveedoresConBloqueo ?? 0,
    documentosPendientes: data.documentosPendientes ?? 0,
    documentosCaducados: data.documentosCaducados ?? 0,
    cumplimientoGlobal: data.cumplimientoGlobal ?? 0,
    alertasCaducado: data.alertasCaducado ?? 0,
    alertasAusente: data.alertasAusente ?? 0,
    alertasPorVencer: data.alertasPorVencer ?? 0,
    alertasTotal: data.alertasTotal ?? 0,
    proveedoresPorRiesgo: normalizarRiesgo(data.proveedoresPorRiesgo),
    colaValidacion: data.colaValidacion ?? [],
  };
}
