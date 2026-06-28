# V-CLC-P02-error · Error de cálculo — proveedor o centro de trabajo no encontrado

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-CLC-P02-error                                                       |
| Proceso origen    | P-02 · Cálculo de documentación requerida por contrato               |
| Nodo              | CLC-P02                                                               |
| Flujo             | :error                                                                |
| Actor             | Sistema (P-02 automático) · visible a ACT-A02 (Admin CAE)            |
| Pantalla anterior | Proceso automático P-02 — falla al resolver proveedor del contrato   |
| Pantalla siguiente| → formulario de edición del contrato | → lista contratos con error   |

---

## Qué muestra

- **Banner de error rojo**: "Error en el cálculo de documentación requerida"
- **Descripción del problema**: "No se puede calcular la documentación requerida porque el proveedor o centro de trabajo referenciado en el contrato no existe en el sistema CAE."
- **Contrato afectado**: nombre del contrato e ID del contrato
- **Dato faltante**: indicación del campo que no se pudo resolver (`proveedorId` no encontrado en RK-D01, o `centroTrabajoId` no encontrado)
- **Estado del contrato**: etiqueta "Pendiente de corrección de datos maestros"
- **Impacto**: aviso "No se pueden aportar documentos para este contrato hasta que se resuelva la referencia de datos"
- **Marca temporal**: fecha y hora en que se detectó el error durante la ejecución de CLC-P02

---

## Acciones disponibles

| Acción (CTA)                     | Destino                                        | Condición                          |
|----------------------------------|------------------------------------------------|------------------------------------|
| [Corregir datos del contrato]    | → formulario de edición del contrato           | Siempre activo (solo cae-admin)    |
| [Reiniciar cálculo]              | → nueva ejecución P-02 tras corrección         | Activo solo después de corrección  |
| [Volver a lista de contratos]    | → lista de contratos con error de cálculo      | Siempre activo                     |

---

## Reglas de comportamiento

- Solo visible para usuarios con rol `cae-admin`; el Técnico PRL no puede acceder a esta vista directamente.
- El cálculo de documentación (CLC-P02) quedó interrumpido; CLC-D01 no fue generado para este contrato.
- Ningún documento puede ser solicitado o aportado para el contrato afectado hasta resolver el error de datos maestros.
- El contrato permanece en estado "pendiente de corrección" hasta que Admin CAE corrija los datos y ejecute manualmente el recálculo.
- Si el error es de `proveedorId`: el proveedor no existe en RK-D01 del sistema CAE (no está sincronizado desde Portal de Proveedores).
- Si el error es de `centroTrabajoId`: el centro de trabajo no está registrado en el sistema.
- Tras la corrección y recálculo exitoso, el estado del contrato cambia a "activo" y CLC-D01 se genera normalmente.

---

## Navegación

```
P-02 automático → CLC-P02 falla (proveedor/CT no encontrado)
  → V-CLC-P02-error
      → [Corregir datos del contrato] → formulario edición contrato
      → [Reiniciar cálculo] → P-02 re-ejecutado → V-CLC-S01-ok o V-CLC-S02-ok
      → [Volver] → lista contratos con error
```
