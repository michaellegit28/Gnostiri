import type { DestId, TutorProblem } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   TUTOR FIXTURES
   One problem per division. Each step knows what a good attempt looks like
   (keyword groups), the three hints on the ladder, and the mistakes students
   actually make. The tutor's replies are scripted from this, not generated.
   ──────────────────────────────────────────────────────────────────────────── */

export const TUTOR_PROBLEMS: Record<DestId, TutorProblem> = {
  highschool: {
    id: "hs-prob-coil",
    dest: "highschool",
    contextId: "hs-phy",
    subject: "physics",
    title: "A magnet and a coil",
    source: "JAMB Physics · practice question",
    stem: "A bar magnet is pushed quickly into a coil of wire connected to a centre-zero galvanometer. The needle swings to one side while the magnet moves, then returns to zero when the magnet stops.",
    given: ["The coil is connected to a centre-zero galvanometer", "The needle deflects only while the magnet is moving"],
    goal: "Explain why the needle deflects, and say what happens when the magnet is pulled out again.",
    diagram: { id: "coil", caption: "A bar magnet moving into a coil connected to a galvanometer." },
    nodeId: "hs-induction",
    steps: [
      {
        id: "s1",
        ask: "What changes inside the coil while the magnet moves in?",
        expect: [["flux", "field"], ["chang", "increas", "grow", "strengthen", "more", "rising"]],
        good: "Yes. More field lines pass through the coil as the magnet approaches, so the magnetic flux linking the coil changes.",
        nudge: "Picture the magnet's field lines. How many of them pass through the coil before and after you push the magnet in?",
        scaffold: "Before, only a few field lines pass through the coil. As the magnet enters, more do. The quantity that counts field lines through a loop is called…",
        reveal: "The magnetic flux through the coil changes: it increases as the magnet approaches.",
        traps: [
          { match: ["current", "charge", "electron", "voltage"], reply: "The current is the result, not the cause. Something has to change in the coil first. What does the magnet bring into the coil?" },
        ],
      },
      {
        id: "s2",
        ask: "Which law tells you what a changing flux does to a circuit?",
        expect: [["faraday"], ["emf", "voltage", "current", "induce", "electromotive"]],
        good: "Faraday's law: the induced emf is proportional to the rate of change of flux. Push the magnet faster and the deflection grows.",
        nudge: "There is a law named after a scientist who found that a changing magnetic field can drive a current.",
        scaffold: "It reads ε = −N dΦ/dt. The emf is proportional to how fast the flux changes.",
        reveal: "Faraday's law: a changing magnetic flux induces an emf in the coil, ε = −N dΦ/dt.",
        traps: [
          { match: ["ohm", "coulomb", "lenz"], reply: "Lenz's law gives the direction, and Ohm's law links current to voltage. The law that ties a changing flux to an induced emf is another one." },
        ],
      },
      {
        id: "s3",
        ask: "The needle swings one way. What decides the direction of the induced current?",
        expect: [["lenz"], ["oppos", "resist", "against", "repel", "fight"]],
        good: "Lenz's law: the induced current opposes the change that caused it. The coil's near face becomes a north pole and pushes back against the magnet.",
        nudge: "Nature resists sudden change. Which law says the induced current always fights the change?",
        scaffold: "The coil acts like a magnet that tries to stop the real magnet from entering. The law is named after…",
        reveal: "Lenz's law: the induced current flows so as to oppose the change in flux that produced it.",
        traps: [
          { match: ["right-hand", "right hand", "fleming", "grip"], reply: "The right-hand rule tells you the direction once you know which way the current must flow. The law that sets that direction is about opposing the change." },
        ],
      },
      {
        id: "s4",
        ask: "Now the magnet stops. What does the needle do, and why?",
        expect: [["zero", "return", "centre", "center", "back", "no deflection", "rest"], ["no change", "constant", "steady", "stop", "not changing", "still"]],
        good: "Right: no change in flux, no emf, no current. The needle returns to zero.",
        nudge: "With the magnet at rest, is the flux through the coil still changing?",
        scaffold: "A steady magnetic field, however strong, induces nothing. Only the change matters.",
        reveal: "The needle returns to zero: the flux is constant, so no emf is induced.",
        traps: [
          { match: ["stay", "remain", "keeps", "hold"], reply: "A strong field on its own does not drive a current; only a changing one does. So with the magnet still, what happens to the emf?" },
        ],
      },
      {
        id: "s5",
        ask: "Finally, the magnet is pulled out. Predict the needle.",
        expect: [["opposite", "other way", "reverse", "other side", "other direction"], ["withdraw", "pull", "out", "leaving", "remov", "decreas", "falls", "drops", "less"]],
        good: "Exactly. The flux now decreases, so the induced current reverses to oppose the decrease, and the needle swings the other way.",
        nudge: "The change is now a decrease. Which way must the coil's own field point to oppose a decrease?",
        scaffold: "To oppose a decrease the coil tries to keep the flux, so its current flows the opposite way to before.",
        reveal: "The needle deflects in the opposite direction, because the flux is decreasing and the induced current reverses.",
        traps: [
          { match: ["same way", "same direction", "same side"], reply: "Before, the coil opposed an increase. Now the flux is falling, so it must oppose a decrease, and that needs the opposite current." },
        ],
      },
    ],
    answer: "The needle deflects because the moving magnet changes the magnetic flux through the coil, inducing an emf (Faraday's law). The current opposes the change (Lenz's law). The needle returns to zero when the magnet stops, and deflects the opposite way when the magnet is withdrawn.",
    takeaway: "Only a changing flux induces an emf. A moving magnet is the change; a still magnet is nothing.",
    asks: [
      { q: "Why does moving it faster give a bigger swing?", a: "Faraday's law: the emf is proportional to the rate of change of flux. Move the magnet twice as fast and the flux changes twice as fast, so the emf, and the deflection, doubles." },
      { q: "Would a stronger magnet at rest deflect the needle?", a: "No. A stronger magnet gives a larger flux, but if the flux is not changing the induced emf is zero. Strength matters only while something is changing." },
    ],
  },

  university: {
    id: "uni-prob-plates",
    dest: "university",
    contextId: "uni-phy204",
    subject: "physics",
    title: "The field between the plates",
    source: "PHY 204 · problem set 3, Q2",
    stem: "A parallel-plate capacitor of plate radius R is charging: a current I flows in the wires. Between the plates there is no wire, yet a magnetic field is found there. Take a circular loop of radius r > R around the axis, between the plates, and show that the field on it is B = μ₀I/(2πr).",
    given: ["Plate area A = πR², charge Q(t) on the positive plate", "I = dQ/dt in the wires", "Neglect fringing; the loop has radius r > R"],
    goal: "Derive B(r) on that loop, and say how it compares with the field around the wire outside the plates.",
    diagram: { id: "capacitor", caption: "A charging capacitor with a circular loop between the plates." },
    nodeId: "u-displacement",
    steps: [
      {
        id: "s1",
        ask: "Write the electric field between the plates, and the electric flux through a surface spanning the loop.",
        expect: [["q", "σ", "sigma", "charge"], ["ε", "epsilon", "permittivity"]],
        good: "E = Q/(ε₀A), so the flux through the whole plate is Φ_E = EA = Q/ε₀.",
        nudge: "Start from Gauss's law for a pillbox around one plate. What is E in terms of the charge?",
        scaffold: "E = σ/ε₀ with σ = Q/A. Multiply by the area to get the flux.",
        reveal: "E = Q/(ε₀A), and the flux through the plates is Φ_E = EA = Q/ε₀.",
        traps: [
          { match: ["voltage", "potential", "capacitance"], reply: "You can reach it from V, but the direct route is Gauss's law: express the field in terms of the charge on the plate." },
        ],
      },
      {
        id: "s2",
        ask: "Differentiate with respect to time. What is ε₀ dΦ_E/dt?",
        expect: [["dq", "current", "dφ", "dphi", "d e/dt", "i"]],
        good: "ε₀ dΦ_E/dt = dQ/dt = I. That is the displacement current, and it equals the current in the wires.",
        nudge: "Φ_E = Q/ε₀. Take the time derivative. What appears?",
        scaffold: "d/dt (Q/ε₀) = (1/ε₀) dQ/dt, and dQ/dt is the current in the wire.",
        reveal: "ε₀ dΦ_E/dt = dQ/dt = I: the displacement current equals the current in the wires.",
        traps: [
          { match: ["zero", "nothing", "constant"], reply: "The charge Q is changing, so its derivative is not zero. What is dQ/dt called?" },
        ],
      },
      {
        id: "s3",
        ask: "Apply the Ampère–Maxwell law to the loop. What stands on the right-hand side?",
        expect: [["ampere", "ampère", "maxwell"], ["μ", "mu"]],
        good: "∮B·dl = μ₀(I_cond + ε₀ dΦ_E/dt). Between the plates I_cond = 0, so the displacement term carries the whole thing.",
        nudge: "Which law relates a circulating magnetic field to the current and the changing flux?",
        scaffold: "Ampère's law with Maxwell's addition: ∮B·dl = μ₀(I + ε₀ dΦ_E/dt).",
        reveal: "Ampère–Maxwell: ∮B·dl = μ₀ ε₀ dΦ_E/dt between the plates, since no conduction current crosses that surface.",
        traps: [
          { match: ["ampere's law", "ampere law", "ampères"], reply: "Plain Ampère's law has no flux term, and it gives a different answer for the two surfaces. Use the form Maxwell completed." },
        ],
      },
      {
        id: "s4",
        ask: "By symmetry B is constant on the loop. Evaluate the integral and solve for B(r).",
        expect: [["2πr", "2 pi r", "circumference"], ["μ", "mu"]],
        good: "B(2πr) = μ₀I, so B = μ₀I/(2πr): the same field as around the wire outside the plates.",
        nudge: "The integral of a constant B around a circle of radius r is B times the circumference.",
        scaffold: "∮B·dl = B·2πr = μ₀I. Divide by 2πr.",
        reveal: "B·2πr = μ₀I, so B = μ₀I/(2πr).",
        traps: [
          { match: ["πr²", "pi r", "4π", "area"], reply: "Check the geometry: the loop is a circle of radius r, so its length is 2πr. The area πr² would matter only for the flux through a smaller disc." },
        ],
      },
      {
        id: "s5",
        ask: "Compare this with the field just outside the plates, around the wire. What do you notice?",
        expect: [["same", "equal", "identical", "continuous", "continuity", "unchanged", "match"]],
        good: "The field is the same on both sides: it does not jump across the plates. That consistency is what the displacement term buys.",
        nudge: "Outside, the loop links the wire and B = μ₀I/(2πr). Inside, you have just found the same expression. So…?",
        scaffold: "Same current, same radius, same formula. The field is continuous.",
        reveal: "The field is the same as outside the plates: it is continuous, which is exactly what the displacement current makes possible.",
        traps: [
          { match: ["different", "larger", "smaller", "double"], reply: "Compare the two expressions side by side: μ₀I/(2πr) in both cases, with the same I and the same r." },
        ],
      },
    ],
    answer: "E = Q/(ε₀A), so ε₀ dΦ_E/dt = I. The Ampère–Maxwell law then gives B·2πr = μ₀I, hence B = μ₀I/(2πr) between the plates, identical to the field around the wire outside. The magnetic field is continuous across the capacitor.",
    takeaway: "Maxwell's extra term exists so that the field does not depend on which surface you choose. The current is continuous: in the wire as charge, between the plates as changing flux.",
    asks: [
      { q: "What about a loop smaller than the plate, r < R?", a: "Then only part of the flux is enclosed: ε₀ dΦ/dt = I·(r²/R²), so B = μ₀Ir/(2πR²). It grows linearly with r and meets the outside result at r = R, so the field is continuous everywhere." },
      { q: "Is the displacement current a real current?", a: "It is not a flow of charge, but it is a real source of the magnetic field: the same μ₀ multiplies it. Maxwell introduced it for consistency, and it then predicted electromagnetic waves, which is how it was confirmed." },
    ],
  },

  discovery: {
    id: "disc-trail-sky",
    dest: "discovery",
    contextId: "disc-sky",
    subject: "physics",
    title: "Why is the sky blue?",
    source: "Discovery · your question",
    stem: "Sunlight is white, but the sky is blue. At sunset the same sky turns orange and red. One mechanism explains both.",
    given: ["White light is a mix of wavelengths, about 400 nm (violet) to 700 nm (red)", "The sky is lit by sunlight that has been scattered by the air"],
    goal: "Build an explanation for the blue of the daytime sky and the red of sunset.",
    diagram: { id: "scatter", caption: "White sunlight scattered by air molecules: short wavelengths scatter most." },
    nodeId: "d-scatter",
    steps: [
      {
        id: "s1",
        ask: "Start with the light. What is white sunlight made of?",
        expect: [["wavelength", "colour", "color", "spectrum", "rainbow"]],
        good: "A spread of wavelengths, from violet near 400 nm to red near 700 nm. Each colour is a different wavelength.",
        nudge: "Pass sunlight through a prism. What comes out?",
        scaffold: "It splits into a spectrum. Every colour corresponds to a different…",
        reveal: "White light is a mixture of wavelengths, from about 400 nm (violet) to 700 nm (red).",
        traps: [
          { match: ["blue", "white light is blue"], reply: "The sky is blue, but the sunlight itself is not. If sunlight were blue, sunsets could not be red." },
        ],
      },
      {
        id: "s2",
        ask: "What does the air do to the light on its way to your eyes?",
        expect: [["scatter", "deflect", "redirect", "re-emit", "bounce", "spread"]],
        good: "Air molecules scatter it: they absorb and re-emit the light in all directions. That scattered light is what we see as the sky.",
        nudge: "The sky is not lit by the Sun directly. Something in the air has to redirect the light towards you.",
        scaffold: "Small molecules catch the passing light and re-send it in every direction. The name for this is…",
        reveal: "Air molecules scatter the light in all directions, and the scattered light is the sky's glow.",
        traps: [
          { match: ["reflect", "mirror", "cloud", "dust"], reply: "Clouds do reflect, but they are white. The blue comes from something much smaller than a cloud droplet: the molecules of the air itself." },
        ],
      },
      {
        id: "s3",
        ask: "Not all wavelengths scatter equally. How does the amount scattered depend on wavelength?",
        expect: [["shorter", "small", "blue", "violet"], ["more", "stronger", "greater", "scatter", "1/λ", "fourth"]],
        good: "Shorter wavelengths scatter far more: Rayleigh's 1/λ⁴ law. Blue light is scattered about six times more than red.",
        nudge: "Which end of the spectrum is scattered most?",
        scaffold: "Rayleigh scattering goes as 1/λ⁴. A smaller λ means much more scattering.",
        reveal: "Rayleigh scattering: the amount scattered is proportional to 1/λ⁴, so short wavelengths (blue) scatter much more than long ones (red).",
        traps: [
          { match: ["longer", "red", "bigger wavelength"], reply: "It is the opposite: small molecules scatter short wavelengths far more strongly. Long red waves mostly pass straight through." },
        ],
      },
      {
        id: "s4",
        ask: "If violet scatters even more than blue, why is the sky not violet?",
        expect: [["sun", "emit", "source", "less violet"], ["eye", "vision", "sensitive", "cone", "percei", "see", "brain", "human"]],
        good: "Two reasons: the Sun emits less violet than blue, and our eyes are far less sensitive to violet. The mix reads as blue.",
        nudge: "Two things matter besides the scattering: how much violet the Sun sends, and how well we see it.",
        scaffold: "The Sun's spectrum is weaker at violet, and the eye's cones respond weakly there. So the scattered light looks…",
        reveal: "The Sun emits less violet, and our eyes are much less sensitive to it, so the scattered light reads as blue.",
        traps: [
          { match: ["ozone", "absorb"], reply: "The upper atmosphere does absorb a little, but the main reasons are the Sun's spectrum and our eyes' sensitivity." },
        ],
      },
      {
        id: "s5",
        ask: "Now sunset. The Sun is low, so its light travels through much more air. What reaches your eyes?",
        expect: [["red", "orange", "long"], ["scatter", "blue", "remov", "out", "away", "left", "path"]],
        good: "Blue is scattered out of the direct beam along the long path, so what remains is the long-wavelength light: orange and red.",
        nudge: "Over a long path, which colour is scattered away from the straight line most?",
        scaffold: "The blue is scattered out of the beam; the red, which barely scatters, carries on to your eye.",
        reveal: "The long path scatters most of the blue out of the direct beam, leaving the orange and red.",
        traps: [
          { match: ["hotter", "closer", "cooler", "sun changed"], reply: "The Sun has not changed. The light has simply travelled through far more air before it reaches you." },
        ],
      },
    ],
    answer: "Sunlight is a mix of wavelengths. Air molecules scatter it, and short wavelengths scatter about six times more (1/λ⁴), so the sky glows blue. The Sun's weaker violet and our eyes' low sensitivity to it keep it from looking violet. At sunset the light crosses much more air, the blue is scattered out of the beam, and the remaining red and orange reach you.",
    takeaway: "One law, scattering ∝ 1/λ⁴, explains both the blue sky and the red sunset. What changes is the length of the path.",
    asks: [
      { q: "Why are clouds white?", a: "Cloud droplets are far larger than the wavelength of light, so they scatter every colour about equally. Equal amounts of all wavelengths look white." },
      { q: "What colour is the sky on Mars?", a: "Butterscotch by day and blue around the Sun at sunset, the reverse of Earth. Mars's air is thin carbon dioxide with fine dust; the dust scatters red light into the sky by day, and its blue forward-scatter tints the sunset." },
    ],
  },
};
