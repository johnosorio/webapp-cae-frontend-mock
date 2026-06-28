# V-CLC-G01-durante · Cálculo documental — fase "durante ejecución"

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-CLC-G01-durante                                           |
| Proceso origen    | P-02 · Cálculo de documentación requerida                   |
| Nodo              | CLC-G01                                                     |
| Flujo             | :durante                                                    |
| Actor             | ACT-A02 · Admin CAE                                         |
| Pantalla anterior | Vista detalle del contrato                                  |
| Pantalla siguiente| V-CLC-S02-ok                                                |

---

## Qué muestra

- **Indicador de fase activa**: badge "Durante ejecución" en el encabezado del contrato.
- **Resumen de documentación requerida** generada por CLC-G01 para la rama `:durante`:
  - Número total de documentos obligatorios
  - Número de documentos opcionales
  - Número de documentos pendientes de subida
  - Porcentaje de cumplimiento actual
- **Tabla previa** de grupos documentales con columnas: Tipo de sujeto · Tipo de documento · Obligatoriedad (OB/OP/NA) · Estado.
- **Fecha de inicio de contrato** ya registrada y validada.
- **Escenario CAE activo** (SC-P01..SC-P07) visible como chip de contexto.

---

## Acciones disponibles

| Acción (CTA)            | Destino                                  | Condición      |
|-------------------------|------------------------------------------|----------------|
| [Ver documentos]        | → Lista documental completa del contrato | Siempre activo |
| [Ir al semáforo]        | → V-OUT-O16-ok                           | Siempre activo |
| [Editar contrato]       | → Formulario edición contrato            | Solo Admin CAE |

---

## Reglas de comportamiento

- CLC-G01 detecta que la fecha de inicio ya fue superada (contrato en ejecución) → enruta a CLC-S02 (rama `durante`).
- CLC-S02 consolida el conjunto documental de ejecución, distinto al previo al inicio (CLC-S01).
- La vista es de lectura; el cálculo ya se ejecutó en background al detectar el cambio de fase temporal.
- Si el escenario no está resuelto (CLC-P04 pendiente), se muestra un aviso bloqueante: "El escenario normativo aún no ha sido asignado a este contrato."
- El recálculo es automático; no requiere acción del Admin CAE para activarse.

---

## Navegación

```
Vista detalle contrato
  → (CLC-G01 detecta fase durante) → CLC-S02 → CLC-D01
    → V-CLC-G01-durante

V-CLC-G01-durante → [Ver documentos] → Lista documental
V-CLC-G01-durante → [Ir al semáforo] → V-OUT-O16-ok
V-CLC-G01-durante → [Editar contrato] → Formulario edición
```
