export interface ProviderDirectoryEntry {
  slug: string;
  name: string;
  websiteUrl: string;
  docsUrl: string;
  simpleIconSlug: string | null;
  integrated: boolean;
}

export const PROVIDER_DIRECTORY: ProviderDirectoryEntry[] = [
  { slug: "openai", name: "OpenAI", websiteUrl: "https://openai.com/api/", docsUrl: "https://platform.openai.com/docs", simpleIconSlug: "openai", integrated: false },
  { slug: "anthropic", name: "Anthropic", websiteUrl: "https://www.anthropic.com/api", docsUrl: "https://docs.anthropic.com/", simpleIconSlug: "anthropic", integrated: false },
  { slug: "gemini", name: "Google Gemini", websiteUrl: "https://ai.google.dev/", docsUrl: "https://ai.google.dev/gemini-api/docs", simpleIconSlug: "googlegemini", integrated: true },
  { slug: "deepseek", name: "DeepSeek", websiteUrl: "https://www.deepseek.com/", docsUrl: "https://api-docs.deepseek.com/", simpleIconSlug: "deepseek", integrated: false },
  { slug: "xai", name: "xAI", websiteUrl: "https://x.ai/api", docsUrl: "https://docs.x.ai/", simpleIconSlug: null, integrated: false },
  { slug: "mistral", name: "Mistral AI", websiteUrl: "https://mistral.ai/", docsUrl: "https://docs.mistral.ai/", simpleIconSlug: "mistralai", integrated: false },
  { slug: "cohere", name: "Cohere", websiteUrl: "https://cohere.com/", docsUrl: "https://docs.cohere.com/", simpleIconSlug: "cohere", integrated: false },
  { slug: "ai21", name: "AI21 Labs", websiteUrl: "https://www.ai21.com/", docsUrl: "https://docs.ai21.com/", simpleIconSlug: null, integrated: false },
  { slug: "perplexity", name: "Perplexity", websiteUrl: "https://www.perplexity.ai/", docsUrl: "https://docs.perplexity.ai/", simpleIconSlug: "perplexity", integrated: false },
  { slug: "meta", name: "Meta AI / Llama", websiteUrl: "https://www.llama.com/", docsUrl: "https://www.llama.com/docs/", simpleIconSlug: "meta", integrated: false },
  { slug: "alibaba", name: "Alibaba Cloud / Qwen", websiteUrl: "https://www.alibabacloud.com/product/modelstudio", docsUrl: "https://www.alibabacloud.com/help/en/model-studio/", simpleIconSlug: "alibabacloud", integrated: false },
  { slug: "zhipu", name: "Zhipu AI / GLM", websiteUrl: "https://www.zhipuai.cn/", docsUrl: "https://open.bigmodel.cn/dev/api", simpleIconSlug: null, integrated: false },
  { slug: "minimax", name: "MiniMax", websiteUrl: "https://www.minimax.io/", docsUrl: "https://platform.minimaxi.com/document", simpleIconSlug: null, integrated: false },
  { slug: "moonshot", name: "Moonshot AI / Kimi", websiteUrl: "https://www.moonshot.ai/", docsUrl: "https://platform.moonshot.ai/docs", simpleIconSlug: null, integrated: false },
  { slug: "nvidia", name: "NVIDIA AI", websiteUrl: "https://www.nvidia.com/en-us/ai/", docsUrl: "https://docs.api.nvidia.com/nim/", simpleIconSlug: "nvidia", integrated: false },
  { slug: "openrouter", name: "OpenRouter", websiteUrl: "https://openrouter.ai/", docsUrl: "https://openrouter.ai/docs", simpleIconSlug: "openrouter", integrated: true },
  { slug: "groq", name: "Groq", websiteUrl: "https://groq.com/", docsUrl: "https://console.groq.com/docs", simpleIconSlug: "groq", integrated: true },
  { slug: "together", name: "Together AI", websiteUrl: "https://www.together.ai/", docsUrl: "https://docs.together.ai/", simpleIconSlug: "together", integrated: false },
  { slug: "fireworks", name: "Fireworks AI", websiteUrl: "https://fireworks.ai/", docsUrl: "https://docs.fireworks.ai/", simpleIconSlug: null, integrated: false },
  { slug: "cerebras", name: "Cerebras", websiteUrl: "https://www.cerebras.ai/", docsUrl: "https://inference-docs.cerebras.ai/", simpleIconSlug: null, integrated: false },
  { slug: "huggingface", name: "Hugging Face", websiteUrl: "https://huggingface.co/", docsUrl: "https://huggingface.co/docs/inference-providers/", simpleIconSlug: "huggingface", integrated: false },
  { slug: "replicate", name: "Replicate", websiteUrl: "https://replicate.com/", docsUrl: "https://replicate.com/docs", simpleIconSlug: "replicate", integrated: false },
  { slug: "bedrock", name: "AWS Bedrock", websiteUrl: "https://aws.amazon.com/bedrock/", docsUrl: "https://docs.aws.amazon.com/bedrock/", simpleIconSlug: "amazonaws", integrated: false },
  { slug: "azure-foundry", name: "Azure AI Foundry", websiteUrl: "https://azure.microsoft.com/products/ai-foundry", docsUrl: "https://learn.microsoft.com/azure/ai-foundry/", simpleIconSlug: "microsoftazure", integrated: false },
  { slug: "vertex", name: "Google Vertex AI", websiteUrl: "https://cloud.google.com/vertex-ai", docsUrl: "https://cloud.google.com/vertex-ai/generative-ai/docs", simpleIconSlug: "googlecloud", integrated: false }
];
