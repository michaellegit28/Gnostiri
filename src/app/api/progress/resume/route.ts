import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

// The signed-in learner's last High School stop — what the Examination
// Centre's "Continue" banner links to. Public pages cache their shell; this
// personalized read is a small authenticated call the banner makes client-side,
// so the page itself stays cacheable.

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ resume: null });

  try {
    const lastProgress = await prisma.progress.findFirst({
      where: { userId: user.id, domain: "highschool" },
      orderBy: { lastStudied: "desc" },
    });
    if (!lastProgress) return NextResponse.json({ resume: null });

    const topic: {
      id: string;
      title: string;
      parentId: string | null;
      parent?: { id: string; title: string; parentId: string | null; parent?: { title: string } | null } | null;
    } | null = await prisma.topic.findFirst({
      where: { id: lastProgress.entityId, domain: "highschool" },
      include: { parent: { include: { parent: true } } },
    });
    if (!topic?.parent) return NextResponse.json({ resume: null });

    const subjectTopic = topic.parent;
    const examCode = subjectTopic.parentId || "";
    const subjectSlug = subjectTopic.id.replace(`${examCode}-`, "");
    const topicSlug = topic.id.replace(`${subjectTopic.id}-`, "");
    if (!examCode || !subjectSlug || !topicSlug) return NextResponse.json({ resume: null });

    return NextResponse.json({
      resume: {
        link: `/highschool/${examCode.toLowerCase()}/${subjectSlug.toLowerCase()}/${topicSlug.toLowerCase()}/study`,
        label: `Continue: ${subjectTopic.parent?.title || examCode.toUpperCase()} ${subjectTopic.title} — ${topic.title}`,
      },
    });
  } catch {
    return NextResponse.json({ resume: null });
  }
}