import { chapters, topicNotes } from "@/lib/data/curriculum";
const corpus = chapters.flatMap(chapter => chapter.topics.map(topic => ({ chapter, topic, note: topicNotes[topic] }))).filter(item => item.note);
export function retrieveKnowledge(query: string) {
  const terms = query.toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length > 2);
  return corpus.map(item => ({ ...item, score: terms.reduce((n, term) => n + ([item.topic, item.chapter.name, item.chapter.subject, item.note?.definition, item.note?.key, item.note?.tip].join(" ").toLowerCase().includes(term) ? 1 : 0), 0) })).filter(item => item.score > 0).sort((a,b)=>b.score-a.score).slice(0,3).map(item => `Class ${item.chapter.class} ${item.chapter.subject} · ${item.chapter.name} · ${item.topic}\n${item.note?.definition}\nKey idea: ${item.note?.key}\nNEET tip: ${item.note?.tip}`).join("\n\n");
}
