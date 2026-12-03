import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash } from "node:crypto";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = request.cookies?.nexora_session;
    if (typeof token !== "string" || token.length === 0) {
      throw new UnauthorizedException("Authentication required");
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await this.prisma.userSession.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: {
                  include: {
                    permissions: { include: { permission: true } }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== "ACTIVE" ||
      session.user.deletedAt
    ) {
      throw new UnauthorizedException("Authentication required");
    }

    request.user = {
      id: session.user.id,
      username: session.user.username,
      email: session.user.email,
      roleNames: session.user.roles.map(({ role }) => role.name),
      permissions: session.user.roles.flatMap(({ role }) =>
        role.permissions.map(({ permission }) => permission.name)
      )
    };

    return true;
  }
}
