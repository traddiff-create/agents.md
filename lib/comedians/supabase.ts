import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { demoActs, demoThreadsByActId } from "./demo-data";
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
} from "./types";

let browserClient: SupabaseClient | null = null;

const ACT_SELECT =
  "id,slug,name,role,bio,image_url,clip_status,forum_enabled,links,wrc_history,event_types";
const THREAD_SELECT =
  "id,act_id,author_name,title,body,status,created_at,updated_at";
const POST_SELECT =
  "id,thread_id,author_name,body,status,created_at,updated_at";

export function isComedianSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isComedianDemoMode() {
  return !isComedianSupabaseConfigured();
}

export function getComedianSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  browserClient ??= createClient(url, anonKey);
  return browserClient;
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Something went wrong.";
}

export async function loadActs(): Promise<ComedianAct[]> {
  const supabase = getComedianSupabaseClient();
  if (!supabase) {
    return demoActs;
  }

  const { data, error } = await supabase
    .from("acts")
    .select(ACT_SELECT)
    .eq("is_visible", true)
    .eq("forum_enabled", true)
    .order("name", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as ActRow[]).map(mapAct);
}

export async function loadActBySlug(
  slug: string
): Promise<ComedianAct | null> {
  const supabase = getComedianSupabaseClient();
  if (!supabase) {
    return demoActs.find((act) => act.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from("acts")
    .select(ACT_SELECT)
    .eq("slug", slug)
    .eq("is_visible", true)
    .eq("forum_enabled", true)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapAct(data as ActRow) : null;
}

export async function loadThreadsForAct(
  actId: string
): Promise<ThreadWithPosts[]> {
  const supabase = getComedianSupabaseClient();
  if (!supabase) {
    return demoThreadsByActId[actId] ?? [];
  }

  const { data: threadData, error: threadError } = await supabase
    .from("act_forum_threads")
    .select(THREAD_SELECT)
    .eq("act_id", actId)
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

  return mappedThreads.map((thread) => ({
    ...thread,
    posts: mappedPosts.filter((post) => post.threadId === thread.id),
  }));
}
