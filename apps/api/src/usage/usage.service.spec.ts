import { PrismaService } from "../prisma/prisma.service";
import { UsageService } from "./usage.service";

describe("UsageService", () => {
  const prisma = {
    usageLog: {
      aggregate: jest.fn(),
      groupBy: jest.fn(),
      findMany: jest.fn()
    },
    model: { findMany: jest.fn() }
  };
  const service = new UsageService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.usageLog.aggregate.mockResolvedValue({
      _sum: { requestCount: null, inputTokens: null, outputTokens: null, costIdr: null }
    });
    prisma.usageLog.groupBy.mockResolvedValue([]);
    prisma.usageLog.findMany.mockResolvedValue([]);
    prisma.model.findMany.mockResolvedValue([]);
  });

  it("returns actual zero totals and empty lists when the user has no usage", async () => {
    const result = await service.getUserUsage("user-1");

    expect(result.summary).toEqual({
      requestCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      costIdr: "0"
    });
    expect(result.byModel).toEqual([]);
    expect(result.recent).toEqual([]);
    expect(prisma.usageLog.aggregate.mock.calls[0][0].where.userId).toBe("user-1");
  });

  it("returns model-level usage without exposing API key secrets", async () => {
    prisma.usageLog.aggregate.mockResolvedValue({
      _sum: { requestCount: 1, inputTokens: 12, outputTokens: 8, costIdr: { toString: () => "0.5" } }
    });
    prisma.usageLog.groupBy.mockResolvedValue([{
      modelId: "model-1",
      _sum: { requestCount: 1, inputTokens: 12, outputTokens: 8, costIdr: { toString: () => "0.5" } }
    }]);
    prisma.model.findMany.mockResolvedValue([{
      id: "model-1",
      name: "Configured model",
      modelId: "model-alias",
      provider: { name: "Configured provider" }
    }]);
    prisma.usageLog.findMany.mockResolvedValue([{
      id: "usage-1",
      inputTokens: 12,
      outputTokens: 8,
      costIdr: { toString: () => "0.5" },
      requestCount: 1,
      latencyMs: 120,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      model: {
        name: "Configured model",
        modelId: "model-alias",
        provider: { name: "Configured provider" }
      },
      apiKey: { name: "Production key", prefix: "nx_live_abcd" }
    }]);

    const result = await service.getUserUsage("user-1");

    expect(result.summary).toMatchObject({ requestCount: 1, inputTokens: 12, outputTokens: 8, costIdr: "0.5" });
    expect(result.byModel).toEqual([expect.objectContaining({
      modelId: "model-1",
      modelName: "Configured model",
      providerName: "Configured provider"
    })]);
    expect(result.recent[0]).toMatchObject({
      apiKeyName: "Production key",
      apiKeyPrefix: "nx_live_abcd"
    });
    expect(result.recent[0]).not.toHaveProperty("keyHash");
  });
});
