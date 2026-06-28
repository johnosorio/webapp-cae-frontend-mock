# V-RK-D03-inherit-error · Conflicto de herencia de nivel de riesgo del trabajador

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-RK-D03-inherit-error                                                         |
| Proceso origen    | P-02 · Cálculo de documentación requerida                                      |
| Nodo              | RK-D03                                                                         |
| Flujo             | :inherit-error                                                                 |
| Actor             | Sistema · visible a ACT-A02 · Admin CAE y ACT-A01 · Técnico PRL               |
| Pantalla anterior | V-RK-D02-adjust (nivel de riesgo del contrato inválido) o sincronización CRON  |
| Pantalla siguiente| V-RK-D02-adjust (corregir el nivel de riesgo del contrato afectado)            |

---

## Qué muestra

- Alerta de error con encabezado: **"Conflicto de herencia de nivel de riesgo"**
- Descripción: "El trabajador no puede heredar el nivel de riesgo porque el contrato asociado no tiene un nivel válido asignado."
- Datos del trabajador afectado:
  - Nombre y apellidos
  - NIF / identificador interno
  - Empresa proveedora
- Datos del contrato afectado:
  - Nombre del contrato
  - ID del contrato (referencia interna)
  - Estado del nodo RK-D02: "Sin nivel válido asignado"
- Impacto:
  - "El cálculo de documentos del trabajador (CLC-D01) queda bloqueado hasta que se resuelva el conflicto."
- Instrucción de acción: "Acceda al contrato y asigne un nivel de riesgo válido para desbloquear la herencia."

---

## Acciones disponibles

| Acción (CTA)                           | Destino                                 | Condición                                    |
|----------------------------------------|-----------------------------------------|----------------------------------------------|
| [Ir al contrato para corregir nivel]   | → V-RK-D02-adjust                       | Siempre visible                              |
| [Ver todos los conflictos de herencia] | → Lista de conflictos de herencia RK-D03 | Siempre visible                              |
| [Volver]                               | → Detalle del proveedor                 | Siempre visible                              |

---

## Reglas de comportamiento

- El sistema bloquea la propagación de herencia hacia RK-D03 mientras el nodo RK-D02 del contrato asociado no tenga un nivel de riesgo válido asignado.
- El cálculo de documentación del trabajador (CLC-D01) no puede ejecutarse en estado de conflicto; queda en espera hasta que RK-D02 se resuelva.
- Esta vista es de solo lectura para ambos actores; ninguno puede modificar datos de riesgo directamente desde esta alerta.
- Visible únicamente para los roles `cae-admin` y `cae-equipo-prl`; el proveedor no accede a esta vista.
- Si el nivel de riesgo del contrato se corrige y RK-D02 pasa a estado válido, el sistema reintenta automáticamente la propagación de herencia y esta alerta desaparece.
- La vista puede aparecer como resultado de una sincronización CRON o de un intento manual de cálculo de documentación.

---

## Navegación

```
RK-D02-adjust:invalid → [Sistema detecta herencia inválida] → V-RK-D03-inherit-error → [Ir al contrato para corregir nivel] → V-RK-D02-adjust
```
