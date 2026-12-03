import { LiteLlmClient, LiteLlmGatewayError } from "./litellm.client";

function jsonResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(payload)
  } as Response;
}

describe("LiteLlmClient", () => {
  const client = new LiteLlmClient();
  const originalEnvironment = {
    baseUrl: process.env.LITELLM_BASE_URL,
    masterKey: process.env.LITELLM_MASTER_KEY,
    timeout: process.env.AI_PROVIDER_TIMEOUT_MS
  };
  const fetchMock = jest.spyOn(global, "fetch");

  beforeEach(() => {
    process.env.LITELLM_BASE_URL = "http://localhost:4001";
    process.env.LITELLM_MASTER_KEY = "test-master-key";
    process.env.AI_PROVIDER_TIMEOUT_MS = "1000";
    fetchMock.mockReset();
  });

  afterAll(() => {
    if (originalEnvironment.baseUrl === undefined) delete process.env.LITELLM_BASE_URL;
    else process.env.LITELLM_BASE_URL = originalEnvironment.baseUrl;
    if (originalEnvironment.masterKey === undefined) delete process.env.LITELLM_MASTER_KEY;
    else process.env.LITELLM_MASTER_KEY = originalEnvironment.masterKey;
    if (originalEnvironment.timeout === undefined) delete process.env.AI_PROVIDER_TIMEOUT_MS;
    else process.env.AI_PROVIDER_TIMEOUT_MS = originalEnvironment.timeout;
    fetchMock.mockRestore();
  });

  it("registers model credential references instead of provider key values", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: [] }))
      .mockResolvedValueOnce(jsonResponse({ model_id: "gateway-id" }));

    await expect(
      client.ensureModel("gemini-flash", "gemini/gemini-flash", "GEMINI_API_KEY")
    ).resolves.toBe("gateway-id");

    const request = fetchMock.mock.calls[1][1];
    const body = JSON.parse(String(request?.body)) as {
      litellm_params: { api_key: string; model: string };
    };
    expect(body.litellm_params).toEqual({
      model: "gemini/gemini-flash",
      api_key: "os.environ/GEMINI_API_KEY"
    });
    expect(request?.headers).toEqual(
      expect.objectContaining({ Authorization: "Bearer test-master-key" })
    );
  });

  it("converts upstream network timeouts to a sanitized gateway error", async () => {
    fetchMock.mockRejectedValue(Object.assign(new Error("timeout"), { name: "TimeoutError" }));

    await expect(
      client.complete("gemini-flash", [{ role: "user", content: "hello" }])
    ).rejects.toMatchObject<Partial<LiteLlmGatewayError>>({ status: null, timedOut: true });
  });

  it("classifies provider credential errors without retaining the upstream message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { message: "API key not valid. Please pass a valid API key." } }, 400)
    );

    await expect(
      client.complete("gemini-flash", [{ role: "user", content: "hello" }])
    ).rejects.toMatchObject<Partial<LiteLlmGatewayError>>({
      status: 400,
      credentialRejected: true
    });
  });
});
