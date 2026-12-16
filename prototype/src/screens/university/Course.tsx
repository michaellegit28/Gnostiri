import { useState } from "react";
import { ArrowRight, CheckCircle2, Circle, Lock, Users } from "lucide-react";
import { GROUPS, THREADS, courseSlug, findLesson, getCourse } from "../../data/university";
import { FORMAT_LABEL, getLibraryItem } from "../../data/library";
import { UNI_QUESTIONS } from "../../data/questions";
import { Link, useNavigate, usePageTitle, useParams, useRoute } from "../../lib/router";
import { useStore } from "../../lib/store";
import { plural } from "../../lib/utils";
import { TabPanel, Tabs } from "../../components/controls";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { QuestionCard } from "../../components/QuestionCard";
import { useCrumb } from "../../components/shell/AppShell";
import { useAskTutor } from "../../components/tutor/useAskTutor";
import { AvatarGroup, Badge, Button, EmptyState, Meridian, PageHeader } from "../../components/ui";

/* ── University · Course ───────────────────────────────────────────────────
   One course, four tabs. The same tab strip works at any width; on a phone
   it scrolls horizontally rather than collapsing into a menu.               */

export function Course() {
  const { code = "" } = useParams<{ code: string }>();
  const route = useRoute();
  const navigate = useNavigate();
  const course = getCourse(code);
  const { state, toggle } = useStore();
  const ask = useAskTutor();
  const [tab, setTab] = useState(() => route.query.get("tab") ?? "lessons");
  const [chosen, setChosen] = useState<Record<string, number>>({});
  usePageTitle(course ? course.code : "Course");
  useCrumb(course ? `${course.code} · ${course.title}` : "Course");

  if (!course) {
    return (
      <EmptyState
        title="No such course"
        description="That course code is not on your list this semester."
        action={
          <Button to="/university/courses" variant="secondary">
            All courses
          </Button>
        }
      />
    );
  }

  const base = `/university/course/${courseSlug(course.code)}`;
  const questions = UNI_QUESTIONS.filter((q) => q.exam === course.code);
  const resources = course.resources.map((id) => getLibraryItem(id)).filter((item) => item !== undefined);
  const groups = GROUPS.filter((g) => g.course === course.code);
  const threads = THREADS.filter((t) => t.course === course.code);

  const changeTab = (id: string) => {
    setTab(id);
    navigate(`${base}?tab=${id}`, { replace: true });
  };

  return (
    <div>
      <PageHeader
        eyebrow={`${course.code} · ${plural(course.units, "unit")} · ${course.lecturer}`}
        title={course.title}
        description={`${course.progress}% through the syllabus. ${
          course.dueLabel ? `${course.dueLabel}.` : "You are on track for the week."
        }`}
        actions={
          <>
            <Button variant="gold" size="sm" onClick={() => ask("What should I study next?")}>
              Ask the Tutor
            </Button>
            <Button variant="secondary" size="sm" onClick={() => changeTab("practice")}>
              Practice
            </Button>
          </>
        }
      />

      <DataStates loading={<PageSkeleton rows={3} />}>
        <Tabs
          label={`${course.code} sections`}
          value={tab}
          onChange={changeTab}
          items={[
            { id: "lessons", label: "Lessons", count: course.lessons.length },
            { id: "practice", label: "Practice", count: questions.length },
            { id: "resources", label: "Resources", count: resources.length },
            { id: "groups", label: "Groups", count: groups.length },
          ]}
        />

        {tab === "lessons" && (
          <TabPanel id="lessons" className="pt-6">
            <ol className="space-y-6">
              {course.outline.map((week) => (
                <li key={week.week} className="grid gap-2 @tablet:grid-cols-[5rem_minmax(0,1fr)]">
                  <p className="eyebrow pt-1">Week {week.week}</p>
                  <div className="min-w-0">
                    <h2 className="text-title text-ink">{week.title}</h2>
                    {week.lessons.length === 0 ? (
                      <p className="mt-1 text-body-sm text-subtle">Not included in this prototype.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {week.lessons.map((id) => {
                          const found = findLesson(id);
                          if (!found) return null;
                          const done = state.completed.includes(id);
                          return (
                            <li key={id}>
                              <Link to={`${base}/lesson/${id}`} className="plate plate-interactive flex items-start gap-3 p-4">
                                {done ? (
                                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-text" aria-hidden />
                                ) : (
                                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-subtle" aria-hidden />
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block text-body font-medium text-ink">{found.lesson.title}</span>
                                  <span className="mt-0.5 block text-body-sm text-muted">{found.lesson.summary}</span>
                                </span>
                                <span className="shrink-0 font-mono text-caption text-subtle">{found.lesson.minutes} min</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </TabPanel>
        )}

        {tab === "practice" && (
          <TabPanel id="practice" className="pt-6">
            <p className="mb-4 max-w-measure text-body-sm text-muted">
              {plural(questions.length, "question")} for {course.code}. Choose an answer to see the working; flag anything you want to come back to.
            </p>
            <ol className="max-w-measure space-y-4">
              {questions.map((q, i) => (
                <li key={q.id}>
                  <QuestionCard
                    question={q}
                    index={i + 1}
                    total={questions.length}
                    chosen={chosen[q.id]}
                    onChoose={(n) => setChosen((prev) => ({ ...prev, [q.id]: n }))}
                    reveal={chosen[q.id] !== undefined}
                    flagged={state.flagged.includes(q.id)}
                    onFlag={() => toggle("flagged", q.id, state.flagged.includes(q.id) ? "Flag removed" : "Flagged for review")}
                  />
                </li>
              ))}
            </ol>
          </TabPanel>
        )}

        {tab === "resources" && (
          <TabPanel id="resources" className="pt-6">
            <ul className="max-w-measure space-y-3">
              {resources.map((item) =>
                item ? (
                  <li key={item.id}>
                    <Link to={`/university/library/${item.id}`} className="plate plate-interactive flex items-start gap-3 p-4">
                      <span className="min-w-0 flex-1">
                        <span className="eyebrow block">
                          {FORMAT_LABEL[item.format]} · {item.length}
                        </span>
                        <span className="mt-1 block text-body font-medium text-ink">{item.title}</span>
                        <span className="mt-0.5 block text-body-sm text-muted">
                          {item.author} · {item.year}
                        </span>
                      </span>
                      {item.open ? (
                        <Badge tone="success">Open</Badge>
                      ) : (
                        <Badge icon={Lock}>Licensed</Badge>
                      )}
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
            <Button to="/university/library" variant="ghost" size="sm" className="mt-4" iconRight={ArrowRight}>
              Open the full library
            </Button>
          </TabPanel>
        )}

        {tab === "groups" && (
          <TabPanel id="groups" className="pt-6">
            <div className="max-w-measure space-y-6">
              <section aria-labelledby="course-groups">
                <h2 id="course-groups" className="mb-3 text-title text-ink">
                  Study groups
                </h2>
                <ul className="space-y-3">
                  {groups.map((group) => {
                    const joined = state.joined.includes(group.id);
                    return (
                      <li key={group.id}>
                        <div className="plate p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="text-body font-semibold text-ink">{group.name}</h3>
                              <p className="mt-0.5 text-body-sm text-muted">
                                {group.schedule} · next {group.next}
                              </p>
                            </div>
                            <Button
                              variant={joined ? "secondary" : "primary"}
                              size="sm"
                              aria-pressed={joined}
                              onClick={() => toggle("joined", group.id, joined ? `Left ${group.name}` : `Joined ${group.name}`)}
                            >
                              {joined ? "Joined" : "Join"}
                            </Button>
                          </div>
                          <div className="mt-3 flex items-center gap-3">
                            <AvatarGroup names={group.people} />
                            <span className="text-caption text-subtle">
                              {group.members} of {group.max} members
                            </span>
                          </div>
                          <Meridian value={(group.members / group.max) * 100} size="sm" className="mt-3" />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section aria-labelledby="course-threads">
                <h2 id="course-threads" className="mb-3 text-title text-ink">
                  Discussions
                </h2>
                {threads.length === 0 ? (
                  <p className="text-body-sm text-muted">No threads for this course yet. Start one in the community.</p>
                ) : (
                  <ul className="space-y-3">
                    {threads.map((thread) => (
                      <li key={thread.id}>
                        <Link to="/university/community" className="plate plate-interactive block p-4">
                          <h3 className="text-body font-medium text-ink">{thread.title}</h3>
                          <p className="mt-1 text-body-sm text-muted">{thread.excerpt}</p>
                          <p className="mt-2 flex items-center gap-2 text-caption text-subtle">
                            <Users className="h-3.5 w-3.5" aria-hidden />
                            {thread.author} · {thread.ago} · {plural(thread.replies, "reply", "replies")}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </TabPanel>
        )}
      </DataStates>
    </div>
  );
}
