# Deploy a Firebase Hosting

## Ambientes

| Ambiente | Proyecto Firebase | Alias CLI | Rama | URL |
|---|---|---|---|---|
| Dev | `minisupercuriel-dev` | `dev` | `develop` | https://minisupercuriel-dev.web.app |
| Prod | `minisupercuriel-prod` | `prod` | `main` | https://minisupercuriel.com (también https://minisupercuriel-prod.web.app) |

> `mscurieldigital` y `minisupercurieldigital` son proyectos legacy y ya no se usan en este flujo.

## Sitio corporativo y tienda en línea

El dominio raíz muestra el **sitio corporativo** de MiniSuper Curiel. La **tienda en línea** sigue
funcionando, pero separada y sin enlaces desde el sitio corporativo:

| Ruta | Qué es |
|---|---|
| `/` | Sitio corporativo (home) |
| `/navidad` | Registro del Juguetón (usa el encabezado corporativo, no el de la tienda) |
| `/products`, `/cart`, `/orders`, `/login`, `/register`, … | Tienda en línea (por URL directa) |

La bandera `VITE_STORE_PUBLIC` (en `.env.dev` y `.env.prod`) controla si el sitio corporativo
muestra y enlaza la tienda:

- `false` (prod hoy): el sitio corporativo no menciona la tienda y la tienda pide no ser indexada.
- `true` (dev): se ve cómo quedará el sitio el día del lanzamiento.

Las URL de la tienda no se bloquean a propósito: los correos de restablecer contraseña y las
notificaciones de pedidos apuntan a ellas.

### Lanzamiento de la tienda

1. En `.env.prod`, cambiar `VITE_STORE_PUBLIC=true`.
2. En `firebase.json`, **quitar el bloque `headers`** (el `X-Robots-Tag: noindex` de las rutas de la tienda).
3. En `public/sitemap.xml`, agregar `https://minisupercuriel.com/products`.
4. Actualizar `title`, descripción y `og:*` de `index.html` si deben mencionar la tienda.
5. `npm run deploy:dev`, revisar y luego merge a `main` + `npm run deploy:prod`.

### Verificar que la tienda no se indexa (después de desplegar)

```
curl -sI https://minisupercuriel.com/products | grep -i x-robots-tag
curl -sI https://minisupercuriel.com/products/1 | grep -i x-robots-tag
```

Debe responder `X-Robots-Tag: noindex, nofollow`. El emulador local de Firebase **no** aplica
encabezados personalizados, así que solo se puede comprobar con un despliegue real.

## Contenido del sitio corporativo

Todo el texto y los datos de contacto viven en `src/pages/corporate/corporateContent.js`.
Un valor en `null` significa "pendiente": en producción no se muestra y en dev aparece una marca
"Pendiente". Pendientes actuales: teléfono fijo (opcional) y confirmar el horario (se interpretó
"7:30 a 9:30" como 7:30 a. m. a 9:30 p. m.). El WhatsApp (+52 1 960 215 4895), el año de inicio (1988)
y los propietarios ya están cargados.

### Fotos y logo

Los originales van en `imagenes/` (no se publican ni se versionan: pesan 38 MB y traen metadatos GPS del
celular; respáldalos aparte) y se optimizan con:

```
npm run images
```

El script (`scripts/optimize-images.mjs`) genera WebP en dos o tres tamaños en `public/images/`,
la imagen para compartir el enlace (`og-image.jpg`) y el manifiesto
`src/pages/corporate/images.generated.js`. Para sumar o cambiar una foto, edita la lista `PHOTOS`
del script, ejecuta el comando y agrega la foto en `GALLERY` de `corporateContent.js`.

## Dominio personalizado (Namecheap)

Registros en **Advanced DNS** de `minisupercuriel.com`:

| Tipo | Host | Valor |
|---|---|---|
| A | `@` | `199.36.158.100` |
| A | `www` | `199.36.158.100` |
| TXT | `@` | `hosting-site=minisupercuriel-prod` |

No debe existir un `CNAME` en `@`: choca con los demás registros del dominio raíz y con el correo.
Conservar los `MX` y el `TXT` de SPF de `privateemail`. En Firebase, `www` redirige al dominio raíz.

Los alias están en `.firebaserc`. El `default` apunta a **dev** para que un
`firebase deploy` sin parámetros nunca toque producción.

## Configuración por ambiente

Vite carga el archivo según el modo (`--mode dev` o `--mode prod`):

- `.env.dev` / `.env.prod`: config pública de Firebase y `VITE_API_URL` (versionados).
- `.env.dev.local` / `.env.prod.local`: secretos y overrides locales (ignorados por git).

## Deploy (manual)

```
npm run deploy:dev     # build --mode dev  + deploy a minisupercuriel-dev
npm run deploy:prod    # build --mode prod + deploy a minisupercuriel-prod
```

Reglas del flujo:

1. `feat/*` → PR a `develop` → `npm run deploy:dev` desde `develop`.
2. Validado en dev → merge `develop` → `main` → `npm run deploy:prod` desde `main`.

## Desarrollo local

```
npm run dev        # servidor local contra Firebase dev
npm run dev:prod   # servidor local contra Firebase prod (usar con cuidado)
```

## Requisitos

- `firebase login` con una cuenta con acceso a ambos proyectos.
- Hosting habilitado en cada proyecto (Firebase Console → Build → Hosting → Get started).
- Verificar el proyecto activo: `firebase use`.

## Seguridad

La config web de Firebase no es secreta, pero cada API key debe restringirse por
referrer HTTP en Google Cloud Console → APIs & Services → Credentials
(dominios `*.web.app` / `*.firebaseapp.com` del ambiente y `localhost` en dev).
