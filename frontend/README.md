# Univalle Shop — Frontend

Landing de presentación de Univalle Shop, construida con React, TypeScript, Vite y CSS propio.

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
- `src/assets/styles`: estilos globales de la experiencia.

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

El acceso, inicio de sesión y registro se conectarán en una etapa posterior.
