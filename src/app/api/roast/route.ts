import { currentUser } from "@/lib/auth";
import { createRoast } from "@/lib/roasting";
import { UserFacingError } from "@/lib/url";

export async function POST(req: Request) {
  let url: unknown;
  try {
    ({ url } = (await req.json()) as { url?: unknown });
  } catch {
    return Response.json({ error: "Send JSON like { \"url\": \"myapp.com\" }." }, { status: 400 });
  }
  if (typeof url !== "string") {
    return Response.json({ error: "Paste a URL first. We can’t roast the void." }, { status: 400 });
  }

  try {
    const { id, cached } = await createRoast(url, req.headers, { user: await currentUser() });
    return Response.json({ id, cached });
  } catch (err) {
    if (err instanceof UserFacingError) return Response.json({ error: err.message }, { status: err.status });
    console.error("[api/roast]", err);
    return Response.json({ error: "Something broke while roasting. It’s not you, it’s us (this time)." }, { status: 500 });
  }
}
