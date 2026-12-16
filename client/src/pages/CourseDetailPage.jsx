import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BookOpen, CheckCircle2, PlayCircle } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export function CourseDetailPage() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.get(`/courses/${courseId}`);
        if (active) setCourse(res.data.data.course);
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load course");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [courseId]);

  async function handleEnrollAndStart() {
    if (!user) {
      navigate("/login");
      return;
    }
    setEnrolling(true);
    try {
      await api.post(`/enrollments/courses/${courseId}`);
      toast.success("Enrolled! Opening course player...");
      navigate(`/learn/${courseId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not enroll");
    } finally {
      setEnrolling(false);
    }
  }

  if (loading) return <div className="card-surface h-64 animate-pulse" />;
  if (!course) return <div className="card-surface p-8">Course not found.</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="card-surface p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-brand-50 px-3 py-1 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100">
            {course.category}
          </span>
          <span className="capitalize text-slate-500">{course.difficulty}</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500">
            Instructor: {course.instructorId?.name || "Faculty"}
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-bold">{course.title}</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-300">{course.description}</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleEnrollAndStart}
            disabled={enrolling}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <PlayCircle className="h-4 w-4" />
            {enrolling ? "Opening..." : "Enroll & Launch Course Player"}
          </button>
        </div>
      </div>

      <div className="card-surface p-6">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-brand-600" />
          Course Curriculum
        </h2>
        <div className="space-y-4">
          {(course.modules || []).map((mod, idx) => (
            <div
              key={mod._id}
              className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
            >
              <h3 className="font-semibold">
                Module {idx + 1}: {mod.title}
              </h3>
              {mod.description && (
                <p className="mt-1 text-xs text-slate-500">{mod.description}</p>
              )}
              <ul className="mt-3 space-y-2">
                {(mod.lessons || []).map((lesson) => (
                  <li
                    key={lesson._id}
                    className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300"
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-slate-400" />
                      {lesson.title}
                    </span>
                    <span className="text-xs uppercase text-slate-400">
                      {lesson.type} · {lesson.durationMinutes}m
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
