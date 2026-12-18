import type { DestId, KGraph } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   KNOWLEDGE FIXTURES
   One map per division. Positions are hand-placed on a 1000 × 620 canvas, so
   the map is the same every time it is opened and every node can be reached in
   a predictable order from the keyboard.
   ──────────────────────────────────────────────────────────────────────────── */

export const GRAPHS: Record<DestId, KGraph> = {
  highschool: {
    id: "hs-graph",
    dest: "highschool",
    title: "Skill map: Physics and Biology",
    nodes: [
      { id: "hs-units", label: "Units and dimensions", subject: "physics", x: 150, y: 90, state: "mastered", mastery: 0.92, blurb: "SI units, dimensions and powers of ten.", evidence: [{ kind: "question", label: "12 questions answered correctly", to: "/highschool/questions" }] },
      { id: "hs-vectors", label: "Vectors", subject: "physics", x: 150, y: 250, state: "mastered", mastery: 0.85, blurb: "Adding and resolving vectors; components.", evidence: [{ kind: "question", label: "9 questions answered correctly", to: "/highschool/questions" }] },
      { id: "hs-motion", label: "Motion", subject: "physics", x: 400, y: 90, state: "mastered", mastery: 0.88, blurb: "Speed, velocity, acceleration and the equations of motion.", evidence: [{ kind: "question", label: "14 questions answered correctly", to: "/highschool/questions" }] },
      { id: "hs-force", label: "Force and laws", subject: "physics", x: 400, y: 260, state: "learning", mastery: 0.55, blurb: "Newton's laws, friction and circular motion.", evidence: [{ kind: "question", label: "6 of 11 correct last week", to: "/highschool/questions" }] },
      { id: "hs-work", label: "Work, energy and power", subject: "physics", x: 400, y: 440, state: "due", mastery: 0.6, blurb: "Work, energy, power and conservation.", evidence: [{ kind: "lecture", label: "Ohm's law lesson: power", to: "/highschool/professor" }] },
      { id: "hs-current", label: "Current and Ohm's law", subject: "physics", x: 650, y: 90, state: "learning", mastery: 0.5, blurb: "Current, voltage, resistance and Ohm's law.", evidence: [{ kind: "lecture", label: "Ohm's law: the push, the flow and the resistance", to: "/highschool/professor" }] },
      { id: "hs-magnetic", label: "Magnetic field", subject: "physics", x: 650, y: 270, state: "learning", mastery: 0.4, blurb: "The field around a wire and a solenoid; force on a current.", evidence: [{ kind: "question", label: "4 of 9 correct", to: "/highschool/questions" }] },
      { id: "hs-induction", label: "Electromagnetic induction", subject: "physics", x: 880, y: 160, state: "new", mastery: 0.15, blurb: "Faraday's and Lenz's laws; induced emf.", evidence: [{ kind: "tutor", label: "A magnet and a coil", to: "/highschool/tutor" }, { kind: "pdf", label: "Revision handout", to: "/highschool/pdf" }] },
      { id: "hs-ac", label: "A.C. and transformers", subject: "physics", x: 880, y: 380, state: "new", mastery: 0.05, blurb: "Alternating current, generators and transformers.", evidence: [{ kind: "pdf", label: "Revision handout, pp. 3–5", to: "/highschool/pdf" }] },
      { id: "hs-atomic", label: "Atomic and nuclear physics", subject: "physics", x: 650, y: 480, state: "new", mastery: 0, blurb: "Atomic structure, radioactivity and nuclear energy.", evidence: [] },
      { id: "hs-cell", label: "Cell structure", subject: "bio", x: 150, y: 420, state: "mastered", mastery: 0.8, blurb: "Organelles, and the structures only plant cells have.", evidence: [{ kind: "note", label: "My notes: Cell biology", to: "/highschool/notes" }] },
      { id: "hs-osmosis", label: "Osmosis", subject: "bio", x: 150, y: 560, state: "learning", mastery: 0.6, blurb: "Water movement across a membrane; turgor and plasmolysis.", evidence: [{ kind: "note", label: "My notes: Cell biology", to: "/highschool/notes" }, { kind: "pdf", label: "Cell biology: past questions", to: "/highschool/pdf" }] },
    ],
    edges: [
      { from: "hs-units", to: "hs-vectors", kind: "prereq" },
      { from: "hs-units", to: "hs-motion", kind: "prereq" },
      { from: "hs-motion", to: "hs-force", kind: "prereq" },
      { from: "hs-vectors", to: "hs-force", kind: "prereq" },
      { from: "hs-force", to: "hs-work", kind: "prereq" },
      { from: "hs-work", to: "hs-current", kind: "related" },
      { from: "hs-current", to: "hs-magnetic", kind: "prereq" },
      { from: "hs-magnetic", to: "hs-induction", kind: "prereq" },
      { from: "hs-induction", to: "hs-ac", kind: "prereq" },
      { from: "hs-current", to: "hs-ac", kind: "related" },
      { from: "hs-units", to: "hs-atomic", kind: "prereq" },
      { from: "hs-cell", to: "hs-osmosis", kind: "prereq" },
    ],
    next: [
      { nodeId: "hs-induction", why: "The magnetic field is behind you and the exam is close. Induction is the highest-value new topic on the map." },
      { nodeId: "hs-work", why: "Due for review: you last practised it three weeks ago, and power comes up in the electricity questions." },
    ],
    bridges: [
      { id: "b1", label: "From Ohm's law to transformers", nodes: ["hs-current", "hs-ac"], why: "Resistance and the turns ratio are the two calculations that carry the electricity questions." },
    ],
    gaps: [{ nodeId: "hs-atomic", why: "Units and dimensions are mastered, but nothing since has touched atomic physics." }],
  },

  university: {
    id: "uni-graph",
    dest: "university",
    title: "Concept map: PHY 204 · CSC 201 · CHM 102",
    nodes: [
      { id: "u-efield", label: "Electric field", subject: "physics", course: "PHY 204", x: 130, y: 110, state: "mastered", mastery: 0.9, blurb: "Field of point charges and continuous distributions.", evidence: [{ kind: "question", label: "Problem set 2: 8 of 8", to: "/university/assess" }] },
      { id: "u-gauss", label: "Gauss's law", subject: "physics", course: "PHY 204", x: 130, y: 270, state: "mastered", mastery: 0.82, blurb: "Flux through a closed surface, and symmetric fields.", evidence: [{ kind: "question", label: "Problem set 2: 5 of 6", to: "/university/assess" }] },
      { id: "u-potential", label: "Electric potential", subject: "physics", course: "PHY 204", x: 130, y: 430, state: "learning", mastery: 0.6, blurb: "Potential, potential energy and equipotentials.", evidence: [{ kind: "question", label: "4 of 7 correct", to: "/university/assess" }] },
      { id: "u-capacitor", label: "Capacitors", subject: "physics", course: "PHY 204", x: 360, y: 350, state: "learning", mastery: 0.55, blurb: "Capacitance, stored energy and charging.", evidence: [{ kind: "pdf", label: "Course reader, §2–3", to: "/university/pdf" }, { kind: "tutor", label: "The field between the plates", to: "/university/tutor" }] },
      { id: "u-bfield", label: "Magnetic field", subject: "physics", course: "PHY 204", x: 360, y: 130, state: "mastered", mastery: 0.78, blurb: "Fields of currents; the Biot–Savart law.", evidence: [{ kind: "question", label: "Problem set 3, Q1", to: "/university/assess" }] },
      { id: "u-ampere", label: "Ampère's law", subject: "physics", course: "PHY 204", x: 580, y: 130, state: "learning", mastery: 0.62, blurb: "The circulation of B around a closed loop.", evidence: [{ kind: "lecture", label: "Lecture 12: The capacitor paradox", to: "/university/lecture" }] },
      { id: "u-displacement", label: "Displacement current", subject: "physics", course: "PHY 204", x: 580, y: 310, state: "learning", mastery: 0.35, blurb: "Maxwell's term ε₀ dΦ_E/dt and the field between the plates.", evidence: [{ kind: "lecture", label: "Lecture 12, 3:34", to: "/university/lecture" }, { kind: "tutor", label: "The field between the plates", to: "/university/tutor" }] },
      { id: "u-maxwell", label: "Maxwell's equations", subject: "physics", course: "PHY 204", x: 800, y: 220, state: "new", mastery: 0.2, blurb: "The four equations together, in integral and differential form.", evidence: [{ kind: "pdf", label: "Course reader, §4", to: "/university/pdf" }] },
      { id: "u-waves", label: "Electromagnetic waves", subject: "physics", course: "PHY 204", x: 800, y: 400, state: "new", mastery: 0.05, blurb: "The wave equation and the speed of light.", evidence: [{ kind: "pdf", label: "Course reader, §5", to: "/university/pdf" }] },
      { id: "u-fourier", label: "Fourier analysis", subject: "math", course: "CSC 201", x: 580, y: 500, state: "learning", mastery: 0.4, blurb: "Any periodic signal as a sum of sines.", evidence: [{ kind: "question", label: "CSC 201 quiz: 3 of 5", to: "/university/questions" }] },
      { id: "u-fft", label: "Fast Fourier transform", subject: "cs", course: "CSC 201", x: 800, y: 560, state: "new", mastery: 0.1, blurb: "Computing a spectrum in O(n log n).", evidence: [{ kind: "question", label: "Not yet attempted", to: "/university/questions" }] },
      { id: "u-firstlaw", label: "First law of thermodynamics", subject: "chem", course: "CHM 102", x: 130, y: 560, state: "learning", mastery: 0.5, blurb: "Energy conservation: ΔU = q + w.", evidence: [{ kind: "note", label: "My notes: Thermodynamics", to: "/university/notes" }] },
      { id: "u-gibbs", label: "Gibbs free energy", subject: "chem", course: "CHM 102", x: 360, y: 540, state: "learning", mastery: 0.45, blurb: "The criterion for spontaneity: ΔG = ΔH − TΔS.", evidence: [{ kind: "note", label: "My notes: Thermodynamics", to: "/university/notes" }] },
    ],
    edges: [
      { from: "u-efield", to: "u-gauss", kind: "prereq" },
      { from: "u-efield", to: "u-potential", kind: "prereq" },
      { from: "u-gauss", to: "u-capacitor", kind: "prereq" },
      { from: "u-potential", to: "u-capacitor", kind: "prereq" },
      { from: "u-bfield", to: "u-ampere", kind: "prereq" },
      { from: "u-ampere", to: "u-displacement", kind: "prereq" },
      { from: "u-capacitor", to: "u-displacement", kind: "related" },
      { from: "u-displacement", to: "u-maxwell", kind: "prereq" },
      { from: "u-maxwell", to: "u-waves", kind: "prereq" },
      { from: "u-waves", to: "u-fourier", kind: "bridge", why: "A wave is described by its spectrum, and Fourier analysis is the tool that finds it." },
      { from: "u-fourier", to: "u-fft", kind: "prereq" },
      { from: "u-waves", to: "u-fft", kind: "bridge", why: "The FFT is how a computer takes a wave apart." },
      { from: "u-firstlaw", to: "u-gibbs", kind: "prereq" },
      { from: "u-firstlaw", to: "u-capacitor", kind: "bridge", why: "The energy stored in a capacitor's field (½CV²) and the first law are the same bookkeeping: energy is stored and transferred, never created." },
    ],
    next: [
      { nodeId: "u-displacement", why: "Ampère's law is solid and the capacitor is understood. The displacement term is the next step, and it is examinable." },
      { nodeId: "u-fourier", why: "It unlocks the wave material in PHY 204 and the FFT in CSC 201." },
    ],
    bridges: [
      { id: "b1", label: "From fields to waves to code", nodes: ["u-maxwell", "u-waves", "u-fourier", "u-fft"], why: "Maxwell's equations predict waves; Fourier analysis describes them; the FFT computes that description. One chain across two courses." },
      { id: "b2", label: "Energy in two courses", nodes: ["u-capacitor", "u-firstlaw", "u-gibbs"], why: "The energy stored in a capacitor's field and the enthalpy of a reaction are the same bookkeeping: energy is stored and transferred, never created." },
    ],
    gaps: [{ nodeId: "u-waves", why: "Maxwell's equations are still new, and waves depend on them." }],
  },

  discovery: {
    id: "disc-graph",
    dest: "discovery",
    title: "Constellation: light, sound and structures",
    nodes: [
      { id: "d-light", label: "Light", subject: "physics", x: 130, y: 120, state: "learning", mastery: 0.6, blurb: "What light is, and how it travels.", evidence: [{ kind: "pdf", label: "The colour of the sky", to: "/discovery/pdf" }] },
      { id: "d-wavelength", label: "Wavelength and spectrum", subject: "physics", x: 330, y: 80, state: "mastered", mastery: 0.8, blurb: "Colours as wavelengths; the visible spectrum.", evidence: [{ kind: "note", label: "Field notes: The sky", to: "/discovery/notes" }] },
      { id: "d-scatter", label: "Scattering", subject: "physics", x: 510, y: 200, state: "learning", mastery: 0.45, blurb: "Rayleigh scattering: short wavelengths scatter most.", evidence: [{ kind: "tutor", label: "Why is the sky blue?", to: "/discovery/tutor" }, { kind: "pdf", label: "The colour of the sky, pp. 2–3", to: "/discovery/pdf" }] },
      { id: "d-atmosphere", label: "Atmosphere", subject: "physics", x: 330, y: 290, state: "new", mastery: 0.2, blurb: "What the air is made of, and how it thins with height.", evidence: [] },
      { id: "d-vision", label: "Colour vision", subject: "bio", x: 700, y: 90, state: "learning", mastery: 0.35, blurb: "How the eye's cones turn wavelengths into colour.", evidence: [{ kind: "pdf", label: "The colour of the sky, p. 3", to: "/discovery/pdf" }] },
      { id: "d-sound", label: "Sound waves", subject: "physics", x: 150, y: 430, state: "new", mastery: 0.15, blurb: "Pressure waves, and the speed of sound.", evidence: [{ kind: "lecture", label: "How a chord becomes a sound", to: "/discovery/professor" }] },
      { id: "d-harmonic", label: "Harmonics", subject: "physics", x: 350, y: 470, state: "new", mastery: 0.1, blurb: "One string vibrating in many modes at once.", evidence: [{ kind: "lecture", label: "How a chord becomes a sound", to: "/discovery/professor" }] },
      { id: "d-superposition", label: "Superposition", subject: "physics", x: 540, y: 390, state: "new", mastery: 0.05, blurb: "Waves add, point by point.", evidence: [] },
      { id: "d-fourier", label: "Fourier's idea", subject: "math", x: 730, y: 320, state: "new", mastery: 0.05, blurb: "Any repeating shape as a sum of sines.", evidence: [] },
      { id: "d-tension", label: "Tension and compression", subject: "physics", x: 700, y: 520, state: "new", mastery: 0, blurb: "The two actions every structure uses.", evidence: [{ kind: "pdf", label: "What holds a bridge up", to: "/discovery/pdf" }] },
      { id: "d-truss", label: "Trusses", subject: "physics", x: 880, y: 450, state: "new", mastery: 0, blurb: "Triangles that carry load without bending.", evidence: [] },
    ],
    edges: [
      { from: "d-light", to: "d-wavelength", kind: "prereq" },
      { from: "d-wavelength", to: "d-scatter", kind: "prereq" },
      { from: "d-scatter", to: "d-atmosphere", kind: "related" },
      { from: "d-wavelength", to: "d-vision", kind: "bridge", why: "Colour is wavelength as read by the eye." },
      { from: "d-light", to: "d-vision", kind: "related" },
      { from: "d-sound", to: "d-harmonic", kind: "prereq" },
      { from: "d-harmonic", to: "d-superposition", kind: "prereq" },
      { from: "d-superposition", to: "d-fourier", kind: "prereq" },
      { from: "d-scatter", to: "d-fourier", kind: "bridge", why: "The spectrum of scattered light is a Fourier idea: how much of each wavelength." },
      { from: "d-tension", to: "d-truss", kind: "prereq" },
      { from: "d-superposition", to: "d-truss", kind: "bridge", why: "A truss balances forces at each joint: the same add-them-up thinking as superposition." },
    ],
    next: [
      { nodeId: "d-scatter", why: "It answers the question you started with, and the spectrum is already behind you." },
      { nodeId: "d-harmonic", why: "A new trail on the sound side, and it leads to Fourier's idea." },
    ],
    bridges: [
      { id: "b1", label: "From the sky to sound", nodes: ["d-wavelength", "d-scatter", "d-fourier", "d-superposition", "d-harmonic"], why: "Both trails meet at Fourier's idea: a spectrum is a recipe of wavelengths, whether it is light from the sky or a note from a string." },
    ],
    gaps: [{ nodeId: "d-atmosphere", why: "You have used the air as a fact. This star asks what it is made of, and how it thins with height." }],
  },
};

export const nodeById = (g: KGraph, id: string) => g.nodes.find((n) => n.id === id);

/** The nodes on a bridge path, in order. */
export const bridgeNodes = (g: KGraph, bridgeId: string) => {
  const b = g.bridges.find((x) => x.id === bridgeId);
  return b ? b.nodes.map((id) => nodeById(g, id)).filter((n): n is NonNullable<typeof n> => Boolean(n)) : [];
};
