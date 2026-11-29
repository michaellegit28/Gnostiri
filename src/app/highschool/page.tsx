import { redirect } from "next/navigation";

// The High School hub was a second door to surfaces that already have their
// own entry points (Examination Centre, Textbook study). One door per
// destination — this route stays alive so old links and bookmarks land on
// the Examination Centre.
export default function HighSchoolHub() {
  redirect("/highschool/exams");
}