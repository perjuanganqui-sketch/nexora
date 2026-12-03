import { BadRequestException } from "@nestjs/common";
import { Prisma, PricingMode } from "@prisma/client";

function priceFromCost(cost: Prisma.Decimal, markup: Prisma.Decimal): Prisma.Decimal {
  return cost.mul(new Prisma.Decimal(100).add(markup)).div(100);
}

export interface PriceSettings {
  pricingMode?: PricingMode;
  markupPercent?: number | Prisma.Decimal;
  fixedMarkupInputPerMillion?: number | Prisma.Decimal | null;
  fixedMarkupOutputPerMillion?: number | Prisma.Decimal | null;
  customInputPerMillion?: number | Prisma.Decimal;
  customOutputPerMillion?: number | Prisma.Decimal;
  minimumMarginPercent?: number | Prisma.Decimal;
}

export function priceRecordData(
  inputCost: Prisma.Decimal,
  outputCost: Prisma.Decimal,
  settings: PriceSettings,
  createdById: string
) {
  const pricingMode = settings.pricingMode ?? PricingMode.PERCENTAGE;
  const markup = new Prisma.Decimal(settings.markupPercent ?? 0);
  const minimumMargin = new Prisma.Decimal(settings.minimumMarginPercent ?? 0);
  const minimumInput = priceFromCost(inputCost, minimumMargin);
  const minimumOutput = priceFromCost(outputCost, minimumMargin);

  let inputPerMillion: Prisma.Decimal;
  let outputPerMillion: Prisma.Decimal;
  let fixedMarkupInputPerMillion: Prisma.Decimal | null = null;
  let fixedMarkupOutputPerMillion: Prisma.Decimal | null = null;

  if (pricingMode === PricingMode.PERCENTAGE) {
    if (markup.lessThan(minimumMargin)) {
      throw new BadRequestException("Markup percentage must meet the configured minimum margin");
    }
    inputPerMillion = priceFromCost(inputCost, markup);
    outputPerMillion = priceFromCost(outputCost, markup);
  } else if (pricingMode === PricingMode.FIXED_MARKUP) {
    if (
      settings.fixedMarkupInputPerMillion == null ||
      settings.fixedMarkupOutputPerMillion == null
    ) {
      throw new BadRequestException("Fixed markup amounts are required for input and output");
    }
    fixedMarkupInputPerMillion = new Prisma.Decimal(settings.fixedMarkupInputPerMillion);
    fixedMarkupOutputPerMillion = new Prisma.Decimal(settings.fixedMarkupOutputPerMillion);
    inputPerMillion = inputCost.add(fixedMarkupInputPerMillion);
    outputPerMillion = outputCost.add(fixedMarkupOutputPerMillion);
    if (inputPerMillion.lessThan(minimumInput) || outputPerMillion.lessThan(minimumOutput)) {
      throw new BadRequestException("Fixed prices must meet the configured minimum margin");
    }
  } else {
    if (settings.customInputPerMillion == null || settings.customOutputPerMillion == null) {
      throw new BadRequestException("Custom selling prices are required for input and output");
    }
    inputPerMillion = new Prisma.Decimal(settings.customInputPerMillion);
    outputPerMillion = new Prisma.Decimal(settings.customOutputPerMillion);
    if (inputPerMillion.lessThan(minimumInput) || outputPerMillion.lessThan(minimumOutput)) {
      throw new BadRequestException("Custom prices must meet the configured minimum margin");
    }
  }

  return {
    providerInputPerMillion: inputCost,
    providerOutputPerMillion: outputCost,
    inputPerMillion,
    outputPerMillion,
    pricingMode,
    markupPercent: pricingMode === PricingMode.PERCENTAGE ? markup : new Prisma.Decimal(0),
    fixedMarkupInputPerMillion,
    fixedMarkupOutputPerMillion,
    minimumMarginPercent: minimumMargin,
    currency: "IDR",
    createdById
  };
}
