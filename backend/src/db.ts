import mysql from "mysql2/promise";
export const db = mysql.createPool({ host: process.env.DB_HOST ?? "localhost", user: "aube", password: process.env.DB_PASSWORD, database: "aube", charset: "utf8mb4" });
