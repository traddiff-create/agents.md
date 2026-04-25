import { FormEvent, useMemo, useState } from "react";
import Head from "next/head";
import type { GetServerSideProps } from "next";
import {
  fetchOrderingContext,
  OrderingApiError,
} from "@/lib/silent-ordering/supabase";
import { formatCents } from "@/lib/silent-ordering/format";
import {
  Drink,
  DrinkOrder,
  MAX_NOTE_LENGTH,
  OrderingContext,
} from "@/lib/silent-ordering/types";

type OrderPageProps = {
  tableCode: string;
  context: OrderingContext | null;
  error: string | null;
};

function createOrderToken() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const getServerSideProps: GetServerSideProps<OrderPageProps> = async ({
  params,
}) => {
  const tableCode = String(params?.tableCode ?? "");

  try {
    const context = await fetchOrderingContext(tableCode);
    return {
      props: {
        tableCode,
        context,
        error: context ? null : "This table QR code is not active.",
      },
    };
  } catch (error) {
    return {
      props: {
        tableCode,
        context: null,
        error:
          error instanceof OrderingApiError
            ? error.message
            : "Silent ordering is temporarily unavailable.",
      },
    };
  }
};

export default function OrderPage({
  tableCode,
  context,
  error,
}: OrderPageProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<DrinkOrder | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(createOrderToken);

  const drinksByCategory = useMemo(() => {
    const groups = new Map<string, Drink[]>();
    for (const drink of context?.drinks ?? []) {
      groups.set(drink.category, [...(groups.get(drink.category) ?? []), drink]);
    }
    return Array.from(groups);
  }, [context?.drinks]);

  const totalCents = useMemo(() => {
    return (context?.drinks ?? []).reduce(
      (sum, drink) => sum + (quantities[drink.id] ?? 0) * drink.priceCents,
      0
    );
  }, [context?.drinks, quantities]);

  const itemCount = Object.values(quantities).reduce(
    (sum, quantity) => sum + quantity,
    0
  );

  function updateQuantity(drinkId: string, nextQuantity: number) {
    setQuantities((current) => ({
      ...current,
      [drinkId]: Math.max(0, Math.min(12, nextQuantity)),
    }));
  }

  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    setSubmitError("");

    const items = Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([drinkId, quantity]) => ({ drinkId, quantity }));

    if (items.length === 0) {
      setSubmitError("Select at least one drink.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/order/${encodeURIComponent(tableCode)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, note, idempotencyKey }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Order could not be sent.");
      }

      setConfirmation(result.order);
      setQuantities({});
      setNote("");
      setIdempotencyKey(createOrderToken());
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Order failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!context) {
    return (
      <>
        <Head>
          <title>Silent Ordering Unavailable | WRC Comedy</title>
        </Head>
        <main className="flex min-h-screen items-center justify-center bg-[#111111] px-5 text-white">
          <section className="w-full max-w-md rounded-[8px] border border-white/12 bg-white/[0.06] p-6">
            <p className="text-sm font-bold uppercase text-[#f6b443]">
              Silent Ordering
            </p>
            <h1 className="mt-3 text-3xl font-black">QR code unavailable</h1>
            <p className="mt-4 leading-7 text-white/72">{error}</p>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>{`Order Drinks | Table ${context.table.tableNumber} | WRC Comedy`}</title>
        <meta
          name="description"
          content="Order drinks silently from your West River Comedy Club table."
        />
      </Head>

      <main className="min-h-screen bg-[#111111] text-white">
        <section className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-5 py-6 sm:px-8">
          <header className="border-b border-white/12 pb-5">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#f6b443]">
              West River Comedy Club
            </p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-4xl font-black leading-tight">
                  Silent Drink Order
                </h1>
                <p className="mt-2 text-sm text-white/64">
                  {context.table.label ?? `Table ${context.table.tableNumber}`}
                </p>
              </div>
              <div className="rounded-[8px] bg-[#e94f37] px-4 py-3 text-center">
                <p className="text-xs font-bold uppercase text-white/76">
                  POS payment
                </p>
                <p className="text-sm font-black">Staff will add it</p>
              </div>
            </div>
          </header>

          {confirmation ? (
            <section className="mt-6 rounded-[8px] border border-[#f6b443]/40 bg-[#f6b443]/10 p-5">
              <p className="text-sm font-black uppercase text-[#f6b443]">
                Order sent
              </p>
              <h2 className="mt-2 text-2xl font-black">
                We sent this to the bar.
              </h2>
              <p className="mt-3 text-sm leading-6 text-white/72">
                Keep enjoying the show. Staff can see your table and will bring
                the drinks after they process the order in POS.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {confirmation.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span>
                      {item.quantity} x {item.drinkName}
                    </span>
                    <span>{formatCents(item.lineTotalCents)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <form onSubmit={submitOrder} className="flex flex-1 flex-col">
            <div className="mt-6 space-y-7">
              {drinksByCategory.map(([category, drinks]) => (
                <section key={category}>
                  <h2 className="text-sm font-black uppercase tracking-[0.14em] text-[#f6b443]">
                    {category}
                  </h2>
                  <div className="mt-3 space-y-3">
                    {drinks.map((drink) => {
                      const quantity = quantities[drink.id] ?? 0;
                      return (
                        <article
                          key={drink.id}
                          className="grid grid-cols-[1fr_auto] gap-4 rounded-[8px] border border-white/12 bg-white/[0.06] p-4"
                        >
                          <div>
                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                              <h3 className="text-lg font-black">
                                {drink.name}
                              </h3>
                              <p className="text-sm font-bold text-[#f6b443]">
                                {formatCents(drink.priceCents)}
                              </p>
                            </div>
                            {drink.description ? (
                              <p className="mt-1 text-sm leading-6 text-white/64">
                                {drink.description}
                              </p>
                            ) : null}
                          </div>
                          <div className="grid h-11 grid-cols-[44px_36px_44px] overflow-hidden rounded-[8px] border border-white/14">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(drink.id, quantity - 1)
                              }
                              className="bg-white/[0.05] text-xl font-black"
                              aria-label={`Remove ${drink.name}`}
                            >
                              -
                            </button>
                            <span className="flex items-center justify-center text-sm font-black">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(drink.id, quantity + 1)
                              }
                              className="bg-white/[0.05] text-xl font-black"
                              aria-label={`Add ${drink.name}`}
                            >
                              +
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            <label className="mt-7 block">
              <span className="text-sm font-black uppercase tracking-[0.14em] text-[#f6b443]">
                Note for staff
              </span>
              <textarea
                value={note}
                maxLength={MAX_NOTE_LENGTH}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Optional: no ice, light lime, etc."
                className="mt-3 min-h-24 w-full resize-none rounded-[8px] border border-white/14 bg-white/[0.06] p-4 text-white outline-none placeholder:text-white/36 focus:border-[#f6b443]"
              />
              <span className="mt-2 block text-right text-xs text-white/44">
                {note.length}/{MAX_NOTE_LENGTH}
              </span>
            </label>

            {submitError ? (
              <p className="mt-4 rounded-[8px] bg-[#e94f37]/18 p-3 text-sm font-bold text-[#ffb7aa]">
                {submitError}
              </p>
            ) : null}

            <footer className="sticky bottom-0 -mx-5 mt-6 border-t border-white/12 bg-[#111111]/95 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
              <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-white/60">{itemCount} items</p>
                  <p className="text-2xl font-black">
                    {formatCents(totalCents)}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting || itemCount === 0}
                  className="min-h-12 rounded-[8px] bg-[#e94f37] px-6 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isSubmitting ? "Sending..." : "Send to bar"}
                </button>
              </div>
            </footer>
          </form>
        </section>
      </main>
    </>
  );
}
