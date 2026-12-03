import { Injectable } from "@nestjs/common";

export interface LiteLlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LiteLlmModelInfo {
  model_name?: string;
  litellm_params?: { model?: string; api_key?: string };
  model_info?: { id?: string; nexora_credential_ref?: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export class LiteLlmGatewayError extends Error {
  constructor(
    readonly status: number | null,
    readonly timedOut = false,
    readonly credentialRejected = status === 401 || status === 403
  ) {
    super(timedOut ? "LiteLLM request timed out" : "LiteLLM request failed");
    this.name = "LiteLlmGatewayError";
  }
}

@Injectable()
export class LiteLlmClient {
  private get baseUrl(): string {
    return (process.env.LITELLM_BASE_URL ?? "http://localhost:4001").replace(/\/+$/, "");
  }

  private get timeoutMs(): number {
    const configured = Number(process.env.AI_PROVIDER_TIMEOUT_MS ?? 45_000);
    return Number.isInteger(configured) && configured >= 1_000 && configured <= 120_000
      ? configured
      : 45_000;
  }

  private async request<T>(path: string, method: "GET" | "POST", body?: unknown): Promise<T> {
    const masterKey = process.env.LITELLM_MASTER_KEY;
    if (!masterKey?.trim()) {
      throw new LiteLlmGatewayError(null);
    }

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${masterKey}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" })
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeoutMs)
      });
      const text = await response.text();
      let payload: unknown;
      try {
        payload = text ? JSON.parse(text) : undefined;
      } catch {
        payload = undefined;
      }
      if (!response.ok) {
        const upstreamError =
          isRecord(payload) && isRecord(payload.error) ? payload.error : payload;
        const message =
          isRecord(upstreamError) && typeof upstreamError.message === "string"
            ? upstreamError.message.toLowerCase()
            : "";
        const credentialRejected =
          response.status === 401 ||
          response.status === 403 ||
          /invalid api.?key|api.?key.{0,30}(?:invalid|not valid)|api_key_invalid|invalid credentials|authentication failed|unauthorized/.test(
            message
          );
        throw new LiteLlmGatewayError(response.status, false, credentialRejected);
      }
      return payload as T;
    } catch (error) {
      if (error instanceof LiteLlmGatewayError) throw error;
      const timedOut =
        error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      throw new LiteLlmGatewayError(null, timedOut);
    }
  }

  async listModels(): Promise<LiteLlmModelInfo[]> {
    const payload = await this.request<unknown>("/model/info", "GET");
    if (Array.isArray(payload)) return payload as LiteLlmModelInfo[];
    if (isRecord(payload) && Array.isArray(payload.data)) {
      return payload.data as LiteLlmModelInfo[];
    }
    throw new LiteLlmGatewayError(502);
  }

  async ensureModel(
    modelName: string,
    providerModel: string,
    credentialRef: string
  ): Promise<string | null> {
    const existing = (await this.listModels()).find((model) => model.model_name === modelName);
    if (existing) {
      if (
        existing.litellm_params?.model !== providerModel ||
        existing.model_info?.nexora_credential_ref !== credentialRef
      ) {
        throw new LiteLlmGatewayError(409);
      }
      return existing.model_info?.id ?? null;
    }

    const created = await this.request<unknown>("/model/new", "POST", {
      model_name: modelName,
      litellm_params: {
        model: providerModel,
        api_key: `os.environ/${credentialRef}`
      },
      model_info: {
        mode: "chat",
        supported_endpoints: ["/v1/chat/completions"],
        enforce_supported_endpoints: true,
        nexora_credential_ref: credentialRef
      }
    });

    if (!isRecord(created)) throw new LiteLlmGatewayError(502);
    const modelInfo = isRecord(created.model_info) ? created.model_info : undefined;
    const id = created.model_id ?? modelInfo?.id ?? created.id;
    if (typeof id === "string") return id;
    const registered = (await this.listModels()).find((model) => model.model_name === modelName);
    return registered?.model_info?.id ?? null;
  }

  async complete(
    model: string,
    messages: LiteLlmMessage[],
    options: { max_tokens?: number; temperature?: number } = {}
  ): Promise<Record<string, unknown>> {
    const response = await this.request<unknown>("/v1/chat/completions", "POST", {
      model,
      messages,
      ...options
    });
    if (!isRecord(response)) throw new LiteLlmGatewayError(502);
    return response;
  }
}
