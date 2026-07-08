import http from "http";
import { readFileSync, existsSync } from "fs";
import { join, extname } from "path";
import { Poll } from "./types";
import { loadPolls, savePolls, generateId } from "./store";

const PORT = 4100;
const PUBLIC = join(__dirname, "..", "public");

function send(res: http.ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function parseBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { resolve({}); }
    });
  });
}

function serveStatic(path: string, res: http.ServerResponse) {
  const file = join(PUBLIC, path === "/" ? "index.html" : path);
  if (!existsSync(file)) { res.writeHead(404); res.end("Not found"); return; }
  const types: Record<string, string> = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript" };
  res.writeHead(200, { "Content-Type": types[extname(file)] || "text/plain" });
  res.end(readFileSync(file));
}

function pollWithResults(poll: Poll) {
  const total = poll.votes.reduce((a, b) => a + b, 0);
  return {
    ...poll,
    total,
    results: poll.options.map((opt, i) => ({
      option: opt,
      votes: poll.votes[i],
      percent: total > 0 ? Math.round((poll.votes[i] / total) * 100) : 0,
    })),
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://localhost:${PORT}`);
  const method = req.method || "GET";

  if (url.pathname.startsWith("/api/")) {
    const polls = loadPolls();

    if (method === "GET" && url.pathname === "/api/polls") {
      return send(res, 200, polls.map(pollWithResults));
    }

    if (method === "POST" && url.pathname === "/api/polls") {
      const body = await parseBody(req);
      const options = (body.options as string[]) || [];
      if (!body.question || options.length < 2) {
        return send(res, 400, { error: "Need a question and at least 2 options" });
      }
      const poll: Poll = {
        id: generateId(),
        question: body.question as string,
        options: options.slice(0, 6),
        votes: new Array(options.length).fill(0),
        createdAt: new Date().toISOString(),
      };
      polls.push(poll);
      savePolls(polls);
      return send(res, 201, pollWithResults(poll));
    }

    const getMatch = url.pathname.match(/^\/api\/polls\/([a-z0-9]+)$/);
    if (method === "GET" && getMatch) {
      const poll = polls.find((p) => p.id === getMatch[1]);
      if (!poll) return send(res, 404, { error: "not found" });
      return send(res, 200, pollWithResults(poll));
    }

    const voteMatch = url.pathname.match(/^\/api\/polls\/([a-z0-9]+)\/vote$/);
    if (method === "POST" && voteMatch) {
      const poll = polls.find((p) => p.id === voteMatch[1]);
      if (!poll) return send(res, 404, { error: "not found" });
      const body = await parseBody(req);
      const idx = body.optionIndex as number;
      if (idx < 0 || idx >= poll.options.length) {
        return send(res, 400, { error: "invalid option" });
      }
      poll.votes[idx]++;
      savePolls(polls);
      return send(res, 200, pollWithResults(poll));
    }

    return send(res, 404, { error: "not found" });
  }

  serveStatic(url.pathname, res);
});

server.listen(PORT, () => console.log(`Poll Station at http://localhost:${PORT}`));