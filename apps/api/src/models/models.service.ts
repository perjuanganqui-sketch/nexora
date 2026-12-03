import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  configuredProviderSlugs,
  SUPPORTED_PROVIDERS
} from "../providers/provider.constants";
import { ModelQueryDto } from "./models.dto";

@Injectable()
export class ModelsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ModelQueryDto) {
    const configuredProviders = configuredProviderSlugs();
    const configuredProviderReferences = configuredProviders.map((slug) => ({
      slug,
      credentialRef: SUPPORTED_PROVIDERS[slug].credentialRef
    }));
    const where: Prisma.ModelWhereInput = {
      isActive: true,
      verifiedAt: { not: null },
      providerModelId: { not: null },
      prices: {
        some: {
          providerInputPerMillion: { not: null },
          providerOutputPerMillion: { not: null }
        }
      },
      provider: {
        isActive: true,
        OR: configuredProviderReferences,
        slug: query.provider
          ? { equals: query.provider, in: configuredProviders }
          : { in: configuredProviders }
      },
      ...(query.category ? { category: query.category } : {}),
      ...(query.capability ? { capabilities: { has: query.capability } } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" } },
              { modelId: { contains: query.q, mode: "insensitive" } },
              { description: { contains: query.q, mode: "insensitive" } }
            ]
          }
        : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.model.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { name: "asc" },
        include: {
          provider: { select: { name: true, slug: true } },
          prices: {
            orderBy: { effectiveAt: "desc" },
            take: 1,
            select: {
              inputPerMillion: true,
              outputPerMillion: true,
              cachePerMillion: true,
              currency: true,
              effectiveAt: true
            }
          }
        }
      }),
      this.prisma.model.count({ where })
    ]);

    return { data: items, page: query.page, limit: query.limit, total };
  }

  async getByModelId(modelId: string) {
    const configuredProviders = configuredProviderSlugs();
    const configuredProviderReferences = configuredProviders.map((slug) => ({
      slug,
      credentialRef: SUPPORTED_PROVIDERS[slug].credentialRef
    }));
    const model = await this.prisma.model.findFirst({
      where: {
        modelId,
        isActive: true,
        verifiedAt: { not: null },
        providerModelId: { not: null },
        prices: {
          some: {
            providerInputPerMillion: { not: null },
            providerOutputPerMillion: { not: null }
          }
        },
        provider: {
          isActive: true,
          OR: configuredProviderReferences,
          slug: { in: configuredProviders }
        }
      },
      include: {
        provider: { select: { name: true, slug: true } },
        prices: {
          orderBy: { effectiveAt: "desc" },
          take: 1,
          select: {
            inputPerMillion: true,
            outputPerMillion: true,
            cachePerMillion: true,
            currency: true,
            effectiveAt: true
          }
        }
      }
    });
    if (!model) throw new NotFoundException("Active model not found");
    return model;
  }
}
