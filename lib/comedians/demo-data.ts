import type { ComedianAct, ThreadWithPosts } from "./types";

export const demoActs: ComedianAct[] = [
  {
    id: "demo-act-rory-stone",
    slug: "rory-stone",
    name: "Rory Stone",
    role: "WRC photography and event media",
    bio: "Official WRC event photos give each show a real archive, promotional value, and a trusted source of stage images.",
    imageUrl: "/wrc/act-rory.webp",
    clipStatus: "Photo-first profile",
    forumEnabled: true,
    links: [
      { platform: "Photo gallery", url: "#" },
      { platform: "Event credits", url: "#" },
      { platform: "Social", url: "#" },
    ],
    wrcHistory: [
      {
        id: "demo-history-rory-gallery",
        showTitle: "WRC Showcase Photo Set",
        dateLabel: "Local demo",
        eventType: "gallery",
        sourceNote: "Seeded event media profile",
      },
    ],
    eventTypes: ["gallery", "event_media"],
  },
  {
    id: "demo-act-featured-act",
    slug: "featured-act",
    name: "Featured Act",
    role: "Touring comic profile",
    bio: "Clubs can review stage photos, credits, audience fit, and artist-approved clips before sending a booking request.",
    imageUrl: "/wrc/act-featured.webp",
    clipStatus: "Clip allowed",
    forumEnabled: true,
    links: [
      { platform: "YouTube", url: "#" },
      { platform: "Instagram", url: "#" },
      { platform: "Booking", url: "#" },
    ],
    wrcHistory: [
      {
        id: "demo-history-featured-weekend",
        showTitle: "Friday Night Feature",
        dateLabel: "Local demo",
        eventType: "stand_up",
        sourceNote: "Seeded touring profile",
      },
    ],
    eventTypes: ["stand_up", "headliner"],
  },
  {
    id: "demo-act-wrc-regular",
    slug: "wrc-regular",
    name: "WRC Regular",
    role: "Local favorite",
    bio: "Regular performers can build a bookable profile that follows them from open mics to showcases and paid weekends.",
    imageUrl: "/wrc/act-glasses.webp",
    clipStatus: "Clip approval needed",
    forumEnabled: true,
    links: [
      { platform: "TikTok", url: "#" },
      { platform: "Instagram", url: "#" },
      { platform: "Past sets", url: "#" },
    ],
    wrcHistory: [
      {
        id: "demo-history-regular-open-mic",
        showTitle: "WRC Open Mic",
        dateLabel: "Local demo",
        eventType: "open_mic",
        sourceNote: "Seeded local regular profile",
      },
    ],
    eventTypes: ["open_mic", "showcase"],
  },
  {
    id: "demo-act-big-room-guest",
    slug: "big-room-guest",
    name: "Big Room Guest",
    role: "Headliner-ready act",
    bio: "Larger acts can showcase approved media, ticket history, travel preferences, and venue references in one place.",
    imageUrl: "/wrc/act-plaid.webp",
    clipStatus: "Artist controlled",
    forumEnabled: true,
    links: [
      { platform: "YouTube", url: "#" },
      { platform: "Website", url: "#" },
      { platform: "Request act", url: "#" },
    ],
    wrcHistory: [
      {
        id: "demo-history-big-room-showcase",
        showTitle: "Saturday Headliner Showcase",
        dateLabel: "Local demo",
        eventType: "headliner",
        sourceNote: "Seeded headliner-ready profile",
      },
    ],
    eventTypes: ["stand_up", "headliner"],
  },
];

const createdAt = "2026-04-25T20:00:00.000Z";

export const demoThreadsByActId: Record<string, ThreadWithPosts[]> = {
  "demo-act-rory-stone": [
    {
      id: "demo-thread-rory-photo-policy",
      actId: "demo-act-rory-stone",
      authorName: "WRC fan",
      title: "Where do event photos show up?",
      body: "I like that the room gets documented without everyone filming during the set.",
      status: "approved",
      createdAt,
      updatedAt: createdAt,
      posts: [
        {
          id: "demo-post-rory-photo-policy",
          threadId: "demo-thread-rory-photo-policy",
          authorName: "WRC staff",
          body: "The gallery opens after the show so guests can share the night without lighting up the room.",
          status: "approved",
          createdAt,
          updatedAt: createdAt,
        },
      ],
    },
  ],
  "demo-act-featured-act": [
    {
      id: "demo-thread-featured-booking",
      actId: "demo-act-featured-act",
      authorName: "Room booker",
      title: "Good fit for a showcase slot",
      body: "The profile makes it easy to see clips, credits, and the kind of room this act fits.",
      status: "approved",
      createdAt,
      updatedAt: createdAt,
      posts: [],
    },
  ],
  "demo-act-wrc-regular": [
    {
      id: "demo-thread-regular-open-mic",
      actId: "demo-act-wrc-regular",
      authorName: "Open mic host",
      title: "Strong local regular",
      body: "This is the kind of profile that turns repeat stage time into a real booking record.",
      status: "approved",
      createdAt,
      updatedAt: createdAt,
      posts: [],
    },
  ],
  "demo-act-big-room-guest": [
    {
      id: "demo-thread-big-room-reference",
      actId: "demo-act-big-room-guest",
      authorName: "Club owner",
      title: "Headliner-ready materials",
      body: "Having travel notes, audience fit, and approved media together makes the request process clearer.",
      status: "approved",
      createdAt,
      updatedAt: createdAt,
      posts: [
        {
          id: "demo-post-big-room-reference",
          threadId: "demo-thread-big-room-reference",
          authorName: "WRC staff",
          body: "The live version can attach verified show history and venue references once Supabase is connected.",
          status: "approved",
          createdAt,
          updatedAt: createdAt,
        },
      ],
    },
  ],
};
