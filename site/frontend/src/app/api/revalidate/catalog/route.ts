import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

function readServiceToken(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    return auth.slice("Bearer ".length).trim();
  }
  return request.headers.get("x-service-token")?.trim() ?? null;
}

/** Webhook после sync каталога из 1С — сброс Next.js cache tag `catalog`. */
export async function POST(request: Request) {
  const secret = process.env.SVA_REVALIDATE_SECRET;
  const token = readServiceToken(request);

  if (!secret || !token || token !== secret) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  revalidateTag("catalog");
  return NextResponse.json({ ok: true, revalidated: ["catalog"] });
}
