# Arquitectura de GymOS v2

GymOS es una plataforma SaaS multi-tenant para la administración operativa, financiera y deportiva de gimnasios y franquicias multi-sede.

---

## 1. Stack Tecnológico Actual

| Capa | Tecnología | Uso en GymOS v2 |
|---|---|---|
| **Framework** | Next.js 16 (App Router + Turbopack) | RSC por defecto, Server Actions, Route Handlers y `src/proxy.ts` |
| **Lenguaje & Runtime** | TypeScript 5 + Bun | Tipado estático, Vitest, scripts de validación |
| **Base de datos & ORM** | Supabase PostgreSQL + Prisma 7 (`@prisma/adapter-pg`) | Esquema multi-tenant (41 tablas `public.*` con RLS activo) |
| **Autenticación & Storage** | Supabase Auth (`@supabase/ssr`) + Supabase Storage | JWT claims (`custom_access_token_hook`), RBAC y media |
| **UI & Design System** | Tailwind CSS v4 + shadcn/ui + "Clean Ops" | Tokens semánticos, primitivas en `src/components/app/*` |
| **Comunicaciones & Pagos** | Resend, Twilio, Culqi, Mercado Pago, SUNAT OSE/PSE | Correos, SMS, cobros online/POS y facturación electrónica |

---

## 2. Capas y Seguridad Multi-Tenant

```text
Navegador -> src/proxy.ts (Supabase getClaims + RBAC + headers)
  -> RSC / Client Components ("Clean Ops")
    -> Server Actions (requireTenant + tenantWhere + Zod + createAuditLog)
      -> Prisma 7 ($transaction + Postgres pooler 6543)
        -> Supabase PostgreSQL (RLS deny-by-default en todas las tablas public.*)
```

### Garantías clave
1. **Aislamiento de Tenant:** Todas las consultas y mutaciones usan `requireTenant(roles)` y `tenantWhere(tenant)` desde [security.ts](file:///e:/PROYECTOS/2026/GymOS/src/lib/security.ts).
2. **Row Level Security (RLS):** Las 41 tablas del esquema `public` tienen RLS habilitado con política deny-by-default para `anon`/`authenticated`.
3. **Auditoría:** Las acciones sensibles registran trazabilidad en `AuditLog` vía [audit.ts](file:///e:/PROYECTOS/2026/GymOS/src/lib/audit.ts).
4. **Observabilidad:** Logs JSON estructurados en [logger.ts](file:///e:/PROYECTOS/2026/GymOS/src/lib/logger.ts) y monitoreo de base de datos + proveedores en `/api/health`.

---

## 3. Módulos del Sistema

- **Core Operativo:** Socios, Planes (por duración o pack de sesiones, sedes y horarios), Membresías (`MembershipFreeze`), Asistencia (QR/PIN/Kiosco con `evaluateAccessRules`, anti-passback, bloqueo por deuda y auto check-out), Clases (recurrencia, lista de espera automática y política de no-show) e Inventario (`MaintenanceLog`).
- **Finanzas & POS:** Pagos con numeración atómica (`InvoiceSequence`), abonos/deudas (`PARTIAL`), reembolsos, Cierre de Caja diario (`CashClose`), Egresos, Nómina, Punto de Venta (`/pos`) con control de stock integrado al cierre de caja y Facturación Electrónica SUNAT (`/payments` + `ElectronicDocument`).
- **Crecimiento & Analítica:** CRM / Prospectos (`/leads`) con pases de prueba y conversión a socio, Campañas Masivas (`/campaigns`) con registro en `NotificationLog`, Analítica SaaS (`/reports`: MRR, Churn, LTV, P&L, cohortes y comparativo por sedes) y Portal del Socio v2 (`/portal`, `/portal/payments`, PWA `/manifest.webmanifest`).
- **Automatización:** Cron unificado `/api/cron/[job]` (`expirations`, `auto-checkout`, `retry-notifications`, `all`) con bloqueo de concurrencia y bitácora en `CronRunLog`.
