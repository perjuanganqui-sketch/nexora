import {
  BadGatewayException,
  GatewayTimeoutException
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { LiteLlmClient, LiteLlmGatewayError } from "../providers/litellm.client";
import { CompletionsService } from "./completions.service";

describe("CompletionsService", () => {
  const model = {
    id: "model-id",
    modelId: "gemini-flash",
    providerModelId: "gemini/gemini-flash",
    isActive: true,
    verifiedAt: new Date(),
    provider: {
      id: "provider-id",
      slug: "gemini",
      credentialRef: "GEMINI_API_KEY"
    },
    prices: [
      {
        providerInputPerMillion: new Prisma.Decimal("2"),
        providerOutputPerMillion: new Prisma.Decimal("4")
      }
    ]
  };
  const prisma = {
    model: {
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn()
    },
    provider: { update: jest.fn() },
    usageLog: { create: jest.fn() },
    $transaction: jest.fn()
  };
  const litellm = { complete: jest.fn() };
  const service = new CompletionsService(
    prisma as unknown as PrismaService,
    litellm as unknown as LiteLlmClient
  );
  const previousCredential = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GEMINI_API_KEY = "test-provider-key";
    prisma.model.findFirst.mockResolvedValue(model);
    prisma.usageLog.create.mockResolvedValue({});
    litellm.complete.mockResolvedValue({
      id: "completion-id",
      choices: [{ message: { role: "assistant", content: "Hello" } }],
      usage: { prompt_tokens: 100, completion_tokens: 200 }
    });
  });

  afterAll(() => {
    if (previousCredential === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousCredential;
  });

  it("proxies a valid completion and records token usage without wallet changes", async () => {
    const result = await service.complete("user-id", "key-id", {
      model: "gemini-flash",
      messages: [{ role: "user", content: "hello" }]
    });

    expect(result.response).toHaveProperty("id", "completion-id");
    expect(result.usageRecorded).toBe(true);
    expect(prisma.usageLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-id",
        apiKeyId: "key-id",
        modelId: "model-id",
        inputTokens: 100,
        outputTokens: 200
      })
    });
    expect(prisma.usageLog.create.mock.calls[0][0].data.costIdr.toString()).toBe("0.001");
  });

  it("maps provider timeouts to 504 without leaking provider details", async () => {
    litellm.complete.mockRejectedValue(new LiteLlmGatewayError(null, true));

    await expect(
      service.complete("user-id", "key-id", {
        model: "gemini-flash",
        messages: [{ role: "user", content: "hello" }]
      })
    ).rejects.toBeInstanceOf(GatewayTimeoutException);
    expect(prisma.usageLog.create).not.toHaveBeenCalled();
  });

  it("deactivates all models when provider credentials are rejected", async () => {
    litellm.complete.mockRejectedValue(new LiteLlmGatewayError(401));
    prisma.$transaction.mockResolvedValue([]);

    await expect(
      service.complete("user-id", "key-id", {
        model: "gemini-flash",
        messages: [{ role: "user", content: "hello" }]
      })
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(prisma.$transaction).toHaveBeenCalled();
    expect(prisma.usageLog.create).not.toHaveBeenCalled();
  });
});
