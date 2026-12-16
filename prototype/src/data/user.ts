/* The signed-in student. One account with lanes, as in production's domain
   context: the same login can hold a High School profile and a University
   profile. The data here is invented. */

export const USER = {
  name: "Tolu Adeyemi",
  first: "Tolu",
  email: "tolu.adeyemi@example.edu.ng",
  streak: 12,
  university: {
    level: "200 Level",
    department: "Physics",
    faculty: "Science",
    semester: "First semester",
    week: 11,
    weeks: 15,
  },
  highschool: {
    klass: "SS3",
    track: "Science",
    exam: "JAMB",
    target: "Medicine",
  },
  discovery: {
    memberSince: "September 2026",
  },
};

export const NOTIFICATIONS = [
  {
    id: "n-pset",
    title: "PHY 204 problem set is due Friday",
    meta: "University · due 17:00",
    to: "/university/library/lib-phy-pset",
  },
  {
    id: "n-cup",
    title: "Speed Cup starts in 12 minutes",
    meta: "High School · League",
    to: "/highschool/league",
  },
  {
    id: "n-group",
    title: "Adebayo shared 12 flashcards",
    meta: "PHY 204 Problem Set Crew",
    to: "/university/community",
  },
];
