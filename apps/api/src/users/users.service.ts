import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateUserStatusDto } from "./users.dto";

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        roles: { select: { role: { select: { name: true } } } }
      }
    });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  async updateProfile(userId: string, username: string) {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { username: username.trim().toLowerCase() },
        select: { id: true, username: true, email: true, status: true }
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException("Username is already in use");
      }
      throw error;
    }
  }

  async list(query: { page: number; limit: number; q?: string; status?: UserStatus }) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.q
        ? {
            OR: [
              { username: { contains: query.q, mode: "insensitive" } },
              { email: { contains: query.q, mode: "insensitive" } }
            ]
          }
        : {})
    };
    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          username: true,
          email: true,
          status: true,
          emailVerifiedAt: true,
          createdAt: true,
          roles: { select: { role: { select: { name: true } } } },
          wallet: { select: { balance: true } },
          _count: { select: { apiKeys: { where: { revokedAt: null } } } }
        }
      }),
      this.prisma.user.count({ where })
    ]);
    const usage = users.length
      ? await this.prisma.usageLog.groupBy({
          by: ["userId"],
          where: { userId: { in: users.map(({ id }) => id) } },
          _sum: { requestCount: true, inputTokens: true, outputTokens: true, costIdr: true }
        })
      : [];
    const usageByUser = new Map(usage.map((item) => [item.userId, item._sum]));

    return {
      data: users.map((user) => {
        const totals = usageByUser.get(user.id);
        return {
          ...user,
          walletBalanceIdr: user.wallet?.balance.toString() ?? "0",
          activeApiKeyCount: user._count.apiKeys,
          recordedRequests: totals?.requestCount ?? 0,
          inputTokens: totals?.inputTokens ?? 0,
          outputTokens: totals?.outputTokens ?? 0,
          providerCostIdr: totals?.costIdr?.toString() ?? "0",
          wallet: undefined,
          _count: undefined
        };
      }),
      page: query.page,
      limit: query.limit,
      total
    };
  }

  async updateStatus(actorId: string, userId: string, status: "ACTIVE" | "SUSPENDED") {
    if (actorId === userId && status !== "ACTIVE") {
      throw new ConflictException("You cannot suspend your own account");
    }

    return this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          status: true,
          emailVerifiedAt: true,
          roles: { select: { role: { select: { name: true } } } }
        }
      });
      if (!user) throw new NotFoundException("User not found");
      if (status === "ACTIVE" && !user.emailVerifiedAt) {
        throw new ConflictException("The user's email must be verified before activation");
      }
      if (
        status === "SUSPENDED" &&
        user.roles.some(({ role }) => role.name === "SUPER_ADMIN")
      ) {
        const actor = await transaction.user.findUnique({
          where: { id: actorId },
          select: { roles: { select: { role: { select: { name: true } } } } }
        });
        if (!actor?.roles.some(({ role }) => role.name === "SUPER_ADMIN")) {
          throw new ForbiddenException("Only a super admin can suspend another super admin");
        }
        const superAdminRole = await transaction.role.findUnique({
          where: { name: "SUPER_ADMIN" },
          select: { id: true }
        });
        const activeSuperAdmins = superAdminRole
          ? await transaction.userRole.count({
              where: {
                roleId: superAdminRole.id,
                user: { status: "ACTIVE", deletedAt: null }
              }
            })
          : 0;
        if (activeSuperAdmins <= 1) {
          throw new ConflictException("The last active super admin cannot be suspended");
        }
      }

      const updated = await transaction.user.update({
        where: { id: userId },
        data: { status: status as UserStatus },
        select: { id: true, username: true, email: true, status: true }
      });
      if (status === "SUSPENDED") {
        await transaction.userSession.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() }
        });
      }
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "user.status.updated",
          entity: "user",
          entityId: userId,
          metadata: { from: user.status, to: status }
        }
      });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
