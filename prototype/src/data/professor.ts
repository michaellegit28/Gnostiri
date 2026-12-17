import type { DestId, Lecture } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   PROFESSOR FIXTURES
   One lecture per division. A lecture is a sequence of segments; each segment
   has the professor's prose, a board, up to three depths, an optional
   checkpoint and the questions students usually interrupt with.
   ──────────────────────────────────────────────────────────────────────────── */

export const LECTURES: Record<DestId, Lecture> = {
  highschool: {
    id: "hs-lec-ohm",
    dest: "highschool",
    contextId: "hs-phy",
    subject: "physics",
    title: "Ohm's law: the push, the flow and the resistance",
    course: "JAMB Physics · Electricity",
    minutes: 14,
    level: "Senior secondary",
    summary: "What voltage, current and resistance mean; Ohm's law; what resistance depends on; and power. Two checkpoints on the way.",
    nodeIds: ["hs-current", "hs-work"],
    segments: [
      {
        id: "h1",
        title: "The push and the flow",
        minutes: 2,
        say: "Think of a wire as a crowded corridor. Voltage is how hard the battery pushes. Current is how many charges pass a point each second. Resistance is how hard the corridor is to move through.",
        board: [
          { t: "p", text: "A circuit needs three things: a source that pushes, a path that carries, and a load that resists." },
          {
            t: "compare",
            left: { title: "Voltage V", items: ["The push, in volts (V)", "Energy given to each coulomb"] },
            right: { title: "Current I", items: ["The flow, in amperes (A)", "Charge passing a point each second"] },
          },
          { t: "formula", text: "I = Q / t", note: "1 ampere = 1 coulomb per second" },
        ],
        asks: [{ q: "Is current used up in a lamp?", a: "No. The same current leaves the lamp as enters it. Energy is transferred, not charge." }],
      },
      {
        id: "h2",
        title: "Ohm's law",
        minutes: 3,
        say: "Ohm found that for most conductors at constant temperature the current is proportional to the voltage. Double the push, double the flow. The constant of proportionality is the resistance.",
        board: [
          { t: "formula", text: "V = I R", note: "R is in ohms (Ω). 1 Ω = 1 V/A" },
          { t: "steps", title: "A 12 V battery drives 0.5 A", items: ["Write the law: V = IR", "Rearrange: R = V / I", "R = 12 / 0.5 = 24 Ω"] },
          { t: "callout", kind: "insight", title: "R belongs to the component", text: "Swap the battery and R stays the same, as long as the temperature does not change." },
        ],
        simple: [
          { t: "p", text: "More push gives more flow. The resistance tells you how much push is needed for each ampere." },
          { t: "formula", text: "V = I R", note: "Push = flow × resistance" },
          { t: "p", text: "A 12 V battery pushing 0.5 A through a lamp means the lamp has R = 12 ÷ 0.5 = 24 Ω." },
        ],
        checkpoint: {
          q: "A resistor carries 2 A from a 10 V supply. What is its resistance?",
          options: ["0.2 Ω", "5 Ω", "12 Ω", "20 Ω"],
          key: 1,
          why: "R = V / I = 10 / 2 = 5 Ω.",
          reteach: "Use the triangle: V on top, I and R below. Cover the quantity you want, here R, and you read V ÷ I.",
        },
        asks: [{ q: "Why does the answer come out in ohms?", a: "Because one volt per ampere is defined as one ohm. The units follow from the equation: V ÷ A = Ω." }],
      },
      {
        id: "h3",
        title: "What resistance depends on",
        minutes: 3,
        say: "Cut a wire in half and its resistance halves: a shorter path is easier. Make it thicker and the resistance falls: more lanes. And the material matters. Copper carries easily; nichrome resists.",
        board: [
          { t: "formula", text: "R = ρ L / A", note: "ρ (rho) is the resistivity of the material, in Ω·m" },
          { t: "list", items: ["Longer wire L → larger R", "Thicker wire A → smaller R", "Higher resistivity ρ → larger R"] },
          { t: "callout", kind: "warning", title: "Cancel the right pair", text: "Double the length and double the area, and R stays the same." },
        ],
        asks: [{ q: "Why do lamps glow brighter with thicker wire?", a: "Thicker wire has less resistance, so less energy is wasted heating the wire and more reaches the lamp. With a fixed voltage the current rises as well." }],
      },
      {
        id: "h4",
        title: "Power and heating",
        minutes: 3,
        say: "A resistor turns electrical energy into heat. The rate is the power, and it depends on both the push and the flow.",
        board: [
          { t: "formula", text: "P = I V = I² R = V² / R", note: "Power in watts (W)" },
          { t: "steps", title: "A 24 Ω resistor on 12 V", items: ["I = V / R = 12 / 24 = 0.5 A", "P = I V = 0.5 × 12 = 6 W"] },
          { t: "p", text: "A fuse is a deliberate weak point: it melts when the current exceeds its rating, protecting the wiring." },
        ],
        checkpoint: {
          q: "Which change makes a heater give out more heat?",
          options: ["A longer, thinner wire", "A shorter, thicker wire", "A lower voltage", "A higher-resistance wire"],
          key: 1,
          why: "Shorter and thicker lowers R; with the same voltage, P = V²/R rises.",
          reteach: "At a fixed voltage, power goes up when resistance goes down: P = V²/R. The easy path is the hot one.",
        },
        asks: [{ q: "Which of the three power formulas should I use?", a: "Whichever has the two quantities you know. Know V and R: use V²/R. Know I and R: use I²R. Know I and V: use IV." }],
      },
      {
        id: "h5",
        title: "Recap and traps",
        minutes: 3,
        say: "Three equations, one idea: the push, the flow and the resistance are linked. In exams the traps are almost always units and rearrangement.",
        board: [
          { t: "list", items: ["V = IR: the push, the flow, the resistance", "R = ρL/A: what the wire is made of and how it is shaped", "P = IV: the rate of energy transfer"] },
          { t: "callout", kind: "warning", title: "Convert before you substitute", text: "500 mA left as 500 gives an answer a thousand times too small. Convert mA to A and kΩ to Ω first." },
        ],
        asks: [{ q: "What is the one assumption behind Ohm's law?", a: "Constant temperature. As a filament heats up its resistance rises, so current is no longer proportional to voltage. The lamp is non-ohmic." }],
      },
    ],
  },

  university: {
    id: "uni-lec-displacement",
    dest: "university",
    contextId: "uni-phy204",
    subject: "physics",
    title: "Maxwell's displacement current",
    course: "PHY 204 · Electromagnetism",
    minutes: 30,
    level: "200 level",
    summary: "Why Ampère's law fails for a charging capacitor, the term Maxwell added, what it does for charge conservation, and how it predicts light.",
    nodeIds: ["u-displacement", "u-maxwell"],
    segments: [
      {
        id: "u1",
        title: "A law with a loophole",
        minutes: 5,
        say: "Ampère's law worked beautifully for steady currents. But apply it to a charging capacitor and it gives two different answers depending on the surface you choose, which a law of nature must never do.",
        board: [
          { t: "formula", text: "∮ B · dl = μ₀ I_enc", note: "Ampère's law, for steady currents" },
          { t: "diagram", id: "capacitor", caption: "A capacitor charging. A flat surface between the plates encloses no current; a surface that passes through the wire does." },
          { t: "callout", kind: "warning", title: "Two surfaces, two answers", text: "The same loop, spanned by two different surfaces, gives B = 0 and B = μ₀I/(2πr)." },
        ],
        asks: [{ q: "Which surface is the right one?", a: "Neither. A correct law must give the same answer for every surface bounded by the loop. That requirement is what forced Maxwell's hand." }],
      },
      {
        id: "u2",
        title: "The missing term",
        minutes: 6,
        say: "Maxwell noticed that between the plates the electric field is changing. He added a term proportional to the rate of change of electric flux and called it the displacement current.",
        board: [
          { t: "formula", text: "∮ B · dl = μ₀ ( I_cond + ε₀ dΦ_E / dt )", note: "The Ampère–Maxwell law" },
          { t: "steps", title: "For a charging capacitor", items: ["Φ_E = Q / ε₀", "ε₀ dΦ_E/dt = dQ/dt = I", "The displacement current equals the wire current"] },
          { t: "callout", kind: "insight", title: "The current is continuous", text: "In the wire it is charge in motion; between the plates it is changing flux." },
        ],
        simple: [
          { t: "p", text: "Between the plates there is no wire, but the electric field there is growing. Maxwell treated that growth as if it were a current." },
          { t: "formula", text: "I_d = ε₀ dΦ_E / dt", note: "The displacement current" },
          { t: "p", text: "Because the flux is Q/ε₀, its rate of change is dQ/dt, which is the current in the wires." },
        ],
        deep: [
          { t: "p", text: "The name is historical: Maxwell thought of the field as a strain in an ether. The term is not a flow of charge, and the modern name for it is simply the Maxwell correction." },
        ],
        checkpoint: {
          q: "Between the plates of a charging capacitor, what is the conduction current I_cond?",
          options: ["Equal to the wire current", "Zero", "Half the wire current", "Infinite"],
          key: 1,
          why: "No charge crosses the gap, so the conduction current through that surface is zero. The displacement term carries the full current.",
          reteach: "Picture the flat surface stretched between the plates. No wire passes through it, so I_cond = 0 there. Yet the field still circles the axis: the flux term supplies it.",
        },
        asks: [{ q: "Why ε₀ in front of the flux term?", a: "Units and symmetry. ε₀ dΦ_E/dt has the dimensions of a current, and the same μ₀ multiplies both terms, so the field is continuous across the plates." }],
      },
      {
        id: "u3",
        title: "Charge is conserved",
        minutes: 5,
        say: "The extra term is not a patch. It is what charge conservation demands: the current leaving a region must equal the rate at which charge accumulates inside it.",
        board: [
          { t: "formula", text: "∇ · J + ∂ρ / ∂t = 0", note: "The continuity equation" },
          { t: "p", text: "Taking the divergence of the Ampère–Maxwell law gives the continuity equation automatically. Without the extra term it gives ∇·J = 0, which is false whenever charge is piling up." },
        ],
        deep: [
          { t: "p", text: "The same argument with the potentials shows that the displacement term is what keeps the potentials gauge-consistent when the charge density depends on time." },
        ],
        asks: [{ q: "Does this mean Ampère's law was wrong?", a: "It was right for steady currents, where the flux term vanishes. Maxwell's version contains it as a special case." }],
      },
      {
        id: "u4",
        title: "Light",
        minutes: 8,
        say: "Maxwell then did something extraordinary. With the extra term the four equations imply a wave equation for the fields, and the wave travels at a speed he could compute from two constants already measured in the laboratory.",
        board: [
          { t: "formula", text: "∇² E = μ₀ ε₀ ∂²E / ∂t²", note: "A wave equation for the electric field" },
          { t: "formula", text: "c = 1 / √(μ₀ ε₀) ≈ 3.00 × 10⁸ m/s", note: "The speed of the wave" },
          { t: "callout", kind: "insight", title: "The speed of light fell out of the equations", text: "Light is an electromagnetic wave." },
        ],
        checkpoint: {
          q: "The wave speed is set by which two constants?",
          options: ["μ₀ and ε₀", "μ₀ and the charge of the electron", "ε₀ and Planck's constant", "The wire's resistance and capacitance"],
          key: 0,
          why: "c = 1/√(μ₀ε₀): the permeability and permittivity of free space.",
          reteach: "Think of ε₀ as the stiffness of the vacuum and μ₀ as its inertia. Their product sets the speed, as stiffness and inertia do for any wave.",
        },
        asks: [{ q: "Who checked that light and electromagnetism share a speed?", a: "Maxwell compared his computed value with the speed of light measured by Fizeau and Foucault in the 1860s. The agreement was within a few per cent. Hertz confirmed the waves experimentally in 1887–88." }],
      },
      {
        id: "u5",
        title: "Recap",
        minutes: 6,
        say: "One term, added for consistency, changed physics: it closed the equations and predicted radio waves.",
        board: [
          { t: "list", items: ["Ampère's law fails for a charging capacitor: two surfaces, two answers", "Maxwell added ε₀ dΦ_E/dt, the displacement current", "It enforces charge conservation and makes B continuous", "With it, the equations predict waves travelling at the speed of light"] },
          { t: "callout", kind: "note", title: "For the problem set", text: "Derive B between the plates for r < R and r > R, and show that the two agree at r = R." },
        ],
        asks: [{ q: "What should I read next?", a: "The course reader, sections 3 and 4, then problem set 3 Q2. If the algebra feels shaky, the Tutor workspace has the same derivation as a guided problem." }],
      },
    ],
  },

  discovery: {
    id: "disc-lec-chord",
    dest: "discovery",
    contextId: "disc-sound",
    subject: "math",
    title: "How a chord becomes a sound",
    course: "Discovery · Sound",
    minutes: 12,
    level: "Open",
    summary: "A note is a pressure wave; one string vibrates in many modes at once; waves add; and the ear takes the recipe apart again.",
    nodeIds: ["d-harmonic", "d-fourier"],
    segments: [
      {
        id: "d1",
        title: "A note is a wave of pressure",
        minutes: 2,
        say: "Pluck a string and it pushes the air in front of it, then lets it thin out. That pattern of push and thin travels outward at about 340 metres a second. Your ear reads it as a note.",
        board: [
          { t: "p", text: "Sound is a pressure wave: compressions and rarefactions travelling through air." },
          { t: "formula", text: "v ≈ 331 + 0.6 T", note: "Speed of sound in air (m/s) at temperature T in °C" },
        ],
        asks: [{ q: "Why does sound not travel in space?", a: "There is no air to compress. Sound needs a medium; light does not." }],
      },
      {
        id: "d2",
        title: "One string, many notes",
        minutes: 3,
        say: "Here is the surprise. A single string does not vibrate in one shape. It vibrates in several at once: the whole string, halves, thirds, quarters. Each is a quieter, higher note called a harmonic.",
        board: [
          { t: "diagram", id: "harmonics", caption: "A string vibrating in its first four modes: the fundamental, then halves, thirds and quarters." },
          { t: "list", items: ["Fundamental (n = 1): the pitch you hear", "2nd harmonic: an octave higher", "3rd harmonic: an octave and a fifth", "Higher harmonics are quieter and brighter"] },
        ],
        asks: [{ q: "Why does a guitar sound different from a piano at the same pitch?", a: "Same fundamental, different mix of harmonics. The balance of overtones is what we call timbre." }],
      },
      {
        id: "d3",
        title: "Adding waves",
        minutes: 3,
        say: "When two waves share the same string, their displacements simply add, point by point. Stack a fundamental and its harmonics and you get a shape that is no longer a sine, yet your ear still hears the notes inside it.",
        board: [
          { t: "formula", text: "y(x, t) = Σ aₙ sin(nπx / L) cos(2πnft)", note: "A plucked string as a sum of harmonics" },
          { t: "p", text: "Fourier's idea: any repeating shape can be written as a sum of sines. The recipe, which sines and how strong, is the sound's fingerprint." },
        ],
        simple: [
          { t: "p", text: "Lift a point on the string by 3 and another wave lifts it by 2 at the same moment: the string is 5 above rest. Waves add." },
          { t: "p", text: "Fourier's idea: any repeating shape is a sum of simple waves. Which ones, and how strong, is the recipe for that sound." },
        ],
        checkpoint: {
          q: "Two waves meet on a string. What is the displacement where they overlap?",
          options: ["The larger of the two", "The sum of the two", "The average of the two", "Zero"],
          key: 1,
          why: "Superposition: displacements add, point by point.",
          reteach: "Imagine one wave lifting a point by 3 and another lifting it by 2 at the same moment. The string is 5 above rest. That is all superposition means.",
        },
        asks: [{ q: "Does adding harmonics change the pitch?", a: "No. The fundamental sets the pitch; the harmonics only change the colour of the tone." }],
      },
      {
        id: "d4",
        title: "Hearing the recipe",
        minutes: 2,
        say: "Your ear does the reverse. The cochlea sorts a sound into its frequencies, which is why you can pick out a single voice in a noisy room.",
        board: [
          { t: "p", text: "A spectrum analyser draws the same recipe as bars: how much energy at each frequency." },
          { t: "callout", kind: "insight", title: "A chord is not one thing", text: "It is several notes sounding together, each with its own family of harmonics." },
        ],
        asks: [{ q: "What is white noise, then?", a: "A sound with every frequency present in equal strength: no single pitch and no harmonic recipe. Pink noise tilts the balance towards low frequencies, which is why it sounds softer." }],
      },
      {
        id: "d5",
        title: "Where to go next",
        minutes: 2,
        say: "From here the trail forks: the mathematics of Fourier series, or the physics of how the ear separates frequencies.",
        board: [
          { t: "list", items: ["Maths: Fourier series and the fast Fourier transform", "Physics: resonance and standing waves", "Music: why some intervals sound consonant"] },
        ],
        asks: [{ q: "Why do some chords sound pleasant?", a: "Partly because their harmonics line up: simple frequency ratios make the overtones reinforce each other instead of beating. The full answer is still debated." }],
      },
    ],
  },
};
