import { NextResponse } from "next/server";
import { extractText } from "unpdf";
export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;
export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BYTES + 64_000) return NextResponse.json({ error: "Choose a PDF under 5 MB." }, { status: 413 });
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF file first." }, { status: 400 });
    if (file.type !== "application/pdf" || file.size < 1 || file.size > MAX_BYTES) return NextResponse.json({ error: "Choose a PDF under 5 MB." }, { status: 400 });
    const result = await extractText(new Uint8Array(await file.arrayBuffer()), { mergePages: true, pages: Array.from({ length: 25 }, (_, index) => index + 1) });
    if (result.totalPages > 25) return NextResponse.json({ error: "For safety, upload a PDF with 25 pages or fewer." }, { status: 400 });
    const text = result.text.trim().slice(0, 6_000);
    if (!text) return NextResponse.json({ error: "I couldn't find selectable text in this PDF. Try a clear image of the question instead." }, { status: 422 });
    return NextResponse.json({ text, pages: result.totalPages, fileName: file.name });
  } catch (error) {
    console.error("PDF extraction failed", error);
    return NextResponse.json({ error: "This PDF could not be read. Check that it opens correctly and try another file." }, { status: 400 });
  }
}
