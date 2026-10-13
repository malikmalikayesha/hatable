import { requestLoginLink } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/http";

export async function POST(req: Request) {
  const { email, next } = await readJson<{ email: string; next: string }>(req);
  try {
    const { devLink } = await requestLoginLink(String(email ?? ""), String(next ?? ""));
    return Response.json({ ok: true, devLink });
  } catch (err) {
    return errorResponse(err, "auth/request");
  }
}
