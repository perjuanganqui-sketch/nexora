import {
  CanActivate,
  ExecutionContext,
  Injectable,
  HttpException,
  HttpStatus,
  UnauthorizedException
} from "@nestjs/common";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";

function hashSecret(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

@Injectable()
export class ApiKeyAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.header("authorization");
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);
    const secret = match?.[1];
    if (!secret || secret.length !== 51 || !secret.startsWith("nx_live_")) {
      throw new UnauthorizedException("A valid Nexora API key is required");
    }

    const key = await this.prisma.apiKey.findFirst({
      where: { prefix: secret.slice(0, 15), revokedAt: null },
      select: {
        id: true,
        keyHash: true,
        userId: true,
        expiresAt: true,
        dailyRequestLimit: true,
        user: { select: { status: true, deletedAt: true } }
      }
    });

    const suppliedHash = hashSecret(secret);
    const storedHash = key ? Buffer.from(key.keyHash, "hex") : Buffer.alloc(0);
    const hashMatches =
      storedHash.length === suppliedHash.length && timingSafeEqual(storedHash, suppliedHash);
    const now = new Date();
    if (
      !key ||
      !hashMatches ||
      (key.expiresAt !== null && key.expiresAt <= now) ||
      key.user.status !== "ACTIVE" ||
      key.user.deletedAt !== null
    ) {
      throw new UnauthorizedException("A valid Nexora API key is required");
    }

    if (key.dailyRequestLimit !== null) {
      const startOfDay = new Date();
      startOfDay.setUTCHours(0, 0, 0, 0);
      const usage = await this.prisma.usageLog.aggregate({
        where: { apiKeyId: key.id, createdAt: { gte: startOfDay } },
        _sum: { requestCount: true }
      });
      if ((usage._sum.requestCount ?? 0) >= key.dailyRequestLimit) {
        throw new HttpException("Daily API key request limit reached", HttpStatus.TOO_MANY_REQUESTS);
      }
    }

    request.apiKey = { id: key.id, userId: key.userId };
    return true;
  }
}
