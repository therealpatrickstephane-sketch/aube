import { Router } from "express";
import rateLimit from "express-rate-limit";
import { db } from "./db.js";
import { userOnly } from "./auth.js";

export const comments = Router();

comments.get("/meditations/:id/comments", async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, user_id AS userId, body, created_at AS createdAt FROM comments WHERE meditation_id = ? ORDER BY id LIMIT 200",
      [Number(req.params.id) || 0]);
    res.json(rows);
  } catch (e) { next(e); }
});

comments.post("/meditations/:id/comments", rateLimit({ windowMs: 60_000, limit: 5 }), userOnly, async (req, res, next) => {
  try {
    const body = String(req.body?.body ?? "").trim();
    if (!body || body.length > 1000) return void res.status(400).json({ error: "invalid" });
    await db.execute("INSERT INTO comments (meditation_id, user_id, body) VALUES (?, ?, ?)",
      [Number(req.params.id) || 0, res.locals.user.id, body]);
    res.status(201).json({ ok: true });
  } catch (e: any) {
    if (e.code === "ER_NO_REFERENCED_ROW_2") return void res.status(404).json({ error: "missing" });
    next(e);
  }
});

comments.delete("/comments/:id", userOnly, async (req, res, next) => {
  try {
    const { id, role } = res.locals.user;
    const [r] = await db.execute<any>("DELETE FROM comments WHERE id = ? AND (user_id = ? OR ? = 'admin')",
      [Number(req.params.id) || 0, id, role]);
    res.status(r.affectedRows ? 204 : 403).end();
  } catch (e) { next(e); }
});

export async function initComments() {
  await db.query(`CREATE TABLE IF NOT EXISTS comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    meditation_id INT NOT NULL,
    user_id INT NOT NULL,
    body VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (meditation_id) REFERENCES meditations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`);
}
