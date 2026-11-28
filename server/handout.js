import PDFDocument from "pdfkit";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { createHash } from "node:crypto";

export function makePdf({ name, groups }) {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: "LETTER", margin: 48, info: { Title: name } });
    const chunks = [];
    pdf.on("data", chunk => chunks.push(chunk));
    pdf.on("error", reject);
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.fontSize(24).text(name);
    pdf.fontSize(12).text("Further reading").moveDown();
    for (const group of groups) {
      if (pdf.y > 660) pdf.addPage();
      pdf.font("Helvetica-Bold").fontSize(14).fillColor("#152238")
        .text(`Slide ${group.number} · ${group.title}`).moveDown(0.4);
      for (const item of group.links) {
        const url = new URL(item.url);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid reading URL");
        pdf.font("Helvetica").fontSize(11).fillColor("#184c83")
          .text(item.title || url.hostname, { link: url.href, underline: true });
        pdf.fontSize(9).fillColor("#555555").text(url.hostname).moveDown(0.6);
      }
      pdf.moveDown(0.4);
    }
    pdf.end();
  });
}

// Phones only get access to the generated PDFs on this separate port.
const handouts = new Map();
let starting;

function startReader() {
  if (starting) return starting;
  const server = createServer((req, res) => {
    const pdf = handouts.get(req.url);
    if (!pdf || !["GET", "HEAD"].includes(req.method)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="further-reading.pdf"',
      "Content-Length": pdf.length
    });
    res.end(req.method === "HEAD" ? undefined : pdf);
  });
  starting = new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(4174, "0.0.0.0", resolve);
  }).catch(error => {
    starting = undefined;
    throw error;
  });
  return starting;
}

function readerAddress() {
  if (process.env.HANDOUT_PUBLIC_URL) return new URL(process.env.HANDOUT_PUBLIC_URL).origin;
  const interfaces = networkInterfaces();
  // en0 is usually Wi-Fi on a Mac. Prefer physical network interfaces.
  const order = ["en0", "en1", ...Object.keys(interfaces)];
  for (const name of order) {
    const entry = interfaces[name]?.find(ip => ip.family === "IPv4" && !ip.internal);
    if (entry) return "http://" + entry.address + ":4174";
  }
  throw new Error("Connect the Mac to Wi-Fi and publish again.");
}

export function handoutMiddleware() {
  return async (req, res, next) => {
    if (req.url !== "/api/publish-handout") return next();
    function reply(status, data) {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    }
    if (req.method !== "POST") return reply(405, { error: "Use POST." });
    if (req.headers["content-type"] !== "application/json") return reply(415, { error: "Send JSON." });
    let bytes;
    let signature;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 512000) return reply(413, { error: "This handout is too large." });
        chunks.push(chunk);
      }
      const handout = JSON.parse(Buffer.concat(chunks).toString());
      if (!handout.groups?.length || !handout.name) throw new Error();
      bytes = await makePdf(handout);
      signature = createHash("sha256").update(JSON.stringify(handout)).digest("hex");
    } catch {
      return reply(400, { error: "Could not create a PDF from these reading links." });
    }
    try {
      const address = readerAddress();
      await startReader();
      const path = `/reading/${signature}.pdf`;
      handouts.set(path, bytes);
      reply(200, { url: address + path });
    } catch (error) {
      reply(503, { error: error.code === "EADDRINUSE"
        ? "Port 4174 is busy. Close the other Cueline server and restart this one."
        : "Could not start PDF sharing. Check your Wi-Fi connection and publish again." });
    }
  };
}
