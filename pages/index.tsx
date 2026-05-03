import type {
  TicketTailorShow,
  TicketTailorShowsPayload,
} from "@/lib/tickettailor/types";
import type { GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";

type Artist = {
  slug: string;
  name: string;
  role: string;
  image: string;
  bio: string;
  links: string[];
  clipStatus: string;
};

type Feature = {
  title: string;
  description: string;
  detail: string;
};

type AudienceLane = {
  title: string;
  text: string;
  rows: string[];
};

type AppTab = {
  name: string;
  title: string;
  text: string;
  status: string;
};

type HomeProps = {
  initialShowsPayload: TicketTailorShowsPayload;
};

const demoTableCode =
  process.env.NEXT_PUBLIC_DEMO_TABLE_CODE ?? "demo-t01-local";

const artists: Artist[] = [
  {
    slug: "rory-stone",
    name: "Rory Stone",
    role: "WRC photography and event media",
    image: "/wrc/act-rory.webp",
    bio: "Official WRC event photos give each show a real archive, promotional value, and a trusted source of stage images.",
    links: ["Photo gallery", "Event credits", "Social"],
    clipStatus: "Photo-first profile",
  },
  {
    slug: "featured-act",
    name: "Featured Act",
    role: "Touring comic profile",
    image: "/wrc/act-featured.webp",
    bio: "Clubs can review stage photos, credits, audience fit, and artist-approved clips before sending a booking request.",
    links: ["YouTube", "Instagram", "Booking"],
    clipStatus: "Clip allowed",
  },
  {
    slug: "wrc-regular",
    name: "WRC Regular",
    role: "Local favorite",
    image: "/wrc/act-glasses.webp",
    bio: "Regular performers can build a bookable profile that follows them from open mics to showcases and paid weekends.",
    links: ["TikTok", "Instagram", "Past sets"],
    clipStatus: "Clip approval needed",
  },
  {
    slug: "big-room-guest",
    name: "Big Room Guest",
    role: "Headliner-ready act",
    image: "/wrc/act-plaid.webp",
    bio: "Larger acts can showcase approved media, ticket history, travel preferences, and venue references in one place.",
    links: ["YouTube", "Website", "Request act"],
    clipStatus: "Artist controlled",
  },
];

const features: Feature[] = [
  {
    title: "Shows",
    description:
      "TicketTailor listings, show details, age badges, sold-out states, and a clear route to buy.",
    detail: "Live feed with preview fallback.",
  },
  {
    title: "Open Mic",
    description:
      "Comics sign up, hosts manage the lineup, and regulars build a history that follows them.",
    detail: "Turns stage time into a bookable record.",
  },
  {
    title: "Critique",
    description:
      "Material can be workshopped inside a moderated WRC community before it gets to the stage.",
    detail: "Useful for comics, contained for the room.",
  },
  {
    title: "Gallery",
    description:
      "Event albums open after the show so guests can share memories without filming during sets.",
    detail: "Photo windows protect the live experience.",
  },
  {
    title: "Silent Ordering",
    description:
      "Guests scan a table QR code and staff receive a quiet queue while POS payment stays manual.",
    detail: "More drink revenue, fewer interruptions.",
  },
  {
    title: "Archive",
    description:
      "Comedian profiles, credits, stage images, links, and WRC history become searchable.",
    detail: "A venue memory system, not just a flyer.",
  },
];

const audienceLanes: AudienceLane[] = [
  {
    title: "Fans",
    text: "A simple night-out flow from show discovery to tickets, table orders, etiquette, and post-show photos.",
    rows: ["Upcoming shows", "Table QR drinks", "Show Mode rules"],
  },
  {
    title: "Comedians",
    text: "A living profile with credits, approved media, open mic history, critique, and booking context.",
    rows: ["Act profile", "Open mic signups", "Material workshop"],
  },
  {
    title: "Club staff",
    text: "Operational surfaces for show demand, quiet ordering, lineup control, moderation, and event media.",
    rows: ["Order queue", "Host tools", "Moderated uploads"],
  },
];

const appTabs: AppTab[] = [
  {
    name: "Shows",
    title: "Tonight at WRC",
    text: "Browse upcoming shows, see the room rules, and move straight into tickets.",
    status: "On sale",
  },
  {
    name: "Open Mic",
    title: "Lineup builder",
    text: "Comics request a slot. Hosts keep confirmed acts, waitlist, and check-in in one place.",
    status: "5 min sets",
  },
  {
    name: "Critique",
    title: "Workshop board",
    text: "Material gets prompt-based notes and community comments before it reaches a live room.",
    status: "Moderated",
  },
  {
    name: "Gallery",
    title: "Event albums",
    text: "Uploads open after the show and close on a timer so the performance stays phone-light.",
    status: "48 hours",
  },
];

const eventPhotos = [
  "/wrc/stage-wide.webp",
  "/wrc/act-featured.webp",
  "/wrc/profile-moment.webp",
  "/wrc/act-glasses.webp",
  "/wrc/show-room.webp",
  "/wrc/act-plaid.webp",
];

const etiquetteGroups: { title: string; rules: string[] }[] = [
  {
    title: "Before the show",
    rules: [
      "Research the comic. You will laugh harder when you know what you walked into.",
      "Arrive early. The host is part of the show; the door slam is not.",
      "Silence your phone, then put it away. Vibrate is still loud.",
    ],
  },
  {
    title: "During the set",
    rules: [
      "No heckling. The comic has a script; you do not.",
      "No side conversations. Whispers carry further than you think.",
      "No filming. Bootlegs are how comics lose specials and clubs lose acts.",
      "Order quietly from the table QR code when you need a drink.",
    ],
  },
  {
    title: "If the comic talks to you",
    rules: [
      "Answer briefly. One sentence is plenty.",
      "Do not try to take over. Crowd work is the comic's instrument, not yours.",
      "Let the comic lead. They will come back to you if it is working.",
    ],
  },
];

export default function Home({ initialShowsPayload }: HomeProps) {
  const [showsPayload, setShowsPayload] = useState(initialShowsPayload);
  const featuredShow = showsPayload.shows[0] ?? null;

  useEffect(() => {
    let isActive = true;

    async function refreshShows() {
      try {
        const response = await fetch("/api/tickettailor/shows?limit=6");
        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as TicketTailorShowsPayload;
        if (isActive) {
          setShowsPayload(payload);
        }
      } catch {
        // Keep the statically generated payload.
      }
    }

    refreshShows();
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <>
      <Head>
        <title>WRC Comedy App</title>
        <meta
          name="description"
          content="WRC Comedy connects comedians, clubs, fans, ticketing, silent ordering, galleries, and show etiquette."
        />
      </Head>

      <main className="min-h-screen bg-wrc-background text-white">
        <SiteNav />
        <Hero featuredShow={featuredShow} />
        <AppExperience featuredShow={featuredShow} />
        <UpcomingShows payload={showsPayload} />
        <AudienceLanes />
        <SilentOrdering featuredShow={featuredShow} />
        <ShowEtiquette />
        <EventWall />
        <ComedianForums />
        <ContestFit />
      </main>
    </>
  );
}

function SiteNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-wrc-background/92 backdrop-blur">
      <nav className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        <a href="#" className="group inline-flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-wrc-primary text-sm font-black text-white">
            W
          </span>
          <span>
            <span className="block text-sm font-black">WRC Comedy</span>
            <span className="block text-xs font-semibold text-white/48">
              West River Comedy Club
            </span>
          </span>
        </a>
        <div className="hidden items-center gap-5 text-sm font-bold text-white/68 md:flex">
          <a href="#app" className="hover:text-white">
            App
          </a>
          <a href="#shows" className="hover:text-white">
            Shows
          </a>
          <a href="#ordering" className="hover:text-white">
            Ordering
          </a>
          <a href="#etiquette" className="hover:text-white">
            Etiquette
          </a>
          <a href="#past-acts" className="hover:text-white">
            Forums
          </a>
        </div>
        <a
          href={`/order/${demoTableCode}`}
          className="inline-flex min-h-10 items-center justify-center rounded-[8px] bg-white px-4 text-sm font-black text-wrc-background"
        >
          Table Order
        </a>
      </nav>
    </header>
  );
}

function Hero({ featuredShow }: { featuredShow: TicketTailorShow | null }) {
  return (
    <section className="relative isolate overflow-hidden bg-wrc-background">
      <img
        src="/wrc/stage-wide.webp"
        alt="Comedian performing at West River Comedy Club"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/72" />
      <div className="relative mx-auto grid min-h-[72svh] max-w-7xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_400px] lg:items-end lg:px-10 lg:py-12">
        <div className="max-w-4xl">
          <p className="text-sm font-black uppercase text-wrc-secondary">
            West River Comedy Club
          </p>
          <h1 className="mt-4 text-5xl font-black leading-[1.02] sm:text-6xl lg:text-7xl">
            WRC Comedy App
          </h1>
          <p className="mt-5 max-w-2xl text-xl leading-8 text-white/82">
            A club operating system for live comedy: shows, tickets, open mic,
            comedian profiles, event galleries, table ordering, and room rules.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#app"
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-wrc-primary px-5 text-sm font-black text-white"
            >
              View App Flow
            </a>
            <a
              href="#shows"
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-white/28 px-5 text-sm font-black text-white"
            >
              Upcoming Shows
            </a>
            <a
              href="/staff/orders"
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-white/28 px-5 text-sm font-black text-white"
            >
              Staff Queue
            </a>
          </div>
          <div className="mt-8 grid max-w-3xl grid-cols-3 gap-2 sm:gap-3">
            <HeroMetric label="Native app" value="6 tabs" />
            <HeroMetric label="Table code" value={demoTableCode} />
            <HeroMetric
              label="Next show"
              value={featuredShow?.compactDateLabel ?? "Preview"}
            />
          </div>
        </div>

        <HeroShowCard featuredShow={featuredShow} />
      </div>
    </section>
  );
}

function HeroMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-white/12 bg-white/[0.07] p-3 backdrop-blur sm:p-4">
      <p className="text-[11px] font-bold uppercase text-white/50 sm:text-xs">
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-black text-white sm:text-lg">
        {value}
      </p>
    </div>
  );
}

function HeroShowCard({
  featuredShow,
}: {
  featuredShow: TicketTailorShow | null;
}) {
  return (
    <aside className="hidden w-full rounded-[8px] border border-white/14 bg-wrc-surface/92 p-4 shadow-2xl lg:block">
      <div className="overflow-hidden rounded-[8px] border border-white/10 bg-wrc-background">
        <div className="relative aspect-[16/10]">
          <img
            src={featuredShow?.imageUrl || "/wrc/show-room.webp"}
            alt={
              featuredShow
                ? `${featuredShow.title} show image`
                : "Audience watching a comedy show at WRC"
            }
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-black/42" />
          <div className="absolute bottom-4 left-4 right-4">
            <p className="text-xs font-black uppercase text-wrc-secondary">
              {featuredShow
                ? `${featuredShow.compactDateLabel} at ${featuredShow.timeLabel}`
                : "Tonight at 8:00"}
            </p>
            <h2 className="mt-2 text-2xl font-black leading-tight">
              {featuredShow?.title ?? "Friday Night Stand-Up"}
            </h2>
          </div>
        </div>
        <div className="grid gap-3 p-4">
          <PhoneRow
            title="Tickets"
            value={featuredShow?.isSoldOut ? "Waitlist" : "On sale"}
          />
          <PhoneRow title="Show Mode" value="On during sets" />
          <PhoneRow title="Table QR" value={demoTableCode} />
          <a
            href={featuredShow?.ticketTailorUrl ?? "#shows"}
            target={featuredShow ? "_blank" : undefined}
            rel={featuredShow ? "noreferrer" : undefined}
            className="inline-flex min-h-12 items-center justify-center rounded-[8px] bg-wrc-primary px-5 text-sm font-black text-white"
          >
            {featuredShow ? "Get Tickets" : "See Shows"}
          </a>
        </div>
      </div>
    </aside>
  );
}

function AppExperience({
  featuredShow,
}: {
  featuredShow: TicketTailorShow | null;
}) {
  return (
    <section
      id="app"
      className="scroll-mt-16 border-t border-white/10 bg-[#111111] px-5 py-16 sm:px-8 lg:px-10"
    >
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_420px] lg:items-start">
        <div>
          <p className="text-sm font-black uppercase text-wrc-secondary">
            Product Surface
          </p>
          <h2 className="mt-3 max-w-4xl text-3xl font-black leading-tight sm:text-5xl">
            The app is built around the actual comedy night, not a generic
            social feed.
          </h2>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-white/68">
            WRC needs a tight loop: sell the show, protect the room, help comics
            grow, and give staff tools that do not interrupt the set.
          </p>

          <div className="mt-9 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {features.map((feature) => (
              <FeatureCard key={feature.title} feature={feature} />
            ))}
          </div>
        </div>

        <AppPhonePreview featuredShow={featuredShow} />
      </div>
    </section>
  );
}

function FeatureCard({ feature }: { feature: Feature }) {
  return (
    <article className="rounded-[8px] border border-white/10 bg-white/[0.06] p-5">
      <h3 className="text-lg font-black">{feature.title}</h3>
      <p className="mt-3 text-sm leading-6 text-white/66">
        {feature.description}
      </p>
      <p className="mt-4 text-sm font-black text-wrc-secondary">
        {feature.detail}
      </p>
    </article>
  );
}

function AppPhonePreview({
  featuredShow,
}: {
  featuredShow: TicketTailorShow | null;
}) {
  return (
    <aside className="mx-auto w-full max-w-[390px] rounded-[30px] border border-white/18 bg-[#050505] p-3 shadow-2xl lg:sticky lg:top-24">
      <div className="overflow-hidden rounded-[24px] border border-white/12 bg-[#111111]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-xs font-bold text-white/46">WRC Comedy</p>
            <h3 className="text-xl font-black">Shows</h3>
          </div>
          <span className="rounded-[8px] bg-wrc-primary px-3 py-2 text-xs font-black">
            Live
          </span>
        </div>

        <div className="p-4">
          <div className="relative overflow-hidden rounded-[8px]">
            <img
              src={featuredShow?.imageUrl || "/wrc/show-room.webp"}
              alt={
                featuredShow
                  ? `${featuredShow.title} show image`
                  : "WRC comedy room"
              }
              className="h-44 w-full object-cover"
            />
            <div className="absolute inset-0 bg-black/48" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-xs font-black uppercase text-wrc-secondary">
                {featuredShow
                  ? `${featuredShow.compactDateLabel} at ${featuredShow.timeLabel}`
                  : "Tonight at 8:00"}
              </p>
              <p className="mt-1 text-2xl font-black leading-tight">
                {featuredShow?.title ?? "WRC Showcase"}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2">
            {appTabs.map((tab) => (
              <div
                key={tab.name}
                className="rounded-[8px] bg-white/[0.06] px-2 py-3 text-center"
              >
                <p className="text-[11px] font-black text-white/72">
                  {tab.name}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {appTabs.map((tab) => (
              <article
                key={tab.title}
                className="rounded-[8px] border border-white/10 bg-white/[0.04] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-black">{tab.title}</p>
                    <p className="mt-1 text-xs leading-5 text-white/56">
                      {tab.text}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-[8px] bg-wrc-secondary px-2 py-1 text-[11px] font-black text-wrc-background">
                    {tab.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

function UpcomingShows({ payload }: { payload: TicketTailorShowsPayload }) {
  const sourceLabel =
    payload.source === "live" ? "Live TicketTailor feed" : "Preview schedule";

  return (
    <>
      {payload.source === "live" ? (
        <ShowsStructuredData shows={payload.shows} />
      ) : null}
      <section
        id="shows"
        className="scroll-mt-16 bg-[#f6f1e8] px-5 py-16 text-[#111111] sm:px-8 lg:px-10"
      >
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-7 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <p className="text-sm font-black uppercase text-[#9f2d20]">
                Upcoming Shows
              </p>
              <h2 className="mt-3 max-w-4xl text-3xl font-black leading-tight sm:text-5xl">
                Pick a night, grab a ticket, and know the room before you walk
                in.
              </h2>
            </div>
            <div className="lg:justify-self-end">
              <p className="inline-flex rounded-[8px] bg-[#111111] px-4 py-3 text-sm font-black text-white">
                {sourceLabel}
              </p>
            </div>
          </div>

          {payload.notice ? (
            <p className="mt-6 rounded-[8px] border border-black/10 bg-white p-4 text-sm font-bold text-black/64">
              {payload.notice}
            </p>
          ) : null}

          {payload.shows.length === 0 ? (
            <div className="mt-8 rounded-[8px] border border-black/10 bg-white p-6 text-base font-semibold text-black/70">
              No shows are posted right now.
            </div>
          ) : (
            <div className="mt-9 grid gap-5 lg:grid-cols-3">
              {payload.shows.map((show) => (
                <ShowCard key={show.id} show={show} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function ShowCard({ show }: { show: TicketTailorShow }) {
  const imageUrl = show.imageUrl || show.thumbnailUrl || "/wrc/show-room.webp";

  return (
    <article className="overflow-hidden rounded-[8px] border border-black/10 bg-white shadow-sm">
      <div className="relative aspect-[4/3] bg-[#111111]">
        <img
          src={imageUrl}
          alt={`${show.title} show image`}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-[8px] bg-white px-3 py-2 text-xs font-black uppercase text-[#111111]">
            {show.eventTypeLabel}
          </span>
          <span className="rounded-[8px] bg-wrc-secondary px-3 py-2 text-xs font-black uppercase text-[#111111]">
            {show.ageBadgeLabel}
          </span>
        </div>
      </div>

      <div className="p-5">
        <time
          dateTime={show.startIso}
          className="text-sm font-black uppercase text-[#9f2d20]"
        >
          {show.dateLabel} at {show.timeLabel}
        </time>
        <h3 className="mt-3 text-2xl font-black leading-tight">
          {show.title}
        </h3>
        <p className="mt-3 line-clamp-3 min-h-18 text-sm leading-6 text-black/66">
          {show.description ||
            "A West River Comedy Club show with tickets available through TicketTailor."}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span
            className={`rounded-[8px] px-3 py-2 text-xs font-black uppercase ${
              show.isSoldOut
                ? "bg-[#111111] text-white"
                : "bg-wrc-primary text-white"
            }`}
          >
            {show.isSoldOut ? "Waitlist" : "Tickets Available"}
          </span>
          <a
            href={show.ticketTailorUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-10 items-center justify-center rounded-[8px] border border-black/12 px-4 text-sm font-black text-[#111111]"
          >
            Get Tickets
          </a>
        </div>
      </div>
    </article>
  );
}

function AudienceLanes() {
  return (
    <section className="bg-wrc-background px-5 py-16 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-3xl">
          <p className="text-sm font-black uppercase text-wrc-secondary">
            Designed For The Room
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
            One venue has three different jobs to satisfy every night.
          </h2>
        </div>
        <div className="mt-9 grid gap-4 lg:grid-cols-3">
          {audienceLanes.map((lane) => (
            <article
              key={lane.title}
              className="rounded-[8px] border border-white/10 bg-white/[0.06] p-5"
            >
              <h3 className="text-2xl font-black">{lane.title}</h3>
              <p className="mt-3 text-sm leading-6 text-white/66">
                {lane.text}
              </p>
              <div className="mt-5 grid gap-2">
                {lane.rows.map((row) => (
                  <p
                    key={row}
                    className="rounded-[8px] bg-wrc-surface-elevated px-4 py-3 text-sm font-bold text-white/78"
                  >
                    {row}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function SilentOrdering({
  featuredShow,
}: {
  featuredShow: TicketTailorShow | null;
}) {
  return (
    <section
      id="ordering"
      className="scroll-mt-16 bg-[#111111] px-5 py-16 text-white sm:px-8 lg:px-10"
    >
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
        <div>
          <p className="text-sm font-black uppercase text-wrc-secondary">
            Silent Ordering
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
            Drinks move without lighting up the room.
          </h2>
          <p className="mt-5 text-lg leading-8 text-white/68">
            A table QR code creates the guest order. Staff see the queue, update
            status, and keep final payment in the venue POS.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={`/order/${demoTableCode}`}
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-wrc-primary px-5 text-sm font-black text-white"
            >
              Try Guest Order
            </a>
            <a
              href="/staff/orders"
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-white/18 px-5 text-sm font-black text-white"
            >
              Open Staff Queue
            </a>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[8px] border border-white/10 bg-white/[0.06] p-5">
            <p className="text-sm font-black text-wrc-secondary">Guest QR</p>
            <h3 className="mt-2 text-2xl font-black">Table order</h3>
            <div className="mt-5 space-y-3">
              <PhoneRow title="Table" value={demoTableCode} />
              <PhoneRow
                title="Show"
                value={featuredShow?.title ?? "WRC Showcase"}
              />
              <PhoneRow title="Payment" value="Handled by staff" />
              <div className="rounded-[8px] bg-wrc-primary p-4 text-center text-sm font-black text-white">
                Scan. Order. Screen down. Laugh first.
              </div>
            </div>
          </div>

          <div className="rounded-[8px] border border-white/10 bg-white/[0.06] p-5">
            <p className="text-sm font-black text-wrc-secondary">Bar View</p>
            <h3 className="mt-2 text-2xl font-black">Order queue</h3>
            <div className="mt-5 space-y-3">
              <OrderQueueRow table="Table 1" total="$24.00" status="New" />
              <OrderQueueRow table="Table 4" total="$18.00" status="Making" />
              <OrderQueueRow table="Bar" total="$9.00" status="Ready" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function OrderQueueRow({
  table,
  total,
  status,
}: {
  table: string;
  total: string;
  status: string;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-3 rounded-[8px] bg-wrc-background p-4">
      <div>
        <p className="font-black">{table}</p>
        <p className="mt-1 text-sm text-white/52">{status}</p>
      </div>
      <p className="font-black text-wrc-secondary">{total}</p>
    </div>
  );
}

function ShowEtiquette() {
  return (
    <section
      id="etiquette"
      className="scroll-mt-16 bg-[#f6f1e8] px-5 py-16 text-[#111111] sm:px-8 lg:px-10"
    >
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_420px] lg:items-start">
        <div>
          <p className="text-sm font-black uppercase text-[#9f2d20]">
            Show Mode Etiquette
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
            Heckling is not crowd work.
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-black/68">
            The room only works because everyone in it agrees to make it work.
            WRC makes the rules visible before the show, then keeps phones out
            of the performance.
          </p>

          <ol className="mt-8 grid gap-4 lg:grid-cols-3">
            {etiquetteGroups.map((group) => (
              <li
                key={group.title}
                className="rounded-[8px] border border-black/10 bg-white p-5"
              >
                <p className="text-sm font-black uppercase text-[#9f2d20]">
                  {group.title}
                </p>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-black/70">
                  {group.rules.map((rule) => (
                    <li key={rule} className="grid grid-cols-[10px_1fr] gap-3">
                      <span
                        aria-hidden
                        className="mt-2 h-2 w-2 rounded-full bg-wrc-primary"
                      />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-[8px] bg-wrc-background p-5 text-white">
          <p className="text-sm font-black text-wrc-secondary">House Rules</p>
          <h3 className="mt-2 text-3xl font-black">Show Mode</h3>
          <div className="mt-5 space-y-3">
            <PhoneRow title="Phones" value="Away during sets" />
            <PhoneRow title="Filming" value="No" />
            <PhoneRow title="Heckling" value="No" />
            <PhoneRow title="Crowd work" value="Only when invited" />
          </div>
          <p className="mt-5 rounded-[8px] bg-wrc-primary p-4 text-sm font-black text-white">
            Disruptive talking, heckling, or filming can lead to removal
            without refund.
          </p>
        </div>
      </div>
    </section>
  );
}

function EventWall() {
  return (
    <section className="bg-white px-5 py-16 text-[#111111] sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div>
          <p className="text-sm font-black uppercase text-[#9f2d20]">
            Event Gallery
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
            The event wall opens after the show, not during the set.
          </h2>
          <p className="mt-5 text-lg leading-8 text-black/68">
            WRC photos anchor the album. Verified ticket holders can upload
            after the show for 48 hours, then the event locks into a shareable
            memory wall.
          </p>
          <div className="mt-7 grid gap-3 text-sm font-bold sm:grid-cols-2">
            <div className="rounded-[8px] bg-[#f6f1e8] p-4">
              Uploads open after the show
            </div>
            <div className="rounded-[8px] bg-[#f6f1e8] p-4">
              Verified ticket holders only
            </div>
            <div className="rounded-[8px] bg-[#f6f1e8] p-4">
              48-hour upload window
            </div>
            <div className="rounded-[8px] bg-[#f6f1e8] p-4">
              AI nudity moderation
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {eventPhotos.map((photo, index) => (
            <img
              key={photo}
              src={photo}
              alt={`WRC event memory wall photo ${index + 1}`}
              className={`h-full min-h-36 w-full rounded-[8px] object-cover ${
                index === 0 || index === 4
                  ? "col-span-2 row-span-2"
                  : "aspect-[4/5]"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function ComedianForums() {
  return (
    <section
      id="past-acts"
      className="scroll-mt-16 bg-[#f6f1e8] px-5 py-16 text-[#111111] sm:px-8 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-3xl">
            <p className="text-sm font-black uppercase text-[#9f2d20]">
              Comedian Forums
            </p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
              Every WRC act gets a profile and moderated discussion space.
            </h2>
            <p className="mt-5 text-lg leading-8 text-black/68">
              Fans can revisit who they saw. Clubs can evaluate who fits their
              room. Comedians get a living portfolio plus a forum they control.
            </p>
          </div>
          <Link
            href="/comedians"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#111111] px-5 text-sm font-black text-white"
          >
            Open Forums
          </Link>
        </div>

        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {artists.map((artist) => (
            <Link
              key={artist.name}
              href={`/comedians/${artist.slug}`}
              className="group overflow-hidden rounded-[8px] border border-black/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <img
                src={artist.image}
                alt={`${artist.name} profile image`}
                className="h-72 w-full object-cover"
              />
              <div className="p-5">
                <p className="text-xs font-black uppercase text-[#9f2d20]">
                  {artist.role}
                </p>
                <h3 className="mt-2 text-2xl font-black group-hover:text-[#9f2d20]">
                  {artist.name}
                </h3>
                <p className="mt-3 text-sm leading-6 text-black/66">
                  {artist.bio}
                </p>
                <p className="mt-4 rounded-[8px] bg-[#111111] px-3 py-2 text-xs font-bold text-white">
                  {artist.clipStatus}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {artist.links.map((link) => (
                    <span
                      key={link}
                      className="rounded-[8px] border border-black/12 px-3 py-2 text-xs font-bold text-black/72"
                    >
                      {link}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContestFit() {
  return (
    <section className="bg-wrc-background px-5 py-16 text-white sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-black uppercase text-wrc-secondary">
          Prototype Scope
        </p>
        <h2 className="mt-3 max-w-4xl text-3xl font-black leading-tight sm:text-5xl">
          The pitch is bigger than tickets: WRC grows the live comedy economy.
        </h2>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            [
              "30%",
              "Tech work",
              "Roles, booking, ticketing, Show Mode, drinks, photos, and artist media.",
            ],
            [
              "20%",
              "Solution fit",
              "Direct pain for comedians, owners, fans, and staff.",
            ],
            [
              "20%",
              "Market viability",
              "Tickets, bookings, drinks, promotion, and repeat attendance.",
            ],
            [
              "20%",
              "Impact and growth",
              "Starts with comedy, expands to live arts and venue media.",
            ],
            [
              "10%",
              "Presentation",
              "People need to laugh. WRC protects the room that makes that possible.",
            ],
          ].map(([score, title, text]) => (
            <article
              key={title}
              className="rounded-[8px] border border-white/10 bg-white/[0.06] p-5"
            >
              <p className="text-3xl font-black text-wrc-secondary">{score}</p>
              <h3 className="mt-3 text-lg font-black">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/64">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PhoneRow({ title, value }: { title: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[8px] border border-white/10 bg-white/[0.05] px-4 py-3">
      <span className="text-sm font-bold">{title}</span>
      <span className="break-words text-right text-sm text-white/62">
        {value}
      </span>
    </div>
  );
}

function ShowsStructuredData({ shows }: { shows: TicketTailorShow[] }) {
  if (shows.length === 0) {
    return null;
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: shows.map((show, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Event",
        name: show.title,
        description: show.description,
        startDate: show.startIso,
        endDate: show.endIso ?? undefined,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        image:
          show.imageUrl && show.imageUrl.startsWith("http")
            ? [show.imageUrl]
            : undefined,
        location: {
          "@type": "Place",
          name: "West River Comedy Club",
          address: {
            "@type": "PostalAddress",
            streetAddress: "632 1/2 St. Joseph St.",
            addressLocality: "Rapid City",
            addressRegion: "SD",
            addressCountry: "US",
          },
        },
        offers: {
          "@type": "Offer",
          url: show.ticketTailorUrl,
          availability: show.isSoldOut
            ? "https://schema.org/SoldOut"
            : "https://schema.org/InStock",
        },
      },
    })),
  };

  return (
    <Head>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </Head>
  );
}

export const getStaticProps: GetStaticProps<HomeProps> = async () => {
  const { getTicketTailorShowsPayload } = await import(
    "@/lib/tickettailor/client"
  );

  return {
    props: {
      initialShowsPayload: await getTicketTailorShowsPayload({ limit: 6 }),
    },
    revalidate: 300,
  };
};
