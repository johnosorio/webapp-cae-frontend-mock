# V-CLC-S02-ok · Documentación requerida durante ejecución consolidada

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-CLC-S02-ok                                                |
| Proceso origen    | P-02 · Cálculo de documentación requerida                   |
| Nodo              | CLC-S02                                                     |
| Flujo             | :ok                                                         |
| Actor             | ACT-A02 · Admin CAE                                         |
| Pantalla anterior | V-CLC-G01-durante                                           |
| Pantalla siguiente| Lista documental del contrato                               |

---

## Qué muestra

- **Banner verde**: "Documentación requerida calculada — fase durante ejecución."
- **Resumen del cálculo CLC-S02**:
  - Total de documentos requeridos para la fase de ejecución
  - Diferencia respecto al cálculo previo (documentos añadidos / eliminados vs. CLC-S01)
  - Sujetos documentales con cambios de estado en esta fase
  - Escenario CAE activo con código normativo
- **Lista actualizada** de documentos por sujeto, con badges de estado (pendiente, aportado, caducado).
- **Indicador de semáforo** de cumplimiento para la fase actual (OUT-O16).

---

## Acciones disponibles

| Acción (CTA)          | Destino                        | Condición       |
|-----------------------|--------------------------------|-----------------|
| [Ver documentos]      | → Lista documental completa    | Siempre activo  |
| [Subir documentos]    | → V-FIL-P01-ok                 | PRL o Admin CAE |
| [Ir al semáforo]      | → V-OUT-O16-ok                 | Siempre activo  |

---

## Reglas de comportamiento

- CLC-S02 se activa cuando CLC-G01 detecta que el contrato ya inició (fecha inicio en el pasado).
- El conjunto documental de ejecución puede diferir del previo al inicio según el escenario aplicado; ambos coexisten en CLC-D01.
- Los documentos aportados en la fase anterior no se eliminan; se recategorizan según apliquen a la nueva fase.
- El resultado se persiste en CLC-D01 y dispara OUT-O04 para actualizar todos los subsistemas.
- Si el escenario SC-P01/SC-P02 está activo, CLC-S02 también aplica los flags de CAT-D04 para los sujetos de construcción.

---

## Navegación

```
V-CLC-G01-durante
  → (CLC-G01 detecta fase durante → CLC-S02 → CLC-D01 → OUT-O04)
    → V-CLC-S02-ok

V-CLC-S02-ok → [Ver documentos]   → Lista documental
V-CLC-S02-ok → [Subir documentos] → V-FIL-P01-ok
V-CLC-S02-ok → [Ir al semáforo]   → V-OUT-O16-ok
```
