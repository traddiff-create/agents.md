import {
  getComedianSupabaseClient,
  getErrorMessage,
  isComedianSupabaseConfigured,
} from "@/lib/comedians/supabase";
import {
  type ActRow,
  type ComedianAct,
  type ForumPost,
  type PostRow,
  type ThreadRow,
  type ThreadWithPosts,
  mapAct,
  mapPost,
  mapThread,
} from "@/lib/comedians/types";
import type { Session } from "@supabase/supabase-js";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

const ACT_SELECT =
  "id,slug,name,role,bio,image_url,clip_status,forum_enabled,links,wrc_history,event_types";
const THREAD_SELECT =
  "id,act_id,author_name,title,body,status,created_at,updated_at";
const POST_SELECT =
  "id,thread_id,author_name,body,status,created_at,updated_at";

export default function ComedianForumPage() {
  const router = useRouter();
  const slug = typeof router.query.slug === "string" ? router.query.slug : "";
  const [act, setAct] = useState<ComedianAct | null>(null);
  const [threads, setThreads] = useState<ThreadWithPosts[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [canModerate, setCanModerate] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [threadTitle, setThreadTitle] = useState("");
  const [threadBody, setThreadBody] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const supabase = useMemo(() => getComedianSupabaseClient(), []);

  const loadForum = useCallback(async () => {
    if (!supabase || !slug) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data: actData, error: actError } = await supabase
        .from("acts")
        .select(ACT_SELECT)
        .eq("slug", slug)
        .eq("is_visible", true)
        .eq("forum_enabled", true)
        .maybeSingle();

      if (actError) {
        throw actError;
      }

      if (!actData) {
        setAct(null);
        setThreads([]);
        return;
      }

      const mappedAct = mapAct(actData as ActRow);
      setAct(mappedAct);

      const { data: threadData, error: threadError } = await supabase
        .from("act_forum_threads")
        .select(THREAD_SELECT)
        .eq("act_id", mappedAct.id)
        .order("created_at", { ascending: false });

      if (threadError) {
        throw threadError;
      }

      const mappedThreads = ((threadData ?? []) as ThreadRow[]).map(mapThread);
      const threadIds = mappedThreads.map((thread) => thread.id);
      let mappedPosts: ForumPost[] = [];

      if (threadIds.length > 0) {
        const { data: postData, error: postError } = await supabase
          .from("act_forum_posts")
          .select(POST_SELECT)
          .in("thread_id", threadIds)
          .order("created_at", { ascending: true });

        if (postError) {
          throw postError;
        }

        mappedPosts = ((postData ?? []) as PostRow[]).map(mapPost);
      }

      setThreads(
        mappedThreads.map((thread) => ({
          ...thread,
          posts: mappedPosts.filter((post) => post.threadId === thread.id),
        }))
      );
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [slug, supabase]);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      setError("Comedian forums need Supabase public env vars.");
      return;
    }

    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    loadForum();
  }, [loadForum]);

  useEffect(() => {
    let isActive = true;

    async function loadModerationState() {
      if (!supabase || !act || !session) {
        setCanModerate(false);
        return;
      }

      const { data, error: rpcError } = await supabase.rpc(
        "can_moderate_act",
        {
          target_act_id: act.id,
        }
      );

      if (isActive) {
        setCanModerate(!rpcError && data === true);
      }
    }

    loadModerationState();
    return () => {
      isActive = false;
    };
  }, [act, session, supabase]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !email.trim()) {
      return;
    }

    setIsSaving(true);
    setNotice(null);
    setError(null);

    const redirectTo =
      typeof window === "undefined"
        ? undefined
        : window.location.href.split("#")[0];
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });

    setIsSaving(false);
    if (signInError) {
      setError(signInError.message);
    } else {
      setNotice("Check your email for the sign-in link.");
    }
  }

  async function signOut() {
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
    setCanModerate(false);
    setNotice(null);
  }

  async function createThread(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !slug) {
      return;
    }

    setIsSaving(true);
    setNotice(null);
    setError(null);

    const { error: createError } = await supabase.rpc(
      "create_act_forum_thread",
      {
        target_act_slug: slug,
        thread_title: threadTitle,
        thread_body: threadBody,
      }
    );

    setIsSaving(false);
    if (createError) {
      setError(createError.message);
      return;
    }

    setThreadTitle("");
    setThreadBody("");
    setNotice("Thread submitted for approval.");
    await loadForum();
  }

  async function createReply(threadId: string) {
    if (!supabase) {
      return;
    }

    const body = replyDrafts[threadId] ?? "";
    setIsSaving(true);
    setNotice(null);
    setError(null);

    const { error: createError } = await supabase.rpc(
      "create_act_forum_reply",
      {
        target_thread_id: threadId,
        post_body: body,
      }
    );

    setIsSaving(false);
    if (createError) {
      setError(createError.message);
      return;
    }

    setReplyDrafts((current) => ({ ...current, [threadId]: "" }));
    setNotice("Reply submitted for approval.");
    await loadForum();
  }

  async function moderateThread(threadId: string, nextStatus: "approved" | "hidden") {
    if (!supabase) {
      return;
    }

    const { error: moderateError } = await supabase.rpc(
      "moderate_act_forum_thread",
      {
        target_thread_id: threadId,
        next_status: nextStatus,
      }
    );

    if (moderateError) {
      setError(moderateError.message);
    } else {
      await loadForum();
    }
  }

  async function moderatePost(postId: string, nextStatus: "approved" | "hidden") {
    if (!supabase) {
      return;
    }

    const { error: moderateError } = await supabase.rpc(
      "moderate_act_forum_post",
      {
        target_post_id: postId,
        next_status: nextStatus,
      }
    );

    if (moderateError) {
      setError(moderateError.message);
    } else {
      await loadForum();
    }
  }

  return (
    <>
      <Head>
        <title>
          {act ? `${act.name} Forum | WRC Comedy` : "Comedian Forum | WRC"}
        </title>
        <meta
          name="description"
          content={
            act
              ? `${act.name}'s WRC Comedy forum and profile.`
              : "WRC Comedy comedian forum."
          }
        />
      </Head>

      <main className="min-h-screen bg-[#f7f2e8] text-[#111111]">
        {!isComedianSupabaseConfigured() ? (
          <ForumShell>
            <Notice text="Comedian forums need NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY." />
          </ForumShell>
        ) : isLoading ? (
          <ForumShell>
            <Notice text="Loading forum..." />
          </ForumShell>
        ) : !act ? (
          <ForumShell>
            <Notice text="Comedian forum not found." />
          </ForumShell>
        ) : (
          <>
            <section className="relative min-h-[54vh] overflow-hidden bg-black text-white">
              {act.imageUrl ? (
                <img
                  src={act.imageUrl}
                  alt={`${act.name} profile image`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : null}
              <div className="absolute inset-0 bg-black/70" />
              <div className="relative mx-auto flex min-h-[54vh] max-w-6xl flex-col justify-end px-5 pb-10 pt-24 sm:px-8 lg:px-10">
                <Link
                  href="/comedians"
                  className="mb-5 text-sm font-bold uppercase text-[#f6b443]"
                >
                  Comedian Forums
                </Link>
                <p className="text-sm font-bold uppercase text-white/70">
                  {act.role || "WRC act"}
                </p>
                <h1 className="mt-3 max-w-4xl text-4xl font-black leading-tight sm:text-6xl">
                  {act.name}
                </h1>
                <p className="mt-5 max-w-3xl text-lg leading-8 text-white/84">
                  {act.bio}
                </p>
              </div>
            </section>

            <section className="px-5 py-12 sm:px-8 lg:px-10">
              <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.72fr_1.28fr]">
                <aside className="space-y-5">
                  <div className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase text-[#9f2d20]">
                      Status
                    </p>
                    <p className="mt-2 rounded-[8px] bg-[#111111] px-3 py-2 text-sm font-bold text-white">
                      {act.clipStatus}
                    </p>
                  </div>

                  {act.wrcHistory.length > 0 ? (
                    <div className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm">
                      <h2 className="text-xl font-black">At WRC</h2>
                      <div className="mt-4 space-y-3">
                        {act.wrcHistory.map((appearance) => (
                          <div
                            key={appearance.id}
                            className="rounded-[8px] bg-[#f7f2e8] p-3"
                          >
                            <p className="font-bold">{appearance.showTitle}</p>
                            <p className="mt-1 text-sm text-black/60">
                              {[appearance.dateLabel, appearance.sourceNote]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {act.links.length > 0 ? (
                    <div className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm">
                      <h2 className="text-xl font-black">Links</h2>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {act.links.map((link) => (
                          <a
                            key={`${link.platform}-${link.url}`}
                            href={link.url}
                            className="rounded-[8px] border border-black/12 px-3 py-2 text-sm font-bold text-black/72"
                          >
                            {link.platform}
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <AuthPanel
                    email={email}
                    isSaving={isSaving}
                    session={session}
                    onEmailChange={setEmail}
                    onSignIn={signIn}
                    onSignOut={signOut}
                  />
                </aside>

                <section className="space-y-5">
                  {error ? <Notice text={error} tone="error" /> : null}
                  {notice ? <Notice text={notice} /> : null}

                  {session ? (
                    <form
                      onSubmit={createThread}
                      className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm"
                    >
                      <h2 className="text-2xl font-black">Start a Thread</h2>
                      <input
                        value={threadTitle}
                        onChange={(event) => setThreadTitle(event.target.value)}
                        className="mt-4 min-h-12 w-full rounded-[8px] border border-black/12 px-4 text-base font-semibold outline-none focus:border-[#9f2d20]"
                        placeholder="Thread title"
                        maxLength={120}
                      />
                      <textarea
                        value={threadBody}
                        onChange={(event) => setThreadBody(event.target.value)}
                        className="mt-3 min-h-32 w-full resize-y rounded-[8px] border border-black/12 p-4 text-base leading-7 outline-none focus:border-[#9f2d20]"
                        placeholder="Post"
                        maxLength={4000}
                      />
                      <button
                        type="submit"
                        disabled={
                          isSaving ||
                          threadTitle.trim().length < 3 ||
                          threadBody.trim().length < 3
                        }
                        className="mt-3 inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#e94f37] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-black/30"
                      >
                        Submit for Approval
                      </button>
                    </form>
                  ) : null}

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-bold uppercase text-[#9f2d20]">
                        Discussion
                      </p>
                      <h2 className="mt-2 text-3xl font-black">Forum Threads</h2>
                    </div>

                    {threads.length === 0 ? (
                      <Notice text="No approved threads yet." />
                    ) : (
                      threads.map((thread) => (
                        <ThreadCard
                          key={thread.id}
                          canModerate={canModerate}
                          disabled={isSaving}
                          replyDraft={replyDrafts[thread.id] ?? ""}
                          session={session}
                          thread={thread}
                          onDraftChange={(value) =>
                            setReplyDrafts((current) => ({
                              ...current,
                              [thread.id]: value,
                            }))
                          }
                          onModeratePost={moderatePost}
                          onModerateThread={moderateThread}
                          onReply={() => createReply(thread.id)}
                        />
                      ))
                    )}
                  </div>
                </section>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}

function ForumShell({ children }: { children: React.ReactNode }) {
  return (
    <section className="px-5 py-16 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/comedians" className="text-sm font-bold uppercase text-[#9f2d20]">
          Comedian Forums
        </Link>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

function AuthPanel({
  email,
  isSaving,
  session,
  onEmailChange,
  onSignIn,
  onSignOut,
}: {
  email: string;
  isSaving: boolean;
  session: Session | null;
  onEmailChange: (value: string) => void;
  onSignIn: (event: FormEvent<HTMLFormElement>) => void;
  onSignOut: () => void;
}) {
  if (session) {
    return (
      <div className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm">
        <p className="text-xs font-bold uppercase text-[#9f2d20]">Signed in</p>
        <p className="mt-2 break-words text-sm font-semibold text-black/70">
          {session.user.email}
        </p>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-4 inline-flex min-h-10 items-center rounded-[8px] border border-black/12 px-4 text-sm font-bold"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSignIn}
      className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm"
    >
      <h2 className="text-xl font-black">Post Access</h2>
      <p className="mt-2 text-sm leading-6 text-black/64">
        Sign in to start threads and reply. Posts wait for act-owner approval.
      </p>
      <input
        value={email}
        onChange={(event) => onEmailChange(event.target.value)}
        className="mt-4 min-h-12 w-full rounded-[8px] border border-black/12 px-4 text-base outline-none focus:border-[#9f2d20]"
        placeholder="Email address"
        type="email"
      />
      <button
        type="submit"
        disabled={isSaving || !email.includes("@")}
        className="mt-3 inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#111111] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-black/30"
      >
        Send Sign-In Link
      </button>
    </form>
  );
}

function ThreadCard({
  canModerate,
  disabled,
  replyDraft,
  session,
  thread,
  onDraftChange,
  onModeratePost,
  onModerateThread,
  onReply,
}: {
  canModerate: boolean;
  disabled: boolean;
  replyDraft: string;
  session: Session | null;
  thread: ThreadWithPosts;
  onDraftChange: (value: string) => void;
  onModeratePost: (postId: string, nextStatus: "approved" | "hidden") => void;
  onModerateThread: (
    threadId: string,
    nextStatus: "approved" | "hidden"
  ) => void;
  onReply: () => void;
}) {
  return (
    <article className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-black">{thread.title}</h3>
            {thread.status !== "approved" ? (
              <StatusBadge status={thread.status} />
            ) : null}
          </div>
          <p className="mt-1 text-sm font-semibold text-black/54">
            {thread.authorName} • {formatDate(thread.createdAt)}
          </p>
        </div>
        {canModerate ? (
          <ModerationControls
            disabled={disabled}
            status={thread.status}
            onApprove={() => onModerateThread(thread.id, "approved")}
            onHide={() => onModerateThread(thread.id, "hidden")}
          />
        ) : null}
      </div>

      <p className="mt-4 whitespace-pre-line text-base leading-7 text-black/78">
        {thread.body}
      </p>

      {thread.posts.length > 0 ? (
        <div className="mt-5 space-y-3 border-t border-black/10 pt-5">
          {thread.posts.map((post) => (
            <div key={post.id} className="rounded-[8px] bg-[#f7f2e8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-black/62">
                  {post.authorName} • {formatDate(post.createdAt)}
                </p>
                <div className="flex items-center gap-2">
                  {post.status !== "approved" ? (
                    <StatusBadge status={post.status} />
                  ) : null}
                  {canModerate ? (
                    <ModerationControls
                      disabled={disabled}
                      status={post.status}
                      onApprove={() => onModeratePost(post.id, "approved")}
                      onHide={() => onModeratePost(post.id, "hidden")}
                    />
                  ) : null}
                </div>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-black/74">
                {post.body}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {session && thread.status === "approved" ? (
        <div className="mt-5 border-t border-black/10 pt-5">
          <textarea
            value={replyDraft}
            onChange={(event) => onDraftChange(event.target.value)}
            className="min-h-24 w-full resize-y rounded-[8px] border border-black/12 p-4 text-sm leading-6 outline-none focus:border-[#9f2d20]"
            placeholder="Reply"
            maxLength={4000}
          />
          <button
            type="button"
            disabled={disabled || replyDraft.trim().length < 2}
            onClick={onReply}
            className="mt-3 inline-flex min-h-10 items-center justify-center rounded-[8px] border border-black/12 px-4 text-sm font-bold disabled:cursor-not-allowed disabled:text-black/30"
          >
            Submit Reply
          </button>
        </div>
      ) : null}
    </article>
  );
}

function ModerationControls({
  disabled,
  status,
  onApprove,
  onHide,
}: {
  disabled: boolean;
  status: string;
  onApprove: () => void;
  onHide: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "approved" ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onApprove}
          className="rounded-[8px] bg-[#1f7a3f] px-3 py-2 text-xs font-bold text-white disabled:bg-black/30"
        >
          Approve
        </button>
      ) : null}
      {status !== "hidden" ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onHide}
          className="rounded-[8px] bg-[#111111] px-3 py-2 text-xs font-bold text-white disabled:bg-black/30"
        >
          Hide
        </button>
      ) : null}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className="rounded-[8px] bg-[#f6b443] px-2 py-1 text-xs font-black uppercase text-black">
      {status}
    </span>
  );
}

function Notice({
  text,
  tone = "default",
}: {
  text: string;
  tone?: "default" | "error";
}) {
  return (
    <div
      className={`rounded-[8px] border p-5 text-sm font-semibold ${
        tone === "error"
          ? "border-[#9f2d20]/30 bg-[#fff1ed] text-[#9f2d20]"
          : "border-black/10 bg-white text-black/70"
      }`}
    >
      {text}
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
