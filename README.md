# Pastelería Dulce Arte — Sitio y Admin (local)

Proyecto minimal que contiene:

- `index.html`: Página pública con listado de pasteles y precios.
- `admin.html`: Login y panel de administración sencillo (client-side).
- `styles.css`, `scripts.js`: Estilos y funcionalidad.

Cómo usar:

1. Abrir `index.html` en el navegador para ver la tienda.
2. Para administrar, hacer clic en "Ingresar al login" o abrir `admin.html`.
3. Credenciales por defecto: `admin@pasteleria.local` / `admin123`.
4. En el panel admin puedes agregar, editar o eliminar pasteles. Los datos se guardan en `localStorage` del navegador.

Notas:

- Esta implementación es totalmente client-side y sirve como prototipo o demo. Para producción se recomienda implementar un backend seguro con autenticación y almacenamiento en base de datos.

## Desplegar en Vercel

Este proyecto está listo para desplegar como sitio estático en Vercel.

1. Abre PowerShell en la carpeta del proyecto:
   ```powershell
   cd "c:\Users\Jossy 2025\Downloads\pagina web de helados"
   ```
2. Ejecuta el script de despliegue:
   ```powershell
   ./deploy-vercel.ps1
   ```

Si aún no tienes el CLI, el script usará `npx vercel`.

> Nota: el archivo `vercel.json` ya configura el sitio como `@vercel/static` y `.vercelignore` excluye archivos locales/no públicos.
