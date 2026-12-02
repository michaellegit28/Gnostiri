import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server-auth";
import prisma from "@/lib/db";

/**
 * POST /api/profile/avatar — store the picture a learner just uploaded.
 *
 * The browser uploads the file straight to Supabase Storage and then reports
 * the public URL here; this route is the authority on WHICH url may become
 * someone's avatar, which is why it re-validates rather than trusting the
 * body. Only this project's storage origin is accepted, so a foreign URL can
 * never be pinned to a profile (a hotlink to someone else's picture, or a
 * tracking pixel wearing an avatar's clothes).
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to change your picture." }, { status: 401 });

  let body: { avatarUrl?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const url = typeof body.avatarUrl === "string" ? body.avatarUrl : "";
  const allowed = new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/`);
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return NextResponse.json({ error: "That picture URL is not valid." }, { status: 400 });
  }
  if (parsed.origin !== allowed.origin || !parsed.pathname.startsWith(allowed.pathname)) {
    return NextResponse.json({ error: "Pictures must come from Gnostiri's own storage." }, { status: 400 });
  }
  // One picture per person, and it must live under their own folder.
  if (!parsed.pathname.includes(`/${user.id}/`)) {
    return NextResponse.json({ error: "That picture belongs to another account." }, { status: 403 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { avatar: url } });
  return NextResponse.json({ ok: true, avatar: url });
}

/** DELETE — return to the initials. */
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  await prisma.user.update({ where: { id: user.id }, data: { avatar: null } });
  return NextResponse.json({ ok: true });
}