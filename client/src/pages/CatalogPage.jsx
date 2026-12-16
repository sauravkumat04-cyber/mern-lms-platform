import { useEffect, useState } from "react";
import { BookOpen, Clock, Users } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api";

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const difficulty = searchParams.get("difficulty") || "";
  const page = Number(searchParams.get("page") || 1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.get("/courses", {
          params: { search, category, difficulty, page, limit: 9 }
        });
        if (!active) return;
        setCourses(res.data.data.items);
        setPagination(res.data.data.pagination);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [search, category, difficulty, page]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set("page", "1");
    setSearchParams(next);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Centralized Course Catalog</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Structured courses, PDFs, notes, quizzes, and verified certificates in one workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Category (e.g. Web Development)"
            value={category}
            onChange={(e) => updateFilter("category", e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={difficulty}
            onChange={(e) => updateFilter("difficulty", e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-surface h-64 animate-pulse p-6" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold">No published courses matched</h2>
          <p className="mt-1 text-sm text-slate-500">Try clearing filters or check back soon.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const lessonCount = (course.modules || []).reduce(
              (acc, m) => acc + (m.lessons?.length || 0),
              0
            );
            const totalMinutes = (course.modules || []).reduce(
              (acc, m) =>
                acc +
                (m.lessons || []).reduce((s, l) => s + (l.durationMinutes || 0), 0),
              0
            );
            return (
              <Link
                key={course._id}
                to={`/courses/${course._id}`}
                className="card-surface group flex flex-col justify-between overflow-hidden transition hover:border-brand-500"
              >
                <div>
                  {course.thumbnailUrl ? (
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      className="h-40 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-36 items-center justify-center bg-gradient-to-br from-brand-500 to-indigo-700 text-white">
                      <BookOpen className="h-10 w-10 opacity-85" />
                    </div>
                  )}

                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100">
                        {course.category}
                      </span>
                      <span className="capitalize text-slate-500">{course.difficulty}</span>
                    </div>

                    <h2 className="mt-3 text-lg font-bold group-hover:text-brand-600">
                      {course.title}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                      {course.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {course.enrollmentCount || 0} enrolled
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {lessonCount} lessons · {totalMinutes}m
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => updateFilter("page", String(page - 1))}
            className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => updateFilter("page", String(page + 1))}
            className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
