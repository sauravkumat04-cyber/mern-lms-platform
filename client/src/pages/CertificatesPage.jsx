import { useEffect, useState } from "react";
import { Award, CheckCircle2, Download } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api } from "../services/api";

export function CertificatesPage() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.get("/certificates/my");
        if (active) setCerts(res.data.data.certificates);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div className="card-surface h-48 animate-pulse" />;

  const baseUrl = import.meta.env.VITE_API_URL || "/api/v1";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Verified Certificates</h1>
      {certs.length === 0 ? (
        <div className="card-surface p-8 text-center text-slate-500">
          Complete 100% of lessons and pass all module quizzes (≥70%) in a course to earn your PDF certificate.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {certs.map((c) => (
            <div key={c._id} className="card-surface p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600">
                  <Award className="h-4 w-4" />
                  {c.certificateId}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(c.issuedAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="text-lg font-bold">{c.courseTitle}</h2>
              <p className="text-xs text-slate-500">Instructor: {c.instructorName}</p>
              <div className="flex gap-3 pt-2">
                <a
                  href={`${baseUrl}/certificates/${c.certificateId}/download`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </a>
                <Link
                  to={`/verify/${c.certificateId}`}
                  className="rounded-lg border px-3.5 py-2 text-xs font-semibold"
                >
                  Public Verify Link
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VerifyCertificatePage() {
  const { certificateId } = useParams();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const res = await api.get(`/certificates/verify/${certificateId}`);
        if (active) setRecord(res.data.data.certificate);
      } catch (err) {
        if (active) setError(err.response?.data?.message || "Certificate not found");
      } finally {
        if (active) setLoading(false);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [certificateId]);

  if (loading) return <div className="card-surface mx-auto max-w-lg h-48 animate-pulse" />;

  if (error || !record) {
    return (
      <div className="card-surface mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-rose-600">Verification Failed</h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="card-surface mx-auto max-w-lg p-8 space-y-4">
      <div className="flex items-center gap-2 text-emerald-600 font-bold">
        <CheckCircle2 className="h-6 w-6" />
        Verified Completion Certificate
      </div>
      <h1 className="text-2xl font-bold">{record.courseTitle}</h1>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-500">Student</dt>
          <dd className="font-semibold">{record.studentName}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-500">Instructor</dt>
          <dd className="font-semibold">{record.instructorName}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-500">Certificate ID</dt>
          <dd className="font-mono text-xs">{record.certificateId}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-500">Issued Date</dt>
          <dd>{new Date(record.issuedAt).toLocaleDateString()}</dd>
        </div>
      </dl>
    </div>
  );
}
