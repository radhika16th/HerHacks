import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const SLIDE_SCHEMA = {
  type: "object",
  properties: {
    slides: {
      type: "array",
      items: {
        type: "object",
        properties: {
          page: { type: "number" },
          title: { type: "string" },
          text: { type: "string" },
          key_points: { type: "array", items: { type: "string" } },
        },
        required: ["page", "title", "text"],
      },
    },
  },
  required: ["slides"],
};

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

async function loadSlides(base44, deckId) {
  const page = await base44.entities.Slide.filter({ deck_id: deckId }, { sort: "page_number", limit: 300 });
  return page?.items ?? page ?? [];
}

/** Reads an uploaded PDF and stores one Slide per page. */
export const importDeck = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(1).max(140),
      file_uri: z.string().min(1).max(600),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();

    const extraction = await base44.asServiceRole.integrations.Core.ExtractDataFromUploadedFile({
      file_url: data.file_uri,
      json_schema: SLIDE_SCHEMA,
    });

    if (extraction.status !== "success" || !extraction.output) {
      throw new Error(extraction.details || "That PDF couldn't be read. Try exporting it again.");
    }

    const raw = Array.isArray(extraction.output) ? extraction.output : extraction.output.slides;
    const slides = (raw ?? [])
      .map((slide, i) => {
        const page = Math.round(Number(slide?.page));
        return {
          page_number: Number.isFinite(page) && page > 0 ? page : i + 1,
          title: clean(slide?.title, 160) || `Slide ${i + 1}`,
          text: clean(slide?.text, 4000),
          key_points: Array.isArray(slide?.key_points)
            ? slide.key_points.filter(Boolean).slice(0, 8).map((point) => clean(point, 300))
            : [],
        };
      })
      .sort((a, b) => a.page_number - b.page_number);

    if (!slides.length) {
      throw new Error("No slides could be read from that PDF.");
    }

    const deck = await base44.entities.Deck.create({
      name: clean(data.name, 140),
      file_uri: data.file_uri,
      page_count: slides[slides.length - 1].page_number,
      slide_count: slides.length,
      status: "ready",
    });

    await base44.entities.Slide.bulkCreate(slides.map((slide) => ({ ...slide, deck_id: deck.id })));

    return { deck_id: deck.id, slide_count: slides.length };
  });

export const deleteDeck = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ deck_id: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    await base44.entities.Slide.deleteMany({ deck_id: data.deck_id });
    await base44.entities.Deck.delete(data.deck_id);
    return { ok: true };
  });

/** Decides whether the presenter has finished the current slide. */
export const cueSlide = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      deck_id: z.string().min(1).max(120),
      slide_id: z.string().min(1).max(120),
      transcript: z.string().min(1).max(6000),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const slides = await loadSlides(base44, data.deck_id);
    const index = slides.findIndex((slide) => slide.id === data.slide_id);

    if (index === -1) return { advance: false, confidence: 0, reason: "Slide not found", at_end: false };

    const current = slides[index];
    const next = slides[index + 1];
    if (!next) return { advance: false, confidence: 0, reason: "Last slide", at_end: true };

    const points = (current.key_points ?? []).map((point) => `- ${point}`).join("\n");

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You are the cue engine for a live talk. The presenter is speaking right now and you decide whether the deck should move on.

CURRENT SLIDE (page ${current.page_number}) — "${current.title}"
${current.text}
${points ? `Key points:\n${points}` : ""}

NEXT SLIDE — "${next.title}"

WHAT THE PRESENTER HAS SAID SO FAR (oldest first, most recent last):
"""
${data.transcript}
"""

Return advance = true only when the presenter has covered the substance of the current slide (its main points), or has clearly started talking about the next slide's topic.
Return advance = false when they are still introducing this slide, still working through its points, or on a digression that will likely come back.
Be conservative: moving too early is much worse than waiting a few extra seconds.
confidence is 0-1: how sure you are that this slide is done. reason is one short sentence for the presenter.`,
      response_json_schema: {
        type: "object",
        properties: {
          advance: { type: "boolean" },
          confidence: { type: "number" },
          reason: { type: "string" },
        },
        required: ["advance", "confidence", "reason"],
      },
    });

    return {
      advance: Boolean(result?.advance),
      confidence: Math.max(0, Math.min(1, Number(result?.confidence) || 0)),
      reason: clean(result?.reason, 220),
      next_page: next.page_number,
      next_title: next.title,
      at_end: false,
    };
  });

/** Finds the slide that best answers an audience question. */
export const matchSlide = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      deck_id: z.string().min(1).max(120),
      question: z.string().min(3).max(1500),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const slides = await loadSlides(base44, data.deck_id);

    if (!slides.length) return { slide_id: null, confidence: 0, reason: "No slides in this deck" };

    const listing = slides
      .map((slide) => `${slide.page_number} · ${slide.title} — ${clean(slide.text, 320)}`)
      .join("\n");

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You route live audience questions to the right slide in a talk.

QUESTION:
"""
${data.question}
"""

DECK (page · title — slide content):
${listing}

Pick the single slide whose content best answers the question. Answer with its page number.
Return page = null when nothing in the deck really answers it (small talk, thanks, a question the deck doesn't cover, or a follow-up better answered by the presenter alone).
confidence is 0-1. reason is one short sentence naming why that slide fits.`,
      response_json_schema: {
        type: "object",
        properties: {
          page: { anyOf: [{ type: "number" }, { type: "null" }] },
          confidence: { type: "number" },
          reason: { type: "string" },
        },
        required: ["page", "confidence", "reason"],
      },
    });

    const page = Number(result?.page);
    const match = Number.isFinite(page) ? slides.find((slide) => slide.page_number === Math.round(page)) : null;

    return {
      slide_id: match?.id ?? null,
      page_number: match?.page_number ?? null,
      title: match?.title ?? null,
      confidence: Math.max(0, Math.min(1, Number(result?.confidence) || 0)),
      reason: clean(result?.reason, 220),
    };
  });