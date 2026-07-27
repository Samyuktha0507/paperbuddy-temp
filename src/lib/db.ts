// Persistent JSON file database for School Fee Management.
// Reads/writes to data/db.json — data persists across server restarts.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import type { Database } from "./types";

export * from "./types";

// ─── Database Path ───────────────────────────────────────────────────────────


const DB_PATH = join(process.cwd(), "data", "db.json");

// ─── Read / Write ────────────────────────────────────────────────────────────

export function readDb(): Database {
  if (!existsSync(DB_PATH)) {
    // Create with defaults if missing
    const dir = join(process.cwd(), "data");
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const defaults: Database = {
      users: [
        { id: "usr_001", email: "admin@school.com", password: "admin123", name: "Admin User", role: "admin" },
      ],
      students: [],
      feeTypes: [],
      payments: [],
      auditLogs: [],
      reminderTemplates: [],
      school: {
        name: "ABC International School",
        tagline: "Excellence in Education",
        address: "12 Learning Avenue, New Delhi 110001",
        phone: "+91 98765 43210",
        email: "accounts@abcinternational.edu",
      },
    };
    writeFileSync(DB_PATH, JSON.stringify(defaults, null, 2));
    return defaults;
  }
  return JSON.parse(readFileSync(DB_PATH, "utf-8"));
}

export function writeDb(db: Database): void {
  const dir = join(process.cwd(), "data");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

let counter = Date.now();
export function genId(prefix: string): string {
  return `${prefix}_${++counter}`;
}

export function inr(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

export const CLASSES = ["Nursery","LKG","UKG","1","2","3","4","5","6","7","8","9","10","11","12"];
export const SECTIONS = ["A","B","C","D"];
