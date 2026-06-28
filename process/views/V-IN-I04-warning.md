# V-IN-I04-warning · Advertencia — ítems no aplicables en batch (sujeto NA en CAT-D04)

| Campo             | Valor                                                                                                          |
|-------------------|----------------------------------------------------------------------------------------------------------------|
| ID Vista          | V-IN-I04-warning                                                                                              |
| Proceso origen    | P-10 · Carga masiva de documentos                                                                             |
| Nodo              | IN-I04                                                                                                        |
| Flujo             | :warning                                                                                                      |
| Actor             | ACT-A01 · Técnico PRL                                                                                        |
| Pantalla anterior | Selección de documentos para batch → sistema detecta ítems con flag NA en CAT-D04 para el sujeto seleccionado |
| Pantalla siguiente| V-IN-I04-ok (confirmar batch sin ítems NA) · V-FIL-P01-ok (cancelar y subir manualmente)                    |

---

## Qué muestra

- Modal de advertencia con fondo amarillo/naranja y título: "Algunos documentos del batch no aplican para el sujeto seleccionado"
- Lista de ítems que serán omitidos, con las columnas:

| Columna           | Descripción                                                                  |
|-------------------|------------------------------------------------------------------------------|
| Tipo de documento | Tipo del ítem que será omitido                                              |
| Sujeto            | Sujeto para el que se detectó el flag NA                                    |
| Razón             | "flag NA en CAT-D04 para esta combinación escenario/sujeto"                |

- Lista de ítems válidos que continuarán en el batch (tipos de documento, sujeto, cantidad)
- Pregunta de confirmación: "¿Desea continuar con los {N} documentos válidos (omitiendo los {X} no aplicables)?"
- Contador de ítems: N válidos, X omitidos, total original del batch
- Ningún ítem del batch ha sido procesado todavía cuando se muestra este modal

---

## Acciones disponibles

| Acción (CTA)                                     | Destino                                                        | Condición                                                             |
|--------------------------------------------------|----------------------------------------------------------------|-----------------------------------------------------------------------|
| [Continuar con {N} documentos válidos]           | → Batch lanzado solo con ítems válidos → V-IN-I04-ok          | Disponible cuando hay al menos un ítem válido (N > 0)                |
| [Cancelar todo el batch]                         | → Descarta el batch completo sin iniciar ningún FIL-P01 → Dashboard | Siempre disponible                                              |

---

## Reglas de comportamiento

- Este modal se muestra cuando el sistema detecta, antes de lanzar el batch, que uno o más ítems tienen flag NA en CAT-D04 para la combinación escenario/sujeto del batch.
- Los ítems con flag NA no deben subirse: si el usuario confirma con [Continuar], el batch se lanza únicamente con los ítems válidos; los ítems NA se descartan sin crear ningún registro en FIL-D01.
- Si el usuario pulsa [Cancelar todo el batch], ningún FIL-P01 se inicia y el batch completo se descarta. No se crea ningún registro.
- Si todos los ítems del batch tienen flag NA (N = 0 válidos), el botón [Continuar con {N} documentos válidos] aparece deshabilitado y se muestra el mensaje: "Todos los documentos del batch son no aplicables para el sujeto seleccionado. No es posible continuar."
- El modal bloquea la acción del usuario hasta que tome una decisión; no se puede cerrar sin confirmar o cancelar.
- La detección de flags NA en CAT-D04 ocurre en el servidor antes de crear cualquier ítem del batch; este modal es la respuesta de validación previa al procesamiento de IN-I04.

---

## Navegación

```
seleccion-batch:con-items-NA → IN-I04:validacion-previa → V-IN-I04-warning
V-IN-I04-warning → [Continuar con {N} documentos válidos] → batch-lanzado:solo-validos → V-IN-I04-ok
V-IN-I04-warning → [Cancelar todo el batch] → dashboard:ok
```
