import { Test } from "@nestjs/testing";
import { createHash } from "node:crypto";
import { ApiKeysService } from "./api-keys.service";
import { PrismaService } from "../prisma/prisma.service";

describe("ApiKeysService", () => {
  it("returns a new secret once and stores only its SHA-256 hash", async () => {
    const createdAt = new Date();
    const tx = {
      apiKey: {
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: "api-key-1",
            name: data.name,
            prefix: data.prefix,
            createdAt,
            updatedAt: createdAt,
            expiresAt: data.expiresAt,
            revokedAt: null,
            dailyRequestLimit: data.dailyRequestLimit ?? null,
            monthlyBudgetIdr: null
          })
        )
      },
      auditLog: { create: jest.fn() }
    };
    const prisma = {
      $transaction: jest.fn((operation: (transaction: typeof tx) => Promise<unknown>) =>
        operation(tx)
      )
    };
    const module = await Test.createTestingModule({
      providers: [
        ApiKeysService,
        { provide: PrismaService, useValue: prisma }
      ]
    }).compile();
    const service = module.get(ApiKeysService);

    const result = await service.create("user-1", {
      name: "Production backend",
      dailyRequestLimit: 500
    });
    const stored = tx.apiKey.create.mock.calls[0][0].data;

    expect(result.secret).toMatch(/^nx_live_/);
    expect(result.key).not.toHaveProperty("secret");
    expect(result.key).not.toHaveProperty("keyHash");
    expect(stored.keyHash).toBe(
      createHash("sha256").update(result.secret).digest("hex")
    );
    expect(stored.keyHash).not.toBe(result.secret);
  });
});
