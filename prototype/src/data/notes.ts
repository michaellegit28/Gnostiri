import type { DestId, NoteDoc } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   NOTES FIXTURES
   One note per division: the lines a student actually wrote, and the proposal
   Gnostiri makes for them. The proposal never changes the words. It groups
   them under headings, links them to concepts, names what is missing, and
   turns them into review cards.
   ──────────────────────────────────────────────────────────────────────────── */

export const NOTES: Record<DestId, NoteDoc> = {
  highschool: {
    id: "hs-note-cell",
    dest: "highschool",
    contextId: "hs-bio",
    kind: "note",
    subject: "bio",
    title: "My notes: Cell biology",
    meta: "11 lines",
    origin: "Written by you",
    lines: [
      "cell = basic unit of life, all living things",
      "nucleus controls activities, has DNA",
      "mitochondria = site of aerobic respiration, releases energy as ATP",
      "ribosomes make proteins",
      "plant cells also have: cellulose cell wall, large permanent vacuole, chloroplasts",
      "diffusion: particles move from high to low concentration, no energy",
      "osmosis = water moves from dilute to concentrated through a selectively permeable membrane",
      "active transport: against the gradient, needs energy + carrier proteins",
      "plant cell in distilled water → turgid; cell wall stops it bursting",
      "in strong salt solution → flaccid, then plasmolysed",
      "wilting = loss of turgor",
    ],
    proposal: {
      summary: "Three themes run through these lines: what a cell is made of, how substances cross the membrane, and what osmosis does to a plant cell. The four lines about osmosis are scattered across the page.",
      groups: [
        { id: "g1", heading: "Cell structure", lines: [0, 1, 2, 3, 4], why: "Five lines describe the organelles, and the structures only plant cells have." },
        { id: "g2", heading: "Transport across the membrane", lines: [5, 6, 7], why: "Diffusion, osmosis and active transport are the three ways in and out of a cell." },
        { id: "g3", heading: "Osmosis in plant cells", lines: [8, 9, 10], why: "Turgid, flaccid, plasmolysed and wilting are one story about water in plant cells." },
      ],
      links: [
        { id: "k1", nodeId: "hs-cell", label: "Cell structure", why: "Your first five lines define the organelles on the skill map." },
        { id: "k2", nodeId: "hs-osmosis", label: "Osmosis", why: "Lines 7, 9 and 10 are the exam definition and its consequence." },
      ],
      gaps: [
        { id: "gap1", text: "You say ATP is released but never say what it is used for.", suggest: "ATP is the cell's energy currency: it transfers energy for processes such as active transport and protein synthesis." },
        { id: "gap2", text: "There is no example of active transport.", suggest: "Example: root hair cells absorb mineral ions from dilute soil water by active transport." },
      ],
      cards: [
        { id: "card1", front: "What is the function of the mitochondria?", back: "Site of aerobic respiration; releases energy as ATP." },
        { id: "card2", front: "Define osmosis.", back: "Movement of water from a dilute solution to a concentrated one across a selectively permeable membrane." },
        { id: "card3", front: "Why doesn't a plant cell burst in distilled water?", back: "The cell wall resists expansion when the cell becomes turgid." },
      ],
    },
  },

  university: {
    id: "uni-note-thermo",
    dest: "university",
    contextId: "uni-chm102",
    kind: "note",
    subject: "chem",
    title: "My notes: Thermodynamics",
    meta: "12 lines",
    origin: "Written by you",
    lines: [
      "system, surroundings, boundary; open / closed / isolated",
      "state functions: U, H, S, G — path independent",
      "first law: ΔU = q + w (work done ON the system)",
      "q at constant volume = ΔU; q at constant pressure = ΔH",
      "Hess's law: enthalpy change is independent of the path",
      "entropy S: measure of the number of ways energy can be dispersed",
      "second law: ΔS_total ≥ 0 for a spontaneous process",
      "reversible process: ΔS_universe = 0; irreversible: > 0",
      "Gibbs free energy G = H − TS",
      "ΔG < 0 → spontaneous at constant T and p",
      "ΔG = 0 → equilibrium",
      "catalyst lowers activation energy, does not change ΔG",
    ],
    proposal: {
      summary: "These notes move from definitions, through the first law, to entropy and the Gibbs criterion. The last line is about kinetics and belongs with a note on rates.",
      groups: [
        { id: "g1", heading: "Systems and state", lines: [0, 1], why: "Two lines of definitions that the rest of the note assumes." },
        { id: "g2", heading: "First law and enthalpy", lines: [2, 3, 4], why: "Energy conservation, the two measuring conditions, and Hess's law." },
        { id: "g3", heading: "Entropy and the second law", lines: [5, 6, 7], why: "The definition of entropy, and what the second law says about spontaneity." },
        { id: "g4", heading: "Gibbs free energy", lines: [8, 9, 10], why: "The criterion for spontaneity at constant temperature and pressure." },
        { id: "g5", heading: "Kinetics (separate)", lines: [11], why: "This line is about reaction rates, not equilibrium. It would sit better in a rates note." },
      ],
      links: [
        { id: "k1", nodeId: "u-gibbs", label: "Gibbs free energy", why: "Lines 9 to 11 are the Gibbs criterion, which the concept map links to energy conservation in PHY 204." },
        { id: "k2", nodeId: "u-firstlaw", label: "First law of thermodynamics", why: "Lines 3 to 5 are the first law, the node that bridges CHM 102 and the capacitor's stored energy." },
      ],
      gaps: [
        { id: "gap1", text: "The sign convention for work is in a bracket and never stated as a rule.", suggest: "With the IUPAC convention, w is work done on the system, so compression (w > 0) raises U. State the convention before using ΔU = q + w." },
        { id: "gap2", text: "Standard conditions are never mentioned.", suggest: "Standard state: 298 K, 1 bar, and solutes at 1 mol dm⁻³. ΔG° values in tables refer to these conditions." },
      ],
      cards: [
        { id: "card1", front: "State the first law of thermodynamics.", back: "ΔU = q + w: the change in internal energy equals the heat added plus the work done on the system." },
        { id: "card2", front: "What does ΔG < 0 mean?", back: "The process is spontaneous at constant temperature and pressure." },
        { id: "card3", front: "Does a catalyst change ΔG?", back: "No. It lowers the activation energy and speeds up both directions; ΔG is unchanged." },
      ],
    },
  },

  discovery: {
    id: "disc-note-sky",
    dest: "discovery",
    contextId: "disc-sky",
    kind: "note",
    subject: "physics",
    title: "Field notes: The sky",
    meta: "10 lines",
    origin: "Written by you",
    lines: [
      "sunlight is white = mix of wavelengths 400–700 nm",
      "sky is lit by scattered light, not direct sun",
      "air molecules scatter: Rayleigh, ∝ 1/λ⁴",
      "blue 450 nm scattered ~6× more than red 700 nm",
      "so why not violet? sun emits less violet; eyes less sensitive",
      "sunset: longer path, blue scattered out, red left",
      "clouds white: droplets bigger than wavelength, scatter all equally",
      "Mars: butterscotch day, blue sunset (dust)",
      "why is the sky darker at high altitude?",
      "does the moon have a blue sky? (no atmosphere)",
    ],
    proposal: {
      summary: "The first eight lines build one argument. The last two are open questions, and belong in a list of things to find out.",
      groups: [
        { id: "g1", heading: "The observation", lines: [0, 1], why: "What is seen, and where the light comes from." },
        { id: "g2", heading: "The mechanism", lines: [2, 3, 4], why: "Scattering, and its dependence on wavelength, answer the puzzle." },
        { id: "g3", heading: "Consequences", lines: [5, 6, 7], why: "Sunsets, clouds and Mars follow from the same law." },
        { id: "g4", heading: "To find out", lines: [8, 9], why: "These are questions, not conclusions. Keep them apart from the argument." },
      ],
      links: [
        { id: "k1", nodeId: "d-scatter", label: "Scattering", why: "Lines 3 and 4 are the core of the scattering star on your constellation." },
        { id: "k2", nodeId: "d-vision", label: "Colour vision", why: "Line 5 depends on how the eye's cones respond." },
      ],
      gaps: [
        { id: "gap1", text: "You give the ratio as about six times, but not the arithmetic.", suggest: "(700/450)⁴ = (1.556)⁴ ≈ 5.9: the fourth power of the wavelength ratio." },
      ],
      cards: [
        { id: "card1", front: "How does Rayleigh scattering depend on wavelength?", back: "The amount scattered is proportional to 1/λ⁴, so short wavelengths scatter much more." },
        { id: "card2", front: "Why are clouds white?", back: "Cloud droplets are much larger than the wavelength, so they scatter all colours about equally." },
      ],
    },
  },
};
