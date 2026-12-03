export const SUPPORTED_PROVIDERS = {
  gemini: {
    name: "Google Gemini",
    credentialRef: "GEMINI_API_KEY",
    modelPrefix: "gemini/",
    websiteUrl: "https://ai.google.dev/",
    docsUrl: "https://ai.google.dev/gemini-api/docs",
    logoUrl: "https://cdn.simpleicons.org/googlegemini",
    termsUrl: "https://ai.google.dev/gemini-api/terms"
  },
  groq: {
    name: "Groq",
    credentialRef: "GROQ_API_KEY",
    modelPrefix: "groq/",
    websiteUrl: "https://groq.com/",
    docsUrl: "https://console.groq.com/docs",
    logoUrl: "https://cdn.simpleicons.org/groq",
    termsUrl: null
  },
  openrouter: {
    name: "OpenRouter",
    credentialRef: "OPENROUTER_API_KEY",
    modelPrefix: "openrouter/",
    websiteUrl: "https://openrouter.ai/",
    docsUrl: "https://openrouter.ai/docs",
    logoUrl: "https://cdn.simpleicons.org/openrouter",
    termsUrl: "https://openrouter.ai/terms"
  }
} as const;

export type SupportedProviderSlug = keyof typeof SUPPORTED_PROVIDERS;

export function hasProviderCredential(slug: string): boolean {
  const provider = SUPPORTED_PROVIDERS[slug as SupportedProviderSlug];
  return Boolean(provider && process.env[provider.credentialRef]?.trim());
}

export function configuredProviderSlugs(): SupportedProviderSlug[] {
  return (Object.keys(SUPPORTED_PROVIDERS) as SupportedProviderSlug[]).filter(
    hasProviderCredential
  );
}
