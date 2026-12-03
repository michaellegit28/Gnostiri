"use client";

import QuestionFigure from "@/components/exam/QuestionFigure";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import ContentReportTab from "@/components/ContentReportTab";
import { enqueue } from "@/lib/offline-queue";
import { trackAnalyticsEvent } from "@/lib/analytics-client";
import {
  ChevronRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  RotateCcw,
  ArrowLeft,
  Sparkles,
  AlertCircle,
  LogIn,
  Check,
  CloudOff,
} from "lucide-react";

export interface QuestionItem {
  id: string;
  questionText: string;
  imageUrl?: string | null;
  options: string[];
  correctAnswer?: string;
  explanation?: string;
  difficulty: string;
}

interface UserAnswerRecord {
  questionId: string;
  selectedAnswer: string;
  isCorrect: boolean;
  correctAnswer: string;
}

interface QuizClientProps {
  examCode: string;
  examName: string;
  subjectSlug: string;
  subjectTitle: string;
  topicSlug: string;
  topicTitle: string;
  topicId: string;
  sessionId: string | null;
  domain?: "highschool" | "university" | "extras";
  initialQuestions: QuestionItem[];
}

export default function QuizClient({
  examCode,
  examName,
  subjectSlug,
  subjectTitle,
  topicSlug,
  topicTitle,
  topicId,
  sessionId,
  domain = "highschool",
  initialQuestions,
}: QuizClientProps) {
  const { user } = useAuth();

  const [activeQuestions, setActiveQuestions] = useState<QuestionItem[]>(initialQuestions);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(sessionId);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [userAnswers, setUserAnswers] = useState<UserAnswerRecord[]>([]);

  const [startTime, setStartTime] = useState<number>(() => Date.now());
  const [endTime, setEndTime] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [answerError, setAnswerError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const [savedOffline, setSavedOffline] = useState<number>(0);
  const [queuedToSync, setQueuedToSync] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(false);

  useEffect(() => {
    const sync = () => setIsOffline(typeof navigator !== "undefined" && navigator.onLine === false);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const isSavingAttemptRef = useRef(false);
  const examHubHref = domain === "extras" ? "/discovery" : `/highschool/${examCode}`;
  const subjectHref = domain === "extras" ? "/discovery" : `/highschool/${examCode}/${subjectSlug}`;

  // Restart/reset timer when starting quiz
  useEffect(() => {
    setStartTime(Date.now());
  }, []);

  // Empty state if no questions
  if (initialQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-electric/10 text-electric-text flex items-center justify-center mx-auto">
            <HelpCircle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-slate-100">No questions available yet</h2>
            <p className="text-slate-400 text-sm">
              Practice questions for &quot;{topicTitle}&quot; are on the way.
            </p>
          </div>
          <div>
            <Link
              href={subjectHref}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary w-full"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to {subjectTitle}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = activeQuestions[currentIndex];
  const totalQuestions = activeQuestions.length;
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const handleSelectOption = (option: string) => {
    if (isSubmitted) return;
    setSelectedOption(option);
  };

  const handleSubmitQuestion = async () => {
    if (!selectedOption || !currentQuestion || isSubmitted) return;
    if (!user || !activeSessionId) {
      setAnswerError("Sign in to check this answer.");
      return;
    }
    setAnswerError("");
    setSubmittingAnswer(true);
    try {
      const result = await fetch("/api/quiz/answer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, topicId, questionId: currentQuestion.id, answer: selectedOption, sessionId: activeSessionId }) });
    if (!result.ok) throw new Error("Could not check this answer");
    const feedback = await result.json() as { isCorrect: boolean; correctAnswer: string; explanation?: string | null };
    const isCorrect = feedback.isCorrect;
    void trackAnalyticsEvent("question_answered", { correct: isCorrect, kind: "mcq" });
    setActiveQuestions((items) => items.map((item, index) => index === currentIndex ? { ...item, correctAnswer: feedback.correctAnswer, explanation: feedback.explanation || undefined } : item));
    const record: UserAnswerRecord = {
      questionId: currentQuestion.id,
      selectedAnswer: selectedOption,
      isCorrect,
      correctAnswer: feedback.correctAnswer,
    };

    setUserAnswers((prev) => [...prev, record]);
    setIsSubmitted(true);
    } catch (error) {
      if (isOffline) {
        setAnswerError("Reconnect before checking this answer so the server can record it.");
      } else {
        const message = error instanceof Error ? error.message : "Could not check this answer";
        setAnswerError(message);
        console.error(error);
      }
    }
    finally { setSubmittingAnswer(false); }
  };

  const persistAttempt = async (finalAnswers: UserAnswerRecord[], durationSec: number) => {
    if (isSavingAttemptRef.current) return;
    isSavingAttemptRef.current = true;
    setIsSaving(true);

    try {
      const correctCount = finalAnswers.filter((a) => a.isCorrect).length;
      const payload = {
        domain,
        topicId,
        sessionId: activeSessionId,
        score: correctCount,
        maxScore: finalAnswers.length,
        answers: finalAnswers,
        durationSeconds: durationSec,
        startedAt: new Date(startTime).toISOString(),
        elapsedSeconds: durationSec,
      };

      if (isOffline) {
        const queued = await enqueue({ endpoint: "/api/quiz/attempt", body: payload });
        if (queued) setQueuedToSync(true);
        return;
      }

      let res: Response | null = null;
      try {
        res = await fetch("/api/quiz/attempt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        const queued = await enqueue({ endpoint: "/api/quiz/attempt", body: payload });
        if (queued) setQueuedToSync(true);
        return;
      }

      if (res.ok) {
        setSaveSuccess(true);
      }
    } catch (err) {
      console.error("Failed to persist quiz attempt:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleNextQuestion = async () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsSubmitted(false);
    } else {
      const finishTime = Date.now();
      const durationSec = Math.max(1, Math.round((finishTime - startTime) / 1000));
      if (user) {
        const finalAnswers = userAnswers.some((answer) => answer.questionId === currentQuestion.id)
          ? userAnswers
          : [...userAnswers, { questionId: currentQuestion.id, selectedAnswer: selectedOption || "", isCorrect: false, correctAnswer: currentQuestion.correctAnswer || "" }];
        setUserAnswers(finalAnswers);
        await persistAttempt(finalAnswers, durationSec);
      }
      setEndTime(finishTime);
      setIsFinished(true);
    }
  };

  const handleRetryMissed = async () => {
    const wrongQuestionIds = new Set(
      userAnswers.filter((answer) => !answer.isCorrect).map((answer) => answer.questionId)
    );
    const missed = initialQuestions.filter((question) => wrongQuestionIds.has(question.id));
    if (missed.length === 0) return;
    if (!activeSessionId) {
      setAnswerError("Sign in before retrying missed questions.");
      return;
    }

    try {
      const response = await fetch("/api/quiz/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          previousSessionId: activeSessionId,
          questionIds: missed.map((question) => question.id),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.sessionId) {
        throw new Error(data?.error || "Could not start the retry session");
      }
      setActiveSessionId(data.sessionId);
      setActiveQuestions(missed);
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsSubmitted(false);
      setUserAnswers([]);
      setAnswerError("");
      setStartTime(Date.now());
      setEndTime(null);
      setIsFinished(false);
      setIsSaving(false);
      setSaveSuccess(false);
      setSavedOffline(0);
      setQueuedToSync(false);
      isSavingAttemptRef.current = false;
    } catch (error) {
      setAnswerError(error instanceof Error ? error.message : "Could not start the retry session");
    }
  };

  // Format time (seconds to string)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  // Render End Screen if quiz is finished
  if (isFinished) {
    const score = userAnswers.filter((a) => a.isCorrect).length;
    const durationSeconds = endTime ? Math.max(1, Math.round((endTime - startTime) / 1000)) : 0;
    const accuracy = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
    const awaitingSync = queuedToSync || savedOffline > 0;
    const isWeakTopic = !awaitingSync && accuracy < 60;

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12 flex flex-col items-center justify-center">
        <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-10 space-y-8 shadow-xl">
          {/* Header */}
          <div className="text-center space-y-3 border-b border-slate-800 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-electric/10 text-electric-text text-xs font-semibold">
              <Sparkles className="w-4 h-4" />
              <span>Quiz Completed</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-slate-100">
              {topicTitle}
            </h1>
            <p className="text-slate-400 text-sm">{examName} • {subjectTitle}</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 text-center">
              <div className="text-slate-400 text-xs uppercase font-semibold tracking-wider mb-1">
                Score
              </div>
              <div className="text-3xl font-bold text-gold">
                {awaitingSync ? "—" : `${score} / ${totalQuestions}`}
              </div>
              <div className="text-xs text-slate-400 mt-1">{awaitingSync ? "Graded on sync" : `${accuracy}% Accuracy`}</div>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 text-center">
              <div className="text-slate-400 text-xs uppercase font-semibold tracking-wider mb-1">
                Time Taken
              </div>
              <div className="text-2xl font-bold text-slate-100 flex items-center justify-center gap-1.5 mt-1">
                <Clock className="w-5 h-5 text-slate-400" />
                <span>{formatTime(durationSeconds)}</span>
              </div>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 text-center">
              <div className="text-slate-400 text-xs uppercase font-semibold tracking-wider mb-1">
                Status
              </div>
              <div className={`text-xl font-bold mt-1 ${awaitingSync ? "text-amber-300" : accuracy >= 70 ? "text-emerald-400" : "text-rose-400"}`}>
                {awaitingSync ? "Saved offline" : accuracy >= 70 ? "Passed" : "Needs Review"}
              </div>
            </div>
          </div>

          {/* Weak Topics Analysis */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              Topic Analysis
            </h2>
            {awaitingSync && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3 text-amber-200">
                <CloudOff className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-amber-300 text-sm">Offline — answers saved, will sync</div>
                  <p className="text-xs text-slate-400/80 mt-1">
                    This paper was finished with no connection. Every answer is kept and graded by the server as soon as the submission syncs — nothing is scored from the device.
                  </p>
                </div>
              </div>
            )}
            {isWeakTopic ? (
              <div className="bg-rose-500/20 border border-rose-500/30 rounded-xl p-4 flex items-start gap-3 text-rose-200">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-rose-300 text-sm">Weak Topic Identified</div>
                  <p className="text-xs text-rose-200/80 mt-1">
                    Your score on &quot;{topicTitle}&quot; is {accuracy}%. Review the lesson notes and try practice questions again to strengthen this topic.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-500/20 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3 text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-emerald-300 text-sm">Strong Performance</div>
                  <p className="text-xs text-emerald-200/80 mt-1">
                    Great job! You showed strong understanding of &quot;{topicTitle}&quot; with an accuracy of {accuracy}%.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* User Sign-In Banner / Save Status */}
          {!user ? (
            <div className="bg-electric/10 border border-electric/30 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-electric-text">
              <div className="flex items-center gap-3">
                <LogIn className="w-5 h-5 text-electric-text shrink-0" />
                <div className="text-xs md:text-sm text-slate-200">
                  <span className="font-semibold text-electric-text">Sign in to save your progress</span>
                  <p className="text-slate-400 text-xs">Track your accuracy and weak topics across all subjects.</p>
                </div>
              </div>
              <Link
                href="/login"
                className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <div className="text-xs text-center text-slate-400 flex items-center justify-center gap-2">
              {isSaving ? (
                <span>Saving quiz results...</span>
              ) : awaitingSync ? (
                <span className="text-amber-300 flex items-center gap-1">
                  <CloudOff className="w-4 h-4" /> Offline — answers saved, will sync
                </span>
              ) : saveSuccess ? (
                <span className="text-emerald-400 flex items-center gap-1">
                  <Check className="w-4 h-4" /> Progress saved to profile
                </span>
              ) : null}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-800">
            {score < totalQuestions && (
              <button
                type="button"
                onClick={handleRetryMissed}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry Missed ({totalQuestions - score})</span>
              </button>
            )}

            <Link
              href={subjectHref}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>Back to {subjectTitle}</span>
            </Link>
          </div>

          <ContentReportTab
            domain={domain === "extras" ? "extras" : "highschool"}
            targetType="question"
            targetId={topicId}
            targetUrl={domain === "extras" ? `/discovery/${topicSlug}/quiz` : `/highschool/${examCode}/${subjectSlug}/${topicSlug}/quiz`}
            targetTitle={topicTitle}
            authenticated={Boolean(user)}
          />
        </div>
      </div>
    );
  }

  // Active Question UI
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 flex flex-col justify-between max-w-4xl mx-auto">
      {/* Top Bar Navigation & Progress */}
      <div className="space-y-4">
        <nav className="flex items-center gap-2 text-xs md:text-sm text-slate-400">
          <Link href={examHubHref} className="hover:text-electric-text transition-colors">
            {examName}
          </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            href={subjectHref}
            className="hover:text-electric-text transition-colors"
          >
            {subjectTitle}
          </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-200 font-medium truncate">{topicTitle}</span>
        </nav>

        {/* Progress Bar Header */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-electric-text">
              Question {currentIndex + 1} of {totalQuestions}
            </span>
            <span className="text-xs text-slate-400 bg-slate-800 px-2.5 py-1 rounded-md uppercase font-mono">
              {currentQuestion.difficulty}
            </span>
          </div>

          {/* Visual Progress Bar */}
          <div className="w-full sm:w-48 bg-slate-800 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-electric h-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {savedOffline > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-200">
          <CloudOff className="w-4 h-4 shrink-0" aria-hidden />
          <span>Offline — answers saved, will sync</span>
        </div>
      )}

      {/* Main Question Card */}
      <main className="my-6 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6 shadow-lg">
          <h2 className="text-xl md:text-2xl font-serif font-semibold text-slate-100 leading-relaxed">
            {currentQuestion.questionText}
            <QuestionFigure imageUrl={currentQuestion.imageUrl} alt={currentQuestion.questionText} />
          </h2>

          {/* Options Vertical Stack */}
          <div className="space-y-3">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedOption === option;

              let optionStyle =
                "bg-slate-950/80 border-slate-800 text-slate-200 hover:border-slate-700 hover:bg-slate-900";

              if (isSubmitted) {
                const isCorrectOpt = option.trim().toLowerCase() === (currentQuestion.correctAnswer || "").trim().toLowerCase();
                const isUserChoice = isSelected;

                if (isCorrectOpt) {
                  optionStyle = "bg-emerald-500/15 border-emerald-500 text-emerald-300 font-semibold";
                } else if (isUserChoice && !isCorrectOpt) {
                  optionStyle = "bg-rose-500/15 border-rose-500 text-rose-300 font-semibold";
                } else {
                  optionStyle = "bg-slate-950/30 border-slate-800 text-slate-500 opacity-50";
                }
              } else if (isSelected) {
                optionStyle = "bg-electric/15 border-electric text-electric-text font-semibold";
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectOption(option)}
                  disabled={isSubmitted}
                  className={`w-full min-h-[48px] py-3.5 px-5 rounded-xl border flex items-center justify-between text-left text-sm md:text-base transition-all duration-150 ${optionStyle}`}
                >
                  <span className="flex-1 pr-4">{option}</span>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? "border-electric bg-electric/20"
                        : "border-slate-700"
                    }`}
                  >
                    {isSelected && <div className="w-2 h-2 rounded-full bg-electric" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Explanation Box (Visible after submit) */}
          {isSubmitted && (
            <div aria-live="polite" className="space-y-4 pt-4 border-t border-slate-800 animate-fadeIn">
              <div
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  selectedOption?.trim().toLowerCase() === (currentQuestion.correctAnswer || "").trim().toLowerCase()
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-200"
                    : "bg-rose-500/20 border-rose-500/40 text-rose-200"
                }`}
              >
                {selectedOption?.trim().toLowerCase() === (currentQuestion.correctAnswer || "").trim().toLowerCase() ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-sm">
                    {selectedOption?.trim().toLowerCase() === (currentQuestion.correctAnswer || "").trim().toLowerCase()
                      ? "Correct"
                      : "Incorrect"}
                  </div>
                  {currentQuestion.explanation && (
                    <p className="mt-1 text-xs md:text-sm text-slate-300 leading-relaxed">
                      {currentQuestion.explanation}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <ContentReportTab
              domain={domain === "extras" ? "extras" : "highschool"}
              targetType="question"
              targetId={currentQuestion.id}
              targetUrl={domain === "extras" ? `/discovery/${topicSlug}/quiz` : `/highschool/${examCode}/${subjectSlug}/${topicSlug}/quiz`}
              targetTitle={topicTitle}
              authenticated={Boolean(user)}
            />
          </div>
        </div>
      </main>

      {answerError && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {answerError}
        </p>
      )}

      {/* Action Navigation Footer */}
      <footer className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        {!isSubmitted ? (
          <div className="w-full flex justify-end">
            <button
              type="button"
              onClick={handleSubmitQuestion}
              disabled={!selectedOption || submittingAnswer}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-40 disabled:hover:bg-primary-hover text-on-primary font-semibold text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Submit Answer
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link
              href={`/tutor?domain=${domain}&topicId=${encodeURIComponent(topicId)}`}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 text-slate-400 text-xs font-semibold border border-slate-700/50 flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask Tutor / Get Similar Question</span>
            </Link>

            <button
              type="button"
              onClick={handleNextQuestion}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary flex items-center justify-center gap-2"
            >
              <span>{currentIndex < totalQuestions - 1 ? "Next Question" : "View Results"}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
