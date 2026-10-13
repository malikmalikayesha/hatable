import "server-only";
import { UserFacingError } from "./url";

/** Turns thrown errors into JSON responses; unknown errors are logged and hidden. */
export function errorResponse(err: unknown, where: string): Response {
  if (err instanceof UserFacingError) return Response.json({ error: err.message }, { status: err.status });
  console.error(`[${where}]`, err);
  return Response.json({ error: "Something broke on our side. Try again." }, { status: 500 });
}

export async function readJson<T extends object>(req: Request): Promise<Partial<T>> {
  return ((await req.json().catch(() => ({}))) ?? {}) as Partial<T>;
}
