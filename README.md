# Bingo para todos

Aplicación web accesible de **bingo de 90 bolas** desarrollada en **HTML, CSS, JavaScript y PHP**, diseñada para que personas ciegas y personas videntes puedan jugar juntas con total comodidad.

## Características principales

- **Catálogo de cartones con vista previa en SVG:** incluye los 12 cartones iniciales (3 filas × 9 columnas) y soporte para crear cartones aleatorios o manuales con numeración correlativa (`13`, `14`, `15`…).
- **Gestión de cartones:** permite editar o eliminar cualquier cartón existente guardando los cambios en el servidor.
- **Accesibilidad y lectores de pantalla:**
  - Anuncios a través de una única región `aria-live="assertive"` sin repeticiones redundantes.
  - Verbalización configurable antes de iniciar la partida (**Breve: «Sí» / «No»** por defecto o **Detallada**) y avisos sonoros generados con Web Audio API.
  - Al marcar un número indica la fila más cercana a línea y los números restantes para bingo; al quedar **1 para línea** o **2 / 1 para bingo** anuncia directamente los números exactos.
  - Botón **«¿Qué me falta?»** con detalle de la fila o filas empatadas más cercanas y desaparición automática del mensaje en pantalla tras 10 segundos.
  - Contraste de colores conforme a **WCAG 2.1 AA**.
- **Comprobación visual en móvil:**
  - Cartón adaptado sin scroll horizontal.
  - Vista **«Mostrar cartón en grande para comprobar»** a pantalla completa y exportación/copia al portapapeles como imagen PNG para que otros jugadores revisen fácilmente la Línea o el Bingo.

## Requisitos y despliegue

- Servidor con **PHP 7.4+** (o PHP 8.x) con permisos de escritura en la carpeta de la aplicación para guardar cartones personalizados/editados (`cartones_data.json`).
- Subir los archivos (`index.php`, `cartones.php`, `carton_img.php`, `app.js`, `styles.css`) a cualquier carpeta del servidor web.

## Autor

Realizado por **José Manuel Fernández Cortés**.
