import type { DestId, Research } from "./types";

/* ─────────────────────────────────────────────────────────────────────────────
   RESEARCH FIXTURES
   One question per division, with sample sources. Every source is fictional
   and labelled "(sample)": the point is the interaction, not the bibliography.
   The assistant's reading of each source is a proposal; the student can
   overrule any cell of the matrix.
   ──────────────────────────────────────────────────────────────────────────── */

export const RESEARCH: Record<DestId, Research> = {
  highschool: {
    id: "hs-res-plastic",
    dest: "highschool",
    contextId: "hs-bio",
    subject: "bio",
    question: "Should single-use plastic bags be banned in Nigeria?",
    threads: [
      "Plastic waste and litter in Nigerian cities",
      "The effect of a ban on small businesses and jobs",
      "What other countries did: Kenya and Rwanda",
      "Enforcement, and the cost of alternatives",
    ],
    sources: [
      { id: "s1", title: "Plastic waste in Lagos: counting what reaches the drains", authors: "A. Balogun, R. Eze", year: "2025", venue: "West African Journal of Environment (sample)", kind: "journal", quality: "reviewed", snippet: "Single-use bags made up 31% of the solid waste collected from three drainage channels in Lagos between March and October." },
      { id: "s2", title: "A policy brief on single-use plastics", authors: "Federal Ministry of Environment", year: "2024", venue: "Government policy brief (sample)", kind: "report", quality: "reviewed", snippet: "A phased ban on single-use plastic bags would cut litter and protect water bodies, provided that affordable alternatives are in place first." },
      { id: "s3", title: "What the ban did to our shop", authors: "C. Okeke, market trader", year: "2025", venue: "Business Daily (sample)", kind: "news", quality: "opinion", snippet: "Customers still ask for bags. We now sell a thicker reusable bag at ₦200, and many customers refuse it." },
      { id: "s4", title: "Plastic bag bans: evidence from Kenya and Rwanda", authors: "M. Wanjiku, T. Habimana", year: "2023", venue: "African Development Review (sample)", kind: "journal", quality: "reviewed", snippet: "In both countries litter fell sharply within a year of enforcement, but enforcement, not the law itself, explained most of the difference." },
      { id: "s5", title: "The cost of alternatives", authors: "N. Afolabi", year: "2024", venue: "Working paper (sample)", kind: "preprint", quality: "not-reviewed", snippet: "A woven polypropylene bag costs about ₦450 and lasts roughly eight months of daily use, which makes it cheaper per use than single-use bags at ₦50 each." },
    ],
    claims: [
      {
        id: "c1",
        text: "A ban reduces plastic litter",
        cells: { s1: "supports", s2: "supports", s3: "mentions", s4: "supports", s5: "silent" },
        quotes: { s1: "bags made up 31% of the solid waste", s2: "would cut litter and protect water bodies", s3: "Customers still ask for bags", s4: "litter fell sharply within a year of enforcement" },
      },
      {
        id: "c2",
        text: "A ban hurts small businesses",
        cells: { s1: "silent", s2: "mentions", s3: "supports", s4: "silent", s5: "contradicts" },
        quotes: { s2: "provided that affordable alternatives are in place first", s3: "many customers refuse it", s5: "cheaper per use than single-use bags" },
      },
      {
        id: "c3",
        text: "Enforcement decides whether a ban works",
        cells: { s1: "mentions", s2: "supports", s3: "supports", s4: "supports", s5: "silent" },
        quotes: { s1: "collected from three drainage channels", s2: "provided that affordable alternatives are in place first", s3: "Customers still ask for bags", s4: "enforcement, not the law itself, explained most of the difference" },
      },
      {
        id: "c4",
        text: "Reusable alternatives are affordable",
        cells: { s1: "silent", s2: "mentions", s3: "contradicts", s4: "silent", s5: "supports" },
        quotes: { s2: "affordable alternatives are in place first", s3: "a thicker reusable bag at ₦200, and many customers refuse it", s5: "costs about ₦450 and lasts roughly eight months" },
      },
    ],
    synthesis: "The evidence that a ban reduces litter is strong: bags are a large share of urban waste [1], and countries that enforced bans saw litter fall within a year [4]. The cost to small businesses is less clear. A trader reports customers refusing paid alternatives [3], while a cost analysis finds a reusable bag cheaper per use [5]. Across the sources, enforcement and the availability of alternatives, not the law alone, decide the outcome [2][4].",
    tension: { claimId: "c4", text: "The sources disagree on affordability: the cost analysis finds reusable bags cheaper per use, while the trader reports customers refusing them." },
  },

  university: {
    id: "uni-res-retrieval",
    dest: "university",
    contextId: "uni-csc201",
    subject: "cs",
    question: "Does retrieval practice beat re-reading for long-term retention?",
    threads: [
      "Retrieval practice against re-reading in controlled studies",
      "Classroom interventions and effect sizes",
      "The mechanism: the testing effect and elaborative retrieval",
      "The limits: when it fails, and for whom",
    ],
    sources: [
      { id: "s1", title: "Retrieval practice and retention: a classroom replication", authors: "A. Mensah, L. Duarte", year: "2021", venue: "Journal of Memory and Learning (sample)", kind: "journal", quality: "reviewed", snippet: "Students who spent 20 minutes recalling a text scored 0.6 standard deviations higher on a test a week later than students who re-read it for the same time." },
      { id: "s2", title: "A meta-analysis of the testing effect in education", authors: "K. Oyelaran, P. Singh", year: "2022", venue: "Educational Research Review (sample)", kind: "journal", quality: "reviewed", snippet: "Across 96 comparisons, retrieval practice produced a moderate advantage over restudy (g ≈ 0.5), larger when feedback was given and when the delay was longer." },
      { id: "s3", title: "Why testing works: elaborative retrieval", authors: "D. Whitfield", year: "2020", venue: "Cognitive Science Quarterly (sample)", kind: "journal", quality: "reviewed", snippet: "Retrieval strengthens the cues that lead to a memory, and the act of reconstructing an answer adds new associations." },
      { id: "s4", title: "When retrieval practice fails", authors: "S. Okonkwo", year: "2023", venue: "Working paper (sample)", kind: "preprint", quality: "not-reviewed", snippet: "In two introductory courses, retrieval practice helped only when students already had a working understanding of the material. For unfamiliar topics it produced no advantage over re-reading." },
      { id: "s5", title: "Study habits of first-year students", authors: "R. Adebayo", year: "2024", venue: "Campus Learning Report (sample)", kind: "report", quality: "reviewed", snippet: "Seventy-one per cent of students surveyed re-read notes as their main revision method; only 18% used self-testing at least weekly." },
    ],
    claims: [
      {
        id: "c1",
        text: "Retrieval practice beats re-reading for retention",
        cells: { s1: "supports", s2: "supports", s3: "mentions", s4: "contradicts", s5: "silent" },
        quotes: { s1: "scored 0.6 standard deviations higher", s2: "a moderate advantage over restudy", s3: "Retrieval strengthens the cues", s4: "produced no advantage over re-reading" },
      },
      {
        id: "c2",
        text: "The advantage grows with delay and feedback",
        cells: { s1: "mentions", s2: "supports", s3: "silent", s4: "silent", s5: "silent" },
        quotes: { s1: "on a test a week later", s2: "larger when feedback was given and when the delay was longer" },
      },
      {
        id: "c3",
        text: "The benefit comes from reconstructing the answer",
        cells: { s1: "silent", s2: "silent", s3: "supports", s4: "mentions", s5: "silent" },
        quotes: { s3: "the act of reconstructing an answer adds new associations", s4: "when students already had a working understanding" },
      },
      {
        id: "c4",
        text: "Retrieval practice helps every student",
        cells: { s1: "silent", s2: "silent", s3: "silent", s4: "contradicts", s5: "mentions" },
        quotes: { s4: "For unfamiliar topics it produced no advantage", s5: "only 18% used self-testing at least weekly" },
      },
      {
        id: "c5",
        text: "Students rarely use it",
        cells: { s1: "silent", s2: "silent", s3: "silent", s4: "silent", s5: "supports" },
        quotes: { s5: "Seventy-one per cent of students surveyed re-read notes" },
      },
    ],
    synthesis: "Retrieval practice produces a moderate, replicated advantage over re-reading for retention [1][2], and the advantage is larger with feedback and longer delays [2]. The mechanism appears to be reconstruction: recalling an answer strengthens the cues that lead to it [3]. The evidence is not uniform, however. A recent working paper reports no advantage for unfamiliar material [4], and most students still re-read rather than self-test [5].",
    tension: { claimId: "c1", text: "One source reports no advantage for unfamiliar material, which qualifies the headline finding. It is a working paper, so it carries less weight than the reviewed studies." },
  },

  discovery: {
    id: "disc-res-math",
    dest: "discovery",
    contextId: "disc-sound",
    subject: "math",
    question: "Is mathematics discovered or invented?",
    threads: [
      "Platonism: do mathematical objects exist independently?",
      "Embodied and cognitive accounts of number",
      "History: non-Euclidean geometry, and what it changed",
      "Proof assistants, and what a proof is",
    ],
    sources: [
      { id: "s1", title: "Why physics keeps using the same mathematics", authors: "E. Nwosu", year: "2023", venue: "Philosophy of Science Today (sample)", kind: "journal", quality: "reviewed", snippet: "The same structures, groups, manifolds and Hilbert spaces, keep turning up in theories that were built independently of one another." },
      { id: "s2", title: "Where numbers come from: a cognitive account", authors: "L. Ferreira", year: "2021", venue: "Cognitive Development Review (sample)", kind: "journal", quality: "reviewed", snippet: "Children build number concepts from counting, grouping and spatial comparison long before they meet formal arithmetic, and the brain's number sense is shared with other animals." },
      { id: "s3", title: "When geometry broke: the discovery of non-Euclidean space", authors: "P. Halloran", year: "2019", venue: "History of Mathematics (sample)", kind: "book", quality: "reviewed", snippet: "For two thousand years the parallel postulate was treated as a fact about space. When it was shown to be independent, mathematicians had to choose their axioms, and physics later chose the geometry that fitted gravity." },
      { id: "s4", title: "What a proof assistant changes", authors: "T. Iwuji", year: "2024", venue: "Computers and Proof (sample)", kind: "journal", quality: "reviewed", snippet: "A machine-checked proof makes the argument explicit down to the axioms, but the choice of axioms and the statement of the theorem remain human decisions." },
      { id: "s5", title: "Mathematics is invented, and that is its power", authors: "G. Mbeki", year: "2022", venue: "Essay (sample)", kind: "news", quality: "opinion", snippet: "We made the rules, and we are free to change them. The surprise is that nature so often obeys the rules we happen to choose." },
    ],
    claims: [
      {
        id: "c1",
        text: "Mathematical objects exist independently of us",
        cells: { s1: "supports", s2: "contradicts", s3: "mentions", s4: "silent", s5: "contradicts" },
        quotes: { s1: "the same structures keep turning up", s2: "Children build number concepts from counting", s3: "treated as a fact about space", s5: "We made the rules" },
      },
      {
        id: "c2",
        text: "Mathematics is built from human cognition and convention",
        cells: { s1: "silent", s2: "supports", s3: "supports", s4: "supports", s5: "supports" },
        quotes: { s2: "build number concepts from counting, grouping and spatial comparison", s3: "mathematicians had to choose their axioms", s4: "the choice of axioms and the statement of the theorem remain human decisions", s5: "We made the rules, and we are free to change them" },
      },
      {
        id: "c3",
        text: "The same mathematics keeps fitting nature",
        cells: { s1: "supports", s2: "silent", s3: "supports", s4: "silent", s5: "supports" },
        quotes: { s1: "keep turning up in theories that were built independently", s3: "physics later chose the geometry that fitted gravity", s5: "nature so often obeys the rules we happen to choose" },
      },
      {
        id: "c4",
        text: "Proof is a human, not a mechanical, activity",
        cells: { s1: "silent", s2: "silent", s3: "mentions", s4: "supports", s5: "silent" },
        quotes: { s3: "mathematicians had to choose their axioms", s4: "the choice of axioms and the statement of the theorem remain human decisions" },
      },
    ],
    synthesis: "The sources lean towards mathematics as something we build: number concepts grow out of cognition [2], axioms are chosen [3][4], and a proof assistant does not remove the human choice of what to prove [4]. Yet the puzzle remains. The same structures keep appearing in independent physical theories [1][3], which is why the question is still open.",
    tension: { claimId: "c1", text: "The 'same mathematics keeps fitting nature' argument and the cognitive account pull in opposite directions: the first suggests the structures are out there, the second that we built them." },
  },
};
