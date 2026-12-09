# Mini Super Curiel - Tienda Digital (Cliente)

Aplicación web para clientes de Mini Super Curiel. Permite a los usuarios explorar productos, realizar pedidos y gestionar sus compras.

## 🚀 Tecnologías

- **React 19** - Biblioteca de UI
- **Vite** - Build tool y dev server
- **React Router DOM** - Navegación
- **Axios** - Cliente HTTP
- **CSS Modules** - Estilos

## 📦 Instalación

```bash
npm install
```

## 🌍 Ambientes

| Ambiente | URL | Proyecto Firebase | Rama | Deploy |
|---|---|---|---|---|
| Local | http://localhost:5173 | `minisupercuriel-dev` | cualquiera | `npm run dev` |
| Dev (pruebas) | https://minisupercuriel-dev.web.app | `minisupercuriel-dev` | `develop` | `npm run deploy:dev` |
| Prod | https://minisupercuriel.com | `minisupercuriel-prod` | `main` | `npm run deploy:prod` |

La raíz (`/`) es el **sitio corporativo**; la tienda en línea vive en `/products` y no se enlaza desde el sitio corporativo hasta su lanzamiento (ver `VITE_STORE_PUBLIC` en [DEPLOYFIREBASE.md](./DEPLOYFIREBASE.md)).

- Dev muestra una barra "Ambiente de pruebas" y el prefijo `[DEV]` en el título de la pestaña. Prod no muestra nada.
- Los deploys son manuales. Detalle del flujo, requisitos y seguridad en [DEPLOYFIREBASE.md](./DEPLOYFIREBASE.md).
- Los proyectos `mscurieldigital` y `minisupercurieldigital` son legacy y no se usan.

## 🛠️ Desarrollo

Requiere Node 20.19 o superior (Vite 7).

```bash
npm run dev         # modo dev: usa .env.dev (Firebase dev)
npm run dev:prod    # modo prod: usa .env.prod (usar con cuidado)
```

La aplicación estará disponible en `http://localhost:5173`

## 🏗️ Build

```bash
npm run build:dev    # build con .env.dev
npm run build:prod   # build con .env.prod (también `npm run build`)
```

La configuración por ambiente vive en `.env.dev` y `.env.prod` (solo valores públicos, versionados). Los secretos van en `.env.dev.local` / `.env.prod.local`, ignorados por git. Variables disponibles en `.env.example`.

## 🏢 Sitio corporativo

- Código: `src/pages/corporate/`. Los textos, el horario, los datos de contacto y la galería se editan en `corporateContent.js`.
- Fotos y logo: se colocan en `imagenes/` y se optimizan con `npm run images` (salida en `public/images/`).
- Detalles de publicación, lanzamiento de la tienda y DNS: [DEPLOYFIREBASE.md](./DEPLOYFIREBASE.md).

## 📁 Estructura del Proyecto

```
mariam-store-client/
├── src/
│   ├── components/      # Componentes reutilizables
│   ├── contexts/        # Context API (Auth, etc.)
│   ├── config/          # Configuración (API, etc.)
│   ├── pages/           # Páginas/Views
│   ├── services/         # Servicios API
│   └── assets/          # Recursos estáticos
├── public/              # Archivos públicos
└── package.json
```

## 🔐 Autenticación

- Login: `/login`
- Registro: `/register`
- Rutas protegidas requieren autenticación

## 🌐 API

La URL del backend se define con `VITE_API_URL` en cada archivo de ambiente:
- Dev: `https://dev-mariam-pos-web-api.onrender.com` (rama `develop`, base de datos propia)
- Prod: `https://mariam-pos-web-api.onrender.com` (rama `main`)
- Backend local: define `VITE_API_URL=http://localhost:4000` en `.env.dev.local`

## 🖼️ Imágenes de Productos

La aplicación incluye un sistema de fallback para productos sin imágenes:
- **Prioridad 1:** Imágenes propias del producto
- **Prioridad 2:** Imagen de la categoría
- **Prioridad 3:** Imagen desde API externa (Pexels/Unsplash)
- **Prioridad 4:** Placeholder con nombre del producto

### Configurar API Key (Opcional)

Para mejores resultados con imágenes reales, puedes configurar una API key de Pexels:

1. Obtén tu API key en: https://www.pexels.com/api/
2. Crea un archivo `.env` en la raíz del proyecto
3. Agrega: `VITE_PEXELS_API_KEY=tu_api_key_aqui`

**Nota:** Si no configuras la API key, se usará un placeholder confiable con el nombre del producto. El servicio de Unsplash Source ha sido removido debido a problemas de disponibilidad (503 errors).

## 📝 Próximos Pasos

- [ ] Página de productos
- [ ] Carrito de compras
- [ ] Historial de pedidos
- [ ] Perfil de usuario

