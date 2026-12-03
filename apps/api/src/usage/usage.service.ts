import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsageService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserUsage(userId: string) {
    const to = new Date();
    const from = new Date(to);
    from.setDate(from.getDate() - 30);
    const where = { userId, createdAt: { gte: from, lte: to } };

    const [summary, grouped, recent] = await Promise.all([
      this.prisma.usageLog.aggregate({
        where,
        _sum: { requestCount: true, inputTokens: true, outputTokens: true, costIdr: true }
      }),
      this.prisma.usageLog.groupBy({
        by: ["modelId"],
        where,
        _sum: { requestCount: true, inputTokens: true, outputTokens: true, costIdr: true }
      }),
      this.prisma.usageLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          inputTokens: true,
          outputTokens: true,
          costIdr: true,
          requestCount: true,
          latencyMs: true,
          createdAt: true,
          model: {
            select: {
              name: true,
              modelId: true,
              provider: { select: { name: true } }
            }
          },
          apiKey: { select: { name: true, prefix: true } }
        }
      })
    ]);

    const models = grouped.length
      ? await this.prisma.model.findMany({
          where: { id: { in: grouped.map(({ modelId }) => modelId) } },
          select: { id: true, name: true, modelId: true, provider: { select: { name: true } } }
        })
      : [];
    const modelsById = new Map(models.map((model) => [model.id, model]));

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      summary: {
        requestCount: summary._sum.requestCount ?? 0,
        inputTokens: summary._sum.inputTokens ?? 0,
        outputTokens: summary._sum.outputTokens ?? 0,
        costIdr: summary._sum.costIdr?.toString() ?? "0"
      },
      byModel: grouped.map((item) => {
        const model = modelsById.get(item.modelId);
        if (!model) throw new Error(`Usage model ${item.modelId} was not found`);
        return {
          modelId: item.modelId,
          modelName: model.name,
          providerName: model.provider.name,
          requestCount: item._sum.requestCount ?? 0,
          inputTokens: item._sum.inputTokens ?? 0,
          outputTokens: item._sum.outputTokens ?? 0,
          costIdr: item._sum.costIdr?.toString() ?? "0"
        };
      }),
      recent: recent.map((item) => ({
        id: item.id,
        modelName: item.model.name,
        modelId: item.model.modelId,
        providerName: item.model.provider.name,
        apiKeyName: item.apiKey?.name ?? null,
        apiKeyPrefix: item.apiKey?.prefix ?? null,
        inputTokens: item.inputTokens,
        outputTokens: item.outputTokens,
        costIdr: item.costIdr.toString(),
        requestCount: item.requestCount,
        latencyMs: item.latencyMs,
        createdAt: item.createdAt.toISOString()
      }))
    };
  }
}
