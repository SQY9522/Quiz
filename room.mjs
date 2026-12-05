import { getStore } from "@netlify/blobs";

const json = (o, s = 200) =>
  new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  const code = new URL(req.url).searchParams.get("code") || "";
  if (!/^[0-9]{4}$/.test(code)) return json({ error: "bad code" }, 400);
  const store = getStore("quiz-rooms");
  const key = "r" + code;
  const d = (await store.get(key, { type: "json" })) || { state: null, seen: {} };

  if (req.method === "GET") return json(d);
  if (req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    if (body.role === "host" || body.role === "answer") {
      d.seen[body.role] = Date.now();
      if (body.state !== undefined && body.role === "host") d.state = body.state;
      await store.setJSON(key, d);
      return json({ ok: true });
    }
    return json({ error: "bad role" }, 400);
  }
  return json({ error: "method" }, 405);
};

export const config = { path: "/api/room" };
