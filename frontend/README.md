# Univalle Shop — Frontend

Landing principal y catálogo de Univalle Shop, construidos con React,
TypeScript, Vite y CSS propio.

## Desarrollo

```bash
npm install
npm run dev
```

## Validación

```bash
npm run typecheck
npm run lint
npm run build
```

## Estructura

- `src/features/users/pages`: páginas públicas y de cuenta.
- `src/features/users/components/landing`: componentes de la landing.
- `src/features/catalog/pages`: página y estilos del catálogo.
- `src/features/catalog/api`: consumo del API de catálogo.
- `src/features/search/api`: consumo del API de búsqueda.
- `src/features/recommendations`: recomendaciones personalizadas y eventos de interacción.
- `src/features/orders`: carrito y checkout con pago simulado.
- `src/assets/styles`: estilos globales de la experiencia.

## Catálogo y búsqueda

La landing principal está en `/` y el catálogo en `/catalog.html`. El catálogo
obtiene productos desde `GET /products` y envía las búsquedas a
`GET /search?q=...`, ambas rutas a través del API Gateway local (`localhost:3000`).
El proxy de desarrollo está configurado en `vite.config.js`.

Para cargar resultados, el gateway, `catalog-service` y `search-service` deben
estar activos. Catalog registra altas, cambios y eliminaciones en un outbox
transaccional y Search actualiza su índice con reintentos; los productos
existentes también se indexan al iniciar Catalog.

La creación de productos requiere iniciar sesión con una cuenta `ADMIN`.
`POST /products` verifica el JWT y el rol en Catalog; no depende solo de ocultar
el formulario. Para el entorno Compose, configura `ADMIN_EMAIL` y
`ADMIN_PASSWORD` para sembrar la cuenta inicial y usa el mismo `JWT_SECRET` en
Users y Catalog. Puedes copiar `services/users-service/.env.example` a
`services/users-service/.env`, completar esas tres variables y arrancar desde
la raíz del repositorio con:

```powershell
docker compose --env-file services/users-service/.env -f services/compose.yaml up --build api-gateway
```

La contraseña del administrador debe tener al menos 8 caracteres, una
mayúscula, un número y un símbolo; el correo debe usar el dominio institucional.

## Identidad visual

Usa esta paleta y estos criterios como referencia para las nuevas páginas:

| Rol | Color | Uso |
| --- | --- | --- |
| Primario | Granate `#a51d35` | Marca, llamadas a la acción, enlaces y elementos destacados. |
| Primario oscuro | `#7f172b` | Estados con mayor contraste y énfasis sobre fondos claros. |
| Acento secundario | Dorado cálido `#d59a39` | Detalles puntuales y foco visible del teclado. |
| Fondo | Marfil `#fbfaf7` | Fondo principal, cálido y de bajo contraste. |
| Texto principal | `#242323` | Títulos y contenido. |
| Texto secundario | `#716f6b` | Descripciones y contenido de menor jerarquía. |
| Bordes | `#e8e4de` | Separadores y contornos sutiles. |

El CSS define los colores base como variables (`--color-red`, `--color-red-dark`,
`--color-ink`, `--color-muted`, `--color-paper` y `--color-line`). Reutilízalas
en vez de introducir tonos similares. La tipografía es `'Segoe UI', Arial,
sans-serif`, con jerarquía clara entre títulos, texto y etiquetas.

El estilo es limpio, cálido y práctico: superficies claras, espacio generoso,
contenedores centrados de hasta `1120px`, bordes suaves y sombras discretas.
Reserva el granate para acciones y énfasis; usa el dorado con moderación. Mantén
el foco de teclado claramente visible y conserva el comportamiento adaptable a
móvil.

## Acceso y registro

La landing (`/`) enlaza al inicio de sesión (`/login`) y al registro
(`/registro`). Tras iniciar sesión, la app valida el token mediante
`GET /users/me` y permite entrar a `/shop`; las rutas privadas redirigen a la
landing si no hay una sesión activa. Al recargar, la sesión de la pestaña se
valida de nuevo con el API Gateway. Dentro del área privada solo se muestra la
opción de cerrar sesión, junto con accesos al catálogo, recomendaciones y carrito.

Login, registro y validación de sesión consumen `/auth/login`,
`/auth/register` y `/users/me` a través del API Gateway. En desarrollo, Vite
reenvía `/api/*` a `http://localhost:3000/*`; inicia el Gateway y Users Service
para usar la autenticación. En otro entorno, define `VITE_API_BASE_URL` con la
URL base del Gateway (sin el prefijo `/api`) y sirve el frontend en el mismo
origen. El Gateway actual no habilita CORS; para usar orígenes distintos,
configura CORS en el proxy de despliegue o añade una política de orígenes
permitidos al Gateway.

El guard de rutas mejora la navegación, pero no sustituye la autorización del
backend. Los endpoints protegidos deben seguir validando el JWT y los permisos
en Users Service o en el servicio correspondiente.

El registro requiere correo institucional, nombres, apellidos, tipo de
vinculación (estudiante o docente) y una contraseña de al menos 8 caracteres
con mayúscula, número y símbolo. El servicio crea siempre la cuenta con rol
`CUSTOMER`; los roles administrativos no se asignan desde el registro. Teléfono
y consentimiento de marketing son opcionales. La cuenta queda pendiente hasta
verificar el enlace enviado al correo; el inicio de sesión solo funciona después
de verificarla. El enlace vence en 24 horas y es de un solo uso. Para desarrollo
local, Users Service requiere un servidor SMTP disponible, como Mailpit; los
mensajes capturados se consultan en `http://localhost:8025`.

## Carrito, pago simulado y recomendaciones

En el catálogo, los usuarios autenticados pueden agregar productos al carrito.
La página `/cart` consulta el carrito autenticado en Orders y crea una orden con
`POST /orders` y una clave de idempotencia. La confirmación del pago es
simulada por Payments en el backend; la interfaz no solicita datos bancarios
reales. En Compose, `PAYMENT_SIMULATION_RESULT` acepta `auto`, `pending`,
`approved` o `rejected` (por defecto `auto`).

La página privada `/recommendations` genera recomendaciones a partir de los
productos disponibles y el historial de eventos del usuario. Las interacciones
con productos y las compras aprobadas se envían a Recommendations. El API
Gateway valida el token mediante Users y solo permite consultar o generar
recomendaciones para la identidad autenticada.
