import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** D1 and R2 bindings. Under `next dev` these are local emulations. */
export async function bindings() {
  const { env } = await getCloudflareContext({ async: true });
  return { db: env.DB, shots: env.SHOTS };
}

export const nowIso = () => new Date().toISOString();
