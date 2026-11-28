import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth";

// GET oturumu silmez: Next.js linkleri önceden yükler (prefetch), GET ile çıkış yapılırsa oturum kendiliğinden düşer.
export async function GET(req: Request) {
  return NextResponse.redirect(new URL("/panel", req.url), 303);
}

export async function POST(req: Request) {
  await clearSession();
  return NextResponse.redirect(new URL("/giris", req.url), 303);
}
