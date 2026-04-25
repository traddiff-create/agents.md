import {
  getComedianSupabaseClient,
  isComedianSupabaseConfigured,
} from "@/lib/comedians/supabase";
import { type ActRow, type ComedianAct, mapAct } from "@/lib/comedians/types";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const ACT_SELECT =
  "id,slug,name,role,bio,image_url,clip_status,forum_enabled,links,wrc_history,event_types";

export default function ComediansPage() {
  const [acts, setActs] = useState<ComedianAct[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadActs() {
      const supabase = getComedianSupabaseClient();
      if (!supabase) {
        setIsLoading(false);
        setError("Comedian forums need Supabase public env vars.");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("acts")
        .select(ACT_SELECT)
        .eq("is_visible", true)
        .eq("forum_enabled", true)
        .order("name", { ascending: true });

      if (!isActive) {
        return;
      }

      if (fetchError) {
        setError(fetchError.message);
      } else {
        setActs(((data ?? []) as ActRow[]).map(mapAct));
      }
      setIsLoading(false);
    }

    loadActs();
    return () => {
      isActive = false;
    };
  }, []);

  const filteredActs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return acts;
    }
    return acts.filter((act) =>
      [act.name, act.role, act.bio].some((value) =>
        value.toLowerCase().includes(q)
      )
    );
  }, [acts, search]);

  return (
    <>
      <Head>
        <title>Comedian Forums | WRC Comedy</title>
        <meta
          name="description"
          content="Public WRC comedian forums for acts that have played West River Comedy Club."
        />
      </Head>

      <main className="min-h-screen bg-[#f7f2e8] text-[#111111]">
        <section className="border-b border-black/10 bg-[#111111] px-5 py-14 text-white sm:px-8 lg:px-10">
          <div className="mx-auto max-w-6xl">
            <Link
              href="/"
              className="text-sm font-bold uppercase text-[#f6b443]"
            >
              WRC Comedy
            </Link>
            <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_0.7fr] lg:items-end">
              <div>
                <h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
                  Comedian Forums
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-8 text-white/78">
                  Every curated act that has played West River Comedy Club gets
                  a profile and moderated discussion space.
                </p>
              </div>
              <label className="block">
                <span className="text-xs font-bold uppercase text-white/60">
                  Search
                </span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="mt-2 min-h-12 w-full rounded-[8px] border border-white/14 bg-white px-4 text-base font-semibold text-black outline-none focus:border-[#f6b443]"
                  placeholder="Find an act"
                />
              </label>
            </div>
          </div>
        </section>

        <section className="px-5 py-12 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-6xl">
            {!isComedianSupabaseConfigured() ? (
              <ForumNotice text="Comedian forums need NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY." />
            ) : isLoading ? (
              <ForumNotice text="Loading comedian forums..." />
            ) : error ? (
              <ForumNotice text={error} />
            ) : filteredActs.length === 0 ? (
              <ForumNotice text="No comedian forums match that search." />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {filteredActs.map((act) => (
                  <Link
                    key={act.id}
                    href={`/comedians/${act.slug}`}
                    className="group overflow-hidden rounded-[8px] border border-black/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {act.imageUrl ? (
                      <img
                        src={act.imageUrl}
                        alt={`${act.name} profile image`}
                        className="h-72 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-72 w-full items-center justify-center bg-[#111111] text-5xl text-[#f6b443]">
                        🎤
                      </div>
                    )}
                    <div className="p-5">
                      <p className="text-xs font-bold uppercase text-[#9f2d20]">
                        {act.role || "WRC act"}
                      </p>
                      <h2 className="mt-2 text-2xl font-black group-hover:text-[#9f2d20]">
                        {act.name}
                      </h2>
                      <p className="mt-3 line-clamp-4 text-sm leading-6 text-black/66">
                        {act.bio}
                      </p>
                      <p className="mt-4 rounded-[8px] bg-[#111111] px-3 py-2 text-xs font-bold text-white">
                        {act.clipStatus}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

function ForumNotice({ text }: { text: string }) {
  return (
    <div className="rounded-[8px] border border-black/10 bg-white p-6 text-base font-semibold text-black/70">
      {text}
    </div>
  );
}
