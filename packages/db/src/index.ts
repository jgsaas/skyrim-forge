import pg from "pg";
import { envString, log } from "@skyrim-forge/shared";

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = envString(
      "DATABASE_URL",
      "postgres://forge:forge@localhost:5432/skyrim_forge",
    );
    pool = new pg.Pool({ connectionString, max: 10 });
    pool.on("error", (err) => log("error", "pg pool error", { err: String(err) }));
  }
  return pool;
}

export async function withClient<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export type { pg };
