import { ExecutionContext, HttpException, UnauthorizedException } from "@nestjs/common";
import { createHash } from "node:crypto";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { ApiKeyAuthGuard } from "./api-key-auth.guard";

const secret = `nx_live_${"a".repeat(43)}`;

function createContext(authorization?: string) {
  const request = {
    header: jest.fn().mockReturnValue(authorization)
  } as unknown as Request;
  const context = {
    switchToHttp: () => ({ getRequest: () => request })
  } as unknown as ExecutionContext;
  return { context, request };
}

describe("ApiKeyAuthGuard", () => {
  const prisma = {
    apiKey: { findFirst: jest.fn() },
    usageLog: { aggregate: jest.fn() }
  };
  const guard = new ApiKeyAuthGuard(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.apiKey.findFirst.mockResolvedValue({
      id: "key-id",
      keyHash: createHash("sha256").update(secret).digest("hex"),
      userId: "user-id",
      expiresAt: null,
      dailyRequestLimit: null,
      user: { status: "ACTIVE", deletedAt: null }
    });
    prisma.usageLog.aggregate.mockResolvedValue({ _sum: { requestCount: 0 } });
  });

  it("authenticates a valid Nexora key without storing or returning its secret", async () => {
    const { context, request } = createContext(`Bearer ${secret}`);

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(request.apiKey).toEqual({ id: "key-id", userId: "user-id" });
    expect(prisma.apiKey.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { prefix: secret.slice(0, 15), revokedAt: null } })
    );
  });

  it("rejects malformed or unknown keys", async () => {
    const { context } = createContext("Bearer not-a-nexora-key");

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.apiKey.findFirst).not.toHaveBeenCalled();
  });

  it("enforces a daily request limit using recorded successful requests", async () => {
    prisma.apiKey.findFirst.mockResolvedValue({
      id: "key-id",
      keyHash: createHash("sha256").update(secret).digest("hex"),
      userId: "user-id",
      expiresAt: null,
      dailyRequestLimit: 2,
      user: { status: "ACTIVE", deletedAt: null }
    });
    prisma.usageLog.aggregate.mockResolvedValue({ _sum: { requestCount: 2 } });
    const { context } = createContext(`Bearer ${secret}`);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(HttpException);
  });
});
