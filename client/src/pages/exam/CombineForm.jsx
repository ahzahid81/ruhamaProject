import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { invalidate, useExams, useSettings } from "../../services/resources";
import { PageLoader } from "../../components/Loader";
import api from "../../services/api";

const slugCode = (name) =>
  (name || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20) || "COMBINED";

const emptyForm = {
  examName: "",
  examCode: "",
  academicSession: String(new Date().getFullYear()),
  combineAttendanceWeight: "",
  isActive: true,
  remarks: "",
  isCombined: true,
};

export default function CombineForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const editing = Boolean(id);

  const [form, setForm] = useState(emptyForm);
  const [weights, setWeights] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [attendanceByExam, setAttendanceByExam] = useState({});
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  const settingsQuery = useSettings();
  const examsQuery = useExams();
  const systemSettings = settingsQuery.data;
  const exams = useMemo(() => examsQuery.data || [], [examsQuery.data]);

  const sourceExam = editing
    ? location.state?.exam || exams.find((e) => e._id === id) || null
    : null;

  const [hydrated, setHydrated] = useState(false);
  const settingsReady = !settingsQuery.loading;
  const examReady = !editing || Boolean(sourceExam) || !examsQuery.loading;
  if (!hydrated && settingsReady && examReady) {
    setHydrated(true);
    if (editing && sourceExam) {
      const map = {};
      (sourceExam.combineExamWeights || []).forEach((w) => {
        const examId = w.exam?._id || w.exam;
        if (examId) map[String(examId)] = w.weight === 0 ? "" : String(w.weight);
      });
      setWeights(map);
      setExamOrder((sourceExam.combineExamWeights || []).map((w) => String(w.exam?._id || w.exam)).filter(Boolean));
      setForm({
        examName: sourceExam.examName,
        examCode: sourceExam.examCode || slugCode(sourceExam.examName),
        academicSession: sourceExam.academicSession || String(new Date().getFullYear()),
        combineAttendanceWeight:
          sourceExam.combineAttendanceWeight === 0 || sourceExam.combineAttendanceWeight === undefined
            ? ""
            : String(sourceExam.combineAttendanceWeight),
        isActive: sourceExam.isActive !== false,
        remarks: sourceExam.remarks || "",
        isCombined: true,
      });
    } else if (!editing) {
      setForm({
        ...emptyForm,
        academicSession: systemSettings?.currentSession || String(new Date().getFullYear()),
      });
    }
  }

  const [examOrder, setExamOrder] = useState([]);
  const sessionExams = useMemo(() => {
    const list = exams.filter((e) => !e.isCombined && String(e.academicSession) === String(form.academicSession));
    const pos = new Map(examOrder.map((id, i) => [String(id), i]));
    return [...list].sort((a,b) => (pos.has(String(a._id)) ? pos.get(String(a._id)) : 9999) - (pos.has(String(b._id)) ? pos.get(String(b._id)) : 9999) || String(a.examName||'').localeCompare(String(b.examName||'')));
  }, [exams, form.academicSession, examOrder]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!sessionExams.length) {
        setAttendanceByExam({});
        return;
      }
      setLoadingAttendance(true);
      try {
        const pairs = await Promise.all(
          sessionExams.map(async (exam) => {
            try {
              const res = await api.get(`/exam-attendance/exam/${exam._id}`);
              const total = Number(res.data?.total || 0);
              const present = Number(res.data?.present || 0);
              return [exam._id, { total, present, percentage: total ? Math.round((present / total) * 1000) / 10 : 0 }];
            } catch {
              return [exam._id, { total: 0, present: 0, percentage: 0 }];
            }
          })
        );
        if (!cancelled) setAttendanceByExam(Object.fromEntries(pairs));
      } finally {
        if (!cancelled) setLoadingAttendance(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [sessionExams]);

  const loading = !hydrated;
  const loadError =
    settingsQuery.error ||
    (editing && !sourceExam && !examsQuery.loading && !examsQuery.error
      ? "Combined exam not found."
      : null);

  const showToast = (text, type = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleChange = (e) => {
    const name = e.target.name;
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    if (name === "examName" && !editing) {
      setForm({ ...form, examName: value, examCode: slugCode(value) });
    } else if (name === "academicSession") {
      setForm({ ...form, academicSession: value });
      setWeights({});
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const setExamWeight = (examId, value) => {
    setWeights((prev) => ({ ...prev, [examId]: value }));
  };

  const moveExam = (idx, dir) => {
    const arr = sessionExams.map((e) => String(e._id));
    const j = idx + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    setExamOrder(arr);
  };

  const parseWeight = (v) => {
    if (v === "" || v === null || v === undefined) return 0;
    const n = Number(v);
    if (Number.isNaN(n)) return 0;
    return Math.max(0, Math.min(100, n));
  };

  const attendanceWeight = parseWeight(form.combineAttendanceWeight);
  const examWeightTotal = sessionExams.reduce((sum, ex) => sum + parseWeight(weights[ex._id]), 0);
  const totalAssigned = Math.round((examWeightTotal + attendanceWeight) * 100) / 100;
  const hasAnyWeight = totalAssigned > 0 || Object.values(weights).some((v) => v !== "" && v !== null && v !== undefined) || form.combineAttendanceWeight !== "";
  const totalValid = !hasAnyWeight || Math.abs(totalAssigned - 100) < 0.01;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.examName.trim() || !form.examCode.trim()) {
      return showToast("Name and code are required.", "error");
    }
    if (!totalValid) {
      return showToast(`Total assigned percentage must be 100%. Current total: ${totalAssigned}%`, "error");
    }
    const combineExamWeights = sessionExams
      .filter((ex) => parseWeight(weights[ex._id]) > 0)
      .map((ex) => ({ exam: ex._id, weight: parseWeight(weights[ex._id]) }));

    const payload = {
      ...form,
      isCombined: true,
      combineAttendanceWeight: attendanceWeight,
      combineExamWeights,
    };
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/exams/${id}`, payload);
        showToast("Combined result updated");
      } else {
        await api.post("/exams", payload);
        showToast("Combined result created");
      }
      await invalidate.exams();
      setTimeout(() => navigate("/exam/management"), 400);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading combined result form..." />;

  if (loadError) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
          {loadError}
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition";

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800">
          {editing ? "Edit Combined Result" : "New Combined Result"}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Select exams, assign optional percentage weights, and generate a combined result. Total must be 100% when weights are used.
        </p>
      </div>

      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-lg font-semibold text-sm transition-all ${
            toast.type === "error"
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-4xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Name</label>
              <input
                type="text"
                name="examName"
                value={form.examName}
                onChange={handleChange}
                required
                placeholder="e.g. Combined Annual Result"
                className={inputClass}
              />
              {!editing && form.examCode && (
                <p className="text-[11px] text-indigo-600 mt-1">
                  Code will be <span className="font-semibold">{form.examCode}</span>
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Academic Session</label>
              <select
                name="academicSession"
                value={form.academicSession}
                onChange={handleChange}
                required
                className={inputClass}
              >
                {(systemSettings?.academicSessions || [String(new Date().getFullYear())]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Existing Exams ({form.academicSession})</h2>
                <p className="text-[11px] text-gray-400">Show actual exam marks and counted (weighted) marks in report card. Inputs are optional.</p>
              </div>
              <div className={`px-3 py-1.5 rounded-lg text-xs font-bold ${totalValid ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                Total: {totalAssigned}%
              </div>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="grid grid-cols-[52px_1fr_180px_140px] gap-3 px-4 py-2.5 bg-gray-50 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <div>Order</div>
                <div>Exam</div>
                <div>Attendance</div>
                <div>Weight (%)</div>
              </div>
              {sessionExams.length === 0 ? (
                <div className="px-4 py-6 text-sm text-gray-400 text-center">No existing exams found for this session.</div>
              ) : (
                sessionExams.map((exam, idx) => {
                  const att = attendanceByExam[exam._id];
                  return (
                    <div key={exam._id} className="grid grid-cols-[52px_1fr_180px_140px] gap-3 px-4 py-3 border-t border-gray-100 items-center">
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveExam(idx, -1)} disabled={idx===0} title="Move up"
                          className="w-7 h-6 rounded-md bg-white border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-30 text-[10px] font-bold">▲</button>
                        <button type="button" onClick={() => moveExam(idx, 1)} disabled={idx===sessionExams.length-1} title="Move down"
                          className="w-7 h-6 rounded-md bg-white border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-30 text-[10px] font-bold">▼</button>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{exam.examName}</p>
                        <p className="text-[11px] text-gray-400">{exam.examCode}</p>
                      </div>
                      <div className="text-sm text-gray-600">
                        {loadingAttendance ? "..." : att ? `${att.present}/${att.total} present (${att.percentage}%)` : "No attendance"}
                      </div>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={weights[exam._id] ?? ""}
                        onChange={(e) => setExamWeight(exam._id, e.target.value)}
                        placeholder="Optional"
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400"
                      />
                    </div>
                  );
                })
              )}
              <div className="grid grid-cols-[52px_1fr_180px_140px] gap-3 px-4 py-3 border-t border-gray-200 bg-indigo-50/40 items-center">
                <div className="text-[11px] text-gray-400">—</div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">Attendance</p>
                  <p className="text-[11px] text-gray-400">Combined attendance across selected exams</p>
                </div>
                <div className="text-sm text-gray-600">Used in final %</div>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  name="combineAttendanceWeight"
                  value={form.combineAttendanceWeight}
                  onChange={handleChange}
                  placeholder="Optional"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400"
                />
              </div>
            </div>
            {!totalValid && (
              <p className="text-xs text-red-600 mt-2">Total assigned percentage must be exactly 100% when you use weights.</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Remarks</label>
            <textarea name="remarks" value={form.remarks} onChange={handleChange} rows="2" className={inputClass} />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleChange}
              className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm text-gray-600">Active</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {saving ? "Saving..." : editing ? "Update Combined Result" : "Create Combined Result"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/exam/management")}
              className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-200 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
