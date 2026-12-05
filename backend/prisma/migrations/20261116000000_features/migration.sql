ALTER TABLE "User" ADD COLUMN "avatarUrl" TEXT;
ALTER TABLE "Property" ADD COLUMN "latitude" DOUBLE PRECISION, ADD COLUMN "longitude" DOUBLE PRECISION;
ALTER TABLE "Inquiry" ADD COLUMN "readAt" TIMESTAMP(3);
CREATE INDEX "Property_status_createdAt_idx" ON "Property"("status", "createdAt");
CREATE INDEX "Property_city_idx" ON "Property"("city");
CREATE INDEX "Property_categoryId_idx" ON "Property"("categoryId");
CREATE INDEX "Property_ownerId_idx" ON "Property"("ownerId");
