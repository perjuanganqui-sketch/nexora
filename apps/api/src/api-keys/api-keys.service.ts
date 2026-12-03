import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { CreateApiKeyDto, UpdateApiKeyDto } from "./api-keys.dto";

function createSecret(): string {
  return `nx_live_${randomBytes(32).toString("base64url")}`;
}

function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

function publicKey(key: {
  id: string;
  name: string;
  prefix: string;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
  dailyRequestLimit: number | null;
  monthlyBudgetIdr: Prisma.Decimal | null;
}) {
  return {
    ...key,
    monthlyBudgetIdr: key.monthlyBudgetIdr?.toString() ?? null
  };
}

@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateApiKeyDto) {
    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    if (expiresAt && expiresAt <= new Date()) {
      throw new BadRequestException("Expiration must be in the future");
    }
    const secret = createSecret();
    const created = await this.prisma.$transaction(async (transaction) => {
      const key = await transaction.apiKey.create({
        data: {
          userId,
          name: dto.name.trim(),
          keyHash: hashSecret(secret),
          prefix: secret.slice(0, 15),
          expiresAt,
          dailyRequestLimit: dto.dailyRequestLimit,
          monthlyBudgetIdr:
            dto.monthlyBudgetIdr === undefined
              ? undefined
              : new Prisma.Decimal(dto.monthlyBudgetIdr)
        },
        select: {
          id: true,
          name: true,
          prefix: true,
          createdAt: true,
          updatedAt: true,
          expiresAt: true,
          revokedAt: true,
          dailyRequestLimit: true,
          monthlyBudgetIdr: true
        }
      });
      await transaction.auditLog.create({
        data: {
          actorId: userId,
          action: "api_key.created",
          entity: "api_key",
          entityId: key.id
        }
      });
      return key;
    });
    return { key: publicKey(created), secret };
  }

  async list(userId: string) {
    const keys = await this.prisma.apiKey.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        prefix: true,
        createdAt: true,
        updatedAt: true,
        expiresAt: true,
        revokedAt: true,
        dailyRequestLimit: true,
        monthlyBudgetIdr: true
      }
    });
    return keys.map(publicKey);
  }

  async update(userId: string, keyId: string, dto: UpdateApiKeyDto) {
    if (
      dto.name === undefined &&
      dto.dailyRequestLimit === undefined &&
      dto.monthlyBudgetIdr === undefined
    ) {
      throw new BadRequestException("At least one field must be provided");
    }
    const exists = await this.prisma.apiKey.findFirst({
      where: { id: keyId, userId, revokedAt: null },
      select: { id: true }
    });
    if (!exists) throw new NotFoundException("API key not found");

    const key = await this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.apiKey.update({
        where: { id: keyId },
        data: {
          name: dto.name?.trim(),
          dailyRequestLimit: dto.dailyRequestLimit,
          monthlyBudgetIdr:
            dto.monthlyBudgetIdr === undefined
              ? undefined
              : dto.monthlyBudgetIdr === null
                ? null
                : new Prisma.Decimal(dto.monthlyBudgetIdr)
        },
        select: {
          id: true,
          name: true,
          prefix: true,
          createdAt: true,
          updatedAt: true,
          expiresAt: true,
          revokedAt: true,
          dailyRequestLimit: true,
          monthlyBudgetIdr: true
        }
      });
      await transaction.auditLog.create({
        data: {
          actorId: userId,
          action: "api_key.updated",
          entity: "api_key",
          entityId: keyId
        }
      });
      return updated;
    });
    return publicKey(key);
  }

  async revoke(userId: string, keyId: string) {
    const result = await this.prisma.$transaction(async (transaction) => {
      const revoked = await transaction.apiKey.updateMany({
        where: { id: keyId, userId, revokedAt: null },
        data: { revokedAt: new Date() }
      });
      if (revoked.count !== 1) throw new NotFoundException("API key not found");
      await transaction.auditLog.create({
        data: {
          actorId: userId,
          action: "api_key.revoked",
          entity: "api_key",
          entityId: keyId
        }
      });
      return { message: "API key revoked" };
    });
    return result;
  }

  async rotate(userId: string, keyId: string) {
    const secret = createSecret();
    const created = await this.prisma.$transaction(async (transaction) => {
      const oldKey = await transaction.apiKey.findFirst({
        where: { id: keyId, userId, revokedAt: null }
      });
      if (!oldKey) throw new NotFoundException("API key not found");

      await transaction.apiKey.update({
        where: { id: oldKey.id },
        data: { revokedAt: new Date() }
      });
      const replacement = await transaction.apiKey.create({
        data: {
          userId,
          name: oldKey.name,
          keyHash: hashSecret(secret),
          prefix: secret.slice(0, 15),
          expiresAt: oldKey.expiresAt,
          dailyRequestLimit: oldKey.dailyRequestLimit,
          monthlyBudgetIdr: oldKey.monthlyBudgetIdr
        },
        select: {
          id: true,
          name: true,
          prefix: true,
          createdAt: true,
          updatedAt: true,
          expiresAt: true,
          revokedAt: true,
          dailyRequestLimit: true,
          monthlyBudgetIdr: true
        }
      });
      await transaction.auditLog.create({
        data: {
          actorId: userId,
          action: "api_key.rotated",
          entity: "api_key",
          entityId: replacement.id,
          metadata: { replacedKeyId: oldKey.id }
        }
      });
      return replacement;
    });
    return { key: publicKey(created), secret };
  }
}
