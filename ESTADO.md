# Estado del proyecto: Salaryman '95

## Fase actual
Fase 1 de 4 completada (en espera de revisión de Juan y Claude, sin merge a `main`).

## Qué está hecho
- Repositorio público `jjtm82/salaryman-1995` creado, rama `fase-1` lista para PR hacia `main`.
- Workflow de GitHub Pages en `.github/workflows/deploy.yml`.
- Documentación base: `docs/GDD.md`, `docs/GUIA_VISUAL.md` y `arte/prompts/PROMPTS_ARTE.md`.
- Pipeline de pixelado `herramientas/pixelizar.py` (16 colores, 4 bits por canal, Bayer 4x4, transparencia magenta) y `herramientas/subset_fuente.py` (DotGothic16 WOFF2 de 13.77 KB).
- Motor base estilo PC-98 (`src/main.js`, `src/styles/pc98.css`, `src/engine/*`, `src/data/*`, `src/components/libreta.js`) compatible con Claude Artifact.
- Minijuego núcleo 09:00 «Los faxes de la mañana» (`src/minigames/faxes.js`) con 6 faxes por semilla, 4 tipos de error, calculadora clicable/teclado, libro de registro, sello físico y easter egg del kachō.
- Pruebas automáticas con Playwright (`tests/recorrido.spec.js`) en escritorio (1280x800) y celular (390x844), además de capturas en `preview/`.

## Qué falta
- Generar las 5 imágenes definitivas de arte (bloqueado por error 429 de cuota en Gemini Image; hay marcadores de posición pasados por `pixelizar.py`).
- Fase 2: arte completo (10 fondos, retratos con 4 expresiones, sprites).
- Fase 3: resto de los 11 bloques del día, 24 tarjetas culturales y 4 finales.
- Fase 4: sonido final, pulido móvil y publicación.

## Decisiones
- Se instalaron `gh`, Node 22 y `fonttools`/`brotli` localmente para construir y probar sin alterar `CRECE_demo_recortes`.
- Ante el error 429 en el primer intento de generación de imagen, no se reintentó y se usaron marcadores de posición para no bloquear la Fase 1.
