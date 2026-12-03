import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AdminService } from "./admin.service";

describe("AdminService wallet adjustments", () => {
  const transaction = {
    wallet: {
      findUnique: jest.fn(),
      updateMany: jest.fn()
    },
    walletTransaction: {
      create: jest.fn()
    },
    auditLog: {
      create: jest.fn()
    }
  };
  const prisma = {
    $transaction: jest.fn()
  };
  const service = new AdminService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    transaction.wallet.findUnique.mockResolvedValue({
      id: "wallet-id",
      balance: new Prisma.Decimal(100)
    });
    transaction.wallet.findUnique.mockResolvedValue({
      id: "wallet-id",
      balance: new Prisma.Decimal(100)
    });
    transaction.wallet.updateMany.mockResolvedValue({ count: 1 });
    transaction.walletTransaction.create.mockImplementation(({ data }) => ({
      id: "ledger-id",
      amount: data.amount,
      createdAt: new Date("2026-01-01T00:00:00.000Z")
    }));
    transaction.auditLog.create.mockResolvedValue({});
    prisma.$transaction.mockImplementation((operation) => operation(transaction));
  });

  it("writes balance changes to the wallet and ledger in one transaction", async () => {
    transaction.wallet.findUnique
      .mockResolvedValueOnce({ id: "wallet-id", balance: new Prisma.Decimal(100) })
      .mockResolvedValueOnce({ balance: new Prisma.Decimal(75) });
    const result = await service.adjustWallet("admin-id", "user-id", {
      amountIdr: -25,
      reason: "Correct duplicate customer credit"
    });

    expect(transaction.wallet.updateMany).toHaveBeenCalledWith({
      where: { id: "wallet-id", balance: { gte: new Prisma.Decimal(25) } },
      data: { balance: { increment: new Prisma.Decimal(-25) } }
    });
    expect(transaction.walletTransaction.create).toHaveBeenCalledWith({
      data: {
        walletId: "wallet-id",
        amount: new Prisma.Decimal(-25),
        type: "ADMIN_ADJUSTMENT",
        description: "Correct duplicate customer credit"
      },
      select: { id: true, amount: true, createdAt: true }
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "admin-id",
          action: "wallet.adjusted",
          entityId: "wallet-id"
        })
      })
    );
    expect(result.balanceIdr).toBe("75");
  });

  it("rejects an adjustment that would make a wallet negative", async () => {
    transaction.wallet.findUnique.mockResolvedValue({
      id: "wallet-id",
      balance: new Prisma.Decimal(10)
    });
    transaction.wallet.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.adjustWallet("admin-id", "user-id", {
        amountIdr: -11,
        reason: "Remove invalid duplicate credit"
      })
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(transaction.wallet.updateMany).toHaveBeenCalledWith({
      where: { id: "wallet-id", balance: { gte: new Prisma.Decimal(11) } },
      data: { balance: { increment: new Prisma.Decimal(-11) } }
    });
    expect(transaction.walletTransaction.create).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });
});

describe("AdminService bulk pricing", () => {
  const transaction = {
    model: { findMany: jest.fn() },
    modelPrice: { create: jest.fn() },
    auditLog: { create: jest.fn() }
  };
  const prisma = { $transaction: jest.fn() };
  const service = new AdminService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    transaction.model.findMany.mockResolvedValue([{
      id: "model-record-id",
      modelId: "gemini-flash",
      prices: [{
        providerInputPerMillion: new Prisma.Decimal(100),
        providerOutputPerMillion: new Prisma.Decimal(200)
      }]
    }]);
    transaction.modelPrice.create.mockResolvedValue({
      id: "new-price-id",
      inputPerMillion: new Prisma.Decimal(120),
      outputPerMillion: new Prisma.Decimal(240)
    });
    transaction.auditLog.create.mockResolvedValue({});
    prisma.$transaction.mockImplementation((operation) => operation(transaction));
  });

  it("uses provider costs, records price history, and audits each bulk change", async () => {
    const result = await service.bulkUpdatePricing("admin-id", {
      modelIds: ["gemini-flash"],
      markupPercent: 20,
      minimumMarginPercent: 10
    });

    expect(transaction.modelPrice.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        modelId: "model-record-id",
        providerInputPerMillion: new Prisma.Decimal(100),
        providerOutputPerMillion: new Prisma.Decimal(200),
        inputPerMillion: new Prisma.Decimal(120),
        outputPerMillion: new Prisma.Decimal(240),
        createdById: "admin-id"
      })
    }));
    expect(transaction.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        actorId: "admin-id",
        action: "provider.model.pricing.bulk_updated"
      })
    }));
    expect(result.updated).toEqual([{
      modelId: "gemini-flash",
      inputPerMillion: "120",
      outputPerMillion: "240"
    }]);
  });

  it("does not create prices if any selected model has no provider cost", async () => {
    transaction.model.findMany.mockResolvedValue([{
      id: "model-record-id",
      modelId: "gemini-flash",
      prices: []
    }]);

    await expect(service.bulkUpdatePricing("admin-id", {
      modelIds: ["gemini-flash"],
      markupPercent: 20
    })).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction.modelPrice.create).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });
});

describe("AdminService API key metadata", () => {
  const prisma = {
    apiKey: {
      findMany: jest.fn(),
      count: jest.fn()
    },
    $transaction: jest.fn()
  };
  const service = new AdminService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.apiKey.findMany.mockResolvedValue([{
      id: "key-id",
      name: "Production",
      prefix: "nx_live_abcd",
      createdAt: new Date("2026-03-01T00:00:00.000Z"),
      updatedAt: new Date("2026-03-01T00:00:00.000Z"),
      expiresAt: null,
      revokedAt: null,
      dailyRequestLimit: 1000,
      monthlyBudgetIdr: new Prisma.Decimal(50000),
      user: { id: "user-id", username: "customer", email: "customer@example.com", status: "ACTIVE" },
      _count: { usageLogs: 3 },
      usageLogs: [{ createdAt: new Date("2026-03-02T00:00:00.000Z") }]
    }]);
    prisma.apiKey.count.mockResolvedValue(1);
    prisma.$transaction.mockImplementation((queries) => Promise.all(queries));
  });

  it("returns paginated key metadata without selecting hashes or secrets", async () => {
    const result = await service.listApiKeys({ range: "30d", page: 1, limit: 25, q: "customer" });

    expect(result.data[0]).toMatchObject({
      id: "key-id",
      prefix: "nx_live_abcd",
      monthlyBudgetIdr: "50000",
      usageRecordCount: 3,
      user: { username: "customer" }
    });
    expect(result.data[0]).not.toHaveProperty("keyHash");
    const selection = prisma.apiKey.findMany.mock.calls[0][0];
    expect(selection.where.OR).toHaveLength(3);
    expect(selection.select).not.toHaveProperty("keyHash");
    expect(result.total).toBe(1);
  });
});
