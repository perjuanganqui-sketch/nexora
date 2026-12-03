ALTER TABLE "providers"
ADD COLUMN "credentialRef" TEXT,
ADD COLUMN "lastVerifiedAt" TIMESTAMP(3),
ADD COLUMN "commercialTermsReviewedAt" TIMESTAMP(3);

ALTER TABLE "models"
ADD COLUMN "providerModelId" TEXT,
ADD COLUMN "gatewayModelId" TEXT,
ADD COLUMN "verifiedAt" TIMESTAMP(3);

ALTER TABLE "model_prices"
ADD COLUMN "providerInputPerMillion" DECIMAL(18,8),
ADD COLUMN "providerOutputPerMillion" DECIMAL(18,8),
ADD COLUMN "markupPercent" DECIMAL(7,4) NOT NULL DEFAULT 0;

CREATE INDEX "providers_isActive_lastVerifiedAt_idx"
ON "providers"("isActive", "lastVerifiedAt");

CREATE INDEX "usage_logs_apiKeyId_createdAt_idx"
ON "usage_logs"("apiKeyId", "createdAt");

INSERT INTO "providers" ("id", "name", "slug", "credentialRef", "isActive", "createdAt", "updatedAt")
VALUES
  ('nexora-gemini-provider', 'Google Gemini', 'gemini', 'GEMINI_API_KEY', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('nexora-groq-provider', 'Groq', 'groq', 'GROQ_API_KEY', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('nexora-openrouter-provider', 'OpenRouter', 'openrouter', 'OPENROUTER_API_KEY', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO UPDATE
SET "name" = EXCLUDED."name", "credentialRef" = EXCLUDED."credentialRef";
