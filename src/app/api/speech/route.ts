import OpenAI from "openai";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 30;
const schema = z.object({ text: z.string().min(1).max(900) });
const requests = new Map<string, { count: number; startedAt: number }>();

export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > 16_000) return NextResponse.json({ error: "Choose a shorter sentence for narration." }, { status: 413 });
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OpenAI voice is not configured. The notebook can use your browser's device voice instead." }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const bucket = requests.get(ip);
  if (bucket && now - bucket.startedAt < 60_000 && bucket.count >= 30) {
    return NextResponse.json({ error: "Voice requests are temporarily limited. Please wait a moment." }, { status: 429 });
  }
  if (!bucket || now - bucket.startedAt >= 60_000) requests.set(ip, { count: 1, startedAt: now });
  else bucket.count += 1;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a shorter sentence for narration." }, { status: 400 });
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const audio = await openai.audio.speech.create({
      model: "tts-1-hd",
      voice: "nova",
      input: parsed.data.text,
      response_format: "mp3",
      speed: 0.96,
    });
    return new Response(await audio.arrayBuffer(), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-Voice-Provider": "openai" },
    });
  } catch (error) {
    console.error("OpenAI speech request failed", error);
    return NextResponse.json({ error: "OpenAI voice could not generate audio. Try device voice or resume in a moment." }, { status: 502 });
  }
}
