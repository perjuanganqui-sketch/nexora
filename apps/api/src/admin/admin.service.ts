import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  AdminListQueryDto,
  AdminRange,
  AdminRangeQueryDto,
  AssignAdminRoleDto,
  BulkPricingDto,
  WalletAdjustmentDto
} from "./admin.dto";
import { configuredProviderSlugs, SUPPORTED_PROVIDERS } from "../providers/provider.constants";
import { priceRecordData } from "../providers/pricing";
import { PricingMode } from "@prisma/client";

interface DateRange {
  from: Date;
  to: Date;
}

interface DailyUsageRecord {
  date: Date;
  requests: bigint;
  inputTokens: bigint;
  outputTokens: bigint;
  providerCostIdr: Prisma.Decimal;
}

function getDateRange(query: AdminRangeQueryDto): DateRange {
  const now = new Date();
  if (query.from || query.to) {
    if (!query.from || !query.to) {
      throw new BadRequestException("Both from and to dates are required");
    }

    const from = new Date(`${query.from}T00:00:00.000Z`);
    const to = new Date(`${query.to}T00:00:00.000Z`);
    to.setUTCDate(to.getUTCDate() + 1);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) {
      throw new BadRequestException("The selected date range is invalid");
    }
    if ((to.getTime() - from.getTime()) / 86_400_000 > 366) {
      throw new BadRequestException("Date ranges are limited to 366 days");
    }
    return { from, to: to > now ? now : to };
  }

  const daysByRange: Record<AdminRange, number> = {
    today: 1,
    "7d": 7,
    "30d": 30,
    "90d": 90
  };
  const from = new Date(now);
  from.setUTCHours(0, 0, 0, 0);
  from.setUTCDate(from.getUTCDate() - daysByRange[query.range ?? "30d"] + 1);
  return { from, to: now };
}

function numberValue(value: bigint | number): number {
  return typeof value === "bigint" ? Number(value) : value;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(query: AdminRangeQueryDto) {
    const range = getDateRange(query);
    const where = { createdAt: { gte: range.from, lte: range.to } };
    const configuredProviders = configuredProviderSlugs().map((slug) => ({
      slug,
      credentialRef: SUPPORTED_PROVIDERS[slug].credentialRef
    }));

    const activeProviderCount = configuredProviders.length
      ? this.prisma.provider.count({
          where: { isActive: true, OR: configuredProviders }
        })
      : Promise.resolve(0);
    const activeModelCount = configuredProviders.length
      ? this.prisma.model.count({
          where: {
            isActive: true,
            verifiedAt: { not: null },
            provider: { isActive: true, OR: configuredProviders }
          }
        })
      : Promise.resolve(0);

    const [
      userCount,
      activeUserCount,
      usage,
      activeProviders,
      activeModels,
      walletLiability,
      customerDeposits,
      groupedUsage,
      trend
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null, status: "ACTIVE" } }),
      this.prisma.usageLog.aggregate({
        where,
        _sum: { requestCount: true, inputTokens: true, outputTokens: true, costIdr: true },
        _avg: { latencyMs: true },
        _count: { _all: true }
      }),
      activeProviderCount,
      activeModelCount,
      this.prisma.wallet.aggregate({ _sum: { balance: true } }),
      this.prisma.paymentTransaction.aggregate({
        where: { ...where, status: "PAID" },
        _sum: { amountIdr: true }
      }),
      this.prisma.usageLog.groupBy({
        by: ["modelId"],
        where,
        _sum: { requestCount: true, inputTokens: true, outputTokens: true, costIdr: true },
        orderBy: { _sum: { requestCount: "desc" } }
      }),
      this.prisma.$queryRaw<DailyUsageRecord[]>(Prisma.sql`
        SELECT
          date_trunc('day', "createdAt") AS "date",
          COALESCE(SUM("requestCount"), 0)::bigint AS "requests",
          COALESCE(SUM("inputTokens"), 0)::bigint AS "inputTokens",
          COALESCE(SUM("outputTokens"), 0)::bigint AS "outputTokens",
          COALESCE(SUM("costIdr"), 0)::numeric AS "providerCostIdr"
        FROM "usage_logs"
        WHERE "createdAt" >= ${range.from} AND "createdAt" <= ${range.to}
        GROUP BY 1
        ORDER BY 1 ASC
      `)
    ]);

    const modelIds = groupedUsage.map(({ modelId }) => modelId);
    const models = modelIds.length
      ? await this.prisma.model.findMany({
          where: { id: { in: modelIds } },
          select: {
            id: true,
            name: true,
            modelId: true,
            provider: { select: { name: true, slug: true } }
          }
        })
      : [];
    const modelsById = new Map(models.map((model) => [model.id, model]));

    const byModel = groupedUsage.map((item) => {
      const model = modelsById.get(item.modelId);
      if (!model) throw new Error(`Usage model ${item.modelId} was not found`);
      return {
        modelId: model.modelId,
        name: model.name,
        provider: model.provider.name,
        providerSlug: model.provider.slug,
        requests: item._sum.requestCount ?? 0,
        tokens: (item._sum.inputTokens ?? 0) + (item._sum.outputTokens ?? 0),
        providerCostIdr: item._sum.costIdr?.toString() ?? "0"
      };
    });

    const providerTotals = new Map<string, { name: string; requests: number; tokens: number }>();
    for (const model of byModel) {
      const item = providerTotals.get(model.providerSlug) ?? {
        name: model.provider,
        requests: 0,
        tokens: 0
      };
      item.requests += model.requests;
      item.tokens += model.tokens;
      providerTotals.set(model.providerSlug, item);
    }

    return {
      period: { from: range.from.toISOString(), to: range.to.toISOString() },
      summary: {
        totalUsers: userCount,
        activeUsers: activeUserCount,
        requestCount: usage._sum.requestCount ?? 0,
        inputTokens: usage._sum.inputTokens ?? 0,
        outputTokens: usage._sum.outputTokens ?? 0,
        providerCostIdr: usage._sum.costIdr?.toString() ?? "0",
        averageLatencyMs: usage._avg.latencyMs,
        usageRecordCount: usage._count._all,
        activeProviders,
        activeModels,
        customerWalletLiabilityIdr: walletLiability._sum.balance?.toString() ?? "0",
        paidCustomerDepositsIdr: customerDeposits._sum.amountIdr?.toString() ?? "0",
        platformRevenueIdr: null,
        grossProfitIdr: null,
        billingStatus: "NOT_IMPLEMENTED"
      },
      trends: trend.map((item) => ({
        date: item.date.toISOString(),
        requests: numberValue(item.requests),
        inputTokens: numberValue(item.inputTokens),
        outputTokens: numberValue(item.outputTokens),
        providerCostIdr: item.providerCostIdr.toString()
      })),
      topModels: byModel.slice(0, 8),
      providerUsage: [...providerTotals.entries()].map(([slug, value]) => ({
        slug,
        ...value
      }))
    };
  }

  async listUsage(query: AdminListQueryDto) {
    const range = getDateRange(query);
    const model: Prisma.ModelWhereInput = {};
    if (query.model) model.modelId = query.model;
    if (query.provider) model.provider = { slug: query.provider };

    const where: Prisma.UsageLogWhereInput = {
      createdAt: { gte: range.from, lte: range.to },
      ...(query.userId ? { userId: query.userId } : {}),
      ...(Object.keys(model).length ? { model } : {})
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.usageLog.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          inputTokens: true,
          outputTokens: true,
          costIdr: true,
          requestCount: true,
          latencyMs: true,
          createdAt: true,
          user: { select: { id: true, username: true, email: true } },
          apiKey: { select: { name: true, prefix: true } },
          model: {
            select: {
              name: true,
              modelId: true,
              provider: { select: { name: true, slug: true } }
            }
          }
        }
      }),
      this.prisma.usageLog.count({ where })
    ]);

    return {
      data: data.map((item) => ({ ...item, costIdr: item.costIdr.toString() })),
      page: query.page,
      limit: query.limit,
      total,
      note: "Only successfully recorded completion usage is available; failed requests are not persisted."
    };
  }

  async listApiKeys(query: AdminListQueryDto) {
    const where: Prisma.ApiKeyWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" } },
              { prefix: { contains: query.q, mode: "insensitive" } },
              {
                user: {
                  is: {
                    OR: [
                      { username: { contains: query.q, mode: "insensitive" } },
                      { email: { contains: query.q, mode: "insensitive" } }
                    ]
                  }
                }
              }
            ]
          }
        : {})
    };
    const [keys, total] = await this.prisma.$transaction([
      this.prisma.apiKey.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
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
          monthlyBudgetIdr: true,
          user: { select: { id: true, username: true, email: true, status: true } },
          _count: { select: { usageLogs: true } },
          usageLogs: {
            take: 1,
            orderBy: { createdAt: "desc" },
            select: { createdAt: true }
          }
        }
      }),
      this.prisma.apiKey.count({ where })
    ]);

    return {
      data: keys.map(({ monthlyBudgetIdr, _count, usageLogs, ...key }) => ({
        ...key,
        monthlyBudgetIdr: monthlyBudgetIdr?.toString() ?? null,
        usageRecordCount: _count.usageLogs,
        lastUsedAt: usageLogs[0]?.createdAt ?? null
      })),
      page: query.page,
      limit: query.limit,
      total
    };
  }

  async listTransactions(query: AdminListQueryDto) {
    const range = getDateRange(query);
    const where = { createdAt: { gte: range.from, lte: range.to } };
    const [payments, paymentTotal, walletTransactions, walletTotal] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amountIdr: true,
          provider: true,
          externalId: true,
          status: true,
          paidAt: true,
          createdAt: true,
          user: { select: { id: true, username: true, email: true } }
        }
      }),
      this.prisma.paymentTransaction.count({ where }),
      this.prisma.walletTransaction.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          type: true,
          description: true,
          createdAt: true,
          wallet: { select: { user: { select: { id: true, username: true, email: true } } } }
        }
      }),
      this.prisma.walletTransaction.count({ where })
    ]);

    return {
      payments: {
        data: payments.map((item) => ({ ...item, amountIdr: item.amountIdr.toString() })),
        total: paymentTotal
      },
      walletLedger: {
        data: walletTransactions.map((item) => ({
          ...item,
          amountIdr: item.amount.toString(),
          user: item.wallet.user
        })),
        total: walletTotal
      },
      page: query.page,
      limit: query.limit,
      note: "Paid deposits are customer funds, not platform revenue. Payment status is read-only here."
    };
  }

  async listAuditLogs(query: AdminListQueryDto) {
    const range = getDateRange(query);
    const where = { createdAt: { gte: range.from, lte: range.to } };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          action: true,
          entity: true,
          entityId: true,
          createdAt: true,
          actor: { select: { id: true, username: true, email: true } }
        }
      }),
      this.prisma.auditLog.count({ where })
    ]);
    return { data, page: query.page, limit: query.limit, total };
  }

  async listRoles() {
    return this.prisma.role.findMany({
      where: { name: { in: ["SUPER_ADMIN", "ADMIN", "SUPPORT"] } },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        permissions: { select: { permission: { select: { name: true } } } },
        _count: { select: { users: true } }
      }
    });
  }

  async getPricingHistory(modelId: string) {
    const model = await this.prisma.model.findUnique({
      where: { modelId },
      select: {
        id: true,
        name: true,
        modelId: true,
        provider: { select: { name: true, slug: true } },
        prices: {
          orderBy: { effectiveAt: "desc" },
          take: 100,
          include: { createdBy: { select: { id: true, username: true } } }
        }
      }
    });
    if (!model) throw new NotFoundException("Model not found");

    return {
      model: {
        id: model.id,
        name: model.name,
        modelId: model.modelId,
        provider: model.provider
      },
      history: model.prices.map((price) => ({
        ...price,
        inputPerMillion: price.inputPerMillion.toString(),
        outputPerMillion: price.outputPerMillion.toString(),
        providerInputPerMillion: price.providerInputPerMillion?.toString() ?? null,
        providerOutputPerMillion: price.providerOutputPerMillion?.toString() ?? null,
        markupPercent: price.markupPercent.toString(),
        fixedMarkupInputPerMillion: price.fixedMarkupInputPerMillion?.toString() ?? null,
        fixedMarkupOutputPerMillion: price.fixedMarkupOutputPerMillion?.toString() ?? null,
        minimumMarginPercent: price.minimumMarginPercent.toString(),
        cachePerMillion: price.cachePerMillion?.toString() ?? null
      }))
    };
  }

  async bulkUpdatePricing(actorId: string, dto: BulkPricingDto) {
    return this.prisma.$transaction(async (transaction) => {
      const models = await transaction.model.findMany({
        where: { modelId: { in: dto.modelIds } },
        include: { prices: { orderBy: { effectiveAt: "desc" }, take: 1 } }
      });
      if (models.length !== dto.modelIds.length) {
        throw new NotFoundException("One or more selected models were not found");
      }

      const updated: Array<{
        modelId: string;
        inputPerMillion: string;
        outputPerMillion: string;
      }> = [];
      for (const model of models) {
        const latest = model.prices[0];
        if (
          !latest ||
          latest.providerInputPerMillion === null ||
          latest.providerOutputPerMillion === null
        ) {
          throw new BadRequestException(`Provider costs are missing for ${model.modelId}`);
        }
        const created = await transaction.modelPrice.create({
          data: {
            modelId: model.id,
            ...priceRecordData(
              latest.providerInputPerMillion,
              latest.providerOutputPerMillion,
              {
                pricingMode: PricingMode.PERCENTAGE,
                markupPercent: dto.markupPercent,
                minimumMarginPercent: dto.minimumMarginPercent ?? 0
              },
              actorId
            )
          },
          select: { id: true, inputPerMillion: true, outputPerMillion: true }
        });
        await transaction.auditLog.create({
          data: {
            actorId,
            action: "provider.model.pricing.bulk_updated",
            entity: "model",
            entityId: model.id,
            metadata: {
              modelId: model.modelId,
              priceRecordId: created.id,
              markupPercent: dto.markupPercent,
              minimumMarginPercent: dto.minimumMarginPercent ?? 0
            }
          }
        });
        updated.push({
          modelId: model.modelId,
          inputPerMillion: created.inputPerMillion.toString(),
          outputPerMillion: created.outputPerMillion.toString()
        });
      }
      return { updated };
    });
  }

  async assignRole(actorId: string, userId: string, dto: AssignAdminRoleDto) {
    return this.prisma.$transaction(async (transaction) => {
      if (dto.roleName === "SUPER_ADMIN") {
        const actor = await transaction.user.findUnique({
          where: { id: actorId },
          select: { roles: { select: { role: { select: { name: true } } } } }
        });
        if (!actor?.roles.some(({ role }) => role.name === "SUPER_ADMIN")) {
          throw new ForbiddenException("Only a super admin can assign the super admin role");
        }
      }

      const [user, role] = await Promise.all([
        transaction.user.findUnique({ where: { id: userId }, select: { id: true } }),
        transaction.role.findUnique({ where: { name: dto.roleName }, select: { id: true } })
      ]);
      if (!user) throw new NotFoundException("User not found");
      if (!role) throw new NotFoundException("Admin role is not seeded");

      const existing = await transaction.userRole.findUnique({
        where: { userId_roleId: { userId, roleId: role.id } }
      });
      if (existing) return { userId, roleName: dto.roleName, assigned: false };

      await transaction.userRole.create({ data: { userId, roleId: role.id } });
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "admin.role.assigned",
          entity: "user",
          entityId: userId,
          metadata: { roleName: dto.roleName }
        }
      });
      return { userId, roleName: dto.roleName, assigned: true };
    });
  }

  async removeRole(actorId: string, userId: string, roleName: string) {
    if (!["SUPER_ADMIN", "ADMIN", "SUPPORT"].includes(roleName)) {
      throw new BadRequestException("Only managed admin roles can be removed here");
    }
    return this.prisma.$transaction(async (transaction) => {
      if (roleName === "SUPER_ADMIN") {
        const actor = await transaction.user.findUnique({
          where: { id: actorId },
          select: { roles: { select: { role: { select: { name: true } } } } }
        });
        if (!actor?.roles.some(({ role }) => role.name === "SUPER_ADMIN")) {
          throw new ForbiddenException("Only a super admin can remove the super admin role");
        }
      }

      const role = await transaction.role.findUnique({
        where: { name: roleName },
        select: { id: true }
      });
      if (!role) throw new NotFoundException("Admin role not found");

      const assignment = await transaction.userRole.findUnique({
        where: { userId_roleId: { userId, roleId: role.id } },
        select: { user: { select: { status: true, deletedAt: true } } }
      });
      if (!assignment) throw new NotFoundException("User does not have this role");

      if (
        roleName === "SUPER_ADMIN" &&
        assignment.user.status === "ACTIVE" &&
        assignment.user.deletedAt === null
      ) {
        const superAdminCount = await transaction.userRole.count({
          where: { roleId: role.id, user: { status: "ACTIVE", deletedAt: null } }
        });
        if (superAdminCount <= 1) {
          throw new ConflictException("The last active super admin role cannot be removed");
        }
      }

      await transaction.userRole.delete({
        where: { userId_roleId: { userId, roleId: role.id } }
      });
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "admin.role.removed",
          entity: "user",
          entityId: userId,
          metadata: { roleName }
        }
      });
      return { userId, roleName, removed: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async adjustWallet(actorId: string, userId: string, dto: WalletAdjustmentDto) {
    const amount = new Prisma.Decimal(dto.amountIdr);
    return this.prisma.$transaction(async (transaction) => {
      const wallet = await transaction.wallet.findUnique({
        where: { userId },
        select: { id: true, balance: true }
      });
      if (!wallet) throw new NotFoundException("User wallet not found");

      const update = await transaction.wallet.updateMany({
        where: {
          id: wallet.id,
          ...(amount.lessThan(0) ? { balance: { gte: amount.abs() } } : {})
        },
        data: { balance: { increment: amount } }
      });
      if (update.count === 0) {
        throw new BadRequestException("Adjustment cannot make the wallet balance negative");
      }
      const updatedWallet = await transaction.wallet.findUnique({
        where: { id: wallet.id },
        select: { balance: true }
      });
      if (!updatedWallet) throw new NotFoundException("User wallet not found");
      const balance = updatedWallet.balance;
      const ledgerEntry = await transaction.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount,
          type: "ADMIN_ADJUSTMENT",
          description: dto.reason.trim()
        },
        select: { id: true, amount: true, createdAt: true }
      });
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "wallet.adjusted",
          entity: "wallet",
          entityId: wallet.id,
          metadata: { userId, amountIdr: amount.toString(), reason: dto.reason.trim() }
        }
      });
      return {
        userId,
        balanceIdr: balance.toString(),
        ledgerEntry: { ...ledgerEntry, amountIdr: ledgerEntry.amount.toString() }
      };
    });
  }

  async listSettings() {
    const settings = await this.prisma.systemSetting.findMany({
      where: { key: "platform.status" },
      select: { key: true, value: true, updatedAt: true }
    });
    return settings.map(({ key, value, updatedAt }) => {
      const record = typeof value === "object" && value !== null
        ? value as Record<string, unknown>
        : {};
      return {
        key,
        updatedAt,
        value: {
          ...(typeof record.mode === "string" ? { mode: record.mode } : {}),
          ...(typeof record.payment === "string" ? { payment: record.payment } : {})
        }
      };
    });
  }
}
