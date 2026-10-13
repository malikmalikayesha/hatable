import { completeLogin, safeNext } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/http";

export async function POST(req: Request) {
  const { token, next } = await readJson<{ token: string; next: string }>(req);
  try {
    await completeLogin(String(token ?? ""));
    return Response.json({ next: safeNext(next) });
  } catch (err) {
    return errorResponse(err, "auth/verify");
  }
}
