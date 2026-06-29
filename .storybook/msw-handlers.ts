import { http, HttpResponse } from 'msw';

const MOCK_NOTIFICACIONES = [
  {
    id: 1,
    tipo: 'DOCUMENTO_CADUCADO',
    titulo: 'ITV caducada — 1234-BBB',
    severidad: 'CRITICA',
    urlDestino: '/proveedores/p2',
    nombreProveedor: 'Transportes Rápidos S.L.',
    tipoDocumento: 'ITV',
    fecVencimientoDoc: '2023-10-01',
  },
  {
    id: 2,
    tipo: 'DOCUMENTO_POR_VENCER',
    titulo: 'Seguro RC próximo a vencer',
    severidad: 'MODERADA',
    urlDestino: '/proveedores/p1',
    nombreProveedor: 'Logística Global S.A.',
    tipoDocumento: 'Seguro RC',
    fecVencimientoDoc: '2024-11-15',
  },
  {
    id: 3,
    tipo: 'DOCUMENTO_AUSENTE',
    titulo: 'Certificado médico no entregado',
    severidad: 'ALTA',
    urlDestino: null,
    nombreProveedor: 'Logística Global S.A.',
    tipoDocumento: 'Certificado Médico',
    fecVencimientoDoc: null,
  },
];

export const mswHandlers = {
  auth: [
    http.get('/bff/auth/user-info', () =>
      HttpResponse.json({
        userId: 'u1',
        displayName: 'María López',
        email: 'maria@ontime.es',
        roles: ['cae-equipo-prl'],
        authenticated: true,
      }),
    ),
  ],
  notificaciones: [
    http.get('/bff/api/notificaciones', () =>
      HttpResponse.json(MOCK_NOTIFICACIONES),
    ),
    http.patch('/bff/api/notificaciones/:id/leer', () =>
      HttpResponse.json({ ok: true }),
    ),
    http.patch('/bff/api/notificaciones/leer-todas', () =>
      HttpResponse.json({ actualizadas: MOCK_NOTIFICACIONES.length }),
    ),
  ],
  notificacionesVacio: [
    http.get('/bff/api/notificaciones', () => HttpResponse.json([])),
  ],
};
