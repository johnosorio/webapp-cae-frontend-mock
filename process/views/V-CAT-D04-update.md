# V-CAT-D04-update · Actualización del paquete normativo CAT-D04 (RD 1627/1997)

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-CAT-D04-update                                            |
| Proceso origen    | P-14 · Consulta de la matriz normativa CAT-D04              |
| Nodo              | CAT-D04                                                     |
| Flujo             | :update                                                     |
| Actor             | ACT-A02 · Admin CAE                                         |
| Pantalla anterior | V-OUT-O17-matrix                                            |
| Pantalla siguiente| V-OUT-O17-matrix (con nueva versión activa)                 |

---

## Qué muestra

- **Encabezado**: "Actualización del paquete normativo — RD 1627/1997 (Construcción)."
- **Versión activa actual**: número de versión, fecha de carga, usuario que la subió.
- **Historial de versiones**: tabla con columnas Versión · Fecha · Cargado por · Estado (activa / archivada).
- **Formulario de carga**:
  - Campo de subida de archivo (formato: JSON o CSV con estructura CAT-D04).
  - Campo de descripción de cambios (obligatorio).
- **Aviso de impacto prominente** (banner naranja):
  > "La actualización del paquete normativo recalculará automáticamente los documentos requeridos para todos los contratos de construcción activos (SC-P01, SC-P02). Este proceso puede tomar varios minutos."

---

## Acciones disponibles

| Acción (CTA)           | Destino                                   | Condición                              |
|------------------------|-------------------------------------------|----------------------------------------|
| [Subir nueva versión]  | → Procesa carga → recálculo masivo → V-OUT-O17-matrix | Solo Admin CAE, archivo válido |
| [Cancelar]             | → V-OUT-O17-matrix                        | Siempre activo                         |
| [Descargar versión actual] | → GET /cat/d04/export                 | Siempre activo                         |

---

## Reglas de comportamiento

- Solo Admin CAE puede actualizar CAT-D04.
- Tras confirmar la carga, el sistema activa la nueva versión y archiva la anterior.
- El recálculo masivo es asíncrono: se muestra un indicador de progreso; el Admin CAE puede navegar a otras secciones mientras se ejecuta.
- Una vez completado, OUT-O04 dispara la cascada de actualización para todos los contratos SC-P01/SC-P02 activos.
- Si el archivo cargado tiene errores de formato, se rechaza con descripción detallada del error sin afectar la versión activa.

---

## Navegación

```
V-OUT-O17-matrix
  → (Admin CAE selecciona "Actualizar paquete") → V-CAT-D04-update

V-CAT-D04-update → [Subir nueva versión] → recálculo masivo → V-OUT-O17-matrix
V-CAT-D04-update → [Cancelar]            → V-OUT-O17-matrix
```
