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

type HomeProps = {
  initialShowsPayload: TicketTailorShowsPayload;
};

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
    title: "Comedians Find Work",
    description:
      "Profiles show availability, location, credits, stage photos, approved clips, and booking preferences.",
    detail: "Turns word-of-mouth into a searchable talent network.",
  },
  {
    title: "Clubs Find Acts",
    description:
      "Owners can discover local regulars, compare fit, review past events, and request a date without chasing messages.",
    detail: "Reduces booking friction for every room size.",
  },
  {
    title: "Silent Drink Ordering",
    description:
      "Guests scan a table QR code, choose drinks, and send the order to staff without lighting up the room.",
    detail: "Bartenders see the queue and process payment in POS.",
  },
  {
    title: "Phones Respect The Room",
    description:
      "Show Mode limits phone use during sets, then opens photo sharing after the event ends.",
    detail: "Full house rules in Show Etiquette below.",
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

export default function Home({ initialShowsPayload }: HomeProps) {
  const [showsPayload, setShowsPayload] = useState(initialShowsPayload);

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
          content="WRC Comedy connects comedians, clubs, and fans while protecting the live comedy experience."
        />
      </Head>

      <main className="min-h-screen bg-[#f7f2e8] text-[#111111]">
        <Hero />
        <ProblemSection />
        <AppExperience featuredShow={showsPayload.shows[0] ?? null} />
        <UpcomingShows payload={showsPayload} />
        <ShowEtiquette />
        <EventWall />
        <ComedianForums />
        <ContestFit />
      </main>
    </>
  );
}

function Hero() {
  return (
    <section className="relative min-h-[88vh] overflow-hidden bg-black text-white">
      <img
        src="/wrc/stage-wide.webp"
        alt="Comedian performing at West River Comedy Club"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/62" />
      <div className="relative mx-auto flex min-h-[88vh] max-w-6xl flex-col justify-end px-5 pb-14 pt-24 sm:px-8 lg:px-10">
        <p className="mb-4 max-w-xl text-sm font-semibold uppercase text-[#f6b443]">
          West River Comedy Club
        </p>
        <h1 className="max-w-4xl text-5xl font-black leading-[1.02] sm:text-6xl lg:text-7xl">
          WRC Comedy
        </h1>
        <p className="mt-5 max-w-2xl text-xl leading-8 text-white/88">
          A live comedy app that helps comedians get booked, clubs fill rooms,
          fans laugh more, and phones stay out of the show.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#app"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#e94f37] px-5 text-sm font-bold text-white"
          >
            View App Flow
          </a>
          <a
            href="#etiquette"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-white/45 px-5 text-sm font-bold text-white"
          >
            Show Etiquette
          </a>
          <a
            href="#past-acts"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-white/45 px-5 text-sm font-bold text-white"
          >
            Explore Forums
          </a>
          <a
            href="/order/wrc-t01-a8k2"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-white/45 px-5 text-sm font-bold text-white"
          >
            Try Table Order
          </a>
        </div>
      </div>
    </section>
  );
}

function ProblemSection() {
  return (
    <section className="border-y border-black/10 bg-[#f7f2e8] px-5 py-14 sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
        <div>
          <p className="text-sm font-bold uppercase text-[#9f2d20]">
            The Pain
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
            Live comedy needs better infrastructure without hurting the room.
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Comedians", "Need paid stage time, proof, and discoverability."],
            ["Club owners", "Need reliable acts, drink revenue, and full seats."],
            ["Fans", "Need a simple night out and a phone-light room."],
          ].map(([title, text]) => (
            <article
              key={title}
              className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm"
            >
              <h3 className="text-lg font-black">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-black/68">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AppExperience({
  featuredShow,
}: {
  featuredShow: TicketTailorShow | null;
}) {
  return (
    <section id="app" className="bg-[#111111] px-5 py-16 text-white sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_420px] lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase text-[#f6b443]">
            Core App
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
            One app for booking, tickets, drinks, and show etiquette.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-[8px] border border-white/12 bg-white/[0.06] p-5"
              >
                <h3 className="text-lg font-black">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/72">
                  {feature.description}
                </p>
                <p className="mt-4 text-sm font-bold text-[#f6b443]">
                  {feature.detail}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="/order/wrc-t01-a8k2"
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#e94f37] px-5 text-sm font-black text-white"
            >
              Guest QR Demo
            </a>
            <a
              href="/staff/orders"
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-white/18 px-5 text-sm font-black text-white"
            >
              Staff Queue
            </a>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[390px] rounded-[30px] border border-white/20 bg-[#050505] p-3 shadow-2xl">
          <div className="overflow-hidden rounded-[24px] border border-white/12 bg-[#161616]">
            <div className="relative h-52">
              <img
                src="/wrc/show-room.webp"
                alt="Audience watching a comedy show at WRC"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-black/38" />
              <div className="absolute bottom-4 left-4 right-4">
                <p className="text-xs font-bold uppercase text-[#f6b443]">
                  {featuredShow
                    ? `${featuredShow.compactDateLabel} at ${featuredShow.timeLabel}`
                    : "Tonight at 8:00"}
                </p>
                <h3 className="mt-1 text-2xl font-black">
                  {featuredShow?.title ?? "WRC Showcase"}
                </h3>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <PhoneRow title="Show Mode" value="On during sets" />
              <PhoneRow
                title="Tickets"
                value={featuredShow?.isSoldOut ? "Waitlist" : "On sale"}
              />
              <PhoneRow
                title="Room"
                value={featuredShow?.ageBadgeLabel ?? "21+"}
              />
              <PhoneRow title="Table QR" value="wrc-t01-a8k2" />
              <div className="rounded-[8px] bg-[#e94f37] p-4 text-center text-sm font-black text-white">
                Scan. Order. Screen down. Laugh first.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PhoneRow({ title, value }: { title: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-[8px] border border-white/10 bg-white/[0.04] px-4 py-3">
      <span className="text-sm font-bold">{title}</span>
      <span className="text-sm text-white/64">{value}</span>
    </div>
  );
}

function UpcomingShows({ payload }: { payload: TicketTailorShowsPayload }) {
  const sourceLabel =
    payload.source === "live" ? "Live TicketTailor feed" : "Preview schedule";

  return (
    <>
      <ShowsStructuredData shows={payload.shows} />
      <section id="shows" className="bg-white px-5 py-16 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-7 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <p className="text-sm font-bold uppercase text-[#9f2d20]">
                Upcoming Shows
              </p>
              <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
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

          {payload.shows.length === 0 ? (
            <div className="mt-8 rounded-[8px] border border-black/10 bg-[#f7f2e8] p-6 text-base font-semibold text-black/70">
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
    <article className="overflow-hidden rounded-[8px] border border-black/10 bg-[#f7f2e8] shadow-sm">
      <div className="relative h-56 bg-[#111111]">
        <img
          src={imageUrl}
          alt={`${show.title} show image`}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-[8px] bg-white px-3 py-2 text-xs font-black uppercase text-[#111111]">
            {show.eventTypeLabel}
          </span>
          <span className="rounded-[8px] bg-[#f6b443] px-3 py-2 text-xs font-black uppercase text-[#111111]">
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
        <p className="mt-3 line-clamp-4 min-h-24 text-sm leading-6 text-black/66">
          {show.description ||
            "A West River Comedy Club show with tickets available through TicketTailor."}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span
            className={`rounded-[8px] px-3 py-2 text-xs font-black uppercase ${
              show.isSoldOut
                ? "bg-[#111111] text-white"
                : "bg-[#e94f37] text-white"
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
      "Do not try to take over. Crowd work is the comic’s instrument, not yours.",
      "Let the comic lead. They will come back to you if it is working.",
    ],
  },
];

function ShowEtiquette() {
  return (
    <section
      id="etiquette"
      className="bg-[#111111] px-5 py-16 text-white sm:px-8 lg:px-10"
    >
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_420px] lg:items-start">
        <div>
          <p className="text-sm font-bold uppercase text-[#f6b443]">
            Show Mode &mdash; Etiquette
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
            Heckling is not crowd work.
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-white/72">
            The room only works because everyone in it agrees to make it work.
            Show Mode is your half of the deal &mdash; what the app turns off so
            the show stays on.
          </p>

          <ol className="mt-8 space-y-7 border-l border-white/15 pl-6">
            {etiquetteGroups.map((group) => (
              <li key={group.title}>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#f6b443]">
                  {group.title}
                </p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-white/82">
                  {group.rules.map((rule) => (
                    <li key={rule} className="flex gap-3">
                      <span aria-hidden className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#e94f37]" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <p className="mt-8 text-xs font-bold uppercase tracking-[0.16em] text-white/60">
            Disruptive talking, heckling, or filming can lead to removal without
            refund.
          </p>
        </div>

        <div className="mx-auto w-full max-w-[390px] rounded-[30px] border border-white/20 bg-[#050505] p-3 shadow-2xl">
          <div className="overflow-hidden rounded-[24px] border border-white/12 bg-[#161616]">
            <div className="relative h-52">
              <img
                src="/wrc/show-room.webp"
                alt="WRC audience during a set"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-black/55" />
              <div className="absolute bottom-4 left-4 right-4">
                <p className="text-xs font-bold uppercase text-[#f6b443]">
                  Tonight at 8:00
                </p>
                <h3 className="mt-1 text-2xl font-black">House Rules</h3>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <PhoneRow title="Room Check" value="Ready" />
              <PhoneRow title="Phones" value="Away" />
              <PhoneRow title="Heckling" value="Don’t" />
              <PhoneRow title="Crowd Work" value="Only when invited" />
              <div className="rounded-[8px] bg-[#e94f37] p-4 text-center text-sm font-black text-white">
                Laugh first. Talk later. Don&rsquo;t take the mic.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function EventWall() {
  return (
    <section className="bg-white px-5 py-16 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <div>
            <p className="text-sm font-bold uppercase text-[#9f2d20]">
              Event Collab Wall
            </p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
              Event-specific angles without turning the show into phone time.
            </h2>
            <p className="mt-5 text-lg leading-8 text-black/70">
              WRC photos anchor the event. Verified ticket holders can upload
              after the show for 48 hours, then the event locks into a shareable
              memory wall.
            </p>
            <div className="mt-7 grid gap-3 text-sm font-bold sm:grid-cols-2">
              <div className="rounded-[8px] bg-[#f7f2e8] p-4">
                Uploads open after the show
              </div>
              <div className="rounded-[8px] bg-[#f7f2e8] p-4">
                Verified ticket holders only
              </div>
              <div className="rounded-[8px] bg-[#f7f2e8] p-4">
                48-hour upload window
              </div>
              <div className="rounded-[8px] bg-[#f7f2e8] p-4">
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
      </div>
    </section>
  );
}

function ComedianForums() {
  return (
    <section id="past-acts" className="bg-[#f7f2e8] px-5 py-16 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-3xl">
            <p className="text-sm font-bold uppercase text-[#9f2d20]">
              Comedian Forums
            </p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
              Every WRC act gets a profile and moderated discussion space.
            </h2>
            <p className="mt-5 text-lg leading-8 text-black/70">
              Fans can revisit who they saw. Clubs can evaluate who fits their
              room. Comedians get a living portfolio plus a forum they control.
            </p>
          </div>
          <Link
            href="/comedians"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#111111] px-5 text-sm font-bold text-white"
          >
            Open Forums
          </Link>
        </div>

        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {artists.map((artist) => (
            <Link
              key={artist.name}
              href={`/comedians/${artist.slug}`}
              className="overflow-hidden rounded-[8px] border border-black/10 bg-white shadow-sm"
            >
              <img
                src={artist.image}
                alt={`${artist.name} profile image`}
                className="h-72 w-full object-cover"
              />
              <div className="p-5">
                <p className="text-xs font-bold uppercase text-[#9f2d20]">
                  {artist.role}
                </p>
                <h3 className="mt-2 text-2xl font-black">{artist.name}</h3>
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
    <section className="bg-[#111111] px-5 py-16 text-white sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase text-[#f6b443]">
          Contest Logic
        </p>
        <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">
          The pitch is bigger than tickets: WRC grows the live comedy economy.
        </h2>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["30%", "Tech work", "Roles, booking, ticketing, Show Mode, drinks, photos, and artist media."],
            ["20%", "Solution fit", "Direct pain for comedians, owners, fans, and staff."],
            ["20%", "Market viability", "Tickets, bookings, drinks, promotion, and repeat attendance."],
            ["20%", "Impact and growth", "Starts with comedy, expands to live arts and venue media."],
            ["10%", "Presentation", "People need to laugh. WRC protects the room that makes that possible."],
          ].map(([score, title, text]) => (
            <article
              key={title}
              className="rounded-[8px] border border-white/12 bg-white/[0.06] p-5"
            >
              <p className="text-3xl font-black text-[#f6b443]">{score}</p>
              <h3 className="mt-3 text-lg font-black">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/68">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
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
