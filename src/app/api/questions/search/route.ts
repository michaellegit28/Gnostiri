import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { AppDomain } from "@prisma/client";
import { getCurrentUser } from "@/lib/server-auth";
import { resolveLearningDomain } from "@/lib/learning-domain-server";

export const dynamic = "force-dynamic";

// Question search across the bank — the one primitive a study site genuinely
// needs ("show me every question about photosynthesis"). The lane comes from
// the session, never from the query string: a requested lane may only agree
// with the caller's resolved lane. Results are capped: a search is a way in,
// not a dump.

const MAX_RESULTS = 20;
const MIN_QUERY = 2;

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const requestedDomain = req.nextUrl.searchParams.get("domain");

  if (q.length < MIN_QUERY) {
    return NextResponse.json({ results: [], total: 0, error: `Type at least ${MIN_QUERY} characters` });
  }

  // The signed-in lane is authoritative. An anonymous caller is kept on the
  // free High School lane: no session means no caller-chosen University lane.
  const user = await getCurrentUser();
  const activeDomain = user ? await resolveLearningDomain(user.id) : "highschool";
  const domain: AppDomain =
    requestedDomain === "highschool" || requestedDomain === "university" || requestedDomain === "extras"
      ? requestedDomain
      : activeDomain;
  if (domain !== activeDomain) {
    return NextResponse.json({ error: "Domain not found" }, { status: 404 });
  }

  try {
    const rows = await prisma.question.findMany({
      where: {
        domain,
        questionText: { contains: q, mode: "insensitive" },
      },
      orderBy: { id: "asc" },
      take: MAX_RESULTS,
      select: {
        id: true,
        type: true,
        questionText: true,
        topic: {
          select: {
            id: true,
            title: true,
            // The subject topic above it carries the board prefix, which is
            // how the exact study URL is derived server-side (no client-side
            // slug guessing — that's how broken links are born).
            parent: { select: { id: true, title: true, parentId: true } },
          },
        },
      },
    });

    const results = rows.map((row) => {
      const subjectTopic = row.topic.parent;
      const boardCode = subjectTopic?.parentId ?? "";
      const subjectSlug = subjectTopic && boardCode ? subjectTopic.id.replace(`${boardCode}-`, "") : null;
      const topicSlug = subjectTopic ? row.topic.id.replace(`${subjectTopic.id}-`, "") : null;
      // High School lands on the textbook-study page; University questions
      // don't have a public per-question page yet, so they link to the hub.
      const href =
        domain === "highschool" && subjectSlug && topicSlug
          ? `/highschool/${boardCode.toLowerCase()}/${subjectSlug.toLowerCase()}/${topicSlug.toLowerCase()}/study`
          : domain === "highschool"
            ? "/highschool/study"
            : "/university";
      return {
        id: row.id,
        type: row.type,
        questionText: row.questionText,
        topicTitle: row.topic.title,
        subjectTitle: subjectTopic?.title ?? null,
        href,
      };
    });

    return NextResponse.json({
      results,
      total: results.length,
      capped: rows.length === MAX_RESULTS,
    });
  } catch {
    return NextResponse.json({ error: "Search is unavailable right now" }, { status: 503 });
  }
}