import { NextResponse } from "next/server";
import { z } from "zod";
import { chapters } from "@/lib/data/curriculum";
const schema = z.object({ subject: z.enum(["Physics", "Chemistry", "Biology"]), chapter: z.string().min(1), difficulty: z.enum(["Gentle", "NEET standard", "Challenge"]), count: z.number().int().min(1).max(10) });
const bank = [
 { subject: "Physics", topic: "Newton's laws", q: "A 2 kg object accelerates at 3 m s⁻² on a frictionless horizontal surface. The net force is:", options: ["1.5 N", "5 N", "6 N", "9 N"], answer: 2, explanation: "Newton's second law gives F = ma = 2 × 3 = 6 N." },
 { subject: "Physics", topic: "Electric field", q: "The SI unit of electric field is:", options: ["C N⁻¹", "N C⁻¹", "J C", "C m⁻²"], answer: 1, explanation: "E = F/q, so the SI unit is newton per coulomb (N C⁻¹)." },
 { subject: "Chemistry", topic: "Chemical bonding", q: "The shape of a molecule with four bonding pairs and no lone pairs around the central atom is:", options: ["Linear", "Trigonal planar", "Tetrahedral", "Square planar"], answer: 2, explanation: "Four electron domains with no lone pairs arrange tetrahedrally, with an ideal angle of 109.5°." },
 { subject: "Biology", topic: "Cell organelles", q: "Which organelle is the primary site of aerobic ATP production in eukaryotic cells?", options: ["Golgi apparatus", "Lysosome", "Mitochondrion", "Ribosome"], answer: 2, explanation: "The mitochondrion is the principal site of aerobic respiration and ATP synthesis in eukaryotic cells." },
 { subject: "Biology", topic: "DNA structure", q: "A guanine–cytosine base pair is held together by:", options: ["One hydrogen bond", "Two hydrogen bonds", "Three hydrogen bonds", "Four hydrogen bonds"], answer: 2, explanation: "G–C pairs form three hydrogen bonds; A–T pairs form two." },
];
export async function POST(request: Request) { const parsed = schema.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ error: "Check your quiz settings." }, { status: 400 }); const { subject, count } = parsed.data; const pool = bank.filter(x => x.subject === subject); const questions = Array.from({ length: count }, (_, i) => { const item = pool[i % pool.length]; return { id: `${Date.now()}-${i}`, ...item }; }); return NextResponse.json({ questions, source: "demo" }); }
export async function GET() { return NextResponse.json({ subjects: [...new Set(chapters.map(c => c.subject))], chapters: chapters.map(c => ({ id: c.id, name: c.name, subject: c.subject })) }); }
