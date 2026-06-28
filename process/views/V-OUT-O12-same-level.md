# V-OUT-O12-same-level · Error — nivel de riesgo sin cambio (HTTP 400)

| Campo             | Valor                                                                     |
|-------------------|---------------------------------------------------------------------------|
| ID Vista          | V-OUT-O12-same-level                                                      |
| Proceso origen    | P-08 · Cambio manual de nivel de riesgo de contrato                      |
| Nodo              | OUT-O12                                                                   |
| Flujo             | :same-level                                                               |
| Actor             | ACT-A01 · Técnico PRL · ACT-A02 · Admin CAE                             |
| Pantalla anterior | V-OUT-O12-ok (envío del formulario con el mismo nivel seleccionado)       |
| Pantalla siguiente| V-OUT-O12-ok (corregir selección) · V-RK-D01-ok (cancelar)              |

---

## Qué muestra

- **Error inline en el selector de nivel** (resaltado en rojo): "El nivel de riesgo seleccionado es igual al actual (nivel {X})"
- Código de estado HTTP: **400**
- Descripción del error: "No se realizaron cambios — el nivel enviado es idéntico al nivel actual"
- El formulario permanece visible y editable con los valores que el usuario había introducido, excepto el selector de nivel que queda resaltado
- La tabla de últimos cambios de RK-D05 permanece sin modificaciones

---

## Acciones disponibles

| Acción (CTA)           | Destino                                          | Condición          |
|------------------------|--------------------------------------------------|--------------------|
| [Corregir selección]   | → V-OUT-O12-ok (con selector de nivel resaltado) | Siempre disponible |
| [Cancelar]             | → V-RK-D01-ok                                    | Siempre disponible |

---

## Reglas de comportamiento

- **Sin efecto en el sistema**: no se genera ninguna entrada en RK-D05. El contrato permanece con su nivel actual sin modificaciones.
- **Error inline**: el mensaje de error se muestra directamente bajo el selector de nivel, sin modal ni página separada. El resto del formulario permanece intacto.
- **Variable {X}**: el literal del error incluye el nivel actual del contrato (p.ej. "nivel B") para que el usuario identifique el conflicto sin necesidad de volver a la vista anterior.
- **Recuperación**: el usuario puede corregir la selección directamente en el mismo formulario sin perder el motivo introducido.

---

## Navegación

```
V-OUT-O12-ok:[Guardar - mismo nivel] → V-OUT-O12-same-level → [Corregir selección] → V-OUT-O12-ok
                                                             → [Cancelar]           → V-RK-D01-ok
```
