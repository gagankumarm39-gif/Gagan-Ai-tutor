"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, BookOpen, ChevronDown, Download, Pause, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { jsPDF } from "jspdf";
import PhotosynthesisDiagram from "@/components/PhotosynthesisDiagram";

type Props = { text: string; title?: string };
type Segment = { kind: "text"; text: string } | { kind: "diagram"; name: "photosynthesis" };
function cleanText(value: string) { return value.replace(/^#{1,6}\s*/gm, "").replace(/^[-*+]\s+/gm, "").replace(/^\d+\.\s+/gm, "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*(.*?)\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\$\$?([^$]+)\$\$?/g, "$1").replace(/\s+/g, " ").trim(); }
function toSpeakable(source: string) { return source.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 divided by $2").replace(/\\times/g, " times ").replace(/CO₂/g, "carbon dioxide").replace(/H₂O/g, "water").replace(/C₆H₁₂O₆/g, "glucose").replace(/O₂/g, "oxygen").replace(/ΣF/g, "net force").replace(/Σ/g, "sum of ").replace(/²/g, " squared").replace(/₀/g, " zero").replace(/→/g, " to ").replace(/×/g, " times ").replace(/\s+/g, " ").trim(); }
function parseSegments(source: string): Segment[] {
  const pieces: Segment[] = [];
  const appendText = (raw: string) => raw.split(/\r?\n+/).map(cleanText).filter(Boolean).forEach(block => block.split(/(?<=[.!?])\s+(?=[A-Z0-9“])/).map(cleanText).filter(Boolean).forEach(text => pieces.push({ kind: "text", text })));
  const marker = /\[\[DIAGRAM:(photosynthesis)\]\]/gi;
  let last = 0;
  for (const match of source.matchAll(marker)) {
    const index = match.index ?? 0;
    appendText(source.slice(last, index));
    pieces.push({ kind: "diagram", name: "photosynthesis" });
    last = index + match[0].length;
  }
  appendText(source.slice(last));
  return pieces;
}
function highlightedText(text: string) {
  const terms = /\b(photosynthesis|chlorophyll|chloroplast|thylakoid|stroma|Calvin cycle|ATP|NADPH|carbon dioxide|glucose|photolysis|oxygen)\b/gi;
  const keyTerm = /^(photosynthesis|chlorophyll|chloroplast|thylakoid|stroma|Calvin cycle|ATP|NADPH|carbon dioxide|glucose|photolysis|oxygen)$/i;
  return text.split(terms).map((part, i) => keyTerm.test(part) ? <strong className="paper-key-term" key={`${part}-${i}`}>{part}</strong> : <span key={i}>{part}</span>);
}
function pdfText(source: string) { return cleanText(source.replace(/\[\[DIAGRAM:photosynthesis\]\]/g, "[Photosynthesis diagram]")).replace(/CO₂/g, "CO2").replace(/H₂O/g, "H2O").replace(/C₆H₁₂O₆/g, "C6H12O6").replace(/O₂/g, "O2").replace(/→/g, "->").replace(/Σ/g, "sum ").replace(/²/g, "^2"); }
function schedule(callback: () => void, delay: number) { return window.setTimeout(callback, delay); }

export default function TeachingPlayer({ text, title = "Your lesson" }: Props) {
  const segments = useMemo(() => parseSegments(text), [text]);
  const [mode, setMode] = useState<"reading" | "notebook">("reading");
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState(-1);
  const [written, setWritten] = useState(0);
  const [speed, setSpeed] = useState(0.96);
  const [saved, setSaved] = useState(false);
  const [voiceLabel, setVoiceLabel] = useState("OpenAI voice · device voice fallback");
  const [diagramProgress, setDiagramProgress] = useState(0);
  const areaRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const indexRef = useRef(0);
  const generationRef = useRef(0);
  const pausedRef = useRef(false);
  const playingRef = useRef(playing); playingRef.current = playing;
  const timerRef = useRef<number | null>(null);
  const aiVoiceRef = useRef(true);
  const requestPendingRef = useRef(false);
  const segmentsRef = useRef(segments);
  segmentsRef.current = segments;

  useEffect(() => {
    const interrupt = () => { if (!playingRef.current || pausedRef.current) return; pausedRef.current = true; setPaused(true); if (audioRef.current) audioRef.current.pause(); else if ("speechSynthesis" in window) window.speechSynthesis.pause(); if (timerRef.current) window.clearTimeout(timerRef.current); };
    window.addEventListener("gagan:interrupt-lesson", interrupt);
    return () => { window.removeEventListener("gagan:interrupt-lesson", interrupt); generationRef.current++; if (timerRef.current) window.clearTimeout(timerRef.current); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); audioRef.current?.pause(); if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current); };
  }, []);
  useEffect(() => { areaRef.current?.scrollTo({ top: areaRef.current.scrollHeight, behavior: "smooth" }); }, [written, current, mode, diagramProgress]);
  const clearAudio = () => { audioRef.current?.pause(); audioRef.current = null; if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current); audioUrlRef.current = null; };
  const stop = () => { generationRef.current++; requestPendingRef.current = false; if (timerRef.current) window.clearTimeout(timerRef.current); timerRef.current = null; clearAudio(); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); utteranceRef.current = null; pausedRef.current = false; indexRef.current = 0; setPlaying(false); setPaused(false); setCurrent(-1); setWritten(0); setDiagramProgress(0); };
  const saveNote = () => { try { const key = "gagan-saved-notes"; const notes = JSON.parse(localStorage.getItem(key) || "[]") as { title: string; text: string; savedAt: string }[]; if (!notes.some(note => note.title === title && note.text === text)) notes.unshift({ title, text, savedAt: new Date().toISOString() }); localStorage.setItem(key, JSON.stringify(notes.slice(0, 100))); setSaved(true); } catch { setSaved(false); } };
  const downloadNote = () => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const left = 18, right = 192, width = right - left;
    doc.setProperties({ title, subject: "Gagan AI Tutor lesson notes", author: "Gagan AI Tutor" });
    const header = (page: number) => { doc.setFillColor(111, 79, 145); doc.rect(0, 0, 210, 13, "F"); doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.text("GAGAN AI TUTOR  ·  LESSON NOTES", left, 8.5); doc.setTextColor(115, 102, 128); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.text(`Page ${page}`, right, 287, { align: "right" }); };
    header(1); let y = 27;
    doc.setTextColor(46, 39, 57); doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.text(pdfText(title), left, y, { maxWidth: width }); y += 11;
    doc.setDrawColor(222, 211, 232); doc.line(left, y, right, y); y += 8;
    const source = text.replace(/\[\[DIAGRAM:photosynthesis\]\]/g, "\n[DIAGRAM: Photosynthesis overview — light reactions in thylakoid membranes; carbon fixation in the stroma; oxygen originates from water.]\n");
    const lines = source.split(/\r?\n/); let page = 1;
    for (const raw of lines) {
      const line = raw.trim(); if (!line) { y += 3; continue; }
      const isHeading = /^#{1,3}\s/.test(line); const body = pdfText(line.replace(/^#{1,3}\s*/, "").replace(/^[-*+]\s+/, "• "));
      doc.setFont("helvetica", isHeading ? "bold" : "normal"); doc.setFontSize(isHeading ? 12 : 10); doc.setTextColor(isHeading ? 91 : 65, isHeading ? 66 : 59, isHeading ? 119 : 74);
      const wrapped = doc.splitTextToSize(body, width);
      if (y + wrapped.length * (isHeading ? 6 : 5) > 277) { doc.addPage(); page++; header(page); y = 23; }
      doc.text(wrapped, left, y); y += wrapped.length * (isHeading ? 6 : 5) + (isHeading ? 3 : 1);
    }
    doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "gagan-lesson"}.pdf`);
  };
  async function playAt(i: number, token: number) {
    if (token !== generationRef.current || pausedRef.current) return;
    if (i >= segmentsRef.current.length) { setPlaying(false); setPaused(false); pausedRef.current = false; setCurrent(-1); return; }
    const segment = segmentsRef.current[i]; setCurrent(i); setWritten(w => Math.max(w, i + 1)); indexRef.current = i;
    if (segment.kind === "diagram") {
      setDiagramProgress(1);
      const draw = (step: number) => {
        if (token !== generationRef.current || pausedRef.current) return;
        setDiagramProgress(step);
        if (step < 4) timerRef.current = window.setTimeout(() => draw(step + 1), 520);
        else timerRef.current = window.setTimeout(() => playAt(i + 1, token), 600);
      };
      timerRef.current = window.setTimeout(() => draw(1), 520); return;
    }
    const sentence = toSpeakable(segment.text);
    if (aiVoiceRef.current) {
      try {
        requestPendingRef.current = true;
        const response = await fetch("/api/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: sentence.slice(0, 900) }) });
        if (token !== generationRef.current) return;
        requestPendingRef.current = false;
        if (response.ok) {
          const blob = await response.blob(); const url = URL.createObjectURL(blob); audioUrlRef.current = url;
          const audio = new Audio(url); audioRef.current = audio; audio.playbackRate = speed;
          audio.onended = () => { clearAudio(); void playAt(i + 1, token); };
          audio.onerror = () => { clearAudio(); aiVoiceRef.current = false; setVoiceLabel("Device voice · OpenAI voice unavailable"); void speakWithDevice(sentence, i, token); };
          if (!pausedRef.current) await audio.play(); return;
        }
        aiVoiceRef.current = false; setVoiceLabel("Device voice · OpenAI voice not configured");
      } catch { if (token !== generationRef.current) return; requestPendingRef.current = false; aiVoiceRef.current = false; setVoiceLabel("Device voice · OpenAI voice unavailable"); }
    }
    await speakWithDevice(sentence, i, token);
  }
  function speakWithDevice(sentence: string, i: number, token: number) {
    return new Promise<void>(resolve => {
      if (token !== generationRef.current || pausedRef.current) { resolve(); return; }
      if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
        setVoiceLabel("Voice unavailable · notebook writing only"); timerRef.current = schedule(() => { void playAt(i + 1, token); resolve(); }, Math.max(800, sentence.length * 35)); return;
      }
      const utterance = new SpeechSynthesisUtterance(sentence); utterance.lang = "en-IN"; utterance.rate = speed; utterance.pitch = 1.02;
      utterance.onend = () => { if (token === generationRef.current) void playAt(i + 1, token); resolve(); };
      utterance.onerror = event => { if (event.error !== "canceled" && event.error !== "interrupted") setVoiceLabel("Device voice had a problem · press resume to retry"); resolve(); };
      utteranceRef.current = utterance; window.speechSynthesis.speak(utterance);
    });
  }
  const start = () => { stop(); const token = generationRef.current; pausedRef.current = false; setWritten(0); setPlaying(true); void playAt(0, token); };
  const resume = () => { pausedRef.current = false; setPaused(false); setPlaying(true); if (audioRef.current) { void audioRef.current.play(); return; } if (requestPendingRef.current) return; if ("speechSynthesis" in window && window.speechSynthesis.paused) { window.speechSynthesis.resume(); return; } void playAt(indexRef.current, generationRef.current); };
  const toggle = () => { if (!playing) { if (current < 0) start(); else resume(); return; } if (!paused) { pausedRef.current = true; setPaused(true); if (audioRef.current) audioRef.current.pause(); else if ("speechSynthesis" in window) window.speechSynthesis.pause(); if (timerRef.current) window.clearTimeout(timerRef.current); } else resume(); };
  const visible = mode === "notebook" ? segments.slice(0, written) : segments;
  return <section className={`teaching-player ${expanded ? "teaching-player-open" : ""}`} aria-label="Lesson playback">
    <div className="teaching-player-head"><div className="teaching-player-title"><span className="teaching-player-icon"><BookOpen size={14}/></span><div><b>{title}</b><small>{voiceLabel} · sentence-synced notes</small></div></div><div className="teaching-player-actions">{expanded && <><button className={`teaching-save ${saved ? "is-saved" : ""}`} onClick={saveNote}><Bookmark size={12}/>{saved ? "Saved" : "Save"}</button><button className="teaching-save" onClick={downloadNote} aria-label="Download lesson as PDF"><Download size={12}/> PDF</button><div className="teaching-view-switch"><button className={mode === "reading" ? "active" : ""} onClick={() => setMode("reading")}>Clean</button><button className={mode === "notebook" ? "active" : ""} onClick={() => setMode("notebook")}>Notebook</button></div></>}<button className="teaching-expand" onClick={() => { if (expanded) { if (playing) stop(); setExpanded(false); } else { setExpanded(true); start(); } }}>{expanded ? "Close" : "Teach this"}<ChevronDown size={14}/></button></div></div>
    {expanded && <><div className={`teaching-paper ${mode === "notebook" ? "paper-notebook" : "paper-clean"}`} ref={areaRef}><div className="paper-margin" hidden={mode !== "notebook"}/><div className="paper-inner">{mode === "notebook" && <div className="paper-title">{title.toUpperCase()}</div>}{visible.map((segment, i) => segment.kind === "diagram" ? playing && i > current ? null : <div key={`diagram-${i}`} className={`player-diagram ${i === current ? "diagram-current" : ""}`}><PhotosynthesisDiagram zoom={1} playing={i === current && playing && !paused} progress={Math.max(1, i === current ? diagramProgress : 4)}/><span>Gagan visual · Photosynthesis overview</span></div> : <p key={`line-${i}`} className={`${mode === "notebook" ? "paper-line handwriting" : "clean-line"} ${i === current ? "line-speaking" : ""}`}>{highlightedText(segment.text)}</p>)}</div></div>
    <div className="teaching-player-controls"><div className="playback-buttons"><button className="playback-main" onClick={toggle} aria-label={playing ? (paused ? "Resume teaching" : "Pause teaching") : "Start teaching"}>{playing && !paused ? <Pause size={15}/> : <Play size={15}/>}<span>{playing ? (paused ? "Resume" : "Pause") : current >= 0 ? "Continue" : "Teach this"}</span></button><button className="playback-stop" onClick={() => { if (playing) { pausedRef.current = true; setPaused(true); if (audioRef.current) audioRef.current.pause(); else if ("speechSynthesis" in window) window.speechSynthesis.pause(); } else stop(); }} aria-label={playing ? "Interrupt teaching" : "Stop teaching"}><Square size={13}/></button><button className="playback-stop" onClick={start} aria-label="Restart teaching"><RotateCcw size={13}/></button></div><div className="playback-progress"><span>STEP {Math.max(0, current + 1)} / {segments.length}</span><i><b style={{ width: `${segments.length ? (Math.max(0, current + 1) / segments.length) * 100 : 0}%` }}/></i></div><label className="voice-speed"><Volume2 size={13}/><select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={0.8}>0.8×</option><option value={0.96}>1×</option><option value={1.1}>1.1×</option></select></label></div></>}
  </section>;
}
