import { findTopicLesson } from "../../data/discovery";
import { HS_QUESTIONS } from "../../data/questions";
import type { Question } from "../../data/types";
import { courseSlug, findLesson } from "../../data/university";
import { contextQuestions, type TutorContext, type TutorMode } from "./context";

/* ─────────────────────────────────────────────────────────────────────────────
   TUTOR ENGINE (simulated)
   The prototype has no model behind the Tutor. Replies come from a small,
   hand-written knowledge base keyed to what the student asks and where they
   are, plus three behaviours: explain, quiz and Socratic questioning. Every
   factual statement here has been written to match the lesson content and is
   cited back to it.
   ──────────────────────────────────────────────────────────────────────────── */

export type Citation = { label: string; to: string };

export type TutorMessage = {
  id: string;
  role: "user" | "tutor";
  text: string;
  streaming?: boolean;
  citations?: Citation[];
  followUps?: string[];
  quiz?: Question;
  /** For a quiz message: the option the student chose. */
  chosen?: number;
  feedback?: "up" | "down" | null;
  saved?: boolean;
  /** 0, 1, 2 while a Socratic exchange is in progress. */
  socratic?: number;
};

export type Reply = Omit<TutorMessage, "id" | "role">;

const LETTERS = ["A", "B", "C", "D"];

const lessonCite = (lessonId: string, label: string): Citation => {
  const uni = findLesson(lessonId);
  if (uni) return { label, to: `/university/course/${courseSlug(uni.course.code)}/lesson/${lessonId}` };
  const disc = findTopicLesson(lessonId);
  if (disc) return { label, to: `/discovery/topic/${disc.topic.slug}/lesson/${lessonId}` };
  return { label, to: "/" };
};

const route = (label: string, to: string): Citation => ({ label, to });

type Script = {
  keys: string[];
  /** Restrict to contexts whose id matches. */
  where?: RegExp;
  reply: () => Reply;
};

const SCRIPTS: Script[] = [
  {
    keys: ["carnot"],
    reply: () => ({
      text:
        "The Carnot cycle is the most efficient cycle possible between two temperatures.\n\n" +
        "- **Isothermal expansion at Th**: the gas takes in heat and does work at constant temperature.\n" +
        "- **Adiabatic expansion**: no heat enters, so the gas cools from Th to Tc.\n" +
        "- **Isothermal compression at Tc**: the gas gives up heat to the cold reservoir.\n" +
        "- **Adiabatic compression**: the gas warms back to Th, and the cycle repeats.\n\n" +
        "Efficiency depends only on the two temperatures: `η = 1 − Tc/Th`. With Th = 600 K and Tc = 300 K, η = 50%. No real engine can beat that, because any irreversibility turns some work into heat.",
      citations: [lessonCite("phy204-3", "PHY 204 · The second law"), route("Problem Set 4", "/university/library/lib-phy-pset")],
      followUps: ["Quiz me on this", "Why is 100% efficiency impossible?", "Give me a worked example"],
    }),
  },
  {
    keys: ["100%", "impossible"],
    reply: () => ({
      text:
        "Efficiency is `η = 1 − Tc/Th`, so reaching 100% would need `Tc = 0 K`.\n\n" +
        "Absolute zero cannot be attained, and every real engine must release some heat to a cold reservoir. That is why no engine, however well built, converts all of its heat into work.",
      citations: [lessonCite("phy204-3", "PHY 204 · The second law")],
      followUps: ["Quiz me on this", "What does entropy have to do with it?"],
    }),
  },
  {
    keys: ["entropy", "second law", "disorder"],
    reply: () => ({
      text:
        "Entropy counts how many microscopic arrangements match a macroscopic state.\n\n" +
        "A gas in one corner of a room has few arrangements; spread through the room it has vastly more. The spread-out state is overwhelmingly more likely, so entropy increases in an isolated system. That is the second law.\n\n" +
        "It also sets the direction of heat flow: heat moves from hot to cold because that raises the total entropy.",
      citations: [lessonCite("phy204-3", "PHY 204 · The second law")],
      followUps: ["Quiz me on this", "How is entropy calculated?"],
    }),
  },
  {
    keys: ["first law", "internal energy", "isothermal", "adiabatic"],
    reply: () => ({
      text:
        "The first law is conservation of energy: `ΔU = Q − W`.\n\n" +
        "- `ΔU` is the change in internal energy.\n" +
        "- `Q` is heat added to the system.\n" +
        "- `W` is work done by the system.\n\n" +
        "For an **isothermal** change in an ideal gas, ΔU = 0, so Q = W. For an **adiabatic** change, Q = 0, so ΔU = −W and the gas cools as it expands.",
      citations: [lessonCite("phy204-2", "PHY 204 · The first law")],
      followUps: ["Quiz me on this", "What is the sign convention?"],
    }),
  },
  {
    keys: ["sign convention"],
    reply: () => ({
      text:
        "In this course, `Q > 0` means heat flows **into** the system and `W > 0` means work is done **by** the system, so `ΔU = Q − W`.\n\n" +
        "Some textbooks define `W` as work done **on** the system and write `ΔU = Q + W`. State the convention you are using at the start of an answer; most marks are lost to sign errors rather than to the physics.",
      citations: [lessonCite("phy204-2", "PHY 204 · The first law")],
      followUps: ["Quiz me on this", "Give me a worked example"],
    }),
  },
  {
    keys: ["binary search"],
    reply: () => ({
      text:
        "Binary search needs a sorted list. Compare the target with the middle item; if the target is smaller, search the left half, otherwise the right half.\n\n" +
        "Each comparison halves the range, so 1,024 items need at most 10 comparisons (`log₂ 1024 = 10`). A linear scan could need 1,024.",
      citations: [lessonCite("csc201-3", "CSC 201 · Trees, searching and sorting"), lessonCite("algo-2", "Discovery · Binary search by hand")],
      followUps: ["Quiz me on this", "What is the time complexity?"],
    }),
  },
  {
    keys: ["quicksort", "merge sort", "mergesort", "sorting", "worst case"],
    reply: () => ({
      text:
        "Quicksort picks a pivot, partitions the array into items smaller and larger than it, then recurses on each side.\n\n" +
        "- Average: `O(n log n)`.\n" +
        "- Worst case: `O(n²)`, when the pivot is always the smallest or largest item, for example sorted input with a first-element pivot.\n" +
        "- Mergesort always gives `O(n log n)`, but needs extra memory.\n\n" +
        "Choosing a random pivot, or the median of three, makes the worst case very unlikely.",
      citations: [lessonCite("csc201-3", "CSC 201 · Trees, searching and sorting")],
      followUps: ["Quiz me on this", "Explain binary search"],
    }),
  },
  {
    keys: ["stack", "queue", "lifo", "fifo", "recursion"],
    reply: () => ({
      text:
        "A stack is Last-In, First-Out: push and pop at the same end. A queue is First-In, First-Out: add at the back, remove from the front.\n\n" +
        "Function calls use a stack. Each call pushes a frame with its parameters and local variables; returning pops it. A recursion that never reaches a base case fills the stack and crashes.",
      citations: [lessonCite("csc201-2", "CSC 201 · Stacks, queues and recursion")],
      followUps: ["Quiz me on this", "Give me a worked example"],
    }),
  },
  {
    keys: ["array", "linked list"],
    reply: () => ({
      text:
        "An **array** is one contiguous block of memory, so `a[i]` is a single step, but inserting at the front means moving every element: `O(n)`.\n\n" +
        "A **linked list** stores each element in a node with a pointer to the next. Inserting after a node you already hold is `O(1)`, but reaching position `i` means walking `i` pointers: `O(n)`.\n\n" +
        "Choose the array when you mostly read by index; choose the list when you mostly insert and delete at known positions.",
      citations: [lessonCite("csc201-1", "CSC 201 · Arrays, linked lists and cost")],
      followUps: ["Quiz me on this", "What does Big-O mean?"],
    }),
  },
  {
    keys: ["big-o", "big o", "complexity", "time complexity"],
    reply: () => ({
      text:
        "Big-O is an upper bound on how the cost of an algorithm grows with the input size `n`.\n\n" +
        "- `O(1)` does not grow: reading an array index.\n" +
        "- `O(log n)` grows very slowly: binary search.\n" +
        "- `O(n)` grows in proportion: scanning a list.\n" +
        "- `O(n²)` grows quickly: quicksort's worst case.\n\n" +
        "It says nothing about how fast an algorithm is for small `n`; it tells you how it behaves as `n` grows.",
      citations: [lessonCite("csc201-1", "CSC 201 · Arrays, linked lists and cost")],
      followUps: ["Quiz me on this", "Explain binary search"],
    }),
  },
  {
    keys: ["eigen"],
    reply: () => ({
      text:
        "An eigenvector `v` of a matrix `A` is a non-zero vector that `A` only scales: `Av = λv`. The factor `λ` is the eigenvalue.\n\n" +
        "To find them, solve `det(A − λI) = 0` for `λ`, then solve `(A − λI)v = 0` for each eigenvalue. For a diagonal matrix the eigenvalues are simply the diagonal entries.\n\n" +
        "A matrix has determinant 0 exactly when 0 is one of its eigenvalues.",
      citations: [lessonCite("mth202-2", "MTH 202 · Eigenvalues and eigenvectors")],
      followUps: ["Quiz me on this", "Give me a worked example"],
    }),
  },
  {
    keys: ["basis", "vector space", "dimension", "determinant"],
    reply: () => ({
      text:
        "A **basis** is a set of vectors that is linearly independent and spans the space. Once a basis is chosen, every vector has exactly one list of coordinates, and the number of basis vectors is the **dimension**.\n\n" +
        "For a 2 × 2 matrix the determinant is `ad − bc`. A determinant of zero means the columns are linearly dependent, so the matrix is singular and 0 is an eigenvalue.",
      citations: [lessonCite("mth202-1", "MTH 202 · Vector spaces and basis"), lessonCite("mth202-2", "MTH 202 · Eigenvalues")],
      followUps: ["Quiz me on this", "Give me a worked example"],
    }),
  },
  {
    keys: ["hybrid", "sigma", "pi bond", "sp2", "sp3", "double bond"],
    reply: () => ({
      text:
        "Carbon's hybridisation follows the number of neighbours:\n\n" +
        "- `sp³` for four single bonds: tetrahedral, about 109.5°.\n" +
        "- `sp²` for a double bond: trigonal planar, about 120°.\n" +
        "- `sp` for a triple bond: linear, 180°.\n\n" +
        "A single bond is one sigma bond. A double bond is one sigma plus one pi bond, which is why it is shorter and cannot rotate freely.",
      citations: [lessonCite("chm102-1", "CHM 102 · Structure and bonding")],
      followUps: ["Quiz me on this", "What is a stereocentre?"],
    }),
  },
  {
    keys: ["stereocentre", "enantiomer", "chiral", "cis", "trans"],
    reply: () => ({
      text:
        "A carbon bonded to four different groups is a **stereocentre**. Swapping any two groups gives the mirror image.\n\n" +
        "Two mirror images that cannot be superimposed are **enantiomers**. They share physical properties apart from the direction they rotate plane-polarised light, yet they can behave very differently in a living cell.\n\n" +
        "In a ring, groups on the same face are *cis* and on opposite faces *trans*; those are diastereomers, not mirror images.",
      citations: [lessonCite("chm102-2", "CHM 102 · Alkanes and stereochemistry")],
      followUps: ["Quiz me on this", "Give me a worked example"],
    }),
  },
  {
    keys: ["elastic"],
    reply: () => ({
      text:
        "Price elasticity of demand is `%ΔQ ÷ %ΔP`.\n\n" +
        "If price rises 10% and quantity falls 5%, elasticity is −0.5: the absolute value is below 1, so demand is **inelastic** and revenue rises when price rises. If the absolute value is above 1, demand is elastic and revenue falls when price rises.",
      citations: [lessonCite("eko201-2", "EKO 201 · Elasticity and market structures")],
      followUps: ["Quiz me on this", "What is equilibrium?"],
    }),
  },
  {
    keys: ["equilibrium", "supply", "demand"],
    reply: () => ({
      text:
        "Equilibrium is the price where quantity demanded equals quantity supplied. Set `Qd = Qs` and solve for price.\n\n" +
        "Above that price there is a surplus, which pushes the price down; below it there is a shortage, which pushes it up. A change in the good's own price moves **along** the curves; anything else shifts a whole curve.",
      citations: [lessonCite("eko201-1", "EKO 201 · Demand, supply and equilibrium"), lessonCite("sd-1", "Discovery · Two curves")],
      followUps: ["Quiz me on this", "Give me a worked example"],
    }),
  },
  {
    keys: ["opportunity cost"],
    reply: () => ({
      text:
        "Opportunity cost is the value of the best alternative you give up when you choose.\n\n" +
        "If you spend a free hour reading instead of watching a film, the cost is not zero: it is the film. A country that plants cassava instead of maize gives up the maize. Money is only one way to measure it; time is another.",
      citations: [lessonCite("opp-1", "Discovery · What you give up"), lessonCite("opp-2", "Discovery · The cost of time")],
      followUps: ["Quiz me on this", "What moves a price?"],
    }),
  },
  {
    keys: ["sky", "blue", "sunset", "scatter", "red at"],
    reply: () => ({
      text:
        "Sunlight is a mixture of wavelengths. Air molecules are much smaller than the wavelength of visible light, and they scatter short wavelengths far more strongly: intensity ∝ `1/λ⁴`.\n\n" +
        "Blue light (about 450 nm) is scattered roughly six times more than red (about 700 nm), so blue reaches your eyes from every part of the sky.\n\n" +
        "At sunset the light crosses much more atmosphere, the blue is scattered out of the beam, and what is left is red and orange.",
      citations: [lessonCite("sky-blue-1", "Discovery · Scattering and the sky"), lessonCite("sky-blue-2", "Discovery · Sunsets")],
      followUps: ["Quiz me on this", "Why is the sky not violet?"],
    }),
  },
  {
    keys: ["violet"],
    reply: () => ({
      text:
        "Violet light is scattered even more than blue, so the question is fair.\n\n" +
        "Three things tip the balance: the Sun emits less violet than blue, the upper atmosphere absorbs some of it, and your eyes are less sensitive to violet. The sky therefore reads as blue.",
      citations: [lessonCite("sky-blue-1", "Discovery · Scattering and the sky")],
      followUps: ["Quiz me on this", "Why does the sky turn red at sunset?"],
    }),
  },
  {
    keys: ["algorithm"],
    reply: () => ({
      text:
        "An algorithm is a finite sequence of unambiguous steps from input to output. It must finish, and it can be carried out by a person or a machine, in any language or in none.\n\n" +
        "Euclid's method for the greatest common divisor, written around 300 BCE, is still the standard one.",
      citations: [lessonCite("algo-1", "Discovery · Steps that always finish"), lessonCite("algo-2", "Discovery · Binary search by hand")],
      followUps: ["Quiz me on this", "Explain binary search"],
    }),
  },
  {
    keys: ["photosynth", "calvin", "chloroph"],
    reply: () => ({
      text:
        "Photosynthesis has two stages.\n\n" +
        "- **Light reactions** (thylakoid membrane): chlorophyll absorbs light, water is split, oxygen is released, and ATP and NADPH are made.\n" +
        "- **Calvin cycle** (stroma): ATP and NADPH are used to fix carbon dioxide into a three-carbon sugar.\n\n" +
        "The oxygen released comes from water, not from carbon dioxide.",
      citations: [lessonCite("photo-1", "Discovery · Light and the leaf"), lessonCite("photo-2", "Discovery · The Calvin cycle")],
      followUps: ["Quiz me on this", "Where does the Calvin cycle happen?"],
    }),
  },
  {
    keys: ["immune", "antibod", "vaccin", "memory cell", "innate"],
    reply: () => ({
      text:
        "Two lines of defence.\n\n" +
        "- **Innate**: skin, mucus, inflammation, fever and cells that swallow germs. Fast and general.\n" +
        "- **Adaptive**: B cells make antibodies and T cells destroy infected cells. Slower the first time, but it leaves memory cells, so a second infection meets a much faster response.\n\n" +
        "Vaccination creates those memory cells without the illness.",
      citations: [lessonCite("immune-1", "Discovery · Innate defences"), lessonCite("immune-2", "Discovery · Adaptive memory")],
      followUps: ["Quiz me on this", "Why do you catch chickenpox only once?"],
    }),
  },
  {
    keys: ["pythag", "hypotenuse", "right triangle"],
    reply: () => ({
      text:
        "For a right triangle, `a² + b² = c²`, where `c` is the hypotenuse, the side opposite the right angle.\n\n" +
        "A 6-8-10 triangle works because 36 + 64 = 100. It also works backwards: if the sides satisfy the equation, the angle opposite `c` is 90°.",
      citations: [lessonCite("pyth-1", "Discovery · A pattern in right triangles"), lessonCite("pyth-2", "Discovery · Why it is true")],
      followUps: ["Quiz me on this", "Give me a worked example"],
    }),
  },
  {
    keys: ["printing", "gutenberg", "movable type"],
    reply: () => ({
      text:
        "Around 1450 in Mainz, Gutenberg combined metal type cast from a mould, oil-based ink and a screw press. A page could be set once and printed hundreds of times.\n\n" +
        "The cost of a page fell by orders of magnitude. Within fifty years printing shops had opened across Europe; books became things students and artisans could own, and ideas, including dissent, travelled faster than authorities could contain them.",
      citations: [lessonCite("press-1", "Discovery · Movable type"), lessonCite("press-2", "Discovery · What cheap books changed")],
      followUps: ["Quiz me on this", "What else changed?"],
    }),
  },
  {
    keys: ["jamb", "weakest", "improve", "readiness", "prepare", "my subjects"],
    where: /^dest:hs-|^general/,
    reply: () => ({
      text:
        "Based on your last mock, your composite is 71 against a target of 80.\n\n" +
        "- **English (58)** is furthest from its target. Two short grammar drills a day will close most of the gap.\n" +
        "- **Chemistry (64)** is next: redox and acids and bases are the topics to revise.\n" +
        "- **Physics (78)** and **Biology (82)** are close to target, so keep them warm with mixed sprints.\n\n" +
        "One 10-question sprint a day and one timed mock a week is enough to move the composite by about five points a month.",
      citations: [route("Practice", "/highschool/practice"), route("Mock exam", "/highschool/mock")],
      followUps: ["Quiz me on Physics", "How do I manage time in the exam?"],
    }),
  },
  {
    keys: ["time", "manage", "pace"],
    where: /^dest:hs-mock|^dest:hs-practice|^general/,
    reply: () => ({
      text:
        "In a timed sitting, the clock is a tool, not an enemy.\n\n" +
        "- Read every question once and answer the ones you know straight away.\n" +
        "- Flag anything that takes more than a minute and come back to it.\n" +
        "- Leave five minutes at the end to check the flagged ones.\n\n" +
        "In practice sprints the aim is different: read the explanation after every wrong answer, because that is where the marks come from.",
      citations: [route("Mock exam", "/highschool/mock"), route("Practice", "/highschool/practice")],
      followUps: ["Quiz me on Physics", "How do I improve my weakest subject?"],
    }),
  },
  {
    keys: ["speed cup", "league", "tier", "rank", "move up"],
    reply: () => ({
      text:
        "The Speed Cup is 60 seconds: +10 for a correct answer, −5 for a wrong one, and nothing for a skip.\n\n" +
        "- Answer the easy ones first. A wrong guess costs more than a skip.\n" +
        "- A streak of five doubles the next correct answer, so accuracy matters as much as speed.\n" +
        "- You are 140 points short of Fellow. A round of 250 or more closes most of that.",
      citations: [route("League", "/highschool/league")],
      followUps: ["What should I practise for it?", "Quiz me on Physics"],
    }),
  },
  {
    keys: ["first", "today", "plan", "this week", "do next"],
    where: /^dest:uni-today|^general/,
    reply: () => ({
      text:
        "Your next step is **PHY 204, lesson 3: The Second Law, Carnot and Entropy** (18 minutes). The Friday problem set is based on it.\n\n" +
        "After that: the MTH 202 eigenvalue drill (20 minutes), then CHM 102 lab prep at 16:00.\n\n" +
        "You have two things due this week: the problem set on Friday and the PHY 204 mock hall on Saturday at 10:00.",
      citations: [lessonCite("phy204-3", "Open the lesson"), route("Exam Hall", "/university/hall")],
      followUps: ["Quiz me on thermodynamics", "How should I revise for the mock hall?"],
    }),
  },
  {
    keys: ["mock hall", "hall", "revise for"],
    where: /^dest:uni-hall|^dest:uni-today|^course:PHY 204|^general/,
    reply: () => ({
      text:
        "The PHY 204 mock hall covers weeks 9 to 11: the zeroth law, the first law, and the Carnot cycle with entropy.\n\n" +
        "- Work through the three lessons, then the past questions in the library.\n" +
        "- Practise stating the sign convention before you calculate anything.\n" +
        "- The hall is 60 minutes for 6 questions in this prototype, so aim for about 8 minutes a question.\n\n" +
        "I can quiz you on any of it.",
      citations: [route("PHY 204 past questions", "/university/library/lib-phy-past"), route("Exam Hall", "/university/hall")],
      followUps: ["Quiz me on thermodynamics", "Explain the Carnot cycle"],
    }),
  },
  {
    keys: ["group", "study group", "cover next"],
    reply: () => ({
      text:
        "For a 60-minute session with a group, a simple shape works:\n\n" +
        "- 10 minutes: each person writes down one thing they did not understand.\n" +
        "- 30 minutes: work through those problems on the board, in order of difficulty.\n" +
        "- 15 minutes: quiz each other with two questions each.\n" +
        "- 5 minutes: agree what everyone will do before the next session.\n\n" +
        "For PHY 204 this week, the Carnot cycle and the sign convention are the likely sticking points.",
      citations: [route("Study groups", "/university/community")],
      followUps: ["Draft a question for the group", "Quiz me on thermodynamics"],
    }),
  },
  {
    keys: ["draft a question"],
    reply: () => ({
      text:
        "Here is one you can post:\n\n" +
        "“In the Carnot cycle, why does the gas cool during the adiabatic expansion if no heat leaves it? Is the drop in temperature the same as the work done?”\n\n" +
        "It is a good question because it separates two ideas that are easy to mix up: heat and internal energy.",
      citations: [route("Study groups", "/university/community")],
      followUps: ["What should our group cover next?", "Explain the Carnot cycle"],
    }),
  },
  {
    keys: ["suggest", "recommend", "what next", "where should i start", "what should i learn"],
    where: /^dest:disc-|^general/,
    reply: () => ({
      text:
        "A few good places to start, depending on what you are curious about:\n\n" +
        "- **Why the sky is blue**: light, waves and a result you can see every day.\n" +
        "- **What is an algorithm?**: the idea behind every program.\n" +
        "- **Opportunity cost**: the one idea economics is built on.\n\n" +
        "Each topic is two short lessons, about twelve minutes in total.",
      citations: [route("Explore topics", "/discovery/explore"), route("Paths", "/discovery/paths")],
      followUps: ["Explain why the sky is blue", "Quiz me on something"],
    }),
  },
  {
    keys: ["path", "topic"],
    where: /^dest:disc-(explore|paths)/,
    reply: () => ({
      text:
        "A **topic** is one question, answered in two short lessons. A **path** is a sequence of topics in a deliberate order: later topics build on earlier ones.\n\n" +
        "Every path here is four lessons, about 25 minutes, and none of them assumes prior study. You can take a path in order or dip into a single topic.",
      citations: [route("Paths", "/discovery/paths")],
      followUps: ["Suggest a topic for me", "Quiz me on something"],
    }),
  },
  {
    keys: ["open book", "recommend a book", "library"],
    where: /^dest:disc-library|^general/,
    reply: () => ({
      text:
        "If you are following the thermodynamics topic, **University Physics Volume 2** (OpenStax) is the best match: chapters 3 and 4 cover the first and second laws.\n\n" +
        "For a change of pace, **The Souls of Black Folk** is short, public domain, and opens with a line of music. Both are free to read here.",
      citations: [route("University Physics Vol. 2", "/discovery/library/open-uphys2"), route("The Souls of Black Folk", "/discovery/library/open-souls")],
      followUps: ["Explain entropy", "Recommend where I should start"],
    }),
  },
  {
    keys: ["help", "what can you"],
    reply: () => ({
      text:
        "I follow what you are reading and can help in three ways.\n\n" +
        "- **Explain**: plain-language summaries, definitions and worked examples from your current lesson.\n" +
        "- **Quiz**: I ask one question at a time and tell you why an answer is right or wrong.\n" +
        "- **Socratic**: I ask you questions that lead you to the answer instead of giving it.\n\n" +
        "Switch mode at the top of this panel. Everything I say is cited to a lesson or a library source so you can check it.",
      followUps: ["Explain this in plain words", "Quiz me on this"],
    }),
  },
];

function explainContext(ctx: TutorContext): Reply {
  if (ctx.summary) {
    const terms = ctx.terms
      .slice(0, 4)
      .map((t) => `- **${t.term}**: ${t.def}`)
      .join("\n");
    return {
      text:
        `**${ctx.label.split(" · ").pop()}**, in short: ${ctx.summary}` +
        (terms ? `\n\nKey ideas:\n\n${terms}` : "") +
        "\n\nWhen you are ready, I can quiz you or work through an example.",
      citations: ctx.source ? [ctx.source] : undefined,
      followUps: ["Quiz me on this", "Give me a worked example"],
    };
  }
  if (ctx.terms.length) {
    return {
      text:
        `Here are the ideas that matter most in **${ctx.label}**:\n\n` +
        ctx.terms
          .slice(0, 5)
          .map((t) => `- **${t.term}**: ${t.def}`)
          .join("\n") +
        "\n\nAsk me about any one of them and I will go deeper.",
      followUps: ["Quiz me on this", "Give me a worked example"],
    };
  }
  return {
    text:
      "I do not have a lesson open to explain here, but I can help with any topic in your courses or in Discovery. Try asking about the Carnot cycle, binary search, or why the sky is blue.",
    followUps: ["What can you help me with?", "Quiz me on something"],
  };
}

function exampleReply(ctx: TutorContext): Reply {
  if (ctx.example) {
    return {
      text:
        `**${ctx.example.title}**\n\n` +
        ctx.example.steps.map((s, i) => `${i + 1}. ${s}`).join("\n") +
        `\n\n**Answer:** ${ctx.example.answer}`,
      citations: ctx.source ? [ctx.source] : undefined,
      followUps: ["Quiz me on this", "Explain this in plain words"],
    };
  }
  return {
    text:
      "There is no worked example attached to this page. Open a lesson and ask again, or ask me about the Carnot cycle or binary search and I will work one through.",
    followUps: ["Explain the Carnot cycle", "Explain binary search"],
  };
}

function nextReply(ctx: TutorContext): Reply {
  if (ctx.kind === "lesson" || ctx.kind === "course") {
    return {
      text:
        "A reliable order for this course:\n\n" +
        "1. Read the lesson and write the key definitions in your own words.\n" +
        "2. Answer the check questions without looking back.\n" +
        "3. Do the problem set or past questions for the same topic.\n" +
        "4. Ask me to quiz you on anything you got wrong.\n\n" +
        "Spaced practice beats rereading: come back to the same topic two days later.",
      followUps: ["Quiz me on this", "Explain this in plain words"],
    };
  }
  return {
    text: "The best next step is the thing that is closest to a deadline and weakest in your results. For this week that is the PHY 204 problem set, then the Carnot cycle lesson behind it.",
    citations: [route("PHY 204 Problem Set 4", "/university/library/lib-phy-pset")],
    followUps: ["What should I do first today?", "Quiz me on thermodynamics"],
  };
}

function quizReply(ctx: TutorContext, history: TutorMessage[]): Reply {
  const pool = contextQuestions(ctx);
  const source = pool.length ? pool : HS_QUESTIONS.slice(0, 8);
  const asked = new Set(history.filter((m) => m.quiz).map((m) => m.quiz!.id));
  const fresh = source.filter((q) => !asked.has(q.id));
  const question = (fresh.length ? fresh : source)[0];
  return {
    text: fresh.length ? "Here is one. Take your time." : "You have seen them all, so here is a repeat to check that it stuck.",
    quiz: question,
  };
}

function socraticReply(ctx: TutorContext, history: TutorMessage[]): Reply {
  const stage = history.filter((m) => m.role === "tutor" && m.socratic !== undefined).length;
  const term = ctx.terms[0];
  if (stage === 0 && term) {
    return {
      socratic: 0,
      text: `Let us work it out together. First, **${term.term}**: in your own words, what is it?`,
    };
  }
  if (stage === 1 && ctx.terms[1]) {
    return {
      socratic: 1,
      text: `Good start. Now, how does **${ctx.terms[1].term}** connect to **${term?.term ?? "that"}**? Say whatever you think; I will help you sharpen it.`,
    };
  }
  if (stage < 2) {
    return {
      socratic: 1,
      text: "Good. Now think of one situation where this would matter. What would you expect to see?",
    };
  }
  const full = explainContext(ctx);
  return { ...full, socratic: 2, text: `Here is the full picture, so you can check your reasoning.\n\n${full.text}` };
}

function fallback(ctx: TutorContext): Reply {
  if (ctx.terms.length) {
    return {
      text:
        `I do not have a prepared answer for that exact question, but here is what is most relevant in **${ctx.label}**:\n\n` +
        ctx.terms
          .slice(0, 3)
          .map((t) => `- **${t.term}**: ${t.def}`)
          .join("\n") +
        "\n\nAsk me about one of these, or switch to Quiz and I will test you.",
      followUps: ["Explain this in plain words", "Quiz me on this", "Give me a worked example"],
    };
  }
  return {
    text:
      "I am not sure how to answer that from what you are reading. I can explain your current lesson, give a worked example, quiz you, or point you to a library source. Which would help most?",
    followUps: ["What can you help me with?", "Quiz me on something"],
  };
}

/** One turn of the conversation. Pure: history in, the tutor's next message out. */
export function tutorReply(input: { text: string; ctx: TutorContext; mode: TutorMode; history: TutorMessage[] }): Reply {
  const { text, ctx, mode, history } = input;
  const q = text.toLowerCase().trim();

  // 1 · Answering a quiz the Tutor asked, by typing.
  const pending = [...history].reverse().find((m) => m.role === "tutor" && m.quiz && m.chosen === undefined);
  const answer = q.match(/^answer:\s*([0-3])$/);
  if (pending?.quiz && answer) {
    const chosen = Number(answer[1]);
    const quiz = pending.quiz;
    const correct = chosen === quiz.answer;
    const right = `${LETTERS[quiz.answer]}. ${quiz.options[quiz.answer]}`;
    return {
      text: correct
        ? `Correct: **${right}**.\n\n${quiz.explanation}`
        : `Not quite. You chose ${LETTERS[chosen]}; the answer is **${right}**.\n\n${quiz.explanation}`,
      followUps: ["Another question", "Explain this in plain words"],
    };
  }

  // 2 · An explicit request to be asked something.
  if (/\b(quiz|test me|ask me|another question|next question|practice question)\b/.test(q)) {
    return quizReply(ctx, history);
  }

  // 3 · Socratic mode: question back, unless the student asks to be told.
  if (mode === "socratic") {
    if (/\b(explain|just tell|give me the answer|full picture|summar)\b/.test(q)) return explainContext(ctx);
    return socraticReply(ctx, history);
  }

  // 4 · The knowledge base.
  for (const s of SCRIPTS) {
    if (s.where && !s.where.test(ctx.id)) continue;
    if (s.keys.some((k) => q.includes(k))) return s.reply();
  }

  // 5 · Quiz mode: anything else is a request for the next question.
  if (mode === "quiz") return quizReply(ctx, history);

  // 6 · Context-aware intents.
  if (/(explain|summar|plain|simple|key idea|what is this|what does this)/.test(q)) return explainContext(ctx);
  if (/(example|worked|walk me through)/.test(q)) return exampleReply(ctx);
  if (/(next|revise|what should i study|after this)/.test(q)) return nextReply(ctx);

  // 7 · Anything else.
  return fallback(ctx);
}
