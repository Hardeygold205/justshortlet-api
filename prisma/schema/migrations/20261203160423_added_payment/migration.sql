-- CreateEnum
CREATE TYPE "PayoutProvider" AS ENUM ('PAYSTACK', 'FLUTTERWAVE');

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "host_amount" DECIMAL(10,2),
ADD COLUMN     "platform_amount" DECIMAL(10,2),
ADD COLUMN     "subaccount_code" TEXT;

-- CreateTable
CREATE TABLE "host_payout_info" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "provider" "PayoutProvider" NOT NULL DEFAULT 'PAYSTACK',
    "bank_code" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "subaccount_code" TEXT,
    "percentage_charge" DECIMAL(5,2) NOT NULL DEFAULT 90,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "host_payout_info_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "host_payout_info_user_id_key" ON "host_payout_info"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "host_payout_info_subaccount_code_key" ON "host_payout_info"("subaccount_code");

-- AddForeignKey
ALTER TABLE "host_payout_info" ADD CONSTRAINT "host_payout_info_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
