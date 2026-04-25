export type TicketTailorEventType =
  | "stand_up"
  | "drag"
  | "improv"
  | "open_mic"
  | "headliner"
  | "other";

export type TicketTailorAgeBadge = "all_ages" | "18+" | "21+";

export type TicketTailorShow = {
  id: string;
  title: string;
  description: string;
  startIso: string;
  endIso: string | null;
  dateLabel: string;
  compactDateLabel: string;
  timeLabel: string;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  ticketTailorUrl: string;
  eventType: TicketTailorEventType;
  eventTypeLabel: string;
  ageBadge: TicketTailorAgeBadge;
  ageBadgeLabel: string;
  isSoldOut: boolean;
  ticketsAvailable: boolean;
};

export type TicketTailorShowsPayload = {
  shows: TicketTailorShow[];
  source: "live" | "preview";
  generatedAt: string;
  notice: string | null;
};
