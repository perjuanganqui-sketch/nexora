import {
  BadGatewayException,
  ServiceUnavailableException
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { LiteLlmClient, LiteLlmGatewayError } from "./litellm.client";
import { ProvidersService } from "./providers.service";

describe("ProvidersService", () => {
  const provider = {
    id: "provider-id",
    slug: "gemini",
    credentialRef: "GEMINI_API_KEY",
    commercialTermsReviewedAt: new Date()
  };
  const model = {
    id: "model-id",
    modelId: "gemini-flash",
    providerModelId: "gemini/gemini-flash",
    prices: [{ id: "price-id" }]
  };
  const prisma = {
    provider: { findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn(), upsert: jest.fn() },
    model: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn()
    },
    modelPrice: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn()
  };
  const litellm = { ensureModel: jest.fn(), complete: jest.fn() };
  const service = new ProvidersService(
    prisma as unknown as PrismaService,
    litellm as unknown as LiteLlmClient
  );
  const previousCredential = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.provider.findUnique.mockResolvedValue(provider);
    prisma.provider.upsert.mockResolvedValue(provider);
    prisma.provider.update.mockResolvedValue({});
    prisma.model.findUnique.mockResolvedValue(null);
    prisma.model.findFirst.mockResolvedValue(model);
    prisma.model.update.mockResolvedValue({});
    prisma.model.updateMany.mockResolvedValue({});
    prisma.model.count.mockResolvedValue(0);
    prisma.auditLog.create.mockResolvedValue({});
    prisma.$transaction.mockImplementation((operation: unknown) =>
      typeof operation === "function" ? operation(prisma) : Promise.all(operation as Promise<unknown>[])
    );
    litellm.ensureModel.mockResolvedValue("gateway-model-id");
    litellm.complete.mockResolvedValue({ choices: [{ message: { content: "OK" } }] });
  });

  afterAll(() => {
    if (previousCredential === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousCredential;
  });

  it("calculates public IDR prices from provider costs and markup", async () => {
    const createdModel = { ...model, isActive: false, verifiedAt: null };
    prisma.model.create.mockResolvedValue(createdModel);
    const input = {
      commercialTermsReviewed: true,
      modelId: "gemini-flash",
      providerModelId: "gemini/gemini-flash",
      name: "Gemini Flash",
      providerInputCostPerMillion: 100,
      providerOutputCostPerMillion: 200,
      markupPercent: 25
    };

    await service.createModel("gemini", input, "admin-id");

    const createData = prisma.model.create.mock.calls[0][0].data;
    expect(createData.prices.create.currency).toBe("IDR");
    expect(createData.prices.create.providerInputPerMillion.toString()).toBe("100");
    expect(createData.prices.create.inputPerMillion.toString()).toBe("125");
    expect(createData.prices.create.outputPerMillion.toString()).toBe("250");
  });

  it("does not test or activate a model when the provider key is missing", async () => {
    delete process.env.GEMINI_API_KEY;

    await expect(service.verifyModel("gemini", "gemini-flash", "admin-id")).rejects.toBeInstanceOf(
      ServiceUnavailableException
    );
    expect(litellm.ensureModel).not.toHaveBeenCalled();
  });

  it("deactivates provider models after invalid credentials", async () => {
    process.env.GEMINI_API_KEY = "test-provider-key";
    litellm.complete.mockRejectedValue(new LiteLlmGatewayError(401));
    prisma.$transaction.mockResolvedValue([]);

    await expect(service.verifyModel("gemini", "gemini-flash", "admin-id")).rejects.toBeInstanceOf(
      BadGatewayException
    );
    expect(prisma.model.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { providerId: provider.id },
        data: { isActive: false, verifiedAt: null }
      })
    );
    expect(prisma.provider.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { isActive: false, lastVerifiedAt: null }
      })
    );
  });

  it("activates a model only after LiteLLM returns a successful test completion", async () => {
    process.env.GEMINI_API_KEY = "test-provider-key";
    prisma.$transaction.mockResolvedValue([]);

    const result = await service.verifyModel("gemini", "gemini-flash", "admin-id");

    expect(result.isAvailable).toBe(true);
    expect(litellm.ensureModel).toHaveBeenCalledWith(
      "gemini-flash",
      "gemini/gemini-flash",
      "GEMINI_API_KEY"
    );
    expect(prisma.model.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ isActive: true, gatewayModelId: "gateway-model-id" })
      })
    );
  });
});
