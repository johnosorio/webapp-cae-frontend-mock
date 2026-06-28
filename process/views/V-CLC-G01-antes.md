# V-CLC-G01-antes · Bloqueo de inicio — documentación incompleta ANTES_INICIO

| Campo             | Valor                                                                                         |
|-------------------|-----------------------------------------------------------------------------------------------|
| ID Vista          | V-CLC-G01-antes                                                                               |
| Proceso origen    | P-02 · Cálculo de documentación requerida                                                     |
| Nodo              | CLC-G01                                                                                       |
| Flujo             | :antes                                                                                        |
| Actor             | Sistema · visible a ACT-A01 · Técnico PRL y ACT-A02 · Admin CAE                              |
| Pantalla anterior | Cálculo automático P-02 que detecta fase ANTES_INICIO con documentos bloqueantes faltantes    |
| Pantalla siguiente| V-FIL-P01-ok (subir cada documento bloqueante identificado)                                   |

---

## Qué muestra

- Banner rojo con texto: **"BLOQUEO — Documentación incompleta para inicio del servicio"**
- Descripción: "El contrato no puede iniciar hasta que se aporten todos los documentos bloqueantes."
- Datos del contrato afectado:
  - Nombre del contrato
  - Empresa proveedora
  - Fecha de inicio prevista
  - Indicador de días restantes hasta la fecha de inicio (ej. "Faltan 5 días para el inicio")
- Lista de documentos obligatorios faltantes, con por cada ítem:
  - Tipo de documento
  - Sujeto (empresa, trabajador o contrato)
  - Fecha límite de aportación
  - Botón de acción individual "[Subir → {tipo doc}]"
- Estado visible del contrato: "Bloqueado — pendiente de documentación"

---

## Acciones disponibles

| Acción (CTA)                     | Destino                                                              | Condición                                                         |
|----------------------------------|----------------------------------------------------------------------|-------------------------------------------------------------------|
| [Subir → {tipo doc}]             | → V-FIL-P01-ok precargado con el tipo de documento correspondiente  | Una acción por cada documento bloqueante faltante en la lista     |
| [Ver contrato]                   | → Detalle del contrato                                               | Siempre visible                                                   |
| [Notificar al proveedor]         | → Alerta in-app al proveedor                                         | Deshabilitado en v1 (NOVA no disponible); visible pero inactivo   |

---

## Reglas de comportamiento

- El servicio NO puede iniciarse mientras exista al menos un documento bloqueante en fase ANTES_INICIO sin aportar; el sistema impide el cambio de estado del contrato a "activo".
- CLC-S01 identifica los documentos de fase ANTES_INICIO; únicamente los documentos de esta fase generan el bloqueo.
- Por cada documento faltante se genera automáticamente una alerta AL-P02 ("documento ausente antes del inicio").
- La acción "[Notificar al proveedor]" estará habilitada en futuras versiones cuando la integración NOVA esté activa; en v1 el botón aparece pero no ejecuta ninguna acción.
- Esta vista no afecta a contratos que ya se encuentren en ejecución; solo aplica a contratos en estado previo al inicio.
- Al resolver todos los documentos bloqueantes, el sistema recalcula automáticamente y transiciona a V-CLC-S01-ok.

---

## Navegación

```
P-02:calculo-automatico → [ANTES_INICIO con docs faltantes] → V-CLC-G01-antes → [Subir → {tipo doc}] → V-FIL-P01-ok
```
