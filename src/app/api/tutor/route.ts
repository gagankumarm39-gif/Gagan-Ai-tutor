import { NextResponse } from "next/server";
import { z } from "zod";
import { tutorReply } from "@/lib/ai/service";
const bodySchema = z.object({ messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(6000), image: z.string().max(8_500_000).regex(/^data:image\/(png|jpeg|webp);base64,/).optional() })).min(1).max(30), mode: z.enum(["Explain", "Socratic", "Exam", "Revision", "Beginner"]), classLevel: z.union([z.literal(11),z.literal(12)]).optional() });
const usage = new Map<string, { count: number; at: number }>();
export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > 9_000_000) return NextResponse.json({ error: "The question upload is too large. Choose an image under 6 MB." }, { status: 413 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now(); const current = usage.get(ip);
  if (!current || now - current.at > 60_000) usage.set(ip, { count: 1, at: now });
  else if (current.count >= 20) return NextResponse.json({ error: "A short pause helps keep the tutor available. Try again in a minute." }, { status: 429 });
  else current.count++;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please send a message under 6,000 characters." }, { status: 400 });
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({ async start(controller) {
    try {
      for await (const part of tutorReply(parsed.data.messages, parsed.data.mode, parsed.data.classLevel ?? 12)) controller.enqueue(encoder.encode(part.text));
      controller.close();
    } catch (error) {
      console.error("Tutor stream failed", error);
      controller.enqueue(encoder.encode("\n\nThe tutor connection was interrupted. Please try again."));
      controller.close();
    }
  } });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no", "X-AI-Provider": process.env.OPENAI_API_KEY ? "openai" : "demo" } });
}
