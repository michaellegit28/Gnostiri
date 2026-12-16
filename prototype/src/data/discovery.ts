import type { Field, LearningPath, Topic } from "./types";

/* ── Discovery fixtures ─────────────────────────────────────────────────────
   A permanently free, open-learning environment: short original lessons built
   around one question each, organised into topics and paths. Everything here
   is written for this prototype.                                          */

export const FIELDS: Field[] = ["Natural sciences", "Mathematics", "Computing", "Society", "History"];

export const TOPICS: Topic[] = [
  {
    slug: "sky-blue",
    title: "Why the sky is blue",
    field: "Natural sciences",
    subject: "physics",
    summary: "Sunlight is a mixture of every colour. Air molecules scatter the short wavelengths far more strongly, and that scattered light is what you see as a blue sky.",
    spark: "Why does the sky turn red at sunset?",
    related: ["pythagoras", "photosynthesis"],
    lessons: [
      {
        id: "sky-blue-1",
        title: "Scattering and the colour of the sky",
        minutes: 6,
        summary: "How tiny air molecules redirect blue light towards your eyes from every part of the sky.",
        body: [
          {
            t: "p",
            text: "Sunlight looks white, but it is a mixture of wavelengths: red light has the longest waves, violet the shortest. When sunlight enters the atmosphere it meets nitrogen and oxygen molecules that are far smaller than the wavelength of the light.",
          },
          {
            t: "p",
            text: "Those molecules scatter the light in all directions, and they scatter short wavelengths far more strongly. The scattering intensity is proportional to `1/λ⁴`, where `λ` is the wavelength.",
          },
          { t: "formula", text: "I ∝ 1/λ⁴", note: "Blue light (about 450 nm) is scattered roughly (700/450)⁴ ≈ 6 times more strongly than red light (about 700 nm)." },
          {
            t: "p",
            text: "Because blue light is scattered everywhere, it reaches your eyes from every part of the sky. The sky is not reflecting a blue surface; you are seeing sunlight that the air itself has redirected.",
          },
          {
            t: "callout",
            kind: "insight",
            title: "Why not violet?",
            text: "Violet light is scattered even more than blue, but the Sun emits less of it, the upper atmosphere absorbs some of it, and your eyes are less sensitive to it. The sky therefore reads as blue.",
          },
        ],
        check: ["d-sky-1"],
        keyTerms: [
          { term: "Wavelength", def: "The distance from one crest of a wave to the next." },
          { term: "Rayleigh scattering", def: "Scattering of light by particles much smaller than the wavelength; intensity ∝ 1/λ⁴." },
        ],
      },
      {
        id: "sky-blue-2",
        title: "Sunsets and the long path through air",
        minutes: 5,
        summary: "Near the horizon the light has crossed far more atmosphere, and the blue has been scattered out of the beam.",
        body: [
          {
            t: "p",
            text: "At midday the Sun is high, so its light takes the shortest path through the atmosphere. At sunrise and sunset the Sun is near the horizon, and the light travels through much more air before it reaches you.",
          },
          {
            t: "p",
            text: "Over that longer path most of the blue and violet light is scattered out of the direct beam. What remains is the longer-wavelength light: red, orange and yellow.",
          },
          {
            t: "example",
            title: "A simple comparison",
            steps: [
              "At noon the path through the air is roughly the thickness of the atmosphere.",
              "At the horizon the path can be more than ten times longer.",
              "Ten times the path means far more blue light removed from the beam.",
            ],
            answer: "The Sun and the sky near it look red or orange.",
          },
          {
            t: "callout",
            kind: "note",
            title: "The same physics on Mars",
            text: "Mars has a thin atmosphere full of fine dust. The dust scatters red light forward, so Martian sunsets look blue.",
          },
        ],
        check: ["d-sky-2"],
        keyTerms: [{ term: "Atmospheric path", def: "The distance sunlight travels through the air before reaching an observer." }],
      },
    ],
  },
  {
    slug: "opportunity-cost",
    title: "Opportunity cost",
    field: "Society",
    subject: "econ",
    summary: "Every choice uses up something that could have been used another way. The value of that forgone alternative is the real cost.",
    spark: "Is a free course really free?",
    related: ["supply-demand", "algorithms"],
    lessons: [
      {
        id: "opp-1",
        title: "What you give up",
        minutes: 5,
        summary: "Money is not the only cost of a decision.",
        body: [
          {
            t: "p",
            text: "Money is not the only cost of a decision. When you choose one thing you give up the best alternative, and the value of what you gave up is the **opportunity cost**.",
          },
          {
            t: "example",
            title: "A free hour",
            steps: [
              "You have one free hour and two options: read a book or watch a film.",
              "You choose the book, and the money spent is zero.",
              "The cost is the film you did not watch.",
            ],
            answer: "Opportunity cost = the value of the film.",
          },
          {
            t: "p",
            text: "Economists count time this way because time, like money, cannot be spent twice. A course that costs no money but takes ten hours still costs you ten hours of something else.",
          },
        ],
        check: ["d-opp-1"],
        keyTerms: [{ term: "Opportunity cost", def: "The value of the best alternative given up when a choice is made." }],
      },
      {
        id: "opp-2",
        title: "The cost of time",
        minutes: 6,
        summary: "Why a country, a business and a student all face the same trade-off.",
        body: [
          {
            t: "p",
            text: "A country that uses its farmland for cassava is not only choosing what to plant; it is giving up the maize that land could have grown. The same is true for a business that puts its money into one product, and for a student who spends an evening on one subject.",
          },
          {
            t: "list",
            items: [
              "Land used for one crop cannot grow another at the same time.",
              "Money invested in one project cannot earn a return somewhere else.",
              "An hour spent revising physics is an hour not spent sleeping, working or reading.",
            ],
          },
          {
            t: "callout",
            kind: "insight",
            title: "Opportunity cost is not always money",
            text: "It is measured in whatever the alternative would have produced: goods, income, marks, rest or enjoyment.",
          },
        ],
        check: ["d-opp-2"],
        keyTerms: [{ term: "Trade-off", def: "Giving up some of one thing in order to have more of another." }],
      },
    ],
  },
  {
    slug: "algorithms",
    title: "What is an algorithm?",
    field: "Computing",
    subject: "cs",
    summary: "A method precise enough to be followed without judgement, which always finishes. One of the oldest ideas in mathematics.",
    spark: "How do you find one name in a million?",
    related: ["pythagoras", "printing-press"],
    lessons: [
      {
        id: "algo-1",
        title: "Steps that always finish",
        minutes: 6,
        summary: "The four properties every algorithm has, and a first example.",
        body: [
          {
            t: "p",
            text: "An **algorithm** is a finite sequence of unambiguous steps that takes an input and produces an output. A recipe is an algorithm; so is the method you use to add two numbers on paper.",
          },
          {
            t: "list",
            items: [
              "It has a finite number of steps.",
              "Each step is precise: no judgement calls.",
              "It finishes after a finite time for every valid input.",
              "It can be carried out by a person or a machine, in any language or in none.",
            ],
          },
          {
            t: "example",
            title: "Finding the largest number",
            steps: [
              "Keep a value `max` and set it to the first number in the list.",
              "For each remaining number, if it is larger than `max`, set `max` to it.",
              "When the list ends, report `max`.",
            ],
            answer: "One pass through the list, and it always finishes.",
          },
          {
            t: "callout",
            kind: "note",
            title: "Algorithms are older than computers",
            text: "Euclid's method for the greatest common divisor, written around 300 BCE, is still the standard one.",
          },
        ],
        check: ["d-algo-1"],
        keyTerms: [
          { term: "Algorithm", def: "A finite sequence of unambiguous steps from input to output." },
          { term: "Input", def: "The data a method starts from." },
        ],
      },
      {
        id: "algo-2",
        title: "Binary search by hand",
        minutes: 7,
        summary: "How halving a sorted list finds any item in about ten steps, even among a thousand.",
        body: [
          {
            t: "p",
            text: "**Binary search** needs a sorted list. It looks at the middle item and asks one question: is the target before or after it? Half the list is then discarded, and the question is repeated on what remains.",
          },
          {
            t: "example",
            title: "Guess a number from 1 to 100",
            steps: [
              "Ask “is it more than 50?”. The answer removes 50 numbers.",
              "Ask “is it more than 75?” or “more than 25?”. Each answer halves the range again.",
              "After at most 7 questions only one number is left.",
            ],
            answer: "At most 7 guesses for 100 numbers, because 2⁷ = 128.",
          },
          { t: "formula", text: "Comparisons ≤ ⌈log₂ n⌉", note: "For 1,024 items that is at most 10 comparisons; checking one by one could need 1,024." },
        ],
        check: ["d-algo-2"],
        keyTerms: [
          { term: "Binary search", def: "Repeatedly halving a sorted range to locate a target." },
          { term: "Logarithm", def: "The number of times a quantity must be halved to reach a target size." },
        ],
      },
    ],
  },
  {
    slug: "photosynthesis",
    title: "How plants make food",
    field: "Natural sciences",
    subject: "bio",
    summary: "Inside a leaf, light is captured to split water, and the energy released is used to build sugar from carbon dioxide.",
    spark: "Where does the oxygen we breathe come from?",
    related: ["immune-system", "sky-blue"],
    lessons: [
      {
        id: "photo-1",
        title: "Light and the leaf",
        minutes: 6,
        summary: "Chlorophyll absorbs light, and that energy splits water and charges two energy carriers.",
        body: [
          {
            t: "p",
            text: "Plants make their food from carbon dioxide and water, using energy from sunlight. The process is **photosynthesis**, and it happens inside chloroplasts, the green structures in plant cells.",
          },
          {
            t: "p",
            text: "In the first stage, the light-dependent reactions, chlorophyll in the thylakoid membranes absorbs light. That energy splits water molecules, releasing oxygen, and makes two energy carriers: ATP and NADPH.",
          },
          { t: "formula", text: "2H₂O + light → O₂ + 4H⁺ + 4e⁻", note: "The oxygen released comes from water, not from carbon dioxide." },
        ],
        check: ["d-photo-1"],
        keyTerms: [
          { term: "Chloroplast", def: "The organelle where photosynthesis takes place." },
          { term: "Chlorophyll", def: "The green pigment that absorbs light energy." },
        ],
      },
      {
        id: "photo-2",
        title: "Building sugar: the Calvin cycle",
        minutes: 7,
        summary: "The second stage uses the energy captured by the first to turn carbon dioxide into sugar.",
        body: [
          {
            t: "p",
            text: "The second stage, the **Calvin cycle**, takes place in the stroma, the fluid around the thylakoids. It uses the ATP and NADPH from the light reactions to fix carbon dioxide into a three-carbon sugar, which the plant builds into glucose, starch and cellulose.",
          },
          {
            t: "list",
            items: [
              "Carbon fixation: an enzyme attaches CO₂ to a five-carbon molecule.",
              "Reduction: ATP and NADPH convert the product into a three-carbon sugar.",
              "Regeneration: most of the sugar is recycled so the cycle can continue.",
            ],
          },
          {
            t: "callout",
            kind: "note",
            title: "Two stages, one process",
            text: "The light reactions need light. The Calvin cycle does not, but it stops quickly in the dark because it runs out of ATP and NADPH.",
          },
        ],
        check: ["d-photo-2"],
        keyTerms: [
          { term: "Stroma", def: "The fluid inside a chloroplast, surrounding the thylakoids." },
          { term: "Carbon fixation", def: "The incorporation of carbon dioxide into an organic molecule." },
        ],
      },
    ],
  },
  {
    slug: "printing-press",
    title: "The printing press",
    field: "History",
    subject: "english",
    summary: "Around 1450, metal type and a screw press made identical copies of a page cheap, and ideas began to move faster than anyone could contain them.",
    spark: "What happens when a book costs a week's wages?",
    related: ["algorithms", "opportunity-cost"],
    lessons: [
      {
        id: "press-1",
        title: "Movable type",
        minutes: 6,
        summary: "How casting metal type and a press turned a page into something reproducible.",
        body: [
          {
            t: "p",
            text: "Before printing, every book in Europe was copied by hand, one page at a time. A single book could take months. In East Asia, woodblock printing and movable type had been in use for centuries, and in the 13th century Korea printed a Buddhist text with metal movable type.",
          },
          {
            t: "p",
            text: "Around 1450 the German craftsman Johannes Gutenberg combined several existing ideas in Mainz: metal type cast from a mould, oil-based ink that clung to metal, and a wooden screw press. A page could now be set once and printed hundreds of times.",
          },
          {
            t: "example",
            title: "Why it was cheaper",
            steps: [
              "A scribe might produce a few pages a day.",
              "A press could pull several hundred impressions in a day.",
              "The type could be rearranged and reused for the next book.",
            ],
            answer: "The cost of a page fell by orders of magnitude.",
          },
        ],
        check: ["d-press-1"],
        keyTerms: [
          { term: "Movable type", def: "Separate letter pieces that can be rearranged and reused to print different pages." },
          { term: "Impression", def: "One printed copy of a page made by pressing inked type onto paper." },
        ],
      },
      {
        id: "press-2",
        title: "What cheap books changed",
        minutes: 7,
        summary: "More readers, faster ideas, and arguments that could no longer be contained.",
        body: [
          {
            t: "p",
            text: "Within fifty years of Gutenberg's press, printing shops had opened across Europe and millions of books had been produced. Books were no longer rare objects; students, merchants and artisans could own them.",
          },
          {
            t: "list",
            items: [
              "Scholars could compare the same text and correct errors, which helped the growth of science.",
              "New ideas, including religious dissent, spread faster than authorities could suppress them.",
              "Standardised textbooks made it possible to teach the same material in many places.",
            ],
          },
          {
            t: "callout",
            kind: "insight",
            title: "The medium matters",
            text: "The press did not invent the arguments. It changed how fast they travelled and how many people could join them.",
          },
        ],
        check: ["d-press-2"],
        keyTerms: [{ term: "Print run", def: "The number of copies printed from one setting of type." }],
      },
    ],
  },
  {
    slug: "pythagoras",
    title: "The Pythagorean theorem",
    field: "Mathematics",
    subject: "math",
    summary: "For every right triangle, the square on the longest side equals the sum of the squares on the other two. It has been known for four thousand years.",
    spark: "How do you measure the diagonal of a room without a ruler?",
    related: ["algorithms", "sky-blue"],
    lessons: [
      {
        id: "pyth-1",
        title: "A pattern in right triangles",
        minutes: 6,
        summary: "The rule, what it applies to, and how to use it in both directions.",
        body: [
          {
            t: "p",
            text: "A right triangle has one angle of 90°. The side opposite that angle is the **hypotenuse**, and it is always the longest side. The **Pythagorean theorem** says that its square equals the sum of the squares of the other two sides.",
          },
          { t: "formula", text: "a² + b² = c²", note: "c is the hypotenuse. The theorem applies only to right triangles." },
          {
            t: "example",
            title: "A 6-8-10 triangle",
            steps: ["The legs are 6 cm and 8 cm.", "6² + 8² = 36 + 64 = 100.", "c = √100 = 10 cm."],
            answer: "The hypotenuse is 10 cm.",
          },
          {
            t: "callout",
            kind: "note",
            title: "It works the other way round",
            text: "If a triangle's sides satisfy a² + b² = c², the angle opposite c must be 90°.",
          },
        ],
        check: ["d-pyth-1"],
        keyTerms: [
          { term: "Hypotenuse", def: "The side opposite the right angle in a right triangle." },
          { term: "Right triangle", def: "A triangle with one 90° angle." },
        ],
      },
      {
        id: "pyth-2",
        title: "Why it is true",
        minutes: 7,
        summary: "Rearranging four copies of a triangle inside a square makes the identity visible.",
        body: [
          {
            t: "p",
            text: "There are hundreds of proofs. One of the clearest needs no algebra. Take four identical right triangles and arrange them inside a square whose side is `a + b`. The four triangles leave two uncovered squares: one of area `a²` and one of area `b²`.",
          },
          {
            t: "p",
            text: "Now rearrange the same four triangles inside a square of the same size. This time the uncovered region is a single square of side `c`, of area `c²`. The triangles and the outer square have not changed, so the uncovered areas must be equal.",
          },
          { t: "formula", text: "a² + b² = c²", note: "The same four triangles leave the same empty area in both arrangements." },
          {
            t: "example",
            title: "Using it backwards",
            steps: [
              "A ladder leans against a wall. Its foot is 5 m from the wall and it reaches 13 m up.",
              "The ladder is the hypotenuse: 13² − 5² = 169 − 25 = 144.",
              "The height on the wall is √144 = 12 m.",
            ],
            answer: "The ladder touches the wall 12 m up.",
          },
        ],
        check: ["d-pyth-2"],
        keyTerms: [{ term: "Proof by rearrangement", def: "Showing two areas are equal by cutting and moving the same pieces." }],
      },
    ],
  },
  {
    slug: "immune-system",
    title: "How the immune system works",
    field: "Natural sciences",
    subject: "bio",
    summary: "Two lines of defence: a fast general one you are born with, and a slower one that learns each germ and remembers it.",
    spark: "Why do you usually catch chickenpox only once?",
    related: ["photosynthesis", "sky-blue"],
    lessons: [
      {
        id: "immune-1",
        title: "Innate defences",
        minutes: 6,
        summary: "The first line of defence is fast, general, and needs no previous encounter.",
        body: [
          {
            t: "p",
            text: "The **innate immune system** is the defence you are born with. It responds within minutes or hours, and it works against any germ, not one in particular.",
          },
          {
            t: "list",
            items: [
              "Physical barriers: skin, mucus and stomach acid keep most microbes out.",
              "White blood cells such as neutrophils and macrophages swallow the germs they meet.",
              "Inflammation widens blood vessels so more defenders can reach the site, which is why it is red, warm and swollen.",
              "Fever raises body temperature, which slows many microbes down.",
            ],
          },
        ],
        check: ["d-immune-1"],
        keyTerms: [
          { term: "Innate immunity", def: "Non-specific defences present from birth." },
          { term: "Inflammation", def: "The local response that brings immune cells and blood flow to a site of injury or infection." },
        ],
      },
      {
        id: "immune-2",
        title: "Adaptive memory",
        minutes: 7,
        summary: "The second line of defence learns the specific germ and remembers it for years.",
        body: [
          {
            t: "p",
            text: "If a germ gets past the innate defences, the **adaptive immune system** responds. B cells make antibodies shaped to that germ, and T cells recognise and destroy infected cells. This takes days the first time, which is why a first infection often feels worse.",
          },
          {
            t: "p",
            text: "Afterwards, some B and T cells become long-lived **memory cells**. If the same germ returns they recognise it at once and mount a much larger response, often before symptoms appear. Vaccination uses this: it shows the immune system a harmless piece of a germ so that memory cells form without the illness.",
          },
        ],
        check: ["d-immune-2"],
        keyTerms: [
          { term: "Antibody", def: "A protein made by B cells that binds to a specific part of a germ." },
          { term: "Memory cell", def: "A long-lived immune cell that remembers a previous infection." },
        ],
      },
    ],
  },
  {
    slug: "supply-demand",
    title: "Supply and demand",
    field: "Society",
    subject: "econ",
    summary: "Two curves describe any market: what buyers want at each price, and what sellers will offer. Where they cross, the price settles.",
    spark: "Why does the price of bread change when fuel gets dearer?",
    related: ["opportunity-cost", "algorithms"],
    lessons: [
      {
        id: "sd-1",
        title: "Two curves",
        minutes: 6,
        summary: "How a market settles without anyone planning it.",
        body: [
          {
            t: "p",
            text: "A demand curve shows how much buyers want at each price; it slopes downward because a higher price makes people buy less. A supply curve shows how much sellers will offer; it slopes upward because a higher price makes production more worthwhile.",
          },
          {
            t: "p",
            text: "**Equilibrium** is where the curves cross. At that price the amount buyers want equals the amount sellers offer, and there is no pressure for the price to change.",
          },
          {
            t: "example",
            title: "A market for bread",
            steps: [
              "At 200 naira a loaf, bakers supply 900 loaves and buyers want 600.",
              "There is a surplus of 300 loaves, so bakers cut the price.",
              "As the price falls buyers want more and bakers supply less, until the two meet.",
            ],
            answer: "The price settles at the equilibrium.",
          },
        ],
        check: ["d-sd-1"],
        keyTerms: [
          { term: "Equilibrium", def: "The price at which quantity demanded equals quantity supplied." },
          { term: "Surplus", def: "Quantity supplied above quantity demanded, at a price above equilibrium." },
        ],
      },
      {
        id: "sd-2",
        title: "What moves the price",
        minutes: 6,
        summary: "A change in the good's own price moves along a curve; anything else shifts one.",
        body: [
          {
            t: "p",
            text: "A change in the good's own price moves you along the curves. A change in anything else shifts a curve. If incomes rise, buyers may want more at every price, so the demand curve shifts right and the equilibrium price rises.",
          },
          {
            t: "list",
            items: [
              "A higher price for a substitute makes a good more attractive: demand shifts right.",
              "A new technology that lowers costs makes supply shift right: the price falls.",
              "A tax on sellers raises costs: supply shifts left and the price rises.",
            ],
          },
          {
            t: "callout",
            kind: "note",
            title: "Price is a signal",
            text: "A higher price tells producers to make more and buyers to use less, without anyone needing to plan it.",
          },
        ],
        check: ["d-sd-2"],
        keyTerms: [{ term: "Shift", def: "A movement of a whole curve caused by something other than the good's own price." }],
      },
    ],
  },
];

export const PATHS: LearningPath[] = [
  {
    id: "path-physical",
    title: "How the physical world works",
    promise: "From the colour of the sky to the theorem behind every right triangle.",
    topics: ["sky-blue", "pythagoras"],
    level: "Introductory",
  },
  {
    id: "path-living",
    title: "The living world",
    promise: "How a leaf turns light into food, and how your body remembers a germ.",
    topics: ["photosynthesis", "immune-system"],
    level: "Introductory",
  },
  {
    id: "path-markets",
    title: "How markets work",
    promise: "What things really cost, and how prices settle without a planner.",
    topics: ["opportunity-cost", "supply-demand"],
    level: "Introductory",
  },
  {
    id: "path-systems",
    title: "From algorithms to markets",
    promise: "Two ways to describe a system: as a procedure, and as an equilibrium.",
    topics: ["algorithms", "supply-demand"],
    level: "Intermediate",
  },
  {
    id: "path-ideas",
    title: "The history of ideas",
    promise: "How a machine for copying pages changed what could be thought.",
    topics: ["printing-press", "algorithms"],
    level: "Intermediate",
  },
];

export function getTopic(slug: string): Topic | undefined {
  return TOPICS.find((t) => t.slug === slug);
}

export function findTopicLesson(lessonId: string): { topic: Topic; index: number } | undefined {
  for (const topic of TOPICS) {
    const index = topic.lessons.findIndex((l) => l.id === lessonId);
    if (index >= 0) return { topic, index };
  }
  return undefined;
}

export const topicMinutes = (t: Topic) => t.lessons.reduce((n, l) => n + l.minutes, 0);
