import { PrismaClient, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const connectionString =
  process.env.DATABASE_URL ||
  process.env.DATABASE_URL_POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL_POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  "postgresql://postgres:postgres@localhost:5432/gymos";

// Strip sslmode parameters from connection string to allow pg driver ssl configuration
const cleanConnectionString = connectionString.split("?")[0];
const isLocalDb =
  connectionString.includes("localhost") ||
  connectionString.includes("127.0.0.1");
const useSsl =
  connectionString.includes("sslmode=require") ||
  (!isLocalDb && !connectionString.includes("sslmode=disable"));

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: pg.Pool;
};

const pool =
  globalForPrisma.pgPool ||
  new pg.Pool({
    connectionString: cleanConnectionString,
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    idleTimeoutMillis: 20_000,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

const adapter = new PrismaPg(pool, { schema: "public" });

export const prisma =
  globalForPrisma.prisma || new PrismaClient({ adapter });

globalForPrisma.pgPool = pool;
globalForPrisma.prisma = prisma;

export { Prisma };
