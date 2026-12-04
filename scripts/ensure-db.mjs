import { PrismaClient } from "@prisma/client";
import { execSync } from "node:child_process";

const prisma = new PrismaClient();

async function main() {
  let needsSeed = false;
  try {
    const count = await prisma.business.count();
    if (count === 0) {
      needsSeed = true;
    }
  } catch {
    console.log("[ensure-db] Database tables missing; pushing Prisma schema...");
    execSync("npx prisma db push --skip-generate --accept-data-loss", {
      stdio: "inherit",
    });
    needsSeed = true;
  } finally {
    await prisma.$disconnect();
  }

  if (needsSeed) {
    console.log("[ensure-db] Seeding initial RevuLoop CRM demo data...");
    execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
  } else {
    console.log("[ensure-db] Database already initialized.");
  }
}

main().catch((err) => {
  console.error("[ensure-db] Failed:", err);
  process.exit(1);
});
