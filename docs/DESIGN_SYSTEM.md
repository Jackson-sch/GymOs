# Sistema de Diseño "Pulse" (Athletic Luxury — GymOS v2)

El sistema visual de GymOS adopta la dirección **Pulse ("Athletic Luxury")**: tema oscuro grafito por defecto, acento eléctrico de marca, elevación por capas, tipografía display deportiva con datos tabulares y movimiento con propósito, siempre gobernado por tokens CSS y verificado automáticamente por el guardrail.

---

## 1. Tipografía y Tema por Defecto

- **Display (`font-display`):** `Archivo` (variable, eje `wdth` expandido al `112%` y `letter-spacing: -0.035em`) para títulos principales y cifras héroe.
- **UI (`font-sans`):** `Geist Sans` para cuerpo de texto, formularios y navegación.
- **Datos (`font-mono tabular-nums`):** `Geist Mono` para montos, contadores, fechas, comprobantes y códigos.
- **Tema por defecto:** Oscuro (`dark` aplicado antes de hidratar en `src/app/layout.tsx`, con `ThemeToggle` persistido en `localStorage` bajo `gymos-theme`).
- **Accesibilidad:** Soporte global de `prefers-reduced-motion: reduce` en `src/app/globals.css` y en los componentes animados (`NumberTicker`).

---

## 2. Primitivas Reutilizables (`src/components/app/`)

- `PageHeader`: encabezado estándar con `eyebrow`, `title` en `font-display`, `description`, `badge` y `actions`.
- `StatCard`: tarjetas KPI con soporte `hero`, `SpotlightCard` interactivo, `Sparkline` (`trend`) y deltas (`success | warning | danger | info | neutral`).
- `Section`: contenedor `surface-elevated rounded-2xl` con soporte de `icon`, título, descripción y acciones en cabecera.
- `StatusBadge`: mapeo unificado de estados operativos (`ACTIVE`, `PARTIAL`, `COMPLETED`, `FROZEN`, `WAITLISTED`, `NO_SHOW`, etapas CRM `NEW`..`CONVERTED` y estados SUNAT `ACCEPTED`..`VOIDED`).
- `EmptyState`: estado vacío consistente con ícono, título y guía de acción.
- `LivePulse`: indicador animado en tiempo real para datos vivos (aforo, actividad, terminal kiosk, estado del sistema).
- `NumberTicker`: conteo animado exponencial para métricas y contadores.
- `SpotlightCard`: tarjeta `surface-elevated` con halo suave que sigue al puntero vía variables CSS (`--spot-x`, `--spot-y`).
- `Sparkline` & `ActivityRing`: visualizaciones SVG ligeras para tendencias y progreso circular.
- `Kbd` & `CommandPalette`: atajos visibles y paleta global (`Ctrl+K`) para salto rápido por rol.

---

## 3. Tokens y Utilidades Oficiales (`src/app/globals.css`)

1. **Superficies y elevación:** Usar tokens semánticos (`bg-background`, `bg-card`, `bg-surface`, `bg-surface-2`, `bg-surface-3`, `border-border`, `border-border-strong`, `text-foreground`, `text-muted-foreground`) y sombras de elevación (`shadow-1`, `shadow-2`, `shadow-3`, `shadow-glow`).
2. **Utilidades `@utility` autorizadas:** Todos los degradados, blur y texturas deben aplicarse **exclusivamente** mediante las utilidades oficiales definidas en `src/app/globals.css`:
   - `font-display`, `surface-glass`, `surface-elevated`, `bg-brand`, `text-brand`, `bg-mesh`, `bg-noise`, `pulse-card`, `pulse-card--elevated`, `pulse-card--spotlight`, `ring-highlight`, `stagger`.
3. **Prohibido en componentes `.ts`/`.tsx`:** Colores hardcodeados `(bg|border|text)-(zinc|white|black)/`, `bg-gradient-*` / `linear-gradient` / `radial-gradient` directos, `backdrop-blur` directo, `shadow-[...]`, `text-[Npx]`, `hover:scale`, `rounded-3xl` / `rounded-4xl` y clases legadas (`glass-card`, `premium-gradient`).
4. **Fondo atmosférico de 3 capas ("Pulse"):**
   - **Base (`--background`):** Negro obsidiana `oklch(10% 0.004 260)` en tema oscuro (`97.8%` en tema claro).
   - **Malla (`bg-mesh`):** Dos focos `radial-gradient` en una sola pasada GPU; el foco principal superior izquierdo (`at 18% 0%`) se deriva automáticamente de `--primary-glow` vía `color-mix(in oklch, ...)` acompañado de un acento azul frío superior derecho (`oklch(60% 0.15 250 / 0.13)`).
   - **Grano (`bg-noise`):** Textura fija `pointer-events-none` con filtro SVG inline `feTurbulence` (`baseFrequency='0.85'`, `numOctaves='3'`) al `0.035` de opacidad para eliminar *banding*.
5. **Tarjetas con integración atmosférica y spotlight local (`.pulse-card`):**
   - **Superficies translúcidas (`--card-surface` / `--card-surface-elevated`):** Las tarjetas usan un tinte negro profundo (`oklch(9% 0.003 260 / 0.72)` en oscuro y `84%` de `--surface-1` en claro; `oklch(13% 0.004 260 / 0.78)` para `.pulse-card--elevated`, sin `backdrop-blur` costosos) para que la malla atmosférica (`bg-mesh`) fluya detrás sin tonos marrones, mientras diálogos, popovers y sidebar mantienen `--card` / `--popover` sólidos opacos.
   - **Bisel y luz superior (`--elev-1` / `--elev-2`):** Borde `1px` (`--border`, pasando a `--border-strong` en hover) + luz superior interna `inset 0 1px 0 var(--highlight)`.
   - **Spotlight reactivo (`.pulse-card--spotlight`):** Halo radial local (`420px circle at var(--mouse-x, 50%) var(--mouse-y, 50%)`, `color-mix(in oklch, var(--primary) 12%, transparent)` hasta `65%`) con `pointer-events: none` y contenido sobre `z-index: 1`, desactivado bajo `prefers-reduced-motion: reduce`.

---

## 4. Verificación Automática (Guardrail)

Antes de cerrar cualquier cambio en UI:

```bash
bun run design:check:strict
```

El script [check-design.ts](file:///e:/PROYECTOS/2026/GymOS/scripts/check-design.ts) valida todos los archivos bajo `src/` (excepto `globals.css`) y falla el build si detecta efectos o tokens fuera del estándar **Pulse**.
