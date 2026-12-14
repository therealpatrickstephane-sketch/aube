import express from "express";
import type mysql from "mysql2/promise";
import { db } from "./db.js";
import { auth, adminOnly, initUsers } from "./auth.js";
import { comments, initComments } from "./comments.js";

const app = express();
app.use(express.json({ limit: "100kb" }));
app.set("trust proxy", 1);
app.use("/api/auth", auth);
app.use("/api", comments);

const youtube = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#].*)?$/;
app.post("/api/meditations", adminOnly, async (req, res, next) => {
  try {
    const [title, verse, body, url] = ["title", "verse", "body", "url"].map(k => String(req.body?.[k] ?? "").trim());
    const id = url ? youtube.exec(url)?.[1] : null;
    if (!title || title.length > 200 || !verse || verse.length > 100 || !body || body.length > 10000 || id === undefined)
      return void res.status(400).json({ error: "invalid" });
    await db.execute("INSERT INTO meditations (title, verse, body, youtube_id) VALUES (?, ?, ?, ?)", [title, verse, body, id]);
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
});
app.delete("/api/meditations/:id", adminOnly, async (req, res, next) => {
  try { await db.execute("DELETE FROM meditations WHERE id = ?", [Number(req.params.id) || 0]); res.status(204).end(); }
  catch (e) { next(e); }
});

app.get("/api/health", async (_req, res) => {
  try { await db.query("SELECT 1"); res.json({ ok: true }); }
  catch { res.status(503).json({ ok: false }); }
});
app.get("/api/meditations", async (_req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT id, title, verse, body, youtube_id AS youtubeId, created_at AS createdAt FROM meditations ORDER BY created_at DESC, id DESC LIMIT 30");
    res.json(rows);
  } catch (e) { next(e); }
});

await db.query(`CREATE TABLE IF NOT EXISTS meditations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  verse VARCHAR(100) NOT NULL,
  body TEXT NOT NULL,
  youtube_id VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`);
const [found] = await db.query<mysql.RowDataPacket[]>("SELECT id FROM meditations LIMIT 1");
if (!found.length) {
  await db.execute("INSERT INTO meditations (title, verse, body) VALUES (?, ?, ?)", [
    "Se tenir tranquille", "Psaume 46.10",
    "Avant les tâches du jour, prends un moment de silence. Qu'est-ce que tu cherches à porter seul aujourd'hui ?",
  ]);
}
await initUsers();
await initComments();
app.listen(4000, () => console.log("API sur le port 4000"));
