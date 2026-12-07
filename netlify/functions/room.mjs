import { getStore } from "@netlify/blobs";

const json = (o, s = 200) =>
  new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  const url = new URL(req.url);
  const key = url.searchParams.get("doc") === "players" ? "players" : "main";
  const store = getStore("quiz-rooms");
  const d = (await store.get(key, { type: "json" })) || { state: null, seen: {}, players: [], locked: false };

  if (req.method === "GET") return json(d);
  if (req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    if (Array.isArray(body.players)) d.players = body.players;
    if (typeof body.locked === "boolean") d.locked = body.locked;
    if (body.role === "host" || body.role === "answer") {
      d.seen = d.seen || {};
      d.seen[body.role] = Date.now();
      if (body.state !== undefined && body.role === "host") d.state = body.state;
    }
    await store.setJSON(key, d);
    return json({ ok: true });
  }
  return json({ error: "method" }, 405);
};

export const config = { path: "/api/room" };
