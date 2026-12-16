import { useState } from "react";
import { MessageSquare, Plus, Users } from "lucide-react";
import type { Thread } from "../../data/types";
import { COURSES, GROUPS, THREADS } from "../../data/university";
import { USER } from "../../data/user";
import { usePageTitle } from "../../lib/router";
import { useStore } from "../../lib/store";
import { cn, plural } from "../../lib/utils";
import { Select, TabPanel, Tabs, TextField, Textarea } from "../../components/controls";
import { DataStates, PageSkeleton } from "../../components/DataStates";
import { Dialog, useToast } from "../../components/overlay";
import { AvatarGroup, Badge, Button, EmptyState, Meridian } from "../../components/ui";

/* ── University · Study groups and discussions ───────────────────────────── */

export function Community() {
  usePageTitle("Study groups");
  const { state, toggle } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState("groups");
  const [course, setCourse] = useState("all");
  const [threads, setThreads] = useState<Thread[]>(THREADS);
  const [composer, setComposer] = useState(false);
  const [draft, setDraft] = useState({ title: "", course: COURSES[0].code, body: "" });

  const myGroups = GROUPS.filter((g) => state.joined.includes(g.id));
  const otherGroups = GROUPS.filter((g) => !state.joined.includes(g.id));
  const visibleThreads = threads.filter((t) => course === "all" || t.course === course);

  const post = () => {
    if (!draft.title.trim()) return;
    const thread: Thread = {
      id: `th-${Date.now()}`,
      course: draft.course,
      title: draft.title.trim(),
      author: USER.name,
      ago: "Just now",
      replies: 0,
      excerpt: draft.body.trim() || "No extra detail.",
      tags: [],
    };
    setThreads((prev) => [thread, ...prev]);
    setDraft({ title: "", course: COURSES[0].code, body: "" });
    setComposer(false);
    setTab("threads");
    toast("Question posted", "success");
  };

  const groupCard = (group: (typeof GROUPS)[number]) => {
    const joined = state.joined.includes(group.id);
    const full = group.members >= group.max && !joined;
    return (
      <article key={group.id} className="plate p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">{group.course}</p>
            <h3 className="mt-1 text-title text-ink">{group.name}</h3>
            <p className="mt-1 text-body-sm text-muted">
              {group.schedule} · next {group.next}
            </p>
          </div>
          <Button
            variant={joined ? "secondary" : "primary"}
            size="sm"
            disabled={full}
            aria-pressed={joined}
            onClick={() => toggle("joined", group.id, joined ? `Left ${group.name}` : `Joined ${group.name}`)}
          >
            {joined ? "Joined" : full ? "Full" : "Join"}
          </Button>
        </div>
        <p className="mt-3 text-body-sm text-muted">{group.activity}</p>
        <div className="mt-4 flex items-center gap-3">
          <AvatarGroup names={group.people} />
          <span className="text-caption text-subtle">
            {group.members} of {group.max} members
          </span>
        </div>
        <Meridian value={(group.members / group.max) * 100} size="sm" className="mt-3" />
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-measure">
      <header className="mb-6 @tablet:mb-8">
        <p className="eyebrow mb-2">University · Community</p>
        <div className="flex flex-col gap-4 @tablet:flex-row @tablet:items-end @tablet:justify-between">
          <div className="min-w-0">
            <h1 className="text-display-lg text-ink">Study groups</h1>
            <p className="mt-2 max-w-measure text-body text-muted">
              Small groups that meet every week around one course, and the questions people are asking between meetings.
            </p>
          </div>
          <Button size="sm" onClick={() => setComposer(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Ask a question
          </Button>
        </div>
      </header>

      <DataStates
        loading={<PageSkeleton rows={3} />}
        empty={
          <EmptyState
            icon={Users}
            title="No groups yet"
            description="Groups form around a course. Join one and its weekly session appears in your plan."
            action={
              <Button to="/university/courses" variant="secondary">
                See your courses
              </Button>
            }
          />
        }
      >
        <Tabs
          label="Community sections"
          value={tab}
          onChange={setTab}
          items={[
            { id: "groups", label: "Groups", count: GROUPS.length },
            { id: "threads", label: "Discussions", count: threads.length },
          ]}
        />

        {tab === "groups" && (
          <TabPanel id="groups" className="pt-6">
            <div className="space-y-8">
              <section aria-labelledby="my-groups">
                <h2 id="my-groups" className="mb-3 text-title text-ink">
                  Your groups
                </h2>
                {myGroups.length === 0 ? (
                  <p className="text-body-sm text-muted">You have not joined a group yet. Pick one below.</p>
                ) : (
                  <div className="space-y-4">{myGroups.map(groupCard)}</div>
                )}
              </section>

              <section aria-labelledby="other-groups">
                <h2 id="other-groups" className="mb-3 text-title text-ink">
                  Other groups
                </h2>
                {otherGroups.length === 0 ? (
                  <p className="text-body-sm text-muted">You are in every group. That is a lot of meetings.</p>
                ) : (
                  <div className="space-y-4">{otherGroups.map(groupCard)}</div>
                )}
              </section>
            </div>
          </TabPanel>
        )}

        {tab === "threads" && (
          <TabPanel id="threads" className="pt-6">
            <div>
              <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by course">
                {["all", ...COURSES.map((c) => c.code)].map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={course === code}
                    onClick={() => setCourse(code)}
                    className={cn(
                      "min-h-[36px] shrink-0 rounded-full border px-3 text-body-sm transition-colors duration-fast",
                      course === code
                        ? "border-accent bg-wash-selected font-medium text-ink"
                        : "border-line text-muted hover:border-line-strong hover:text-ink",
                    )}
                  >
                    {code === "all" ? "All courses" : code}
                  </button>
                ))}
              </div>

              {visibleThreads.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No questions for this course yet"
                  description="Be the first. Someone else is probably stuck on the same thing."
                  action={<Button onClick={() => setComposer(true)}>Ask a question</Button>}
                />
              ) : (
                <ul className="space-y-3">
                  {visibleThreads.map((thread) => (
                    <li key={thread.id}>
                      <article className="plate p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="accent">{thread.course}</Badge>
                          {thread.tags.map((tag) => (
                            <Badge key={tag}>{tag}</Badge>
                          ))}
                        </div>
                        <h2 className="mt-2 text-title text-ink">{thread.title}</h2>
                        <p className="mt-1.5 text-body-sm text-muted">{thread.excerpt}</p>
                        <p className="mt-3 flex items-center gap-2 text-caption text-subtle">
                          <Users className="h-3.5 w-3.5" aria-hidden />
                          {thread.author} · {thread.ago} · {plural(thread.replies, "reply", "replies")}
                        </p>
                      </article>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </TabPanel>
        )}
      </DataStates>

      {composer && (
        <Dialog
          title="Ask a question"
          description="Questions are best when they show what you have tried."
          onClose={() => setComposer(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setComposer(false)}>
                Cancel
              </Button>
              <Button onClick={post} disabled={!draft.title.trim()}>
                Post question
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <TextField
              label="Question"
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder="e.g. Why does the gas cool during adiabatic expansion?"
              autoFocus
            />
            <Select
              label="Course"
              value={draft.course}
              onChange={(value) => setDraft((d) => ({ ...d, course: value }))}
              options={COURSES.map((c) => ({ value: c.code, label: `${c.code} · ${c.title}` }))}
            />
            <Textarea
              label="What have you tried?"
              value={draft.body}
              onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
              rows={4}
              hint="Optional, but it helps others answer."
            />
          </div>
        </Dialog>
      )}
    </div>
  );
}
