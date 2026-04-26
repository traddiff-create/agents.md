import type {
  TicketTailorAgeBadge,
  TicketTailorEventType,
  TicketTailorShow,
  TicketTailorShowsPayload,
} from "@/lib/tickettailor/types";

const TICKETTAILOR_BASE_URL = "https://api.tickettailor.com/v1";
const WRC_TICKETTAILOR_URL =
  "https://www.tickettailor.com/events/westrivercomedyclub";
const WRC_TIME_ZONE = "America/Denver";

type FetchShowsOptions = {
  limit?: number;
};

type PreviewShow = {
  id: string;
  title: string;
  description: string;
  daysFromNow: number;
  hour: number;
  imageUrl: string;
  eventType: TicketTailorEventType;
  ageBadge: TicketTailorAgeBadge;
};

const eventTypeLabels: Record<TicketTailorEventType, string> = {
  stand_up: "Stand-Up",
  drag: "Drag Show",
  improv: "Improv",
  open_mic: "Open Mic",
  headliner: "Headliner",
  other: "Show",
};

const ageBadgeLabels: Record<TicketTailorAgeBadge, string> = {
  all_ages: "All ages",
  "18+": "18+",
  "21+": "21+",
};

const previewShows: PreviewShow[] = [
  {
    id: "preview-friday-standup",
    title: "Friday Night Stand-Up",
    description:
      "WRC's flagship stand-up night with local comics, touring guests, and a room built for punchlines.",
    daysFromNow: 3,
    hour: 20,
    imageUrl: "/wrc/stage-wide.webp",
    eventType: "stand_up",
    ageBadge: "21+",
  },
  {
    id: "preview-open-mic",
    title: "Open Mic Night",
    description:
      "Five minutes and a dream. New comics, regulars, and surprise drop-ins work the WRC stage.",
    daysFromNow: 6,
    hour: 19,
    imageUrl: "/wrc/show-room.webp",
    eventType: "open_mic",
    ageBadge: "all_ages",
  },
  {
    id: "preview-headliner",
    title: "Saturday Headliner Showcase",
    description:
      "A feature set, a host who keeps the room moving, and a closer with a full hour.",
    daysFromNow: 10,
    hour: 20,
    imageUrl: "/wrc/act-featured.webp",
    eventType: "headliner",
    ageBadge: "21+",
  },
];

export async function getTicketTailorShowsPayload({
  limit = 6,
}: FetchShowsOptions = {}): Promise<TicketTailorShowsPayload> {
  const generatedAt = new Date().toISOString();

  if (!process.env.TICKETTAILOR_API_KEY) {
    return {
      shows: buildPreviewShows(limit),
      source: "preview",
      generatedAt,
      notice: "TicketTailor API key is not configured.",
    };
  }

  try {
    const shows = await fetchLiveShows(limit);

    return {
      shows,
      source: "live",
      generatedAt,
      notice:
        shows.length === 0
          ? "No published TicketTailor shows are currently available."
          : null,
    };
  } catch {
    return {
      shows: buildPreviewShows(limit),
      source: "preview",
      generatedAt,
      notice: "TicketTailor feed is unavailable.",
    };
  }
}

async function fetchLiveShows(limit: number) {
  const showLimit = clampLimit(limit, 100);
  const data = await fetchTicketTailorEvents(showLimit, true).catch((error) => {
    if (
      error instanceof TicketTailorFetchError &&
      (error.statusCode === 400 || error.statusCode === 422)
    ) {
      return fetchTicketTailorEvents(showLimit, false);
    }

    throw error;
  });

  return normalizeUpcomingShows(data).slice(0, showLimit);
}

async function fetchTicketTailorEvents(limit: number, includeFilters: boolean) {
  const events: unknown[] = [];
  const pageLimit = includeFilters ? clampLimit(Math.max(limit, 25), 100) : 100;
  let startingAfter: string | null = null;

  for (let page = 0; page < 10; page += 1) {
    const url = buildTicketTailorEventsURL(
      pageLimit,
      includeFilters,
      startingAfter
    );
    const payload = await fetchTicketTailorEventsPage(url);
    const data = Array.isArray(payload?.data) ? payload.data : [];
    if (data.length === 0) {
      break;
    }

    events.push(...data);

    if (normalizeUpcomingShows(events).length >= limit) {
      break;
    }

    const lastEvent = asRecord(data[data.length - 1]);
    startingAfter = readString(lastEvent, "id");
    if (!startingAfter) {
      break;
    }
  }

  return events;
}

function buildTicketTailorEventsURL(
  limit: number,
  includeFilters: boolean,
  startingAfter: string | null
) {
  const url = new URL(`${TICKETTAILOR_BASE_URL}/events`);
  url.searchParams.set("limit", String(limit));
  if (startingAfter) {
    url.searchParams.set("starting_after", startingAfter);
  }

  if (includeFilters) {
    url.searchParams.set("sort", "date");
    url.searchParams.set("status", "published");
  }

  return url;
}

async function fetchTicketTailorEventsPage(url: URL) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(
        `${process.env.TICKETTAILOR_API_KEY}:`
      ).toString("base64")}`,
    },
  });

  if (!response.ok) {
    throw new TicketTailorFetchError(response.status);
  }

  return asRecord(await response.json());
}

function normalizeUpcomingShows(data: unknown[]) {
  const now = Date.now();

  return data
    .filter(isPublishedEvent)
    .map(normalizeTicketTailorEvent)
    .filter((show): show is TicketTailorShow => Boolean(show))
    .filter((show) => new Date(show.startIso).getTime() >= now)
    .sort(
      (left, right) =>
        new Date(left.startIso).getTime() - new Date(right.startIso).getTime()
    );
}

class TicketTailorFetchError extends Error {
  constructor(readonly statusCode: number) {
    super(`TicketTailor returned ${statusCode}`);
  }
}

function normalizeTicketTailorEvent(value: unknown): TicketTailorShow | null {
  const event = asRecord(value);
  if (!event) {
    return null;
  }

  const id = readString(event, "id");
  const title = readString(event, "name") || readString(event, "title");
  const startIso = readDateIso(event.start);

  if (!id || !title || !startIso) {
    return null;
  }

  const description = cleanDescription(readString(event, "description"));
  const eventText = `${title} ${description}`;
  const eventType = detectEventType(eventText);
  const ageBadge = detectAgeBadge(eventText);
  const images = asRecord(event.images);
  const ticketsAvailable = event.tickets_available !== false;

  return {
    id,
    title,
    description,
    startIso,
    endIso: readDateIso(event.end),
    dateLabel: formatShowDate(startIso),
    compactDateLabel: formatCompactShowDate(startIso),
    timeLabel: formatShowTime(startIso),
    imageUrl:
      readString(images, "header_url") ||
      readString(event, "image_url") ||
      readString(event, "image"),
    thumbnailUrl: readString(images, "thumbnail_url"),
    ticketTailorUrl: readString(event, "url") || WRC_TICKETTAILOR_URL,
    eventType,
    eventTypeLabel: eventTypeLabels[eventType],
    ageBadge,
    ageBadgeLabel: ageBadgeLabels[ageBadge],
    isSoldOut: !ticketsAvailable,
    ticketsAvailable,
  };
}

function isPublishedEvent(value: unknown) {
  const event = asRecord(value);
  const status =
    readString(event, "status") ||
    readString(event, "event_status") ||
    readString(event, "publication_status");

  return (
    !status ||
    status === "published" ||
    status === "live" ||
    status === "open"
  );
}

function buildPreviewShows(limit: number) {
  return previewShows.slice(0, clampLimit(limit, previewShows.length)).map(
    (show): TicketTailorShow => {
      const start = dateDaysFromNowAtHour(show.daysFromNow, show.hour);
      const eventType: TicketTailorEventType = show.eventType;
      const ageBadge: TicketTailorAgeBadge = show.ageBadge;

      return {
        id: show.id,
        title: show.title,
        description: show.description,
        startIso: start.toISOString(),
        endIso: null,
        dateLabel: formatShowDate(start.toISOString()),
        compactDateLabel: formatCompactShowDate(start.toISOString()),
        timeLabel: formatShowTime(start.toISOString()),
        imageUrl: show.imageUrl,
        thumbnailUrl: show.imageUrl,
        ticketTailorUrl: WRC_TICKETTAILOR_URL,
        eventType,
        eventTypeLabel: eventTypeLabels[eventType],
        ageBadge,
        ageBadgeLabel: ageBadgeLabels[ageBadge],
        isSoldOut: false,
        ticketsAvailable: true,
      };
    }
  );
}

function asRecord(value: unknown) {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function readString(
  record: Record<string, unknown> | null,
  key: string
): string {
  const value = record?.[key];
  return typeof value === "string" ? value.trim() : "";
}

function readDateIso(value: unknown): string | null {
  if (typeof value === "string") {
    return parseDateIso(value);
  }

  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const iso = readString(record, "iso");
  if (iso) {
    return parseDateIso(iso);
  }

  const unix = record.unix;
  if (typeof unix === "number" && Number.isFinite(unix)) {
    return new Date(unix * 1000).toISOString();
  }

  return null;
}

function parseDateIso(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function cleanDescription(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function detectEventType(text: string): TicketTailorEventType {
  const normalized = text.toLowerCase();

  if (normalized.includes("drag")) {
    return "drag";
  }
  if (normalized.includes("improv")) {
    return "improv";
  }
  if (normalized.includes("open mic")) {
    return "open_mic";
  }
  if (normalized.includes("headliner") || normalized.includes("feature")) {
    return "headliner";
  }
  if (normalized.includes("stand-up") || normalized.includes("stand up")) {
    return "stand_up";
  }

  return "other";
}

function detectAgeBadge(text: string): TicketTailorAgeBadge {
  const normalized = text.toLowerCase();

  if (normalized.includes("21+")) {
    return "21+";
  }
  if (normalized.includes("18+")) {
    return "18+";
  }

  return "all_ages";
}

function formatShowDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: WRC_TIME_ZONE,
  }).format(new Date(value));
}

function formatCompactShowDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: WRC_TIME_ZONE,
  }).format(new Date(value));
}

function formatShowTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: WRC_TIME_ZONE,
  }).format(new Date(value));
}

function dateDaysFromNowAtHour(daysFromNow: number, hour: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function clampLimit(value: number, max: number) {
  if (!Number.isFinite(value)) {
    return Math.min(6, max);
  }

  return Math.max(1, Math.min(Math.floor(value), max));
}
