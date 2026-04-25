import { FormEvent, useEffect, useState } from "react";
import Head from "next/head";
import type { GetServerSideProps } from "next";
import { isDemoOrderingEnabled } from "@/lib/silent-ordering/config";
import { formatCents } from "@/lib/silent-ordering/format";
import type { DrinkOrder, OrderStatus } from "@/lib/silent-ordering/types";

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

type StaffOrdersPageProps = {
  isDemoMode: boolean;
};

export const getServerSideProps: GetServerSideProps<
  StaffOrdersPageProps
> = async () => ({
  props: {
    isDemoMode: isDemoOrderingEnabled(),
  },
});

export default function StaffOrdersPage({ isDemoMode }: StaffOrdersPageProps) {
  const [pin, setPin] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [orders, setOrders] = useState<DrinkOrder[]>([]);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadOrders() {
    const response = await fetch("/api/staff/orders");
    const result = await response.json();

    if (response.status === 401) {
      setIsAuthenticated(false);
      setOrders([]);
      setIsLoading(false);
      return;
    }

    if (!response.ok) {
      setMessage(result.error ?? "Could not load orders.");
      setIsLoading(false);
      return;
    }

    setIsAuthenticated(true);
    setOrders(result.orders);
    setMessage("");
    setIsLoading(false);
  }

  useEffect(() => {
    void loadOrders();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const interval = window.setInterval(() => {
      void loadOrders();
    }, 4000);

    return () => window.clearInterval(interval);
  }, [isAuthenticated]);

  async function logIn(event: FormEvent) {
    event.preventDefault();
    setMessage("");

    const response = await fetch("/api/staff/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    const result = await response.json();

    if (!response.ok) {
      setMessage(result.error ?? "Could not sign in.");
      return;
    }

    setPin("");
    setIsAuthenticated(true);
    await loadOrders();
  }

  async function logOut() {
    await fetch("/api/staff/logout", { method: "POST" });
    setIsAuthenticated(false);
    setOrders([]);
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    const response = await fetch(`/api/staff/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const result = await response.json();

    if (!response.ok) {
      setMessage(result.error ?? "Could not update order.");
      return;
    }

    if (status === "delivered" || status === "cancelled") {
      setOrders((current) => current.filter((order) => order.id !== orderId));
      return;
    }

    setOrders((current) =>
      current.map((order) => (order.id === orderId ? result.order : order))
    );
  }

  return (
    <>
      <Head>
        <title>Staff Orders | WRC Comedy</title>
        <meta
          name="description"
          content="WRC Comedy staff drink order queue."
        />
      </Head>

      <main className="min-h-screen bg-[#f7f2e8] text-[#111111]">
        <section className="mx-auto max-w-6xl px-5 py-6 sm:px-8 lg:px-10">
          <header className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-5">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.14em] text-[#9f2d20]">
                West River Comedy Club
              </p>
              <h1 className="mt-2 text-4xl font-black leading-tight">
                Silent Orders
              </h1>
            </div>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={logOut}
                className="min-h-11 rounded-[8px] border border-black/14 px-4 text-sm font-black"
              >
                Log out
              </button>
            ) : null}
          </header>

          {message ? (
            <p className="mt-5 rounded-[8px] bg-[#e94f37]/12 p-4 text-sm font-bold text-[#9f2d20]">
              {message}
            </p>
          ) : null}

          {!isAuthenticated && !isLoading ? (
            <form
              onSubmit={logIn}
              className="mt-8 max-w-sm rounded-[8px] border border-black/10 bg-white p-5 shadow-sm"
            >
              <label className="block">
                <span className="text-sm font-black uppercase tracking-[0.14em] text-[#9f2d20]">
                  Staff PIN
                </span>
                {isDemoMode ? (
                  <span className="mt-2 block text-sm font-bold text-black/60">
                    Local demo mode: leave this blank and open the queue.
                  </span>
                ) : null}
                <input
                  value={pin}
                  onChange={(event) => setPin(event.target.value)}
                  type="password"
                  inputMode="numeric"
                  className="mt-3 h-12 w-full rounded-[8px] border border-black/14 px-4 text-lg outline-none focus:border-[#9f2d20]"
                />
              </label>
              <button
                type="submit"
                className="mt-4 min-h-12 w-full rounded-[8px] bg-[#111111] px-5 text-sm font-black text-white"
              >
                Open Queue
              </button>
            </form>
          ) : null}

          {isAuthenticated ? (
            <div className="mt-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-black/60">
                  Polling every few seconds. POS payment stays manual.
                </p>
                <button
                  type="button"
                  onClick={() => void loadOrders()}
                  className="min-h-10 rounded-[8px] bg-[#111111] px-4 text-sm font-black text-white"
                >
                  Refresh
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="rounded-[8px] border border-black/10 bg-white p-8 text-center shadow-sm">
                  <p className="text-2xl font-black">No active orders</p>
                  <p className="mt-2 text-sm text-black/60">
                    New table orders will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {orders.map((order) => (
                    <article
                      key={order.id}
                      className="rounded-[8px] border border-black/10 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-black uppercase tracking-[0.14em] text-[#9f2d20]">
                            {formatTime(order.placedAt)}
                          </p>
                          <h2 className="mt-1 text-2xl font-black">
                            {order.tableLabel ?? `Table ${order.tableNumber}`}
                          </h2>
                        </div>
                        <span className="rounded-[8px] bg-[#f7f2e8] px-3 py-2 text-xs font-black uppercase text-black/64">
                          {order.status}
                        </span>
                      </div>

                      <ul className="mt-5 space-y-3">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="grid grid-cols-[1fr_auto] gap-3 text-sm"
                          >
                            <span className="font-bold">
                              {item.quantity} x {item.drinkName}
                            </span>
                            <span>{formatCents(item.lineTotalCents)}</span>
                          </li>
                        ))}
                      </ul>

                      {order.note ? (
                        <p className="mt-4 rounded-[8px] bg-[#f7f2e8] p-3 text-sm font-bold text-black/72">
                          {order.note}
                        </p>
                      ) : null}

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-4">
                        <p className="text-xl font-black">
                          {formatCents(order.totalCents)}
                        </p>
                        <div className="flex flex-wrap justify-end gap-2">
                          {order.status === "new" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStatus(order.id, "claimed")
                              }
                              className="min-h-10 rounded-[8px] bg-[#e94f37] px-4 text-sm font-black text-white"
                            >
                              Claim
                            </button>
                          ) : null}
                          {order.status === "claimed" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStatus(order.id, "delivered")
                              }
                              className="min-h-10 rounded-[8px] bg-[#111111] px-4 text-sm font-black text-white"
                            >
                              Delivered
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => void updateStatus(order.id, "cancelled")}
                            className="min-h-10 rounded-[8px] border border-black/14 px-4 text-sm font-black"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </main>
    </>
  );
}
