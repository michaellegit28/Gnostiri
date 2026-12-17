import type { DestId, Doc } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   PDF FIXTURES
   One document per division is already in the student's library; one more per
   division is what "Add a PDF" produces, so the pipeline can be watched from
   upload to first question. Every passage has an id, so a citation, a highlight
   or a generated question can point at it.
   ──────────────────────────────────────────────────────────────────────────── */

export const DOCS: Record<DestId, Doc> = {
  highschool: {
    id: "hs-doc-induction",
    dest: "highschool",
    contextId: "hs-phy",
    kind: "document",
    subject: "physics",
    title: "Electromagnetic induction: revision handout",
    meta: "6 pages",
    origin: "Your upload",
    pages: 6,
    author: "Gnostiri revision series",
    year: "2026",
    sections: [
      {
        id: "s1",
        page: 1,
        heading: "Faraday's law",
        paras: [
          { id: "s1p1", page: 1, text: "When the magnetic flux through a circuit changes, an electromotive force is induced in the circuit. The size of the emf is proportional to the rate of change of flux." },
          { id: "s1p2", page: 1, text: "For a coil of N turns, ε = −N dΦ/dt. The minus sign is Lenz's law, which says the induced emf always acts to oppose the change that produced it." },
          { id: "s1p3", page: 2, text: "Flux Φ = B A cos θ, where B is the magnetic field, A the area of the loop and θ the angle between the field and the normal to the loop. A coil rotating in a field therefore has a continuously changing flux." },
        ],
      },
      {
        id: "s2",
        page: 2,
        heading: "Lenz's law",
        paras: [
          { id: "s2p1", page: 2, text: "The induced current flows in the direction that opposes the change in flux. If the flux is increasing, the induced current sets up a field that opposes the increase; if it is decreasing, the induced current tries to maintain it." },
          { id: "s2p2", page: 3, text: "A magnet pushed into a coil is repelled; pulled out, it is attracted. In both cases the coil does work against you, and that work appears as electrical energy." },
        ],
      },
      {
        id: "s3",
        page: 3,
        heading: "The a.c. generator",
        paras: [
          { id: "s3p1", page: 3, text: "A rectangular coil rotated in a magnetic field produces an alternating emf: ε = ε₀ sin ωt, where ε₀ = N B A ω. The emf is largest when the coil's plane is parallel to the field, and zero when it is perpendicular." },
          { id: "s3p2", page: 4, text: "Slip rings and carbon brushes carry the current to the external circuit. The current reverses direction every half turn, which is why the output is alternating." },
        ],
      },
      {
        id: "s4",
        page: 4,
        heading: "The transformer",
        paras: [
          { id: "s4p1", page: 4, text: "A transformer uses mutual induction between two coils wound on the same soft-iron core. An alternating current in the primary sets up a changing flux that induces an emf in the secondary." },
          { id: "s4p2", page: 5, text: "For an ideal transformer, V_s / V_p = N_s / N_p and V_p I_p = V_s I_s. A step-up transformer has more turns on the secondary; a step-down has fewer." },
          { id: "s4p3", page: 5, text: "Transformers only work with alternating current. A steady direct current produces a constant flux, and a constant flux induces nothing." },
        ],
      },
      {
        id: "s5",
        page: 6,
        heading: "Worked examples",
        paras: [
          { id: "s5p1", page: 6, text: "Example 1. A coil of 200 turns has a flux of 0.004 Wb through each turn, and the flux falls to zero in 0.02 s. ε = N ΔΦ/Δt = 200 × 0.004 / 0.02 = 40 V." },
          { id: "s5p2", page: 6, text: "Example 2. A transformer steps 240 V down to 12 V. If the primary has 1200 turns, the secondary has 1200 × 12 / 240 = 60 turns." },
        ],
      },
    ],
    summary: [
      { sectionId: "s1", text: "An emf is induced whenever the flux through a circuit changes, and its size follows the rate of change: ε = −N dΦ/dt." },
      { sectionId: "s2", text: "The induced current always opposes the change that caused it." },
      { sectionId: "s3", text: "A rotating coil gives ε = ε₀ sin ωt, with ε₀ = NBAω." },
      { sectionId: "s4", text: "Transformers change voltage by the turns ratio, and work only on alternating current." },
      { sectionId: "s5", text: "Two worked examples: an induced emf from a falling flux, and a turns-ratio calculation." },
    ],
    concepts: [
      { id: "c-faraday", term: "Faraday's law", def: "The induced emf is proportional to the rate of change of magnetic flux: ε = −N dΦ/dt.", sectionId: "s1" },
      { id: "c-lenz", term: "Lenz's law", def: "The induced current flows in the direction that opposes the change in flux that produced it.", sectionId: "s2" },
      { id: "c-generator", term: "a.c. generator", def: "A coil rotating in a magnetic field, producing ε = ε₀ sin ωt with ε₀ = NBAω.", sectionId: "s3" },
      { id: "c-transformer", term: "Transformer", def: "Two coils on one core: V_s/V_p = N_s/N_p for an ideal transformer. It works only with alternating current.", sectionId: "s4" },
    ],
    asks: [
      { q: "Why doesn't a transformer work on a battery?", a: "A battery supplies a steady direct current, so the flux in the core is constant. A constant flux induces no emf in the secondary. Transformers need a changing flux, which is why they are built for alternating current.", cites: ["s4p3"] },
      { q: "What is the emf when the flux through 200 turns falls from 4 mWb to zero in 0.02 s?", a: "ε = N ΔΦ/Δt = 200 × 0.004 / 0.02 = 40 V. The sign is negative, meaning the induced emf opposes the fall in flux.", cites: ["s5p1", "s1p2"] },
      { q: "When is a generator's emf largest?", a: "When the coil's plane is parallel to the magnetic field, because the rate of change of flux is greatest there. The emf is zero when the plane is perpendicular to the field.", cites: ["s3p1"] },
    ],
  },

  university: {
    id: "uni-doc-reader",
    dest: "university",
    contextId: "uni-phy204",
    kind: "document",
    subject: "physics",
    title: "Course reader: Maxwell's equations",
    meta: "9 pages",
    origin: "Course material",
    pages: 9,
    author: "Department of Physics",
    year: "2026",
    sections: [
      {
        id: "s1",
        page: 1,
        heading: "1. Ampère's law, reviewed",
        paras: [
          { id: "s1p1", page: 1, text: "For steady currents, Ampère's law states that the circulation of the magnetic field around a closed loop equals μ₀ times the current enclosed: ∮ B · dl = μ₀ I_enc." },
          { id: "s1p2", page: 1, text: "The current enclosed is the current crossing any surface bounded by the loop. For steady currents it does not matter which surface is chosen." },
        ],
      },
      {
        id: "s2",
        page: 2,
        heading: "2. The capacitor paradox",
        paras: [
          { id: "s2p1", page: 2, text: "A capacitor charging through a resistor carries a current I in the wires, but no charge crosses the gap between the plates. A flat surface stretched between the plates encloses no current, so Ampère's law predicts B = 0 there; a bulging surface that cuts the wire predicts B = μ₀I/(2πr)." },
          { id: "s2p2", page: 3, text: "A law cannot depend on the surface chosen. The resolution is that the electric flux between the plates is changing, and the law must account for it." },
        ],
      },
      {
        id: "s3",
        page: 3,
        heading: "3. Displacement current",
        paras: [
          { id: "s3p1", page: 3, text: "Maxwell's addition: ∮ B · dl = μ₀ (I_cond + ε₀ dΦ_E/dt). The second term is called the displacement current." },
          { id: "s3p2", page: 4, text: "For a parallel-plate capacitor with plate radius R, the field between the plates is E = Q/(ε₀A), so ε₀ dΦ_E/dt = dQ/dt = I. A loop of radius r > R therefore encloses the full current and B = μ₀I/(2πr); a loop of radius r < R encloses the fraction r²/R² and B = μ₀Ir/(2πR²). The two agree at r = R." },
        ],
      },
      {
        id: "s4",
        page: 5,
        heading: "4. The four equations",
        paras: [
          { id: "s4p1", page: 5, text: "Gauss's law: ∮ E · dA = Q_enc/ε₀. Gauss's law for magnetism: ∮ B · dA = 0, which says that there are no magnetic monopoles." },
          { id: "s4p2", page: 5, text: "Faraday's law: ∮ E · dl = −dΦ_B/dt. Ampère–Maxwell: ∮ B · dl = μ₀(I + ε₀ dΦ_E/dt)." },
          { id: "s4p3", page: 6, text: "In vacuum, with no charges or currents, these reduce to a symmetric pair: a changing electric field makes a magnetic field, and a changing magnetic field makes an electric field." },
        ],
      },
      {
        id: "s5",
        page: 7,
        heading: "5. Electromagnetic waves",
        paras: [
          { id: "s5p1", page: 7, text: "Taking the curl of Faraday's law and substituting the Ampère–Maxwell law gives ∇²E = μ₀ε₀ ∂²E/∂t², a wave equation with speed c = 1/√(μ₀ε₀) ≈ 3.00 × 10⁸ m/s." },
          { id: "s5p2", page: 8, text: "The wave is transverse: E, B and the direction of travel are mutually perpendicular, with E = cB. Hertz confirmed the waves experimentally in 1887–88." },
        ],
      },
    ],
    summary: [
      { sectionId: "s1", text: "Ampère's law for steady currents, and why the choice of surface does not matter there." },
      { sectionId: "s2", text: "The charging capacitor: two surfaces, two answers. The paradox that forced a revision." },
      { sectionId: "s3", text: "Maxwell's displacement term, and the field between the plates for r < R and r > R." },
      { sectionId: "s4", text: "The four equations in integral form, and their symmetry in vacuum." },
      { sectionId: "s5", text: "The wave equation, and the speed of light." },
    ],
    concepts: [
      { id: "c-disp", term: "Displacement current", def: "The term ε₀ dΦ_E/dt in the Ampère–Maxwell law. It is not a flow of charge, but it is a source of magnetic field.", sectionId: "s3" },
      { id: "c-am", term: "Ampère–Maxwell law", def: "∮ B · dl = μ₀(I_cond + ε₀ dΦ_E/dt).", sectionId: "s3" },
      { id: "c-gauss-b", term: "Gauss's law for magnetism", def: "∮ B · dA = 0: magnetic field lines are closed, so there are no magnetic monopoles.", sectionId: "s4" },
      { id: "c-emwave", term: "Electromagnetic wave", def: "A transverse wave of electric and magnetic fields travelling at c = 1/√(μ₀ε₀).", sectionId: "s5" },
    ],
    asks: [
      { q: "Why does Ampère's law fail for a charging capacitor?", a: "Because the current enclosed depends on the surface chosen: a flat surface between the plates encloses no current, while a surface that cuts the wire encloses I. The changing electric flux between the plates is what the law is missing.", cites: ["s2p1", "s2p2"] },
      { q: "What is B between the plates for r < R?", a: "The loop encloses only the fraction r²/R² of the flux, so B = μ₀Ir/(2πR²). It grows linearly with r and matches the outside result B = μ₀I/(2πR) at r = R.", cites: ["s3p2"] },
      { q: "How does the speed of light follow from the equations?", a: "In vacuum the equations combine into the wave equation ∇²E = μ₀ε₀ ∂²E/∂t², whose wave speed is 1/√(μ₀ε₀) ≈ 3.00 × 10⁸ m/s.", cites: ["s5p1"] },
    ],
  },

  discovery: {
    id: "disc-doc-sky",
    dest: "discovery",
    contextId: "disc-sky",
    kind: "document",
    subject: "physics",
    title: "The colour of the sky: a short paper",
    meta: "5 pages",
    origin: "Open library",
    pages: 5,
    author: "Open Library · Physics",
    year: "2026",
    sections: [
      {
        id: "s1",
        page: 1,
        heading: "The puzzle",
        paras: [
          { id: "s1p1", page: 1, text: "Sunlight is white. The sky it lights is blue. At sunset the same sky, lit by the same Sun, turns orange and red. Any explanation has to cover both." },
        ],
      },
      {
        id: "s2",
        page: 1,
        heading: "What light is",
        paras: [
          { id: "s2p1", page: 1, text: "White light is a mixture of wavelengths, from about 400 nm (violet) to 700 nm (red). A prism or a water droplet separates them by wavelength." },
          { id: "s2p2", page: 2, text: "The Sun's spectrum is not flat: it emits less violet than blue, and the upper atmosphere absorbs some of the shortest wavelengths." },
        ],
      },
      {
        id: "s3",
        page: 2,
        heading: "Scattering by molecules",
        paras: [
          { id: "s3p1", page: 2, text: "Air molecules are much smaller than the wavelength of visible light. They scatter it by the Rayleigh mechanism: the amount scattered is proportional to 1/λ⁴." },
          { id: "s3p2", page: 3, text: "Blue light at 450 nm is therefore scattered (700/450)⁴ ≈ 5.9 times more strongly than red light at 700 nm. Scattered light comes from every direction, which is why the whole sky is lit." },
        ],
      },
      {
        id: "s4",
        page: 3,
        heading: "Why not violet?",
        paras: [
          { id: "s4p1", page: 3, text: "Violet scatters even more than blue. But the Sun emits less of it, and the eye's three cone types respond weakly to violet, so the scattered light is perceived as blue." },
          { id: "s4p2", page: 4, text: "Human colour vision also blends the scattered violet with the blue and a little green, pulling the perceived colour further towards blue." },
        ],
      },
      {
        id: "s5",
        page: 4,
        heading: "Sunsets and other skies",
        paras: [
          { id: "s5p1", page: 4, text: "At sunset the light crosses far more atmosphere. Most of the blue is scattered out of the direct beam, and the long wavelengths, orange and red, reach the observer." },
          { id: "s5p2", page: 5, text: "Cloud droplets are much larger than the wavelength, so they scatter all colours about equally and appear white. Mars, with thin air and fine dust, has a butterscotch daytime sky and a blue sunset." },
        ],
      },
    ],
    summary: [
      { sectionId: "s1", text: "One mechanism has to explain both the blue sky and the red sunset." },
      { sectionId: "s2", text: "White light is a spectrum, and the Sun's spectrum is weaker at the violet end." },
      { sectionId: "s3", text: "Rayleigh scattering goes as 1/λ⁴, so blue is scattered about six times more than red." },
      { sectionId: "s4", text: "The sky is not violet because the Sun emits less violet and our eyes are less sensitive to it." },
      { sectionId: "s5", text: "Long paths at sunset remove the blue; clouds scatter all colours; Mars is the reverse." },
    ],
    concepts: [
      { id: "c-rayleigh", term: "Rayleigh scattering", def: "Scattering of light by particles much smaller than the wavelength. The amount scattered is proportional to 1/λ⁴.", sectionId: "s3" },
      { id: "c-spectrum", term: "Spectrum", def: "The spread of wavelengths in light, about 400 nm to 700 nm for visible light.", sectionId: "s2" },
      { id: "c-vision", term: "Colour vision", def: "The eye's three cone types respond unevenly across wavelengths, which shapes the colour we perceive.", sectionId: "s4" },
    ],
    asks: [
      { q: "How much more is blue scattered than red?", a: "By the factor (700/450)⁴ ≈ 5.9, using the 1/λ⁴ law for 450 nm blue against 700 nm red.", cites: ["s3p2"] },
      { q: "Why is the sky not violet?", a: "Violet scatters more than blue, but the Sun emits less of it and the eye's cones respond weakly to it, so the scattered light is perceived as blue.", cites: ["s4p1", "s2p2"] },
      { q: "Why are clouds white?", a: "Cloud droplets are much larger than the wavelength of light, so they scatter all colours about equally.", cites: ["s5p2"] },
    ],
  },
};

/* What "Add a PDF" produces. */
export const UPLOADS: Record<DestId, Doc> = {
  highschool: {
    id: "hs-doc-cell",
    dest: "highschool",
    contextId: "hs-bio",
    kind: "document",
    subject: "bio",
    title: "Cell biology: past questions",
    meta: "4 pages",
    origin: "Your upload",
    pages: 4,
    author: "WAEC-style practice set",
    year: "2026",
    sections: [
      {
        id: "s1",
        page: 1,
        heading: "Cell structure",
        paras: [
          { id: "s1p1", page: 1, text: "The cell is the basic unit of life. Animal and plant cells share a cell membrane, cytoplasm, nucleus, mitochondria and ribosomes. Plant cells additionally have a cellulose cell wall, a large permanent vacuole and chloroplasts." },
          { id: "s1p2", page: 1, text: "The nucleus contains DNA and controls the cell's activities. Mitochondria are the site of aerobic respiration and release energy in the form of ATP. Ribosomes synthesise proteins." },
        ],
      },
      {
        id: "s2",
        page: 2,
        heading: "Movement in and out of cells",
        paras: [
          { id: "s2p1", page: 2, text: "Diffusion is the net movement of particles from a region of higher concentration to a region of lower concentration, down a concentration gradient. It needs no energy." },
          { id: "s2p2", page: 2, text: "Osmosis is the movement of water molecules from a dilute solution to a concentrated solution across a selectively permeable membrane." },
          { id: "s2p3", page: 3, text: "Active transport moves substances against their concentration gradient, using energy from respiration and carrier proteins in the membrane." },
        ],
      },
      {
        id: "s3",
        page: 3,
        heading: "Osmosis in plant cells",
        paras: [
          { id: "s3p1", page: 3, text: "A plant cell placed in distilled water takes in water by osmosis and becomes turgid; the cell wall prevents it from bursting. In a concentrated solution it loses water, becomes flaccid and may become plasmolysed." },
          { id: "s3p2", page: 4, text: "Turgor supports the plant: wilting occurs when cells lose turgor. A potato strip in a strong salt solution becomes shorter and softer; in distilled water it becomes longer and firmer." },
        ],
      },
    ],
    summary: [
      { sectionId: "s1", text: "The organelles every cell has, the three structures unique to plant cells, and what the nucleus, mitochondria and ribosomes do." },
      { sectionId: "s2", text: "Diffusion, osmosis and active transport: which way each goes, and whether it needs energy." },
      { sectionId: "s3", text: "Turgid, flaccid and plasmolysed: what happens to plant cells in different solutions." },
    ],
    concepts: [
      { id: "c-osmosis", term: "Osmosis", def: "Movement of water from a dilute solution to a concentrated one across a selectively permeable membrane.", sectionId: "s2" },
      { id: "c-active", term: "Active transport", def: "Movement of substances against a concentration gradient, using energy and carrier proteins.", sectionId: "s2" },
      { id: "c-turgor", term: "Turgor", def: "The pressure of the cell contents against the cell wall, which supports the plant.", sectionId: "s3" },
    ],
    asks: [
      { q: "Why doesn't a plant cell burst in distilled water?", a: "Water enters by osmosis and the cell becomes turgid, but the strong cellulose cell wall resists further expansion and prevents bursting.", cites: ["s3p1"] },
      { q: "How is active transport different from diffusion?", a: "Diffusion moves substances down a concentration gradient and needs no energy. Active transport moves them against the gradient, using energy from respiration, through carrier proteins.", cites: ["s2p1", "s2p3"] },
    ],
  },

  university: {
    id: "uni-doc-ps3",
    dest: "university",
    contextId: "uni-phy204",
    kind: "document",
    subject: "physics",
    title: "Problem set 3: Magnetostatics and induction",
    meta: "4 pages",
    origin: "Your upload",
    pages: 4,
    author: "PHY 204 teaching team",
    year: "2026",
    sections: [
      {
        id: "s1",
        page: 1,
        heading: "Questions",
        paras: [
          { id: "s1p1", page: 1, text: "Q1. A long straight wire carries 5.0 A. Find the magnetic field at 2.0 cm from the wire, and state its direction for a current flowing upward." },
          { id: "s1p2", page: 1, text: "Q2. A parallel-plate capacitor of plate radius R is charging with current I. Show that the magnetic field between the plates is B = μ₀Ir/(2πR²) for r < R, and that it is continuous at r = R." },
          { id: "s1p3", page: 2, text: "Q3. A square loop of side 10 cm is perpendicular to a magnetic field that rises from 0.20 T to 0.60 T in 0.05 s. Find the induced emf." },
          { id: "s1p4", page: 2, text: "Q4. A solenoid of 500 turns and length 0.50 m carries 2.0 A. Find the field inside, and the inductance if its cross-sectional area is 4.0 cm²." },
        ],
      },
      {
        id: "s2",
        page: 3,
        heading: "Hints",
        paras: [
          { id: "s2p1", page: 3, text: "Q1: B = μ₀I/(2πr); use the right-hand grip rule for the direction." },
          { id: "s2p2", page: 3, text: "Q2: a loop of radius r encloses the fraction r²/R² of the displacement current." },
          { id: "s2p3", page: 3, text: "Q3: ε = A ΔB/Δt for a single turn; the field is perpendicular to the loop, so cos θ = 1." },
        ],
      },
      {
        id: "s3",
        page: 4,
        heading: "Submission",
        paras: [
          { id: "s3p1", page: 4, text: "Hand in Q1 to Q4 by Friday 17:00. Show each substitution with units. Marks are awarded for method as well as for the answer." },
        ],
      },
    ],
    summary: [
      { sectionId: "s1", text: "Four questions: a straight wire, the field in a capacitor, Faraday's law, and a solenoid." },
      { sectionId: "s2", text: "One-line hints for Q1 to Q3." },
      { sectionId: "s3", text: "The deadline, and the note that method carries marks." },
    ],
    concepts: [
      { id: "c-grip", term: "Right-hand grip rule", def: "Point the thumb along the current; the fingers curl in the direction of the magnetic field.", sectionId: "s2" },
    ],
    asks: [
      { q: "How much of the current does a loop of radius R/2 enclose, in Q2?", a: "The fraction r²/R² = (R/2)²/R² = 1/4, so a quarter of the displacement current.", cites: ["s2p2"] },
      { q: "Which formula does Q3 use?", a: "ε = A ΔB/Δt for a single turn. The field is perpendicular to the loop, so cos θ = 1.", cites: ["s2p3"] },
    ],
  },

  discovery: {
    id: "disc-doc-bridge",
    dest: "discovery",
    contextId: "disc-bridge",
    kind: "document",
    subject: "physics",
    title: "What holds a bridge up",
    meta: "4 pages",
    origin: "Your upload",
    pages: 4,
    author: "Open Library · Structures",
    year: "2026",
    sections: [
      {
        id: "s1",
        page: 1,
        heading: "Two kinds of force",
        paras: [
          { id: "s1p1", page: 1, text: "Every structure carries its load through two simple actions: tension, which pulls a member apart, and compression, which pushes it together. A rope is good in tension and useless in compression; a stone arch is the reverse." },
        ],
      },
      {
        id: "s2",
        page: 2,
        heading: "Beams and arches",
        paras: [
          { id: "s2p1", page: 2, text: "A beam bends: its top is squeezed and its bottom stretched. An arch turns the bending into compression along its curve, which is why stone, strong in compression, can span wide gaps." },
          { id: "s2p2", page: 3, text: "A suspension bridge hangs from cables in tension while the towers carry compression down to the ground. A cable-stayed bridge is similar, with straight cables instead of a hanging curve." },
        ],
      },
      {
        id: "s3",
        page: 4,
        heading: "Why triangles",
        paras: [
          { id: "s3p1", page: 4, text: "A triangle cannot change shape without changing the length of a side, so a truss of triangles is rigid. A square of four bars can be pushed flat, which is why it needs a diagonal brace." },
        ],
      },
    ],
    summary: [
      { sectionId: "s1", text: "Tension and compression are the two actions every structure uses." },
      { sectionId: "s2", text: "Beams bend; arches and suspension cables turn the load into pure compression or tension." },
      { sectionId: "s3", text: "Triangles are rigid, which is why trusses are built from them." },
    ],
    concepts: [
      { id: "c-tension", term: "Tension", def: "A force that pulls a member apart.", sectionId: "s1" },
      { id: "c-compression", term: "Compression", def: "A force that pushes a member together.", sectionId: "s1" },
      { id: "c-truss", term: "Truss", def: "A framework of triangles that carries load through tension and compression in its members.", sectionId: "s3" },
    ],
    asks: [
      { q: "Why are arches made of stone?", a: "Stone is strong in compression and weak in tension. An arch turns the load into compression along its curve, so stone suits it.", cites: ["s1p1", "s2p1"] },
      { q: "Why does a square of bars need a diagonal?", a: "A triangle cannot change shape without changing the length of a side. A square of four bars can be pushed flat, so the diagonal turns it into two rigid triangles.", cites: ["s3p1"] },
    ],
  },
};

/** Every paragraph of a document, in reading order. */
export const docParas = (doc: Doc) => doc.sections.flatMap((s) => s.paras);

export const findPara = (doc: Doc, id: string) => docParas(doc).find((p) => p.id === id);
