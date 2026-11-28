import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export function geminiMiddleware(env, request = fetch) {
  return async function handle(req, res, next) {
    if (req.url !== "/api/gemini/decide") return next();

    function reply(status, data) {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(data));
    }

    if (req.method !== "POST") return reply(405, { error: "Use POST." });
    if (!req.headers["content-type"]?.startsWith("application/json"))
      return reply(415, { error: "Expected JSON." });
    if (!env.GEMINI_API_KEY) return reply(503, { error: "Set GEMINI_API_KEY and restart Vite." });

    // Read the small text-only request and reject incomplete presentation data.
    try {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 2000000) return reply(413, { error: "This deck exceeds the live matching size limit." });
        chunks.push(chunk);
      }
      const { currentIndex, mode, slides, speech } = JSON.parse(Buffer.concat(chunks).toString());
      if (!Array.isArray(slides) || !Number.isInteger(currentIndex) || !slides[currentIndex] ||
          !["present", "qa"].includes(mode) || typeof speech !== "string" || !speech.trim())
        return reply(400, { error: "Missing slide or speech context." });

      // Read the saved rules on each decision so edits take effect during rehearsal.
      let instructions;
      try {
        instructions = (await readFile(resolve("server/slide-rules.md"), "utf8")).trim();
      } catch {
        return reply(500, { error: "Could not read server/slide-rules.md." });
      }
      if (!instructions) return reply(500, { error: "server/slide-rules.md is empty." });

      const model = env.GEMINI_MODEL || "gemini-flash-latest";
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) + ":generateContent";
      const response = await request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions }] },
          contents: [{ parts: [{ text: JSON.stringify({ currentIndex, mode, slides, speech }) }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: { type: "OBJECT", properties: {
              targetIndex: { type: "INTEGER", nullable: true }
            }, required: ["targetIndex"] }
          }
        })
      });
      if (!response.ok) {
        const hints = { 400: "Check the key and model configuration.", 403: "Check key permissions.", 404: "Check GEMINI_MODEL.", 429: "Check quota and try again shortly." };
        return reply(502, { error: `Gemini returned HTTP ${response.status}. ${hints[response.status] || "Try again shortly."}` });
      }
      const result = await response.json();
      const parts = result.candidates?.[0]?.content?.parts || [];
      const output = parts.filter(part => !part.thought).map(part => part.text || "").join("");
      let target;
      try { target = JSON.parse(output).targetIndex; } catch { /* Handled below. */ }
      if (target !== null && !(Number.isInteger(target) && target >= 0 && target < slides.length))
        return reply(502, { error: "Gemini returned an unusable slide selection." });
      reply(200, { targetIndex: target });
    } catch (error) {
      if (error.name === "SyntaxError") return reply(400, { error: "Invalid JSON." });
      if (error.name === "TimeoutError") return reply(504, { error: "Gemini timed out. The next spoken phrase can try again." });
      reply(502, { error: "Could not reach Gemini. Check the server connection." });
    }
  };
}
