import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { demoReply, type TutorMode } from "./demo";
import { retrieveKnowledge } from "./knowledge";
export type Turn = { role: "user" | "assistant"; content: string; image?: string };
export async function* tutorReply(messages: Turn[], mode: TutorMode, classLevel: 11 | 12): AsyncGenerator<{ text: string; provider: "demo" | "openai" }> {
  const latest = messages.at(-1)?.content ?? "";
  const context = retrieveKnowledge(latest);
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const text = demoReply(latest, mode);
    for (let i = 0; i < text.length; i += 20) yield { text: text.slice(i, i + 20), provider: "demo" };
    return;
  }
  const client = new OpenAI({ apiKey });
  const history: ChatCompletionMessageParam[] = messages.slice(-14).map(message => {
    if (message.role === "user" && message.image) return { role: "user", content: [{ type: "text", text: message.content }, { type: "image_url", image_url: { url: message.image, detail: "high" } }] };
    if (message.role === "user") return { role: "user", content: message.content };
    return { role: "assistant", content: message.content };
  });
  const stream = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini", stream: true, temperature: 0.45,
    messages: [
      { role: "system", content: `You are Gagan, a patient, accurate NEET UG personal teacher for Indian students. Student is currently studying Class ${classLevel}. Mode: ${mode}. Teach, do not dump a generic chatbot answer. Inspect any attached image as part of the question when vision is available, and state uncertainty instead of inventing unreadable details. Use all earlier turns to preserve the learner's current lesson context, terminology, level, and unanswered follow-up; do not restart the lesson unless asked. For a concept explanation, use this compact Markdown lesson structure: a clear topic heading; simple introduction and definition; numbered explanation; important concept bullets; one short example; NEET examination points; quick revision. Omit sections that don't fit the student's request. Use equations in $LaTeX$ when useful, explain each symbol and unit, and use tables only when they aid comparison. When a labelled visual materially improves understanding, insert exactly one supported marker on its own line at the point where it is first discussed: [[DIAGRAM:photosynthesis]]. Use only a diagram name the app supports; currently that is photosynthesis. Decide from the learner's question and explanation whether a diagram is useful. Never add a marker for decoration or claim a visual is shown unless you add the marker. Add a meaningful understanding checkpoint at the end, not after every paragraph. In Socratic mode, guide with a useful question or hint before giving the complete answer, then respond to the learner's last attempt. Avoid claiming exact textbook quotes. Use the retrieved original notes below when relevant and cite the class, subject, chapter and topic in a short source note. Never claim to have consulted a source you did not receive. State uncertainty clearly. Be concise, accurate and warm.\n\nRetrieved study notes:\n${context || "No matching local note was found."}` },
      ...history,
    ],
  });
  for await (const chunk of stream) { const text = chunk.choices[0]?.delta?.content; if (text) yield { text, provider: "openai" }; }
}
