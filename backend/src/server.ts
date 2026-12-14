import express from "express";
import mysql from "mysql2/promise";

const db = mysql.createPool({
  host: process.env.DB_HOST ?? "localhost",
  user: "aube",
  password: process.env.DB_PASSWORD,
  database: "aube",
  charset: "utf8mb4",
});

const app = express();
app.use(express.json({ limit: "100kb" }));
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
app.listen(4000, () => console.log("API sur le port 4000"));
