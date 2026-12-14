import { Router, type RequestHandler } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import type { RowDataPacket } from "mysql2";
import { db } from "./db.js";

const secret = process.env.JWT_SECRET ?? "";
if (secret.length < 32) throw new Error("JWT_SECRET : 32 caractères minimum");

export const auth = Router();
auth.use(rateLimit({ windowMs: 15 * 60_000, limit: 30 }));

const session = (id: number, role: string) => ({ role, token: jwt.sign({ id, role }, secret, { expiresIn: "8h" }) });
function credentials(body: any) {
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  return /^\S+@\S+\.\S+$/.test(email) && email.length <= 190 && password.length >= 8 && password.length <= 72 ? { email, password } : null;
}

auth.post("/register", async (req, res, next) => {
  try {
    const c = credentials(req.body);
    if (!c) return void res.status(400).json({ error: "invalid" });
    const [r] = await db.execute<any>("INSERT INTO users (email, password_hash) VALUES (?, ?)", [c.email, await bcrypt.hash(c.password, 12)]);
    res.status(201).json(session(r.insertId, "user"));
  } catch (e: any) {
    if (e.code === "ER_DUP_ENTRY") return void res.status(409).json({ error: "exists" });
    next(e);
  }
});

auth.post("/login", async (req, res, next) => {
  try {
    const c = credentials(req.body);
    if (!c) return void res.status(400).json({ error: "invalid" });
    const [rows] = await db.execute<RowDataPacket[]>("SELECT * FROM users WHERE email = ?", [c.email]);
    const u = rows[0];
    if (!u || !(await bcrypt.compare(c.password, u.password_hash))) return void res.status(401).json({ error: "wrong" });
    res.json(session(u.id, u.role));
  } catch (e) { next(e); }
});

export const adminOnly: RequestHandler = (req, res, next) => {
  try {
    const data = jwt.verify((req.headers.authorization ?? "").replace("Bearer ", ""), secret) as { role: string };
    if (data.role !== "admin") return void res.status(403).json({ error: "forbidden" });
    next();
  } catch { res.status(401).json({ error: "unauthorized" }); }
};

export async function initUsers() {
  await db.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role ENUM('user','admin') NOT NULL DEFAULT 'user')`);
  const c = credentials({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  if (!c) throw new Error("ADMIN_EMAIL ou ADMIN_PASSWORD invalide");
  await db.execute("INSERT IGNORE INTO users (email, password_hash, role) VALUES (?, ?, 'admin')", [c.email, await bcrypt.hash(c.password, 12)]);
}

export const userOnly: RequestHandler = (req, res, next) => {
  try {
    res.locals.user = jwt.verify((req.headers.authorization ?? "").replace("Bearer ", ""), secret);
    next();
  } catch { res.status(401).json({ error: "unauthorized" }); }
};
