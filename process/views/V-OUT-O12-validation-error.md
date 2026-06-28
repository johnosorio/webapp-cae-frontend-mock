# V-OUT-O12-validation-error · Error de validación — nivel de riesgo inválido (HTTP 422)

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-OUT-O12-validation-error                                                     |
| Proceso origen    | P-08 · Cambio manual de nivel de riesgo de contrato                           |
| Nodo              | OUT-O12                                                                        |
| Flujo             | :validation-error                                                              |
| Actor             | ACT-A01 · Técnico PRL · ACT-A02 · Admin CAE                                  |
| Pantalla anterior | V-OUT-O12-ok (envío con valor fuera del catálogo A/B/C/D o motivo incompleto) |
| Pantalla siguiente| V-OUT-O12-ok (corregir campos erróneos) · V-RK-D01-ok (cancelar)             |

---

## Qué muestra

- Código de estado HTTP: **422 Unprocessable Entity**
- Lista de errores de validación por campo (uno o varios):
  - Si el valor de nivel no pertenece al catálogo: `nivelRiesgo: valor '{X}' no es válido (valores permitidos: A, B, C, D)`
  - Si el motivo tiene menos de 10 caracteres: `motivo: campo obligatorio mínimo 10 caracteres`
  - Si el campo motivo está vacío: `motivo: campo obligatorio`
- Cada error se muestra inline bajo el campo correspondiente, resaltado en rojo
- El formulario permanece visible con los valores que el usuario había introducido para facilitar la corrección

---

## Acciones disponibles

| Acción (CTA)         | Destino                                              | Condición          |
|----------------------|------------------------------------------------------|--------------------|
| [Corregir campos]    | → V-OUT-O12-ok (con campos erróneos resaltados)      | Siempre disponible |
| [Cancelar]           | → V-RK-D01-ok                                        | Siempre disponible |

---

## Reglas de comportamiento

- **Sin efecto en el sistema**: no se genera ningún cambio en RK-D05 ni en el nivel del contrato.
- **Errores inline**: los mensajes de validación se muestran directamente bajo cada campo que falla. No hay modal separado.
- **Múltiples errores**: si el payload tiene más de un campo inválido, se muestran todos los errores simultáneamente (no se detiene en el primero).
- **Variable {X}**: en el error de nivelRiesgo, el literal incluye el valor exacto enviado para que el usuario lo identifique (p.ej. `valor 'E' no es válido`).
- **Recuperación**: el usuario corrige los campos directamente sobre el mismo formulario sin perder los valores válidos ya introducidos.

---

## Navegación

```
V-OUT-O12-ok:[Guardar - payload inválido] → V-OUT-O12-validation-error → [Corregir campos] → V-OUT-O12-ok
                                                                        → [Cancelar]         → V-RK-D01-ok
```
