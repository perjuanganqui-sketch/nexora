# Nexora AI API Platform

Nexora adalah fondasi monorepo untuk platform API AI multi-model. Repository ini belum mengklaim penyedia AI atau payment gateway aktif: konfigurasi provider harus ditambahkan melalui lingkungan dan kredensial nyata.

## Struktur

- `apps/web`: Next.js + TypeScript + Tailwind
- `apps/api`: NestJS REST API + Swagger
- `packages/database`: Prisma + PostgreSQL
- `apps/gateway/litellm`: konfigurasi LiteLLM awal
- `docker-compose.yml`: Redis, web, API, dan LiteLLM; database menggunakan Supabase Cloud

## Persyaratan

- Node.js 20 atau lebih baru
- Project Supabase Cloud
- Redis (opsional; dapat dijalankan melalui Docker)
- Docker Desktop hanya jika memilih menjalankan service aplikasi dengan Docker

## Siapkan Supabase

1. Buat project di [Supabase](https://supabase.com/).
2. Di dashboard project, buka **Connect** atau **Settings → Database** dan salin connection string PostgreSQL.
3. Gunakan connection string **Transaction pooler** (port `6543`) untuk `DATABASE_URL`, serta sertakan opsi `pgbouncer=true` dan `sslmode=require` jika belum dicantumkan oleh dashboard. Prisma memakai koneksi pooled ini untuk query aplikasi.
4. Gunakan koneksi **Direct connection** (port `5432`) untuk `DIRECT_URL` migrasi. Jika jaringan lokal tidak mendukung IPv6, gunakan **Session pooler** yang disediakan dashboard sebagai koneksi direct/migration.
5. Simpan nilai hanya di `.env` lokal. Jangan masukkan connection string, password, atau Supabase secret/service-role key ke Git, dokumentasi, atau frontend. Encode karakter khusus password sesuai format URL.

Contoh `.env.example` sengaja memakai placeholder:
```dotenv
DATABASE_URL="YOUR_SUPABASE_DATABASE_URL"
DIRECT_URL="YOUR_SUPABASE_DIRECT_DATABASE_URL"
```

`NEXT_PUBLIC_SUPABASE_*` maupun Supabase secret key tidak diperlukan oleh aplikasi web. Akses database dilakukan melalui NestJS/Prisma; jangan menaruh secret/service-role key di browser.

## Jalankan lokal tanpa database lokal

1. Salin environment:
   ```bash
   copy .env.example .env
   ```
2. Ganti placeholder `DATABASE_URL` dan `DIRECT_URL` di `.env` dengan connection string project Supabase Anda.
3. Install dependency:
   ```bash
   npm.cmd install
   ```
4. (Opsional) Jalankan Redis:
   ```bash
   docker compose up -d redis
   ```
5. Generate Prisma Client dan terapkan migrasi:
   ```bash
   npm.cmd run db:generate
   npm.cmd run db:migrate
   npm.cmd run db:seed
   ```
6. Jalankan web dan API tanpa Docker:
   ```bash
   npm.cmd run dev
   ```

`db:migrate` menjalankan `prisma migrate deploy` dengan `DIRECT_URL` dan aman untuk deployment migration yang sudah ada. Untuk membuat migration baru selama pengembangan gunakan `npm.cmd run migrate:dev -w @nexora/database`; perintah tersebut memerlukan database shadow dan koneksi direct. Jangan menjalankan `migrate reset` pada project Supabase berisi data.

Jika project Supabase sudah memiliki tabel dari luar Prisma Migrate, jangan langsung menerapkan migration awal karena berpotensi membuat tabel duplikat. Baseline database tersebut terlebih dahulu dan tandai migration yang sesuai sebelum deploy.

## Jalankan service aplikasi dengan Docker (opsional)

Setelah `.env` diisi, jalankan:
```bash
docker compose up --build
```

Compose menjalankan Redis, API, web, dan LiteLLM; tidak ada service maupun volume PostgreSQL lokal. API menerima Supabase URL dari `.env`. Supabase harus dapat dijangkau dari jaringan host/container. WSL/PostgreSQL lokal tidak diperlukan untuk database.

## Deploy online: Vercel + Render

Konfigurasi ini menempatkan Next.js di Vercel dan NestJS di Render; Supabase tetap menjadi database cloud. **Konfigurasi bukan berarti aplikasi sudah live**: deployment memerlukan repository GitHub yang terhubung ke akun Vercel/Render dan environment variables production yang diisi melalui dashboard kedua provider. Jangan mengirim password, API key, atau token melalui chat.

### 1. Deploy API di Render

1. Push monorepo ke repository GitHub privat, lalu buat **Blueprint** di Render dari repository tersebut. `render.yaml` mendefinisikan API NestJS dan health check `/api/health`.
2. Isi environment yang diminta Render secara privat:
   - `DATABASE_URL`: Supabase Transaction Pooler (umumnya port `6543`, TLS, `pgbouncer=true`).
   - `DIRECT_URL`: Supabase Direct connection (umumnya port `5432`) untuk migration.
   - `WEB_URL`: origin website Vercel, misalnya `https://nexora.vercel.app` (tanpa path).
   - `JWT_SECRET`: nilai acak kuat yang dibuat secara lokal.
   - `LITELLM_BASE_URL`, `LITELLM_MASTER_KEY`, dan `LITELLM_SALT_KEY`: konfigurasi gateway LiteLLM production. LiteLLM harus di-host terpisah dan dapat dijangkau API; blueprint ini hanya membuat API, bukan gateway.
   - `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, dan `SMTP_FROM`: siapkan layanan email sebelum membuka registrasi/reset password production.
   - `GEMINI_API_KEY`, `GROQ_API_KEY`, dan `OPENROUTER_API_KEY` hanya jika provider tersebut memang akan digunakan.
3. Tunggu service sehat dan catat origin API Render, misalnya `https://nexora-api.onrender.com`.

Blueprint menggunakan instance Render Free agar tidak memulai biaya berbayar, tetapi service dapat tidur saat tidak aktif dan memiliki cold start. Untuk layanan yang selalu siap, pilih paket Render berbayar secara sadar di dashboard.

### 2. Deploy Next.js di Vercel

1. Import repository GitHub privat yang sama sebagai project Vercel. Atur **Root Directory** ke `apps/web`, gunakan framework Next.js dan Node.js 22, dan aktifkan opsi untuk menyertakan file di luar Root Directory agar workspace serta lockfile monorepo tersedia.
2. Tambahkan environment variables:
   - `API_URL`: origin API Render dari langkah sebelumnya, tanpa akhiran `/api`.
   - `NEXT_PUBLIC_API_URL`: origin website Vercel yang akan dipakai, misalnya `https://nexora.vercel.app`.
3. Deploy. Konfigurasi Next.js mem-proxy `/api/*` ke NestJS melalui server Vercel. Browser tetap memakai origin Vercel yang sama; ini mempertahankan cookie sesi `SameSite=Strict` tanpa mengirim cookie autentikasi ke domain API lintas situs. Swagger tetap dapat dibuka langsung pada URL API Render, misalnya `https://nexora-api.onrender.com/docs`. Jangan mengubah `NEXT_PUBLIC_API_URL` menjadi URL API Render.
4. Jika memakai domain sendiri, gunakan origin domain itu sebagai `NEXT_PUBLIC_API_URL` dan `WEB_URL`, lalu redeploy kedua service. Untuk Preview deployments, sesuaikan origin `WEB_URL` API dengan preview yang diizinkan.

### 3. Database dan smoke test

Sebelum traffic production, pastikan backup tersedia dan jalankan `npm.cmd run db:migrate` dari lingkungan tepercaya yang memiliki `DIRECT_URL`. Perintah ini menerapkan migration yang belum berjalan; jangan gunakan `migrate reset`. Setelah deployment, cek:

- Website: `https://<domain-vercel-anda>`
- API health: `https://<domain-render-anda>/api/health`
- Swagger: `https://<domain-render-anda>/docs`

Health endpoint harus melaporkan database terhubung. Completion AI belum siap hanya dari deploy frontend/API: LiteLLM harus online, model/provider dikonfigurasi serta diverifikasi, dan kredensial provider harus disimpan hanya di environment server. Jangan mengaktifkan model sebelum memastikan syarat penggunaan provider.

## URL pengembangan

- Website: http://localhost:3000
- API health: http://localhost:4000/api/health
- Swagger: http://localhost:4000/docs (health database diperiksa saat endpoint health dipanggil)

## Mode konfigurasi

Model dan provider AI tidak aktif secara default. Tambahkan kredensial provider hanya ke environment server, daftarkan model melalui endpoint admin, lalu jalankan verifikasi koneksi sebelum model dipublikasikan. Midtrans/Xendit tetap tidak aktif dan tidak termasuk integrasi ini. Jangan masukkan secret ke browser atau source code.

## Phase 2 API

Authentication uses Argon2id password hashes and opaque, hashed, database-backed sessions in an HTTP-only `nexora_session` cookie. In development without SMTP, registration and password-reset responses return one-time tokens for local testing only. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` before production; production refuses token issuance without email delivery.

Core endpoints:

- `POST /api/auth/register`, `POST /api/auth/verify-email`
- `POST /api/auth/resend-verification`
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- `GET/PATCH /api/users/me`; `GET /api/users` and `PATCH /api/users/:id/status` require RBAC permissions
- `GET/POST /api/api-keys`, `PATCH/DELETE /api/api-keys/:id`, `POST /api/api-keys/:id/rotate`

API key secrets are returned only when created or rotated; the database stores only SHA-256 hashes. The seed assigns permissions to the `ADMIN` role but does not create or promote an administrator account.

## Admin panel

The protected control plane is available at `/admin` after signing in. Access requires the `admin.access` permission; each management action is independently checked by the API. The panel includes operational overview, configured providers/models, price simulation and history, customer search/status, audited wallet adjustments, usage and transaction records, audit events, role assignment, and read-only platform status. Revenue/profit, payment mutations, and wallet billing are deliberately unavailable until their underlying systems are implemented.

To bootstrap an administrator without adding a default password or user:

1. Register and verify the account through the normal Nexora authentication flow.
2. Set `INITIAL_SUPER_ADMIN_EMAIL` in the private local/server `.env` to that account's exact email.
3. Apply the reviewed database migrations and run `npm.cmd run db:seed`. The seed only assigns the role to an account that already exists; it does not create accounts. Remove the bootstrap variable after use.

The pricing-history migration is additive. On the Supabase project used for development, migration status was previously verified as up to date. Before deploying to a different project, review the migration and take a backup, then apply pending changes with `npm.cmd run db:migrate`; do not reset a database with existing data. The seed must run after the schema migration.

Admin API routes are session-authenticated and require `admin.access` plus the route-specific permission:

- `GET /api/admin/overview`, `/api/admin/usage`, `/api/admin/transactions`, `/api/admin/audit-logs`
- `GET /api/admin/roles`, `GET /api/admin/settings`, `GET /api/admin/models/:modelId/pricing-history`
- `GET /api/admin/api-keys` — paginated key metadata only; hashes and secret values are excluded
- `PATCH /api/admin/pricing/bulk` — atomic percentage markup update for selected configured models
- `POST /api/admin/users/:userId/roles` and `DELETE /api/admin/users/:userId/roles/:roleName` — assign/remove seeded roles; only a Super Admin may grant or remove Super Admin
- `POST /api/admin/users/:userId/wallet-adjustments` — append a ledger and audit entry; negative balances are rejected
- `GET/POST/PATCH /api/admin/providers/...` — server-side provider configuration and live model verification

The UI does not create administrator credentials. Revenue, gross profit, usage deductions, payment mutations, and editable runtime settings remain unavailable rather than displaying fabricated financial state.

## Phase 2 AI providers

The API supports Google Gemini, Groq, and OpenRouter through the LiteLLM proxy. Provider keys are server-side environment variables and are never accepted from completion clients or returned by provider-management endpoints:

```dotenv
GEMINI_API_KEY=
GROQ_API_KEY=
OPENROUTER_API_KEY=
LITELLM_MASTER_KEY=<generate-a-long-random-secret>
LITELLM_SALT_KEY=<generate-a-separate-long-random-secret>
AI_PROVIDER_TIMEOUT_MS=45000
```

Keep the `LITELLM_SALT_KEY` stable: LiteLLM uses it to encrypt model credentials stored in its database. Generate it locally, for example:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The LiteLLM container uses `LITELLM_DATABASE_URL` for its model registry and starts with database-backed model storage enabled. Set it to a Supabase **session-pooler** URL with TLS (`sslmode=require`), and omit Prisma-only query options such as `pgbouncer=true`. The database role must be allowed to create LiteLLM's own tables in the Supabase schema. The `litellm` service is private to the Compose network; clients must call Nexora, not LiteLLM directly. The Compose file does not publish port `4001`.

Run the additive Prisma migration and seed the provider registry:

```powershell
npm.cmd run db:generate
npm.cmd run db:migrate
npm.cmd run db:seed
```

Seeded provider rows contain only credential references (`GEMINI_API_KEY`, `GROQ_API_KEY`, and `OPENROUTER_API_KEY`), not the credential values. The `ADMIN` role receives `providers.manage`; assign that role only to a trusted administrator. No administrator account is created automatically.

### Provider and model administration

All management endpoints require an authenticated browser session with the `providers.manage` permission:

- `GET /api/admin/providers` — provider status, environment-variable reference, model configurations, and pricing; includes a boolean showing whether the server variable is present, never its value.
- `POST /api/admin/providers/:providerSlug/models` — add an inactive model with a public alias, LiteLLM provider model ID, IDR provider costs per 1 million tokens, markup percentage, and explicit confirmation that the provider's current commercial terms were reviewed.
- `PATCH /api/admin/providers/:providerSlug/models/:modelId` — update display information or append a new price version.
- `POST /api/admin/providers/:providerSlug/models/:modelId/verify` — registers the model with LiteLLM using an `os.environ/...` reference, then sends a small live test completion. A model becomes active only after this succeeds. The test request may incur provider charges.
- `PATCH /api/admin/providers/:providerSlug/models/:modelId/availability` — disable a model, or re-test it before enabling it.

Provider costs must be entered in IDR by the operator. Nexora calculates and stores public prices from provider cost plus markup; changing prices appends a dated price record. Catalog responses include only models that are active, verified, have provider costs, and whose server credential variable is present.

### Chat completions

Create a Nexora API key in the account dashboard and keep it on your own server. Call:

```http
POST /api/v1/chat/completions
Authorization: Bearer nx_live_<your-nexora-key>
Content-Type: application/json
```

```json
{
  "model": "your-model-alias",
  "messages": [
    { "role": "user", "content": "Hello" }
  ],
  "max_tokens": 256
}
```

The endpoint accepts `system`, `user`, and `assistant` text messages, limits each completion route to 30 requests per minute, and enforces each Nexora key's configured daily request limit. Streaming is not enabled. Upstream timeouts return `504`; provider/gateway errors are sanitized and do not include provider secrets or raw upstream response bodies.

Successful provider token counts and estimated provider cost (based on configured IDR costs) are stored in `usage_logs`. The `X-Nexora-Usage-Recorded` response header indicates whether usage was saved. This is informational only: no wallet balance is read or deducted and there is no payment/deposit implementation in this phase.

### Provider terms and live validation

The provider account owner must verify that their plan permits the intended customer-facing or commercial use; an API key being accepted does not establish resale rights or legal compliance. Review the current terms and provider-specific model/data policies before activation:

- [Gemini API Additional Terms](https://ai.google.dev/gemini-api/terms) — unpaid-service prompts and responses may be used to improve services and may be reviewed; do not send sensitive or confidential data to unpaid services. Region-specific restrictions apply.
- [GroqCloud API documentation](https://console.groq.com/docs/openai) — follow the GroqCloud service agreement, model restrictions, and rate limits shown in the account.
- [OpenRouter Terms of Service](https://openrouter.ai/terms) — review account eligibility, credit/payment, model-provider, and acceptable-use terms.
- [LiteLLM Gemini provider configuration](https://docs.litellm.ai/docs/providers/gemini), [Groq](https://docs.litellm.ai/docs/providers/groq), [OpenRouter](https://docs.litellm.ai/docs/providers/openrouter), and [database-backed model management](https://docs.litellm.ai/docs/proxy/model_management).

No Gemini, Groq, or OpenRouter key was configured in the local environment when this integration was implemented. Therefore real provider connectivity, invalid live credentials, and paid completion behavior have not been claimed as tested. Mocked tests cover credential rejection, timeouts, Nexora API key checks, model activation rules, and usage recording.
