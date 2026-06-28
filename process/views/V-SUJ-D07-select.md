# V-SUJ-D07-select · Selector de evento de coordinación en formulario de carga

| Campo             | Valor                                                                                          |
|-------------------|------------------------------------------------------------------------------------------------|
| ID Vista          | V-SUJ-D07-select                                                                               |
| Proceso origen    | P-12 · Sujetos v3.1                                                                            |
| Nodo              | SUJ-D07                                                                                        |
| Flujo             | :select                                                                                        |
| Actor             | ACT-A01 · Técnico PRL                                                                          |
| Pantalla anterior | V-FIL-P01-ok (cuando el sujeto documental "eventoCoordinacion" es seleccionado en el formulario) |
| Pantalla siguiente| V-FIL-P01-ok (al seleccionar un evento de coordinación; el campo `eventoCoordinacionId` queda relleno en el formulario) |

---

## Qué muestra

- Subcomponente selector superpuesto o integrado en el formulario FIL-P01
- Campo de búsqueda con etiqueta "Evento de coordinación" y placeholder "Buscar por nombre o tipo"
- Lista desplegable de eventos de coordinación del proveedor actualmente seleccionado en el formulario, con las siguientes columnas:
  - Nombre del evento de coordinación
  - Tipo de evento
  - Fecha del evento
  - Contrato asociado
- Indicador de campo obligatorio: "Requerido para sujeto EVENTO_COORDINACIÓN"
- Mensaje de ayuda bajo el campo: "Seleccione el evento de coordinación al que pertenece este documento."
- Aviso de lista vacía (cuando aplica): "No hay eventos de coordinación registrados para este proveedor."

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                                                  | Condición                                                 |
|-------------------------------|--------------------------------------------------------------------------|-----------------------------------------------------------|
| [Seleccionar]                 | → V-FIL-P01-ok con `eventoCoordinacionId` relleno                        | Solo activo cuando hay un elemento seleccionado en la lista |
| [Buscar por nombre o tipo]    | Filtra la lista desplegable en tiempo real                               | Siempre activo mientras el campo de búsqueda esté visible |
| [Cancelar] / [Cerrar selector]| → V-FIL-P01-ok sin cambios en `eventoCoordinacionId`                     | Siempre activo                                            |

---

## Reglas de comportamiento

- El campo `eventoCoordinacionId` es **obligatorio** cuando el sujeto documental seleccionado es `EVENTO_COORDINACIÓN` (SUJ-D07). El formulario FIL-P01 no puede enviarse sin este valor relleno.
- La lista de eventos de coordinación se filtra por el proveedor seleccionado en el formulario en el momento de abrir el selector. Si el proveedor cambia después de seleccionar un evento, el valor de `eventoCoordinacionId` se limpia automáticamente.
- Si no hay eventos de coordinación registrados para el proveedor seleccionado, se muestra únicamente el aviso "No hay eventos de coordinación registrados para este proveedor." y el botón [Seleccionar] permanece deshabilitado.
- El valor seleccionado persiste en el formulario FIL-P01 al navegar entre campos o al cambiar otros parámetros del formulario que no sean el proveedor.
- La búsqueda filtra por nombre del evento (contiene, sin distinguir mayúsculas/minúsculas) y por tipo de evento (contiene, sin distinguir mayúsculas/minúsculas).
- Este selector es un **nuevo sujeto introducido en v3.1**; no existía en versiones anteriores del formulario de carga.
- Este selector es un subcomponente del formulario FIL-P01; no es una pantalla independiente sino un panel modal o sección expandida dentro del mismo formulario.

---

## Navegación

```
V-FIL-P01-ok → [sujeto=eventoCoordinacion] → V-SUJ-D07-select → [Seleccionar evento] → V-FIL-P01-ok (con eventoCoordinacionId)
                                                                → [Cancelar] → V-FIL-P01-ok (sin cambios)
```
