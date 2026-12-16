import type { Course, Group, Hall, Lesson, PlanItem, Thread } from "./types";

/* ── University fixtures ────────────────────────────────────────────────────
   Five courses, twelve lessons with original text, three examination halls,
   five study groups and a week's plan. Course codes and names are plausible
   200-level Nigerian university courses; no real student, lecturer or result
   is represented.                                                              */

export const COURSES: Course[] = [
  {
    code: "PHY 204",
    title: "Thermodynamics and Statistical Physics",
    units: 3,
    subject: "physics",
    lecturer: "Dr. A. Ogunbiyi",
    progress: 62,
    status: "due",
    dueLabel: "Problem set due Fri",
    nextLessonId: "phy204-3",
    outline: [
      { week: 9, title: "Temperature and the zeroth law", lessons: ["phy204-1"] },
      { week: 10, title: "The first law and work", lessons: ["phy204-2"] },
      { week: 11, title: "The second law, Carnot and entropy", lessons: ["phy204-3"] },
      { week: 12, title: "Kinetic theory of gases", lessons: [] },
      { week: 13, title: "Statistical mechanics: ensembles", lessons: [] },
      { week: 14, title: "Revision and problem clinic", lessons: [] },
    ],
    lessons: [
      {
        id: "phy204-1",
        title: "Temperature and the Zeroth Law",
        minutes: 12,
        summary:
          "What temperature means, why the zeroth law makes thermometers possible, and how the ideal gas law ties pressure, volume and temperature together.",
        body: [
          {
            t: "p",
            text: "**Temperature** tells you which way heat will flow when two bodies touch. If A is in thermal equilibrium with B, and B is in thermal equilibrium with C, then A is in equilibrium with C. That plain statement is the **zeroth law of thermodynamics**, and it is what makes a thermometer possible: the thermometer is body B, and its reading is meaningful for every body that is in equilibrium with it.",
          },
          { t: "h", text: "The ideal gas law" },
          {
            t: "p",
            text: "For a dilute gas the pressure, volume and temperature are tied together by one equation. Here `n` is the amount of gas in moles and `R` is the universal gas constant.",
          },
          { t: "formula", text: "PV = nRT", note: "R = 8.314 J mol⁻¹ K⁻¹. Temperature must be in kelvin." },
          {
            t: "example",
            title: "A gas at constant pressure",
            steps: [
              "A fixed mass of gas occupies 2.0 L at 300 K.",
              "At constant pressure V ∝ T, so V₂ = V₁ × T₂/T₁.",
              "V₂ = 2.0 × 400/300 = 2.67 L.",
            ],
            answer: "2.67 L",
          },
          {
            t: "callout",
            kind: "insight",
            title: "Kelvin, not Celsius",
            text: "The law uses absolute temperature. Convert with T(K) = t(°C) + 273. A gas at 27 °C is at 300 K.",
          },
          {
            t: "list",
            items: [
              "Temperature is a state variable: it depends only on the current state, not on the path taken to reach it.",
              "A thermometer must reach thermal equilibrium with the body it measures before the reading means anything.",
              "The zeroth law defines equality of temperature; the other laws describe what changes it.",
            ],
          },
        ],
        check: ["phy-q0"],
        keyTerms: [
          { term: "Thermal equilibrium", def: "Two bodies in contact with no net heat flow between them." },
          { term: "Zeroth law", def: "If A is in equilibrium with B and B with C, then A is in equilibrium with C." },
          { term: "Ideal gas", def: "A gas whose particles do not interact except through elastic collisions." },
        ],
      },
      {
        id: "phy204-2",
        title: "The First Law and Work",
        minutes: 15,
        summary: "Energy conservation for a gas: the heat that goes in, the work that comes out, and what is left as internal energy.",
        body: [
          {
            t: "p",
            text: "The **first law of thermodynamics** is conservation of energy for a system that can exchange heat and do work. `ΔU` is the change in internal energy, `Q` the heat added to the system and `W` the work done by the system.",
          },
          { t: "formula", text: "ΔU = Q − W", note: "Convention used here: Q > 0 into the system, W > 0 by the system." },
          { t: "h", text: "Two processes worth knowing" },
          {
            t: "list",
            items: [
              "**Isothermal**: temperature stays constant. For an ideal gas ΔU = 0, so Q = W: every joule of heat becomes work.",
              "**Adiabatic**: no heat crosses the boundary, so Q = 0 and ΔU = −W. The gas cools when it expands.",
            ],
          },
          {
            t: "example",
            title: "Heat in, work out",
            steps: [
              "A gas absorbs 500 J of heat and does 300 J of work.",
              "ΔU = Q − W = 500 − 300.",
              "The internal energy rises by 200 J.",
            ],
            answer: "ΔU = +200 J",
          },
          {
            t: "callout",
            kind: "warning",
            title: "Sign conventions differ",
            text: "Some textbooks write ΔU = Q + W and define W as work done on the system. Check the convention before quoting a formula in an examination.",
          },
        ],
        check: ["phy-q3", "phy-q1", "phy-q4"],
        keyTerms: [
          { term: "Internal energy", def: "The sum of the microscopic kinetic and potential energies of a system's particles." },
          { term: "Isothermal", def: "A process carried out at constant temperature." },
          { term: "Adiabatic", def: "A process in which no heat is transferred." },
        ],
      },
      {
        id: "phy204-3",
        title: "The Second Law, Carnot and Entropy",
        minutes: 18,
        summary: "Why heat flows one way, what limits an engine's efficiency, and how entropy counts the ways a state can happen.",
        body: [
          {
            t: "p",
            text: "The first law says energy is conserved; it says nothing about direction. The **second law** supplies the direction. Heat does not flow spontaneously from a cold body to a hot one, and no engine between two reservoirs can turn all of its heat into work.",
          },
          { t: "h", text: "The Carnot cycle" },
          {
            t: "p",
            text: "A **Carnot engine** runs the most efficient cycle possible between a hot reservoir at `Th` and a cold reservoir at `Tc`. No real engine matches it, but every engine is bounded by it.",
          },
          { t: "formula", text: "η = 1 − Tc / Th", note: "Efficiency depends only on the two absolute temperatures. At Th = 600 K and Tc = 300 K, η = 50%." },
          {
            t: "list",
            items: [
              "Isothermal expansion at Th: the gas absorbs heat and does work.",
              "Adiabatic expansion: the gas cools from Th to Tc.",
              "Isothermal compression at Tc: the gas releases heat.",
              "Adiabatic compression: the gas warms back to Th.",
            ],
          },
          { t: "h", text: "Entropy" },
          {
            t: "p",
            text: "**Entropy** `S` measures how many microscopic arrangements are consistent with a macroscopic state. A gas spread through a room has far more arrangements than the same gas in one corner, which is why the spread-out state is overwhelmingly likely. In an isolated system, entropy never decreases.",
          },
          { t: "formula", text: "ΔS = Q / T", note: "Holds for a reversible change. For an irreversible change, ΔS > Q/T." },
          {
            t: "callout",
            kind: "insight",
            title: "Why 100% efficiency is impossible",
            text: "Reaching η = 1 would need Tc = 0 K, which cannot be attained. Every real engine must release some heat to a cold reservoir.",
          },
        ],
        check: ["phy-q2", "phy-q5"],
        keyTerms: [
          { term: "Second law", def: "Heat does not flow spontaneously from cold to hot, and no engine beats a Carnot engine between the same reservoirs." },
          { term: "Carnot efficiency", def: "1 − Tc/Th: the maximum efficiency for an engine between those two temperatures." },
          { term: "Entropy", def: "A measure of the number of microstates consistent with a macrostate." },
        ],
      },
    ],
    resources: ["lib-phy-text", "lib-phy-notes", "lib-phy-past", "lib-phy-pset"],
  },
  {
    code: "CSC 201",
    title: "Data Structures and Algorithms",
    units: 3,
    subject: "cs",
    lecturer: "Dr. F. Eze",
    progress: 48,
    status: "on-track",
    nextLessonId: "csc201-3",
    outline: [
      { week: 9, title: "Arrays and linked lists", lessons: ["csc201-1"] },
      { week: 10, title: "Stacks, queues and recursion", lessons: ["csc201-2"] },
      { week: 11, title: "Trees, searching and sorting", lessons: ["csc201-3"] },
      { week: 12, title: "Hash tables", lessons: [] },
      { week: 13, title: "Graphs and shortest paths", lessons: [] },
      { week: 14, title: "Revision and laboratory", lessons: [] },
    ],
    lessons: [
      {
        id: "csc201-1",
        title: "Arrays, Linked Lists and Cost",
        minutes: 14,
        summary: "Two ways to store a sequence, and what each one costs to read, search and insert.",
        body: [
          {
            t: "p",
            text: "An **array** stores its elements in one contiguous block of memory. That is why `a[i]` is a single step: the address is computed as `base + i × size`. The price is that inserting or deleting in the middle means moving every element after it.",
          },
          {
            t: "p",
            text: "A **linked list** stores each element in its own node with a pointer to the next. Inserting after a node you already hold is cheap, but reaching position `i` means walking `i` pointers from the head.",
          },
          { t: "formula", text: "Array: read O(1) · insert at front O(n)", note: "Linked list: read at index O(n) · insert after a known node O(1)" },
          {
            t: "example",
            title: "Choosing a structure",
            steps: [
              "You look up the 500th item often and rarely insert.",
              "An array reads in O(1); a linked list would walk 500 nodes each time.",
              "Choose the array.",
            ],
            answer: "Use an array.",
          },
          {
            t: "callout",
            kind: "note",
            title: "Big-O is about growth",
            text: "O(n) does not mean slow. It means the cost grows in proportion to n. For small n the constants can dominate; the notation matters as n gets large.",
          },
        ],
        check: ["csc-q0"],
        keyTerms: [
          { term: "Array", def: "A contiguous block of memory holding elements of the same type." },
          { term: "Linked list", def: "A sequence of nodes, each holding a value and a reference to the next node." },
          { term: "Big-O", def: "An upper bound on how an algorithm's cost grows with input size." },
        ],
      },
      {
        id: "csc201-2",
        title: "Stacks, Queues and Recursion",
        minutes: 12,
        summary: "LIFO and FIFO, why function calls live on a stack, and how to check balanced brackets with one.",
        body: [
          {
            t: "p",
            text: "A **stack** is Last-In, First-Out: the item you pushed most recently is the one you pop. A **queue** is First-In, First-Out: items leave in the order they arrived. Both add and remove in O(1).",
          },
          {
            t: "p",
            text: "Every running program keeps a **call stack**. Calling a function pushes a frame holding its parameters and local variables; returning pops the frame. Recursion works because each call gets its own frame, but a recursion that never reaches a base case fills the stack and crashes.",
          },
          {
            t: "example",
            title: "Balanced brackets",
            steps: [
              "Scan the string from left to right.",
              "On an opening bracket, push it. On a closing bracket, pop and check that the two match.",
              "The string is balanced if the stack is empty at the end and no pop ever failed.",
            ],
            answer: "(a + b) × [c − d] is balanced; (a + b] is not.",
          },
          {
            t: "callout",
            kind: "warning",
            title: "Stack overflow",
            text: "A recursive function with no reachable base case, or one that recurses too deeply, exhausts the call stack.",
          },
        ],
        check: ["csc-q2"],
        keyTerms: [
          { term: "Stack", def: "A LIFO collection: push and pop at the same end." },
          { term: "Queue", def: "A FIFO collection: enqueue at the back, dequeue from the front." },
          { term: "Call frame", def: "The record of one function call: its parameters, local variables and return address." },
        ],
      },
      {
        id: "csc201-3",
        title: "Trees, Searching and Sorting",
        minutes: 16,
        summary: "Binary search trees, the three traversals, binary search on a sorted array, and why quicksort can be slow.",
        body: [
          {
            t: "p",
            text: "A **binary search tree** keeps every key in the left subtree smaller than the node's key and every key in the right subtree larger. That ordering turns search into a walk down the tree, one comparison per level.",
          },
          {
            t: "p",
            text: "An **in-order traversal** (left, root, right) visits a binary search tree's keys in ascending order. Pre-order visits the root first and is used to copy a tree; post-order visits the root last and is used to delete one.",
          },
          { t: "formula", text: "BST search O(h) · balanced: h ≈ log₂n", note: "An unbalanced tree can degenerate into a linked list, making search O(n)." },
          {
            t: "p",
            text: "**Binary search** on a sorted array halves the range at every comparison, so 1,024 items need at most 10 comparisons. **Quicksort** partitions around a pivot and recurses; it averages O(n log n), but its worst case is O(n²) when the pivot is consistently the smallest or largest element.",
          },
          {
            t: "example",
            title: "Binary search by hand",
            steps: [
              "Search for 23 in [3, 8, 12, 23, 34, 45, 56].",
              "The middle element is 23, so one comparison finds it.",
              "With seven items, ⌈log₂7⌉ = 3 comparisons is the most you would ever need.",
            ],
            answer: "Found at index 3.",
          },
        ],
        check: ["csc-q1", "csc-q3", "csc-q4", "csc-q5"],
        keyTerms: [
          { term: "Binary search tree", def: "A binary tree in which every left descendant is smaller and every right descendant is larger than the node." },
          { term: "In-order traversal", def: "Left subtree, then root, then right subtree." },
          { term: "Pivot", def: "The element around which quicksort partitions the array." },
        ],
      },
    ],
    resources: ["lib-csc-text", "lib-csc-video"],
  },
  {
    code: "MTH 202",
    title: "Linear Algebra",
    units: 2,
    subject: "math",
    lecturer: "Prof. S. Adeyinka",
    progress: 71,
    status: "on-track",
    nextLessonId: "mth202-2",
    outline: [
      { week: 9, title: "Vector spaces and subspaces", lessons: ["mth202-1"] },
      { week: 10, title: "Basis, dimension and rank", lessons: [] },
      { week: 11, title: "Eigenvalues and eigenvectors", lessons: ["mth202-2"] },
      { week: 12, title: "Diagonalisation", lessons: [] },
      { week: 13, title: "Inner product spaces", lessons: [] },
    ],
    lessons: [
      {
        id: "mth202-1",
        title: "Vector Spaces and Basis",
        minutes: 13,
        summary: "What makes a set a vector space, and how a basis turns a space into coordinates.",
        body: [
          {
            t: "p",
            text: "A **vector space** is a set whose elements can be added together and scaled by numbers, obeying the usual rules. The vectors of the plane form one; so do polynomials and matrices of a fixed size.",
          },
          {
            t: "p",
            text: "A **basis** is a set of vectors that is linearly independent and spans the space. Once a basis is chosen every vector has exactly one list of coordinates, and the number of basis vectors is the **dimension**.",
          },
          { t: "formula", text: "dim(Rⁿ) = n", note: "Any n linearly independent vectors in Rⁿ form a basis." },
          {
            t: "example",
            title: "Is this a basis of R²?",
            steps: [
              "Take (1, 0) and (1, 1).",
              "a(1, 0) + b(1, 1) = (0, 0) forces a = 0 and b = 0, so the vectors are independent.",
              "Two independent vectors in R² span it.",
            ],
            answer: "Yes: {(1, 0), (1, 1)} is a basis of R².",
          },
        ],
        check: ["mth-q1"],
        keyTerms: [
          { term: "Vector space", def: "A set closed under addition and scalar multiplication that obeys the vector axioms." },
          { term: "Basis", def: "A linearly independent spanning set." },
          { term: "Dimension", def: "The number of vectors in any basis of the space." },
        ],
      },
      {
        id: "mth202-2",
        title: "Eigenvalues and Eigenvectors",
        minutes: 15,
        summary: "The directions a matrix leaves unchanged, and how to find them.",
        body: [
          {
            t: "p",
            text: "An **eigenvector** of a matrix `A` is a non-zero vector `v` that the matrix only stretches or shrinks: `Av = λv`. The scalar `λ` is the **eigenvalue**.",
          },
          { t: "formula", text: "det(A − λI) = 0", note: "Solve this polynomial for λ, then solve (A − λI)v = 0 for each eigenvalue." },
          {
            t: "example",
            title: "Eigenvalues of a diagonal matrix",
            steps: [
              "For A = [[2, 0], [0, −3]], A − λI = [[2 − λ, 0], [0, −3 − λ]].",
              "Its determinant is (2 − λ)(−3 − λ) = 0.",
              "So λ = 2 or λ = −3.",
            ],
            answer: "Eigenvalues 2 and −3, with eigenvectors (1, 0) and (0, 1).",
          },
          {
            t: "callout",
            kind: "insight",
            title: "Singular means a zero eigenvalue",
            text: "A matrix has determinant 0 exactly when 0 is one of its eigenvalues. Its columns are then linearly dependent.",
          },
        ],
        check: ["mth-q2"],
        keyTerms: [
          { term: "Eigenvector", def: "A non-zero vector that a matrix maps to a scalar multiple of itself." },
          { term: "Eigenvalue", def: "The factor by which an eigenvector is stretched." },
          { term: "Characteristic polynomial", def: "det(A − λI), whose roots are the eigenvalues." },
        ],
      },
    ],
    resources: ["lib-mth-text"],
  },
  {
    code: "CHM 102",
    title: "Organic Chemistry I",
    units: 3,
    subject: "chem",
    lecturer: "Dr. B. Lawal",
    progress: 35,
    status: "behind",
    dueLabel: "2 lessons behind",
    nextLessonId: "chm102-1",
    outline: [
      { week: 9, title: "Structure and bonding", lessons: ["chm102-1"] },
      { week: 10, title: "Alkanes and cycloalkanes", lessons: ["chm102-2"] },
      { week: 11, title: "Stereochemistry", lessons: [] },
      { week: 12, title: "Alkenes and alkynes", lessons: [] },
      { week: 13, title: "Aromatic compounds", lessons: [] },
    ],
    lessons: [
      {
        id: "chm102-1",
        title: "Structure and Bonding in Organic Molecules",
        minutes: 12,
        summary: "Hybridisation, sigma and pi bonds, and the shapes that follow from them.",
        body: [
          {
            t: "p",
            text: "Carbon forms four bonds. The orbitals it uses depend on how many neighbours it has: `sp³` for four single bonds (tetrahedral, about 109.5°), `sp²` for a double bond (trigonal planar, about 120°) and `sp` for a triple bond (linear, 180°).",
          },
          {
            t: "p",
            text: "A **sigma bond** forms by head-on overlap along the line between two nuclei; every single bond is a sigma bond. A **pi bond** forms by sideways overlap of unhybridised p orbitals and only exists alongside a sigma bond, which is why double and triple bonds are shorter and harder to rotate.",
          },
          { t: "formula", text: "C–C 1.54 Å · C=C 1.34 Å · C≡C 1.20 Å", note: "Bond length falls as bond order rises." },
          {
            t: "example",
            title: "Counting bonds in ethane",
            steps: [
              "Ethane is C₂H₆: each carbon bonds to three hydrogens and to the other carbon.",
              "That is six C–H sigma bonds and one C–C sigma bond.",
              "There are no pi bonds because every bond is single.",
            ],
            answer: "7 sigma bonds, 0 pi bonds.",
          },
        ],
        check: ["chm-q1", "chm-q2"],
        keyTerms: [
          { term: "Hybridisation", def: "The mixing of atomic orbitals on one atom to form equivalent bonding orbitals." },
          { term: "Sigma bond", def: "A bond formed by head-on overlap along the internuclear axis." },
          { term: "Pi bond", def: "A bond formed by sideways overlap of p orbitals above and below the axis." },
        ],
      },
      {
        id: "chm102-2",
        title: "Alkanes, Cycloalkanes and Stereochemistry",
        minutes: 14,
        summary: "Rotation about single bonds, ring shapes, and what makes a carbon a stereocentre.",
        body: [
          {
            t: "p",
            text: "Alkanes contain only C–C and C–H single bonds. Rotation about a single bond is nearly free, so a chain adopts many **conformations**; the staggered ones are more stable because they keep bulky groups apart.",
          },
          {
            t: "p",
            text: "A carbon with four different groups attached is a **stereocentre**. Two arrangements that are mirror images and cannot be superimposed are **enantiomers**. They share physical properties apart from the direction they rotate plane-polarised light, yet they can behave very differently in a living cell.",
          },
          {
            t: "callout",
            kind: "note",
            title: "Cis and trans",
            text: "In a ring, groups on the same face are cis and on opposite faces trans. Cis and trans isomers are diastereomers, not mirror images.",
          },
          {
            t: "example",
            title: "Finding a stereocentre",
            steps: [
              "Look at each carbon in 2-butanol: CH₃–CH(OH)–CH₂–CH₃.",
              "Carbon 2 is bonded to H, OH, CH₃ and CH₂CH₃: four different groups.",
              "So carbon 2 is a stereocentre.",
            ],
            answer: "One stereocentre, so two enantiomers.",
          },
        ],
        check: ["chm-q3"],
        keyTerms: [
          { term: "Conformation", def: "One of the shapes a molecule can take by rotation about single bonds." },
          { term: "Stereocentre", def: "An atom bonded to four different groups." },
          { term: "Enantiomers", def: "Non-superimposable mirror-image stereoisomers." },
        ],
      },
    ],
    resources: ["lib-chm-text"],
  },
  {
    code: "EKO 201",
    title: "Microeconomics",
    units: 2,
    subject: "econ",
    lecturer: "Dr. H. Bello",
    progress: 80,
    status: "on-track",
    nextLessonId: "eko201-2",
    outline: [
      { week: 9, title: "Demand and supply", lessons: ["eko201-1"] },
      { week: 10, title: "Elasticity", lessons: ["eko201-2"] },
      { week: 11, title: "Consumer choice", lessons: [] },
      { week: 12, title: "Market structures", lessons: [] },
      { week: 13, title: "Market failure", lessons: [] },
    ],
    lessons: [
      {
        id: "eko201-1",
        title: "Demand, Supply and Equilibrium",
        minutes: 13,
        summary: "Two curves and one price: how a market settles, and what moves it.",
        body: [
          {
            t: "p",
            text: "The **law of demand** says that, other things equal, a higher price means a lower quantity demanded. The supply curve slopes the other way: a higher price makes more production worthwhile.",
          },
          {
            t: "p",
            text: "**Equilibrium** is where the two curves cross. At that price the quantity buyers want equals the quantity sellers offer. A price above it creates a surplus, below it a shortage, and either pushes the price back.",
          },
          { t: "formula", text: "At equilibrium: Qd(P) = Qs(P)", note: "Solve for P, then substitute to find Q." },
          {
            t: "example",
            title: "Finding the equilibrium",
            steps: [
              "Suppose Qd = 120 − 4P and Qs = 20 + 6P.",
              "Set them equal: 120 − 4P = 20 + 6P, so 100 = 10P.",
              "P = 10, and Q = 120 − 40 = 80.",
            ],
            answer: "P = 10, Q = 80.",
          },
        ],
        check: ["eko-q0"],
        keyTerms: [
          { term: "Demand", def: "The quantities buyers are willing and able to buy at each price." },
          { term: "Equilibrium", def: "The price at which quantity demanded equals quantity supplied." },
          { term: "Surplus", def: "Quantity supplied above quantity demanded at a price above equilibrium." },
        ],
      },
      {
        id: "eko201-2",
        title: "Elasticity and Market Structures",
        minutes: 15,
        summary: "Measuring how strongly buyers respond, and how the number of sellers changes the outcome.",
        body: [
          {
            t: "p",
            text: "**Price elasticity of demand** is the percentage change in quantity demanded divided by the percentage change in price. Its absolute value is below 1 for inelastic goods such as salt, and above 1 for elastic ones such as holidays or one brand among many substitutes.",
          },
          { t: "formula", text: "Ed = %ΔQ ÷ %ΔP", note: "A 10% price rise with a 5% fall in quantity gives Ed = −0.5: inelastic." },
          {
            t: "p",
            text: "The number of firms matters too. Perfect competition has many sellers of an identical product and none can set the price. A monopoly has one seller protected by barriers to entry and can choose its price, though it still faces the demand curve.",
          },
          {
            t: "example",
            title: "Reading elasticity",
            steps: [
              "Price falls 20% and quantity rises 30%.",
              "Ed = 30 ÷ (−20) = −1.5.",
              "The absolute value is above 1, so demand is elastic and revenue rises when price falls.",
            ],
            answer: "Elastic (|Ed| = 1.5).",
          },
        ],
        check: ["eko-q1"],
        keyTerms: [
          { term: "Elasticity", def: "The responsiveness of quantity to a change in price, income or another good's price." },
          { term: "Inelastic", def: "Quantity responds less than proportionally to price (|Ed| < 1)." },
          { term: "Monopoly", def: "A market with a single seller protected by barriers to entry." },
        ],
      },
    ],
    resources: ["lib-eko-text"],
  },
];

export const HALLS: Hall[] = [
  {
    id: "hall-phy",
    course: "PHY 204",
    title: "Mock Hall — Thermodynamics",
    inDays: 2,
    time: "10:00",
    durationMin: 60,
    seats: 180,
    taken: 142,
    status: "open",
    questionIds: ["phy-q0", "phy-q1", "phy-q2", "phy-q3", "phy-q4", "phy-q5"],
  },
  {
    id: "hall-csc",
    course: "CSC 201",
    title: "Quiz Hall — Trees and Sorting",
    inDays: 0,
    time: "Live now",
    durationMin: 30,
    seats: 120,
    taken: 97,
    status: "live",
    questionIds: ["csc-q0", "csc-q1", "csc-q2", "csc-q3", "csc-q4", "csc-q5"],
  },
  {
    id: "hall-mth",
    course: "MTH 202",
    title: "Mid-semester Hall — Linear Algebra",
    inDays: 6,
    time: "14:00",
    durationMin: 90,
    seats: 240,
    taken: 240,
    status: "closed",
    questionIds: ["mth-q1", "mth-q2"],
  },
];

export const GROUPS: Group[] = [
  {
    id: "grp-phy",
    name: "PHY 204 Problem Set Crew",
    course: "PHY 204",
    members: 18,
    max: 25,
    schedule: "Thursdays, 19:00 WAT",
    next: "Tomorrow, 19:00",
    activity: "Adebayo shared 12 flashcards on the Carnot cycle · 2 h ago",
    people: ["Adebayo O.", "Zainab L.", "Kelechi E.", "Amina B."],
  },
  {
    id: "grp-csc",
    name: "Algorithms Reading Group",
    course: "CSC 201",
    members: 12,
    max: 20,
    schedule: "Tuesdays, 18:30 WAT",
    next: "Tue, 18:30",
    activity: "Chinedu posted a walkthrough of binary search · 5 h ago",
    people: ["Chinedu O.", "Fatima A.", "Tunde B."],
  },
  {
    id: "grp-mth",
    name: "MTH 202 Weekly Drill",
    course: "MTH 202",
    members: 31,
    max: 40,
    schedule: "Saturdays, 09:00 WAT",
    next: "Sat, 09:00",
    activity: "Solutions to last week's drill are up · 1 d ago",
    people: ["Fatima A.", "Ibrahim S.", "Ngozi N.", "Seyi O."],
  },
  {
    id: "grp-chm",
    name: "CHM 102 Lab Prep",
    course: "CHM 102",
    members: 9,
    max: 15,
    schedule: "Wednesdays, 16:00 WAT",
    next: "Today, 16:00",
    activity: "Lab report template uploaded · 3 h ago",
    people: ["Kelechi E.", "Amina B."],
  },
  {
    id: "grp-eko",
    name: "EKO 201 Essay Clinic",
    course: "EKO 201",
    members: 14,
    max: 20,
    schedule: "Fridays, 15:00 WAT",
    next: "Fri, 15:00",
    activity: "Two essay plans reviewed · 1 d ago",
    people: ["Zainab L.", "Tunde B.", "Halima Y."],
  },
];

export const THREADS: Thread[] = [
  {
    id: "th-1",
    course: "PHY 204",
    title: "Why does the Carnot cycle need two adiabatic steps?",
    author: "Zainab Lawal",
    ago: "2 h ago",
    replies: 6,
    excerpt: "I follow the two isothermal steps, but I can't see why the adiabatic ones are needed to close the cycle.",
    tags: ["Carnot", "Second law"],
  },
  {
    id: "th-2",
    course: "CSC 201",
    title: "Is quicksort ever the right choice over mergesort?",
    author: "Chinedu Okafor",
    ago: "5 h ago",
    replies: 9,
    excerpt: "Mergesort has the better worst case, yet quicksort is the default in many libraries. What am I missing?",
    tags: ["Sorting", "Complexity"],
  },
  {
    id: "th-3",
    course: "MTH 202",
    title: "Determinant zero and linear dependence: a short proof",
    author: "Fatima Abdullahi",
    ago: "1 d ago",
    replies: 4,
    excerpt: "Sharing the proof from today's lecture in my own words, in case it helps anyone else.",
    tags: ["Determinants"],
  },
  {
    id: "th-4",
    course: "CHM 102",
    title: "Lab report: what belongs in the discussion section?",
    author: "Kelechi Eze",
    ago: "2 d ago",
    replies: 7,
    excerpt: "The manual is vague about how much theory to include. Here is what the lecturer said in class.",
    tags: ["Lab", "Writing"],
  },
];

/** The week's plan, Monday first. Days before today read as done. */
export const WEEK_PLAN: PlanItem[][] = [
  [
    { kind: "lesson", title: "The First Law and Work", meta: "PHY 204 · Lesson 2", to: "/university/course/phy-204/lesson/phy204-2", minutes: 15 },
    { kind: "practice", title: "Problem drill: first law", meta: "PHY 204 · 10 questions", to: "/university/course/phy-204?tab=practice", minutes: 20 },
  ],
  [
    { kind: "lesson", title: "Stacks, Queues and Recursion", meta: "CSC 201 · Lesson 2", to: "/university/course/csc-201/lesson/csc201-2", minutes: 12 },
  ],
  [
    { kind: "lesson", title: "The Second Law, Carnot and Entropy", meta: "PHY 204 · Lesson 3", to: "/university/course/phy-204/lesson/phy204-3", minutes: 18 },
    { kind: "practice", title: "Problem drill: eigenvalues", meta: "MTH 202 · 10 questions", to: "/university/course/mth-202?tab=practice", minutes: 20 },
    { kind: "group", title: "CHM 102 Lab Prep", meta: "Study group · 16:00 WAT", to: "/university/community", minutes: 60 },
  ],
  [
    { kind: "group", title: "PHY 204 Problem Set Crew", meta: "Study group · 19:00 WAT", to: "/university/community", minutes: 60 },
    { kind: "lesson", title: "Alkanes, Cycloalkanes and Stereochemistry", meta: "CHM 102 · Lesson 2", to: "/university/course/chm-102/lesson/chm102-2", minutes: 14 },
  ],
  [
    { kind: "deadline", title: "Problem Set 4: Carnot cycles", meta: "PHY 204 · due 17:00", to: "/university/library/lib-phy-pset" },
    { kind: "lesson", title: "Elasticity and Market Structures", meta: "EKO 201 · Lesson 2", to: "/university/course/eko-201/lesson/eko201-2", minutes: 15 },
  ],
  [
    { kind: "hall", title: "PHY 204 Mock Hall", meta: "Examination hall · 10:00 · 60 min", to: "/university/hall", minutes: 60 },
  ],
  [{ kind: "rest", title: "Rest day", meta: "Nothing scheduled. Your streak is safe." }],
];

export function getCourse(code: string): Course | undefined {
  return COURSES.find((c) => c.code.toLowerCase() === code.toLowerCase().replace(/-/g, " "));
}

export function findLesson(lessonId: string): { course: Course; lesson: Lesson; index: number } | undefined {
  for (const course of COURSES) {
    const index = course.lessons.findIndex((l) => l.id === lessonId);
    if (index >= 0) return { course, lesson: course.lessons[index], index };
  }
  return undefined;
}

export const courseSlug = (code: string) => code.toLowerCase().replace(/\s+/g, "-");
