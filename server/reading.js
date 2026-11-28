// Use the WebRouter CLI installed in the presenter's private Python environment.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const run = promisify(execFile);
export function readingMiddleware(env, execute = run) {
  return async (req, res, next) => {
    if (req.url?.split("?")[0] !== "/api/further-reading") return next();
    function reply(code, data) {
      res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(data));
    }
    if (req.method !== "GET") return reply(405, { error: "Expected GET." });
    const query = new URL(req.url, "http://localhost").searchParams.get("q")?.trim();
    if (!query || query.length > 350 || query.startsWith("-"))
      return reply(400, { error: "Enter a shorter speaking cue with a clear topic." });
    try {
      const preferred = join(homedir(), ".venvs/qdeck-webrouter/bin/webrouter");
      const legacy = join(homedir(), ".venvs/cueline-webrouter/bin/webrouter");
      const command = env.WEBROUTER_BIN || (existsSync(legacy) && !existsSync(preferred) ? legacy : preferred);
      const { stdout } = await execute(command, ["search", "-n", "5", "--", query], {
        env, timeout: 45000, maxBuffer: 8 * 1024 * 1024
      });
      const { results } = JSON.parse(stdout);
      if (!Array.isArray(results)) throw new Error("Unexpected search response");
      const links = [];
      const seen = new Set();
      for (const item of results) {
        if (!URL.canParse(item?.url)) continue;
        const url = new URL(item.url);
        if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) continue;
        url.hash = "";
        if (seen.has(url.href)) continue;
        seen.add(url.href);
        links.push({ url: url.href, title: item.title?.trim() || url.hostname, site: url.hostname });
        if (links.length === 3) break;
      }
      reply(200, { links });
    } catch (error) {
      reply(503, { error: error.code === "ENOENT" ? "Install WebRouter using the setup instructions." : "WebRouter search is unavailable. Try again." });
    }
  };
}
