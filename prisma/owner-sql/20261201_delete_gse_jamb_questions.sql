-- Delete the GSE-JAMB question bank (owner directive, 2026-12-01).
-- The bank is 6,637 questions, 0 with diagrams, averaging 14.4 words —
-- the owner's assessment (unrealistic, no diagrams, too short) is confirmed.
--
-- Run in the Supabase SQL editor, in this order. Verify counts after.

DELETE FROM "QuestionBoardTag" WHERE "questionId" IN (
  SELECT id FROM "Question" WHERE domain = 'highschool'
);
DELETE FROM "Question" WHERE domain = 'highschool';

-- Verify — both must print 0:
SELECT count(*) AS remaining_questions FROM "Question" WHERE domain = 'highschool';
SELECT count(*) AS remaining_tags       FROM "QuestionBoardTag";

-- The topic tree (Topic), boards (Examination/CurriculumBoard), attempts and
-- progress are untouched on purpose: the surfaces' honest empty states are
-- already built and tested, and new content lands into the same tree.
