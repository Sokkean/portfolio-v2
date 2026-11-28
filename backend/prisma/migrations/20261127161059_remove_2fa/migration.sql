-- DropForeignKey
ALTER TABLE "login_challenges" DROP CONSTRAINT "login_challenges_user_id_fkey";

-- DropForeignKey
ALTER TABLE "recovery_codes" DROP CONSTRAINT "recovery_codes_user_id_fkey";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "totp_enabled_at",
DROP COLUMN "totp_secret_encrypted";

-- DropTable
DROP TABLE "login_challenges";

-- DropTable
DROP TABLE "recovery_codes";

