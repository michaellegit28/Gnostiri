import type { DestId, Transcript } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   LECTURE FIXTURES
   One recording per division: time-coded lines, the moments the AI marked, and
   the notes it wrote. Notes carry the ids of the lines they came from, so a
   correction to a line flows through to the note.
   ──────────────────────────────────────────────────────────────────────────── */

export const TRANSCRIPTS: Record<DestId, Transcript> = {
  highschool: {
    id: "hs-lec-photo",
    dest: "highschool",
    contextId: "hs-bio",
    kind: "lecture",
    subject: "bio",
    title: "Class: Photosynthesis",
    meta: "6 min",
    origin: "Recorded in class",
    duration: 360,
    speakers: [
      { id: "teacher", name: "Mrs Adeyemi", role: "Teacher" },
      { id: "chidi", name: "Chidi", role: "Student" },
      { id: "zainab", name: "Zainab", role: "Student" },
    ],
    lines: [
      { id: "l1", t: 0, speaker: "teacher", text: "Good morning. Today we look at photosynthesis, the process by which green plants make their own food." },
      { id: "l2", t: 22, speaker: "teacher", text: "Photosynthesis is the process by which green plants make glucose from carbon dioxide and water, using light energy trapped by chlorophyll." },
      { id: "l3", t: 58, speaker: "teacher", text: "The equation is the one you must know: six carbon dioxide plus six water, in the presence of light and chlorophyll, gives glucose plus six oxygen." },
      { id: "l4", t: 96, speaker: "chidi", text: "Ma, why do plants need oxygen if they make it?" },
      { id: "l5", t: 108, speaker: "teacher", text: "Good question. Plants respire too: they break down glucose to release energy, and that uses oxygen. They simply make more oxygen than they use." },
      { id: "l6", t: 150, speaker: "teacher", text: "Here is the pondweed experiment. A sprig of pondweed under a funnel in water, lit by a lamp, gives off bubbles of oxygen. Count the bubbles per minute." },
      { id: "l7", t: 196, speaker: "teacher", text: "Move the lamp further away and the bubbles slow down. That shows light intensity limits the rate." },
      { id: "l8", t: 232, speaker: "zainab", text: "Does the colour of light matter?" },
      { id: "l9", t: 240, speaker: "teacher", text: "It does. Chlorophyll absorbs red and blue light best and reflects green, which is why leaves look green." },
      { id: "l10", t: 280, speaker: "teacher", text: "For the exam: state the equation, name the limiting factors, which are light, carbon dioxide and temperature, and describe the pondweed experiment." },
    ],
    moments: [
      { id: "m1", t: 22, kind: "definition", text: "Photosynthesis: glucose from CO₂ and water, using light energy trapped by chlorophyll" },
      { id: "m2", t: 58, kind: "emphasis", text: "The equation to memorise: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂" },
      { id: "m3", t: 96, kind: "question", text: "Why do plants need oxygen if they make it?" },
      { id: "m4", t: 150, kind: "example", text: "Pondweed experiment: count oxygen bubbles per minute" },
      { id: "m5", t: 280, kind: "decision", text: "Exam: equation, limiting factors, pondweed experiment" },
    ],
    notes: [
      { id: "n1", t: 22, heading: "Definition", text: "Photosynthesis is the process by which green plants make glucose from carbon dioxide and water, using light energy trapped by chlorophyll.", from: ["l2"] },
      { id: "n2", t: 58, heading: "Equation", text: "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂, in the presence of light energy and chlorophyll.", from: ["l3"] },
      { id: "n3", t: 96, heading: "Question", text: "Why do plants need oxygen if they make it? Plants respire too; they make more oxygen than they use.", from: ["l4", "l5"] },
      { id: "n4", t: 150, heading: "Experiment", text: "Pondweed under a funnel gives off oxygen bubbles. A lamp further away means fewer bubbles: light intensity limits the rate.", from: ["l6", "l7"] },
      { id: "n5", t: 232, heading: "Extra", text: "Chlorophyll absorbs red and blue light best and reflects green.", from: ["l8", "l9"] },
      { id: "n6", t: 280, heading: "For the exam", text: "State the equation, name the limiting factors (light, CO₂, temperature) and describe the pondweed experiment.", from: ["l10"] },
    ],
  },

  university: {
    id: "uni-lec-12",
    dest: "university",
    contextId: "uni-phy204",
    kind: "lecture",
    subject: "physics",
    title: "Lecture 12: The capacitor paradox",
    meta: "8 min",
    origin: "Recorded in lecture",
    duration: 480,
    speakers: [
      { id: "lecturer", name: "Dr Okafor", role: "Lecturer" },
      { id: "student", name: "Student", role: "Student" },
    ],
    lines: [
      { id: "l1", t: 0, speaker: "lecturer", text: "Last week we finished magnetostatics with Ampère's law. Today I want to show you where it breaks." },
      { id: "l2", t: 28, speaker: "lecturer", text: "Consider a capacitor charging through a resistor. A current flows in the wires, but no charge crosses the gap between the plates." },
      { id: "l3", t: 66, speaker: "lecturer", text: "Take a circular loop around the axis and span it with a flat surface between the plates. No current crosses that surface, so Ampère's law says the field is zero." },
      { id: "l4", t: 112, speaker: "lecturer", text: "Now span the same loop with a bulging surface that cuts the wire. The enclosed current is I, so the field is μ₀I over 2πr. Same loop, two answers." },
      { id: "l5", t: 158, speaker: "student", text: "Professor, which surface is correct?" },
      { id: "l6", t: 166, speaker: "lecturer", text: "Neither, and that is the point. A law of nature cannot depend on the surface you choose to calculate with. Ampère's law is incomplete." },
      { id: "l7", t: 214, speaker: "lecturer", text: "Maxwell's fix is to add the rate of change of electric flux, multiplied by ε₀. We call it the displacement current." },
      { id: "l8", t: 262, speaker: "lecturer", text: "Between the plates, the electric flux is Q over ε₀, so ε₀ dΦ/dt is exactly dQ/dt, the current in the wire. The current is continuous." },
      { id: "l9", t: 316, speaker: "student", text: "So is the magnetic field between the plates real?" },
      { id: "l10", t: 324, speaker: "lecturer", text: "It is. It has been measured, and it has the value the corrected law predicts. The field is continuous across the plates." },
      { id: "l11", t: 372, speaker: "lecturer", text: "And the consequence is spectacular. With that term, the equations predict a wave whose speed is one over the square root of μ₀ε₀: the speed of light." },
      { id: "l12", t: 430, speaker: "lecturer", text: "For the problem set: derive the field for r less than R and r greater than R, and show the two agree at r equals R. That is examinable." },
    ],
    moments: [
      { id: "m1", t: 28, kind: "definition", text: "A charging capacitor: current in the wires, none across the gap" },
      { id: "m2", t: 112, kind: "emphasis", text: "Same loop, two surfaces, two answers" },
      { id: "m3", t: 158, kind: "question", text: "Which surface is correct?" },
      { id: "m4", t: 214, kind: "definition", text: "Displacement current: ε₀ dΦ_E/dt" },
      { id: "m5", t: 262, kind: "example", text: "ε₀ dΦ_E/dt = dQ/dt = I: the current is continuous" },
      { id: "m6", t: 430, kind: "decision", text: "Problem set: derive B for r < R and r > R. Examinable." },
    ],
    notes: [
      { id: "n1", t: 28, heading: "Setup", text: "A capacitor charges through a resistor: current flows in the wires, but no charge crosses the gap between the plates.", from: ["l2"] },
      { id: "n2", t: 66, heading: "The paradox", text: "A flat surface between the plates encloses no current (B = 0). A bulging surface that cuts the wire encloses I (B = μ₀I/2πr). Same loop, two answers.", from: ["l3", "l4"] },
      { id: "n3", t: 158, heading: "Resolution", text: "Neither surface is correct: a law cannot depend on the surface chosen. Ampère's law is incomplete.", from: ["l5", "l6"] },
      { id: "n4", t: 214, heading: "Maxwell's term", text: "Add ε₀ dΦ_E/dt, the displacement current. Between the plates ε₀ dΦ/dt = dQ/dt = I, so the current is continuous.", from: ["l7", "l8"] },
      { id: "n5", t: 316, heading: "Is the field real?", text: "Yes. It has been measured, and it is continuous across the plates.", from: ["l9", "l10"] },
      { id: "n6", t: 372, heading: "Consequence", text: "The corrected equations predict a wave with speed 1/√(μ₀ε₀): the speed of light.", from: ["l11"] },
      { id: "n7", t: 430, heading: "For the problem set", text: "Derive B for r < R and r > R and show that they agree at r = R. Examinable.", from: ["l12"] },
    ],
  },

  discovery: {
    id: "disc-talk-juggle",
    dest: "discovery",
    contextId: "disc-sound",
    kind: "lecture",
    subject: "math",
    title: "Talk: The mathematics of juggling",
    meta: "7 min",
    origin: "Recorded talk",
    duration: 420,
    speakers: [
      { id: "speaker", name: "Speaker", role: "Speaker" },
      { id: "audience", name: "Audience", role: "Audience" },
    ],
    lines: [
      { id: "l1", t: 0, speaker: "speaker", text: "Every juggling pattern is a sequence of numbers. Not a picture of hands: a sequence of throws." },
      { id: "l2", t: 30, speaker: "speaker", text: "Write down, for each beat, how many beats the ball stays in the air. That number is the throw's height, and the sequence is called siteswap." },
      { id: "l3", t: 74, speaker: "speaker", text: "The pattern 3 is the cascade: every ball is thrown to the same height, three beats in the air. The pattern 51 is a shower: one ball goes high, one is passed quickly." },
      { id: "l4", t: 122, speaker: "audience", text: "How do you know a sequence is possible?" },
      { id: "l5", t: 130, speaker: "speaker", text: "There is a simple test. Add all the numbers in the sequence and divide by its length. If the average is a whole number, and no two throws land on the same beat, the pattern is juggleable." },
      { id: "l6", t: 184, speaker: "speaker", text: "The average is the number of balls. The cascade 3 has average three, so it uses three balls. The shower 51 has average three as well: same balls, different rhythm." },
      { id: "l7", t: 236, speaker: "audience", text: "Can you make a pattern that is not symmetric?" },
      { id: "l8", t: 244, speaker: "speaker", text: "Yes. 330 is a half-shower: three balls, but the pattern repeats every three throws, so it looks asymmetric." },
      { id: "l9", t: 292, speaker: "speaker", text: "And here is the beautiful part. The collision test, no two throws landing on the same beat, means the throws land on every beat exactly once. The map from throw to landing beat is a permutation. It is modular arithmetic." },
      { id: "l10", t: 348, speaker: "speaker", text: "So if you can count, you can invent patterns. Try it: write a sequence of four numbers with average four and no collisions, and you have a new trick." },
    ],
    moments: [
      { id: "m1", t: 30, kind: "definition", text: "Siteswap: how many beats each ball stays in the air" },
      { id: "m2", t: 130, kind: "example", text: "The test: whole-number average, and no two throws on the same beat" },
      { id: "m3", t: 184, kind: "emphasis", text: "The average is the number of balls" },
      { id: "m4", t: 292, kind: "insight", text: "The collision test is modular arithmetic: throw → landing beat is a permutation" },
      { id: "m5", t: 348, kind: "decision", text: "Try it: four numbers, average four, no collisions" },
    ],
    notes: [
      { id: "n1", t: 30, heading: "Siteswap", text: "For each beat, write how many beats the ball stays in the air. That sequence of numbers is the pattern's siteswap.", from: ["l2"] },
      { id: "n2", t: 74, heading: "Examples", text: "3 is the cascade: three balls, the same height. 51 is a shower: one high throw, one quick pass.", from: ["l3"] },
      { id: "n3", t: 130, heading: "The test", text: "A sequence is juggleable if its average is a whole number and no two throws land on the same beat. The average is the number of balls.", from: ["l5", "l6"] },
      { id: "n4", t: 244, heading: "Asymmetric patterns", text: "330 is a half-shower: three balls and a three-throw period, but it looks asymmetric.", from: ["l8"] },
      { id: "n5", t: 292, heading: "Why it works", text: "The collision test is modular arithmetic: the map from throw to landing beat is a permutation.", from: ["l9"] },
      { id: "n6", t: 348, heading: "Try it", text: "Write four numbers with average four and no collisions: a new trick.", from: ["l10"] },
    ],
  },
};
