# CEPE — Lista de chequeo de metodologías activas (educación media)

Formulario de seguimiento docente (5 criterios + cierre) y panel de administración.

- `backend/` Google Apps Script ligado a una Google Sheet (clasp).
- `frontend/` Vite + React: formulario (`/`) y panel (`/admin/`).

## Puesta en marcha

1. Hecho: [Sheet](https://docs.google.com/spreadsheets/d/1sjr3LIc1EBsSqXyjnbz1NIXTUT0pDkZ1UtZdH8In-zE/edit) en la
   [carpeta de Drive](https://drive.google.com/drive/folders/1eNmzLO6qgDfrROHMVm9Yb_ainMhvJlhT),
   [script](https://script.google.com/d/12dzirLT1dhBYc7UC1yfP5rd_YdHf2tMy4KZ6e_UtL1ddgZr8N4LnoANU/edit) y
   despliegue `v1`. Cambios: `clasp push` y `clasp deploy -i <deploymentId> -d "vX"` (conserva la URL).
2. Hecho: `setup` ejecutado y autorizado. El panel **no tiene clave** (decisión del usuario): cualquiera con el
   enlace ve los registros y puede anularlos o cambiar la lista de instituciones.
3. Hecho: aplicación web desplegada (ejecutar como el propietario, acceso: cualquiera).
4. Hecho: URL en `frontend/.env`:
   `https://script.google.com/macros/s/AKfycbySHeSkX3Kx2Pz2B46tAxYV32DCV1uA7pZJifOvG9IGU6cfVxJ6uK-BjKWHiJ25O9OI/exec`
5. Publicar en GitHub Pages desde el monorepo `forminscripcion`: nuevo bloque en `deploy.yml` con el slug
   `chequeo-metodologias-activas` (igual al `base` de `vite.config.js`) y un secret con la URL.
6. Entrar al panel → Instituciones y pegar la lista (si queda vacía, el formulario deja escribir el nombre).

## Desarrollo

`npm install`, `npm run dev`, `npm test`, `npm run lint`, `npm run build` (en `frontend/`).

## Cálculo

Sí = 1, Parcialmente = 0,5, No = 0. "Sin evidencia suficiente" se excluye: no equivale a incumplimiento.
