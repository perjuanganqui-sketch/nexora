import Link from "next/link";
import { ArrowRight, ChevronDown, Code2, ExternalLink, KeyRound, LifeBuoy, ShieldCheck } from "lucide-react";
import { CodeBlock } from "../../components/code-block";
import { SiteFooter } from "../../components/site-footer";
import { SiteHeader } from "../../components/site-header";
import { API_BASE_URL } from "../../lib/api";

const apiBase = API_BASE_URL;
const swaggerUrl = `${(process.env.API_URL ?? apiBase).replace(/\/+$/, "")}/docs`;

const sections = [
  ["quickstart", "Quickstart"],
  ["authentication", "Authentication"],
  ["models", "Model catalog"],
  ["api-keys", "API key management"],
  ["usage", "Usage analytics"],
  ["completions", "Chat completions"],
  ["provider-setup", "Provider setup"],
  ["errors", "Errors & status"]
];

export default function DocsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="grid gap-8 xl:grid-cols-[200px_minmax(0,1fr)_170px]">
          <aside className="h-fit xl:sticky xl:top-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Documentation</p>
            <details className="group mt-3 rounded-xl border border-slate-200 bg-white p-3 xl:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                Browse documentation <ChevronDown size={15} className="text-slate-500 transition-transform group-open:rotate-180" />
              </summary>
              <nav aria-label="Documentation navigation" className="mt-3 grid gap-1 border-t border-slate-200 pt-2">
                {sections.map(([id, label]) => <a key={id} href={`#${id}`} className="rounded-lg px-2 py-2 text-sm text-slate-500 hover:bg-slate-100 hover:text-ink">{label}</a>)}
              </nav>
            </details>
            <nav aria-label="Documentation navigation" className="mt-4 hidden space-y-1 xl:block">
              {sections.map(([id, label]) => <a key={id} href={`#${id}`} className="block rounded-lg px-3 py-2 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-ink">{label}</a>)}
            </nav>
            <a href={swaggerUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              Swagger UI <ExternalLink size={13} />
            </a>
          </aside>

          <article className="min-w-0">
            <header className="border-b border-slate-200 pb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">Developer guide</p>
              <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink sm:text-5xl">Nexora API documentation</h1>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-500 sm:text-base">One API for verified model access. Use Nexora API keys from your server, discover current models, and review the limits and behavior of the gateway.</p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-500">Base URL <code className="ml-1 text-slate-700">{apiBase}</code></span>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-500">OpenAI-compatible completion path</span>
              </div>
            </header>

            <div className="divide-y divide-slate-200">
              <section id="quickstart" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><Code2 className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">Quickstart</h2></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">Create a Nexora API key in your dashboard. Call the gateway from a trusted backend and keep the key out of browser code, mobile apps, and public repositories.</p>
                <CodeBlock language="bash" code={`curl ${apiBase}/api/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_NEXORA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "YOUR_VERIFIED_MODEL_ID",
    "messages": [{ "role": "user", "content": "Hello" }],
    "max_tokens": 256
  }'`} />
              </section>

              <section id="authentication" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><ShieldCheck className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">Authentication</h2></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">Customer completions require a Nexora API key in the bearer authorization header. Dashboard endpoints use an HTTP-only session cookie managed by the web application.</p>
                <CodeBlock language="http" code={`Authorization: Bearer YOUR_NEXORA_API_KEY
Content-Type: application/json`} />
                <p className="mt-3 text-xs leading-5 text-slate-500">Never send provider credentials, Supabase keys, or the LiteLLM master key to a client. Revoke a Nexora key immediately if it may have been exposed.</p>
              </section>

              <section id="models" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><Code2 className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">Model catalog</h2></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">The public catalog returns only active models from providers with configured credentials, successful verification, and current price records. An empty response means there is no verified model available for this deployment.</p>
                <CodeBlock language="bash" code={`curl "${apiBase}/api/models?q=reasoning&provider=provider-slug&limit=20"

curl "${apiBase}/api/models/YOUR_VERIFIED_MODEL_ID"`} />
                <p className="mt-3 text-xs leading-5 text-slate-500">List filters include <code>q</code>, <code>provider</code>, <code>category</code>, <code>capability</code>, <code>page</code>, and <code>limit</code>.</p>
              </section>

              <section id="api-keys" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><KeyRound className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">API key management</h2></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">Key management requires a signed-in dashboard session. A secret is returned only when a key is created or rotated; Nexora stores the hash and displays only a masked prefix afterward.</p>
                <CodeBlock language="http" code={`POST ${apiBase}/api/api-keys
Cookie: nexora_session=<browser-managed>
Content-Type: application/json

{ "name": "My backend", "dailyRequestLimit": 500 }`} />
                <p className="mt-3 text-xs leading-5 text-slate-500">List keys: <code>GET /api/api-keys</code>. Revoke: <code>DELETE /api/api-keys/:id</code>. Rotate: <code>POST /api/api-keys/:id/rotate</code>.</p>
              </section>

              <section id="usage" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><Code2 className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">Usage analytics</h2></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">The dashboard retrieves the signed-in user's recorded usage for the last 30 days. The response includes request and token totals, model breakdowns, and recent activity; it does not expose API key hashes or deduct wallet funds.</p>
                <CodeBlock language="http" code={`GET ${apiBase}/api/usage/me
Cookie: nexora_session=<browser-managed>`} />
              </section>

              <section id="completions" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><Code2 className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">Chat completions</h2></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">The endpoint forwards supported text messages to the verified provider configuration. Streaming is not supported. Successful token usage may be recorded for analytics; this does not deduct wallet funds.</p>
                <CodeBlock language="json" code={`{
  "model": "YOUR_VERIFIED_MODEL_ID",
  "messages": [
    { "role": "user", "content": "Summarize this text." }
  ],
  "max_tokens": 256
}`} />
                <p className="mt-3 text-xs leading-5 text-slate-500">The route is rate limited to 30 requests per minute, in addition to the API key's daily limit. <code>X-Nexora-Usage-Recorded</code> indicates whether usage was saved.</p>
              </section>

              <section id="provider-setup" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><ShieldCheck className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">Provider setup</h2></div>
                <p className="mt-3 text-sm leading-6 text-slate-500">Provider management requires an administrator session with <code>providers.manage</code>. Credentials are read from server environment variables and are never returned by the API.</p>
                <CodeBlock language="bash" code={`GET ${apiBase}/api/admin/providers
POST ${apiBase}/api/admin/providers/gemini/models
POST ${apiBase}/api/admin/providers/gemini/models/YOUR_MODEL_ALIAS/verify`} />
                <p className="mt-3 text-xs leading-5 text-slate-500">Before enabling a model commercially, verify that your provider account and intended resale/use comply with its current terms.</p>
              </section>

              <section id="errors" className="scroll-mt-24 py-8">
                <div className="flex items-center gap-3"><LifeBuoy className="text-brand-400" size={19} /><h2 className="text-xl font-bold text-ink">Errors & status</h2></div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    ["400", "Invalid request or expired token."],
                    ["401", "Session or API key is missing or invalid."],
                    ["403", "Insufficient permission."],
                    ["429", "Request limit exceeded."],
                    ["502", "Provider or gateway returned an error."],
                    ["503", "Service or database unavailable."],
                    ["504", "Gateway/provider request timed out."]
                  ].map(([status, text]) => <div key={status} className="flex gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm"><code className="font-semibold text-brand-300">{status}</code><span className="text-slate-500">{text}</span></div>)}
                </div>
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-950">Models are inactive until verified</p>
                  <p className="mt-1 text-sm leading-6 text-amber-900">A model appears only after server credentials are available and a provider test succeeds. No configured model is shown as available by default.</p>
                  <Link href="/models" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-amber-950 underline">View current catalog <ArrowRight size={14} /></Link>
                </div>
              </section>
            </div>
          </article>

          <aside className="hidden h-fit xl:sticky xl:top-24 xl:block">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">On this page</p>
            <nav aria-label="On this page" className="mt-4 space-y-2 border-l border-slate-200 pl-3">
              {sections.map(([id, label]) => <a key={id} href={`#${id}`} className="block text-xs leading-5 text-slate-500 hover:text-brand-400">{label}</a>)}
            </nav>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
