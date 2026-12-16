import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Award,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  HelpCircle,
  MessageSquare,
  Send
} from "lucide-react";
import { useParams } from "react-router-dom";
import { api } from "../services/api";

export function CoursePlayerPage() {
  const { courseId } = useParams();
  const [playerData, setPlayerData] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPlayer = useCallback(async () => {
    try {
      const res = await api.get(`/enrollments/courses/${courseId}/player`);
      const data = res.data.data;
      setPlayerData(data);

      if (!activeLesson) {
        const allLessons = (data.course.modules || []).flatMap((m) => m.lessons || []);
        const resumed =
          allLessons.find(
            (l) => String(l._id) === String(data.enrollment?.lastAccessedLessonId)
          ) || allLessons[0];
        if (resumed) setActiveLesson(resumed);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Cannot load course player");
    } finally {
      setLoading(false);
    }
  }, [courseId, activeLesson]);

  useEffect(() => {
    loadPlayer();
  }, [loadPlayer]);

  useEffect(() => {
    if (!activeLesson) return;
    let active = true;
    async function loadComments() {
      try {
        const res = await api.get(
          `/comments/courses/${courseId}/lessons/${activeLesson._id}`
        );
        if (active) setComments(res.data.data.comments);
      } catch {
        // Ignore if not enrolled
      }
    }
    loadComments();
    return () => {
      active = false;
    };
  }, [courseId, activeLesson]);

  async function handleToggleLesson(lessonId) {
    try {
      const res = await api.post(
        `/enrollments/courses/${courseId}/lessons/${lessonId}/toggle`
      );
      setPlayerData((prev) => ({
        ...prev,
        enrollment: res.data.data.enrollment
      }));
      loadPlayer();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update progress");
    }
  }

  async function handlePostComment(e) {
    e.preventDefault();
    if (!commentText.trim() || !activeLesson) return;
    try {
      const res = await api.post(
        `/comments/courses/${courseId}/lessons/${activeLesson._id}`,
        { body: commentText }
      );
      setComments((prev) => [res.data.data.comment, ...prev]);
      setCommentText("");
      toast.success("Question posted to lesson Q&A");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post question");
    }
  }

  async function handleOpenQuiz(moduleId) {
    try {
      const res = await api.get(`/quizzes/courses/${courseId}/modules/${moduleId}`);
      setActiveQuiz(res.data.data.quiz);
      setQuizAnswers({});
      setQuizResult(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load quiz");
    }
  }

  async function handleSubmitQuiz(e) {
    e.preventDefault();
    if (!activeQuiz) return;
    const answers = activeQuiz.questions.map((q) => ({
      questionId: q._id,
      selectedIndex: quizAnswers[q._id] ?? 0
    }));
    try {
      const res = await api.post(
        `/quizzes/courses/${courseId}/modules/${activeQuiz.moduleId}/attempts`,
        { answers }
      );
      setQuizResult(res.data.data);
      toast.success(
        res.data.data.attempt.passed
          ? `Quiz passed with ${res.data.data.attempt.scorePercent}%!`
          : `Scored ${res.data.data.attempt.scorePercent}%. Try again to reach ${activeQuiz.passingScore}%.`
      );
      loadPlayer();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit quiz");
    }
  }

  async function handleClaimCertificate() {
    try {
      const res = await api.post(`/certificates/courses/${courseId}`);
      const certId = res.data.data.certificate.certificateId;
      toast.success(`Certificate issued: ${certId}`);
      const baseUrl = import.meta.env.VITE_API_URL || "/api/v1";
      window.open(`${baseUrl}/certificates/${certId}/download`, "_blank", "noopener");
      loadPlayer();
    } catch (err) {
      toast.error(err.response?.data?.message || "Not eligible yet");
    }
  }

  if (loading) return <div className="card-surface h-96 animate-pulse" />;
  if (!playerData) return <div className="card-surface p-8">Player unavailable.</div>;

  const { course, enrollment, certificate, certificateEligible } = playerData;
  const completedSet = new Set(
    (enrollment?.completedLessonIds || []).map((id) => String(id))
  );

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Left 2/3: Lesson Content + Quiz + Q&A */}
      <div className="space-y-6 lg:col-span-2">
        <div className="card-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-brand-600">{course.title}</p>
              <h1 className="text-xl font-bold">
                {activeLesson ? activeLesson.title : "Select a lesson"}
              </h1>
            </div>
            {activeLesson && enrollment && (
              <button
                type="button"
                onClick={() => handleToggleLesson(activeLesson._id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                  completedSet.has(String(activeLesson._id))
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {completedSet.has(String(activeLesson._id))
                  ? "Completed"
                  : "Mark Complete"}
              </button>
            )}
          </div>

          {activeLesson && (
            <div className="mt-5 space-y-4">
              {activeLesson.contentUrl && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <FileText className="h-4 w-4 text-brand-600" />
                      Resource ({activeLesson.type.toUpperCase()})
                    </span>
                    <a
                      href={activeLesson.contentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                    >
                      Open Material
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {activeLesson.markdownNotes && (
                <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap rounded-lg border border-slate-200 p-4 text-sm dark:border-slate-800">
                  {activeLesson.markdownNotes}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Module Quiz Section */}
        {activeQuiz && (
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-brand-600" />
                {activeQuiz.title} (Pass: {activeQuiz.passingScore}%)
              </h2>
              <button
                type="button"
                onClick={() => setActiveQuiz(null)}
                className="text-xs text-slate-500 hover:underline"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmitQuiz} className="space-y-4">
              {activeQuiz.questions.map((q, qIdx) => (
                <div key={q._id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <p className="font-medium text-sm">
                    {qIdx + 1}. {q.prompt}
                  </p>
                  <div className="mt-2 space-y-2">
                    {q.options.map((opt, optIdx) => (
                      <label key={optIdx} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="radio"
                          name={`q-${q._id}`}
                          checked={(quizAnswers[q._id] ?? 0) === optIdx}
                          onChange={() =>
                            setQuizAnswers((prev) => ({ ...prev, [q._id]: optIdx }))
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Submit Quiz
              </button>
            </form>

            {quizResult && (
              <div className="mt-4 rounded-lg bg-slate-100 p-4 text-sm dark:bg-slate-800">
                Score: <strong>{quizResult.attempt.scorePercent}%</strong> (
                {quizResult.correctCount}/{quizResult.totalQuestions} correct) —{" "}
                <strong>{quizResult.attempt.passed ? "PASSED" : "TRY AGAIN"}</strong>
              </div>
            )}
          </div>
        )}

        {/* Lesson Q&A Tab */}
        {activeLesson && (
          <div className="card-surface p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
              <MessageSquare className="h-5 w-5 text-brand-600" />
              Lesson Q&A Discussion
            </h2>

            <form onSubmit={handlePostComment} className="flex gap-2 mb-5">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Ask a doubt about this lesson..."
                className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Send className="h-4 w-4" />
                Post
              </button>
            </form>

            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="text-sm text-slate-500">No questions yet for this lesson.</p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c._id}
                    className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {c.authorId?.name || "User"} ({c.authorId?.role})
                      </span>
                      {c.isResolved && (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-700">
                          Resolved
                        </span>
                      )}
                    </div>
                    <p className="mt-1">{c.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right 1/3: Curriculum Sidebar + Progress + Certificate */}
      <div className="space-y-4">
        <div className="card-surface p-5">
          <div className="flex justify-between text-sm font-semibold mb-2">
            <span>Course Progress</span>
            <span>{enrollment?.progressPercent ?? 0}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-2.5 rounded-full bg-brand-600 transition-all"
              style={{ width: `${enrollment?.progressPercent ?? 0}%` }}
            />
          </div>

          <button
            type="button"
            onClick={handleClaimCertificate}
            disabled={!certificateEligible && !certificate}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Award className="h-4 w-4" />
            {certificate
              ? `Download Certificate (${certificate.certificateId})`
              : "Claim Completion Certificate"}
          </button>
          <p className="mt-2 text-[11px] text-slate-500">
            Requires 100% lessons completed and passing all module quizzes (≥70%).
          </p>
        </div>

        <div className="card-surface p-4 space-y-4">
          <h3 className="font-bold text-sm">Modules & Lessons</h3>
          {(course.modules || []).map((mod, idx) => (
            <div key={mod._id} className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Module {idx + 1}: {mod.title}
              </p>

              {(mod.lessons || []).map((lesson) => {
                const isDone = completedSet.has(String(lesson._id));
                const isSelected = String(activeLesson?._id) === String(lesson._id);
                return (
                  <button
                    key={lesson._id}
                    type="button"
                    onClick={() => setActiveLesson(lesson)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs ${
                      isSelected
                        ? "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-600/20 dark:text-brand-100"
                        : "hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate">{lesson.title}</span>
                    </span>
                  </button>
                );
              })}

              {mod.quizMeta && (
                <button
                  type="button"
                  onClick={() => handleOpenQuiz(mod._id)}
                  className="flex w-full items-center justify-between rounded-lg border border-dashed border-brand-300 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-brand-50 dark:border-brand-700 dark:text-brand-100"
                >
                  <span>Quiz: {mod.quizMeta.title}</span>
                  <span>{mod.quizMeta.passed ? "Passed" : "Take"}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
