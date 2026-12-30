# Bingo para todos

Aplicación web accesible de **bingo de 90 y 80 bolas** desarrollada en **HTML, CSS, JavaScript y PHP**, diseñada para que personas ciegas y personas videntes puedan jugar juntas (o en solitario) con total comodidad.

## Características principales

- **Juega con 1 a 4 cartones a la vez:** selección rápida por desplegables o desde la galería desplegable con imágenes SVG (sincronizada con los desplegables y con lectura de los números por filas para lectores de pantalla).
- **Modalidades de 90 y 80 bolas:**
  - **90 bolas** (3 filas × 9 columnas, 15 números).
  - **80 bolas estándar** (4 filas × 4 columnas, 16 números).
  - **80 bolas 4×5** (4 filas × 5 columnas, 20 números).
  - Filtro automático por tipo de cartón (guardado en `localStorage`), creación aleatoria (90 y 80 bolas), creación manual, edición y eliminación de cartones.
- **Bombo automático con voz real y sonido de bombo girando:**
  - 90 locuciones reales en `.m4a` + sonido real de bombo metálico girando (`bombo.mp3`, CC0) precargados en segundo plano en la **Cache Storage API** del navegador (con opción de borrado en Herramientas).
  - Compatible con iPhone/iOS (Web Audio API) y altavoces Bluetooth (pulso tenue de despertar de 180 ms sin alargar la pausa).
  - Botón unificado **Empezar a cantar / Pausar / Reanudar**, pausa configurable de **0,5 s a 10 s**, revisión de números cantados (ordenados, por orden de salida y tablero completo) y modo **Jugar solo** (marcado automático con pausa de confirmación al cantar Línea y parada automática al cantar Bingo).
- **Accesibilidad y lectores de pantalla (WCAG 2.1 AA):**
  - Entrada ágil de **2 cifras** (`01`–`90` / `01`–`80`) con comprobación automática.
  - Locuciones breves (*«Sí» / «No»*) con `role="alert"` que interrumpen al lector sin duplicados, aviso de fila más cercana y números exactos al faltar 1 para línea o 2/1 para bingo, y **«¿Qué me falta?»** con ocultación a los 10 segundos.
  - **Modo accesibilidad** desactivable para jugadores videntes (oculta campo de texto y locuciones manteniendo los sonidos).
  - **Vista en grande** a pantalla completa y copia/descarga como imagen PNG para comprobar Línea o Bingo en el móvil.
- **Preparado para importación por foto con Gemini:** ajuste local para guardar la clave API de Google Gemini en el navegador con enlace directo a Google AI Studio.

## Requisitos y despliegue

- Servidor con **PHP 7.4+** (o PHP 8.x) con permisos de escritura en la carpeta de la aplicación para guardar cartones personalizados/editados (`cartones_data.json`).
- Subir el contenido del repositorio (`index.php`, `cartones.php`, `carton_img.php`, `app.js`, `styles.css` y la carpeta `audios/`) a cualquier carpeta del servidor web.

## Autor

Realizado por **José Manuel Fernández Cortés**.
