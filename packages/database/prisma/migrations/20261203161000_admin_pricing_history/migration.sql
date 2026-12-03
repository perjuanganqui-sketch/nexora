CREATE TYPE "PricingMode" AS ENUM ('PERCENTAGE', 'FIXED_MARKUP', 'CUSTOM');

ALTER TABLE "model_prices"
ADD COLUMN "pricing_mode" "PricingMode" NOT NULL DEFAULT 'PERCENTAGE',
ADD COLUMN "fixed_markup_input_per_million" DECIMAL(18,8),
ADD COLUMN "fixed_markup_output_per_million" DECIMAL(18,8),
ADD COLUMN "minimum_margin_percent" DECIMAL(7,4) NOT NULL DEFAULT 0,
ADD COLUMN "created_by_id" TEXT;

ALTER TABLE "model_prices"
ADD CONSTRAINT "model_prices_created_by_id_fkey"
FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
