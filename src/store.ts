import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { Poll } from "./types";

const DATA_DIR = join(__dirname, "..", "data");
const DATA_FILE = join(DATA_DIR, "polls.json");

function ensure() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(DATA_FILE)) writeFileSync(DATA_FILE, "[]");
}

export function loadPolls(): Poll[] {
  ensure();
  return JSON.parse(readFileSync(DATA_FILE, "utf-8"));
}

export function savePolls(polls: Poll[]) {
  ensure();
  writeFileSync(DATA_FILE, JSON.stringify(polls, null, 2));
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}