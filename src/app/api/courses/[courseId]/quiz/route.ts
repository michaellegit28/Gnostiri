import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import { universityCourseAccess } from "@/lib/university-course-access";
import { recordLearningActivity } from "@/lib/activity";

type QuizAnswer = { questionId: string; selectedAnswer: string };

async function access(courseId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };

  // Course first: the active enrollment IS the permission. Premium alone cannot
  // grant access to a course the learner is not studying.
  const courseAccess = await universityCourseAccess(user.id, courseId);
  if (!courseAccess.allowed || !courseAccess.enrollment?.course) {
    const status = courseAccess.status === "not-enrolled" ? 403 : 404;
    return { error: NextResponse.json({ error: courseAccess.message }, { status }) };
  }

  if (!(await hasPremiumAccess({ id: user.id, email: user.email }, "university"))) {
    return { error: NextResponse.json({ error: "Premium subscription required" }, { status: 403 }) };
  }

  return { user, course: courseAccess.enrollment.course };
}

export async function GET(_req: NextRequest, { params }: { params: { courseId: string } }) {
  const result = await access(params.courseId);
  if ("error" in result) return result.error;
  const { course } = result;
  const questions = await prisma.courseQuestion.findMany({ where: { courseId: course.id, domain: "university" } });
  return NextResponse.json({ questions: questions.map((question) => ({ id: question.id, questionText: question.questionText, options: question.options })) });
}

export async function POST(req: NextRequest, { params }: { params: { courseId: string } }) {
  const result = await access(params.courseId);
  if ("error" in result) return result.error;
  const { user, course } = result;

  const { answers } = (await req.json().catch(() => null)) as { answers?: QuizAnswer[] } ?? {};
  if (!Array.isArray(answers) || answers.length === 0) {
    return NextResponse.json({ error: "Answers required" }, { status: 400 });
  }

  const answerByQuestion = new Map(
    answers.map((answer) => [String(answer.questionId), String(answer.selectedAnswer)]),
  );
  const questions = await prisma.courseQuestion.findMany({
    where: { courseId: course.id, domain: "university", id: { in: [...answerByQuestion.keys()] } },
  });
  if (questions.length !== answers.length || answerByQuestion.size !== answers.length) {
    return NextResponse.json({ error: "Invalid answers" }, { status: 400 });
  }

  if (
    questions.some(
      (question) =>
        !Array.isArray(question.options) ||
        !question.options.some((option) => String(option) === answerByQuestion.get(question.id)),
    )
  ) {
    return NextResponse.json({ error: "Choose one of the listed options" }, { status: 400 });
  }

  const results = questions.map((question) => {
    const selectedAnswer = answerByQuestion.get(question.id) ?? "";
    const isCorrect = selectedAnswer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
    return {
      questionId: question.id,
      selectedAnswer,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      isCorrect,
    };
  });

  const score = results.filter((result) => result.isCorrect).length;
  const attempt = await prisma.courseQuizAttempt.create({
    data: { userId: user.id, courseId: course.id, domain: "university", score, maxScore: questions.length },
  });

  const lessons = await prisma.courseLesson.findMany({ where: { courseId: course.id, domain: "university" }, select: { id: true } });
  const completedLessons = await prisma.progress.count({
    where: { userId: user.id, domain: "university", entityType: "courseLesson", entityId: { in: lessons.map((lesson) => lesson.id) }, status: "completed" },
  });
  const certificate =
    completedLessons === lessons.length && lessons.length > 0
      ? await prisma.certificate.upsert({
          where: { userId_courseId: { userId: user.id, courseId: course.id } },
          update: {},
          create: { userId: user.id, courseId: course.id, domain: "university" },
        })
      : null;

  await recordLearningActivity(user.id);
  return NextResponse.json({ results, score, maxScore: questions.length, attemptId: attempt.id, certificateId: certificate?.id || null });
}