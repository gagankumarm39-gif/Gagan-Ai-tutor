export type TutorMode = "Explain" | "Socratic" | "Exam" | "Revision" | "Beginner";
export function demoReply(question: string, mode: TutorMode): string {
  const q = question.toLowerCase();
  let topic = "The core idea";
  let core = "Start by identifying what the question asks and what information is available. Connect those clues to one core principle, then work through the reasoning in small steps.";
  let example = "For a new question, write the known facts first, name the relevant principle, and check that your conclusion answers exactly what was asked.";
  let neet = "Read the command word carefully, keep units with physical quantities, and check whether the question asks for a definition, a comparison, or an application.";
  if (/photosynth|chloroplast|chlorophyll|plant.*sunlight/.test(q)) {
    topic = "Photosynthesis";
    core = "Photosynthesis is the process by which green plants use light energy to synthesise carbohydrates from carbon dioxide and water. Chlorophyll in chloroplasts captures light; the light-dependent reactions generate ATP and NADPH, which help fix carbon in the Calvin cycle. Oxygen released during photosynthesis comes from water, not carbon dioxide.";
    example = "In a leaf, CO₂ enters mainly through stomata. Water reaches the leaf through xylem. Light absorbed by chlorophyll powers reactions in chloroplasts, and sugars provide chemical energy for the plant.";
    neet = "Keep the sites and products distinct: light reactions occur on thylakoid membranes; the Calvin cycle occurs in the stroma. Oxygen evolved is derived from photolysis of water.";
  } else if (/newton|force|friction|motion|accelerat/.test(q)) {
    topic = "Newton’s laws of motion";
    core = "Start with a free-body diagram: isolate one object and draw every external force on it. Newton’s second law is ΣF = ma, applied separately along each axis. Choose a positive direction, resolve angled forces, and keep signs consistent. If the net force is zero, acceleration is zero; the object may be at rest or move at constant velocity.";
    example = "For a 2 kg object with a net force of 6 N to the right, a = F/m = 6/2 = 3 m s⁻² to the right.";
    neet = "Action–reaction pairs act on different bodies and therefore never cancel on one object’s free-body diagram.";
  } else if (/electric|charge|field|coulomb/.test(q)) {
    topic = "Electric field";
    core = "Electric field is force per unit positive test charge: E = F/q₀. For a point charge Q at distance r, |E| = k|Q|/r². Its direction is away from a positive source and toward a negative source. For several charges, add field vectors by superposition.";
    example = "Doubling the distance from a point charge reduces the field magnitude to one quarter because E varies as 1/r².";
    neet = "Add vectors, not just magnitudes. Field direction is defined by the force on a positive test charge.";
  } else if (/cell|mitochond|organelle|biology/.test(q)) {
    topic = "Cell organisation";
    core = "A cell is a coordinated system of specialised parts. The plasma membrane controls exchange, ribosomes synthesise proteins, and mitochondria are a major site of aerobic ATP production in eukaryotes. Mitochondria and chloroplasts are semiautonomous: they have DNA and ribosomes, but still depend on nuclear genes.";
    example = "A protein destined for secretion may be made by a ribosome on rough ER, modified in the ER, and processed and packaged by the Golgi apparatus.";
    neet = "Connect each organelle to its function, and remember that semiautonomous organelles still rely on the cell.";
  } else if (/dna|replication|genetic/.test(q)) {
    topic = "DNA replication";
    core = "DNA replication is semiconservative: each daughter double helix contains one parental strand and one new strand. Helicase separates the strands. DNA polymerase extends new DNA only in the 5′→3′ direction, producing a continuous leading strand and discontinuous Okazaki fragments on the lagging strand.";
    example = "Because the template strands are antiparallel, the two new strands cannot both be synthesised continuously toward the replication fork.";
    neet = "Pair A with T using two hydrogen bonds and G with C using three; keep strand directionality clear.";
  } else if (/bond|hybrid|vsepr|molecular shape|chem/.test(q)) {
    topic = "Chemical bonding and shape";
    core = "To predict molecular shape, draw the Lewis structure and count electron domains around the central atom. VSEPR arranges these domains to reduce repulsion. Lone pairs repel more strongly than bonding pairs and can compress bond angles. Steric number 2, 3, and 4 correspond to sp, sp², and sp³ hybridisation in the basic model.";
    example = "NH₃ has four electron domains around nitrogen: three bonding pairs and one lone pair. Its electron-domain geometry is tetrahedral, while its molecular shape is trigonal pyramidal.";
    neet = "State whether you mean electron-domain geometry or molecular shape; lone pairs count for the first but are not atoms in the second.";
  }
  const prefix: Record<TutorMode, string> = { Explain: "", Socratic: "", Exam: "", Revision: "", Beginner: "" };
  const title = mode === "Revision" ? `Quick recall: ${topic}` : mode === "Exam" ? `NEET approach: ${topic}` : topic;
  const intro = mode === "Beginner" ? "Let's start with the plain-language version." : "Here is the idea in manageable steps.";
  const socratic = mode === "Socratic" ? `\n\n### Let's reason together\nBefore I give you the full explanation, start with this: what do you think the key role of the main process or principle is here? Share your thinking and I’ll help you check it.` : "";
  const checkpoint = mode === "Revision" ? "**Recall prompt:** Say the key idea without looking, then check it against the note above." : mode === "Socratic" ? "**Checkpoint 1 · Basic understanding:** In one sentence, what is the central idea?" : "### Check your understanding\nCan you explain the key idea in one sentence, then apply it to a new example?";
  const diagramCue = topic === "Photosynthesis" ? "\n\n[[DIAGRAM:photosynthesis]]" : "";
  const body = mode === "Socratic" ? `## ${title}\n\n${intro}\n\n### A useful starting point\n${core}${diagramCue}\n\n${checkpoint}${socratic}` : `## ${title}\n\n### Simple introduction\n${intro}\n\n### Definition and explanation\n${core}${diagramCue}\n\n### Example\n${example}\n\n### NEET examination point\n${neet}\n\n${checkpoint}`;
  return prefix[mode] + body + "\n\n---\n*Demo tutor · Add an OpenAI API key for live, streamed model responses and image understanding.*";
}
