import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getVisitCount, recordVisit } from "@/lib/visits";

function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

function clientIp(req: NextRequest): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return req.headers.get("x-real-ip");
}

/** GET — só lê o total (sem incrementar) */
export async function GET() {
  try {
    const stats = await getVisitCount();
    return NextResponse.json(stats);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao ler visitas";
    console.error("[api/visits GET]", message);
    return NextResponse.json({ error: message, total: 0 }, { status: 500 });
  }
}

/** POST — registra 1 acesso e devolve o total */
export async function POST(req: NextRequest) {
  try {
    let path = "/";
    try {
      const body = await req.json();
      if (typeof body?.path === "string") path = body.path.slice(0, 500);
    } catch {
      // body opcional
    }

    const stats = await recordVisit({
      path,
      userAgent: req.headers.get("user-agent"),
      ipHash: hashIp(clientIp(req)),
    });

    return NextResponse.json(stats);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao registrar visita";
    console.error("[api/visits POST]", message);
    return NextResponse.json({ error: message, total: 0 }, { status: 500 });
  }
}
