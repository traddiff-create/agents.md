export type ForumStatus = "pending" | "approved" | "hidden";

export type ComedianLink = {
  platform: string;
  url: string;
};

export type WrcHistoryItem = {
  id: string;
  showTitle: string;
  dateLabel: string;
  eventType: string;
  sourceNote: string;
};

export type ComedianAct = {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string;
  imageUrl: string | null;
  clipStatus: string;
  forumEnabled: boolean;
  links: ComedianLink[];
  wrcHistory: WrcHistoryItem[];
  eventTypes: string[];
};

export type ForumThread = {
  id: string;
  actId: string;
  authorName: string;
  title: string;
  body: string;
  status: ForumStatus;
  createdAt: string;
  updatedAt: string;
};

export type ForumPost = {
  id: string;
  threadId: string;
  authorName: string;
  body: string;
  status: ForumStatus;
  createdAt: string;
  updatedAt: string;
};

export type ThreadWithPosts = ForumThread & {
  posts: ForumPost[];
};

export type ActRow = {
  id: string;
  slug: string;
  name: string;
  role: string | null;
  bio: string;
  image_url: string | null;
  clip_status: string | null;
  forum_enabled: boolean | null;
  links: unknown;
  wrc_history: unknown;
  event_types: unknown;
};

export type ThreadRow = {
  id: string;
  act_id: string;
  author_name: string | null;
  title: string;
  body: string;
  status: ForumStatus;
  created_at: string;
  updated_at: string;
};

export type PostRow = {
  id: string;
  thread_id: string;
  author_name: string | null;
  body: string;
  status: ForumStatus;
  created_at: string;
  updated_at: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function textValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function mapAct(row: ActRow): ComedianAct {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    role: row.role ?? "",
    bio: row.bio,
    imageUrl: row.image_url,
    clipStatus: row.clip_status ?? "Forum open",
    forumEnabled: row.forum_enabled ?? true,
    links: normalizeLinks(row.links),
    wrcHistory: normalizeHistory(row.wrc_history),
    eventTypes: normalizeStringList(row.event_types),
  };
}

export function mapThread(row: ThreadRow): ForumThread {
  return {
    id: row.id,
    actId: row.act_id,
    authorName: row.author_name ?? "WRC member",
    title: row.title,
    body: row.body,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapPost(row: PostRow): ForumPost {
  return {
    id: row.id,
    threadId: row.thread_id,
    authorName: row.author_name ?? "WRC member",
    body: row.body,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeLinks(value: unknown): ComedianLink[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (typeof item === "string") {
      return [{ platform: item, url: "#" }];
    }

    if (!isRecord(item)) {
      return [];
    }

    const platform = textValue(item.platform || item.label || item.title);
    const url = textValue(item.url || item.href);
    return platform && url ? [{ platform, url }] : [];
  });
}

function normalizeHistory(value: unknown): WrcHistoryItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item, index) => {
    if (!isRecord(item)) {
      return [];
    }

    const showTitle = textValue(item.show_title || item.showTitle);
    if (!showTitle) {
      return [];
    }

    return [
      {
        id: textValue(item.id) || `${showTitle}-${index}`,
        showTitle,
        dateLabel: textValue(item.date_label || item.dateLabel),
        eventType: textValue(item.event_type || item.eventType),
        sourceNote: textValue(item.source_note || item.sourceNote),
      },
    ];
  });
}

function normalizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}
