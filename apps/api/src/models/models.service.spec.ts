import { PrismaService } from "../prisma/prisma.service";
import { ModelsService } from "./models.service";

describe("ModelsService", () => {
  const prisma = {
    model: { findMany: jest.fn(), count: jest.fn() },
    $transaction: jest.fn()
  };
  const service = new ModelsService(prisma as unknown as PrismaService);
  const previousCredentials = {
    gemini: process.env.GEMINI_API_KEY,
    groq: process.env.GROQ_API_KEY,
    openrouter: process.env.OPENROUTER_API_KEY
  };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.model.findMany.mockResolvedValue([]);
    prisma.model.count.mockResolvedValue(0);
    prisma.$transaction.mockResolvedValue([[], 0]);
  });

  afterAll(() => {
    if (previousCredentials.gemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousCredentials.gemini;
    if (previousCredentials.groq === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previousCredentials.groq;
    if (previousCredentials.openrouter === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = previousCredentials.openrouter;
  });

  it("excludes every provider when no provider credential is configured", async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;
    delete process.env.OPENROUTER_API_KEY;

    await service.list({ page: 1, limit: 20 });

    const [findManyArgs] = prisma.model.findMany.mock.calls[0];
    expect(findManyArgs.where).toEqual(
      expect.objectContaining({
        isActive: true,
        verifiedAt: { not: null },
        providerModelId: { not: null },
        provider: expect.objectContaining({ OR: [] })
      })
    );
  });

  it("allows only credential-backed providers with verified model status", async () => {
    process.env.GEMINI_API_KEY = "test-provider-key";

    await service.list({ page: 1, limit: 20 });

    const [findManyArgs] = prisma.model.findMany.mock.calls[0];
    expect(findManyArgs.where.provider.OR).toEqual([
      { slug: "gemini", credentialRef: "GEMINI_API_KEY" }
    ]);
  });
});
