import { useState, useMemo } from "react";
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
  combineAttendanceWeight: 10,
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
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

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
      setForm({
        examName: sourceExam.examName,
        examCode: sourceExam.examCode || slugCode(sourceExam.examName),
        academicSession: sourceExam.academicSession || String(new Date().getFullYear()),
        combineAttendanceWeight:
          sourceExam.combineAttendanceWeight !== undefined
            ? sourceExam.combineAttendanceWeight
            : 10,
        isActive: sourceExam.isActive !== false,
        remarks: sourceExam.remarks || "",
        isCombined: true,
      });
    } else if (!editing) {
      setForm({
        ...emptyForm,
        academicSession:
          systemSettings?.currentSession || String(new Date().getFullYear()),
      });
    }
  }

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
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.examName.trim() || !form.examCode.trim()) {
      return showToast("Name and code are required.", "error");
    }
    const payload = {
      ...form,
      isCombined: true,
      combineAttendanceWeight: Math.max(
        0,
        Math.min(100, Number(form.combineAttendanceWeight) || 0)
      ),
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
          No marks entry — computed from every existing exam in the session.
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

      <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Name *
              </label>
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
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Academic Session *
              </label>
              <select
                name="academicSession"
                value={form.academicSession}
                onChange={handleChange}
                required
                className={inputClass}
              >
                {(systemSettings?.academicSessions || [String(new Date().getFullYear())]).map(
                  (s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Attendance Weight (%)
            </label>
            <input
              type="number"
              name="combineAttendanceWeight"
              value={form.combineAttendanceWeight}
              onChange={handleChange}
              min="0"
              max="100"
              className={inputClass}
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Final % = exam % × {100 - (Number(form.combineAttendanceWeight) || 0)}% +
              attendance % × {Number(form.combineAttendanceWeight) || 0}%. Set 0 to use
              exam marks only.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Remarks
            </label>
            <textarea
              name="remarks"
              value={form.remarks}
              onChange={handleChange}
              rows="2"
              className={inputClass}
            />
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
