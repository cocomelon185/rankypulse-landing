import { NextResponse } from "next/server";
import { runAudit } from "@/lib/audit-engine";
import { normalizeAuditResult } from "@/lib/normalize-audit-result";

type AuditRequestBody = {
  url?: unknown;
};

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function isValidHttpUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const raw = (await req.json().catch(() => ({}))) as unknown;
    const body = (raw ?? {}) as AuditRequestBody;

    if (!isNonEmptyString(body.url) || !isValidHttpUrl(body.url.trim())) {
      return NextResponse.json(
        { ok: false, error: "Invalid URL. Include http:// or https://." },
        { status: 400 }
      );
    }

    const url = body.url.trim();

    try {
      const result = await runAudit(url);
      const normalized = normalizeAuditResult(result, url);
      return NextResponse.json({ ok: true, data: normalized }, { status: 200 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      return NextResponse.json(
        { ok: false, error: "Audit failed", details: msg },
        { status: 500 }
      );
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { ok: false, error: "Audit failed", details: msg },
      { status: 500 }
    );
  }
}
