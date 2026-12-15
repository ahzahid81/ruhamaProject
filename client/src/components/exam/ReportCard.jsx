import { Fragment } from "react";
import logo from "../../assets/logo.png";
import signatureController from "../../assets/signature-controller.png";
import signaturePrincipal from "../../assets/signature-principal.png";
import { QRCodeSVG } from "qrcode.react";
import { getRemark } from "../../lib/remarks";

const GRADING_SYSTEM = [
  { grade: "A+", range: "80% - 100%", point: "5.00" },
  { grade: "A", range: "70% - 79%", point: "4.00" },
  { grade: "A-", range: "60% - 69%", point: "3.50" },
  { grade: "B", range: "50% - 59%", point: "3.00" },
  { grade: "C", range: "40% - 49%", point: "2.00" },
  { grade: "D", range: "33% - 39%", point: "1.00" },
  { grade: "F", range: "0% - 32%", point: "0.00" },
];

const SUBJECT_THEMES = [
  { soft: "bg-indigo-50", text: "text-indigo-700", accent: "bg-indigo-500" },
  { soft: "bg-rose-50", text: "text-rose-700", accent: "bg-rose-500" },
  { soft: "bg-emerald-50", text: "text-emerald-700", accent: "bg-emerald-500" },
  { soft: "bg-amber-50", text: "text-amber-700", accent: "bg-amber-500" },
  { soft: "bg-sky-50", text: "text-sky-700", accent: "bg-sky-500" },
  { soft: "bg-fuchsia-50", text: "text-fuchsia-700", accent: "bg-fuchsia-500" },
  { soft: "bg-teal-50", text: "text-teal-700", accent: "bg-teal-500" },
  { soft: "bg-orange-50", text: "text-orange-700", accent: "bg-orange-500" },
  { soft: "bg-violet-50", text: "text-violet-700", accent: "bg-violet-500" },
  { soft: "bg-lime-50", text: "text-lime-700", accent: "bg-lime-500" },
  { soft: "bg-cyan-50", text: "text-cyan-700", accent: "bg-cyan-500" },
  { soft: "bg-pink-50", text: "text-pink-700", accent: "bg-pink-500" },
];

const SignatureBlock = ({ image, title }) => (
  <div className="text-center">
    <div className="h-12 flex items-end justify-center">
      <img src={image} alt={title} className="h-12 w-auto object-contain max-w-full" />
    </div>
    <div className="h-1 border-b-2 border-slate-300 mx-2 mt-1" />
    <p className="mt-0.5 text-[10px] font-semibold text-slate-600">{title}</p>
  </div>
);

const ReportCard = ({ data, id }) => {
  const { exam, student, result } = data;
  const isFail = result.status === "Fail";
  const isAbsent = result.status === "Absent";
  const entries = result.entries || [];
  const isHifz = !!result.isHifz;

  return (
    <div
      id={id}
      className="report-card bg-white shadow-xl mx-auto overflow-hidden w-full max-w-[210mm] flex flex-col print:shadow-none print:border-none"
    >
      {/* HEADER */}
      <div className="relative bg-gradient-to-r from-[#07153B] via-[#12308F] to-[#07153B] text-white px-6 py-3 print:py-2 flex justify-center items-center overflow-hidden">
        <div className="pointer-events-none select-none absolute -top-14 -left-14 w-44 h-44 bg-white/5 rounded-full" />
        <div className="pointer-events-none select-none absolute -bottom-16 -right-14 w-52 h-52 bg-white/5 rounded-full" />
        <div className="pointer-events-none select-none absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[3px] bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />
        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg ring-4 ring-yellow-400/40">
            <img src={logo} alt="School Logo" className="w-14 h-14 object-contain" />
          </div>
          <div>
            <h1 className="text-center text-3xl font-black uppercase tracking-wide">Ruhama United School</h1>
            <p className="text-center text-[12px] text-yellow-300 font-semibold tracking-wide">Change Yourself, Decorate The World</p>
            <p className="text-center text-[10px] text-white/70 font-medium">An English Version School with Tahfizul Quran</p>
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="flex-1 px-5 py-2 print:px-3 print:py-1 relative flex flex-col min-h-0 overflow-hidden">
        {/* Watermark Logo */}
        <img
          src={logo}
          alt=""
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] opacity-[0.04] pointer-events-none select-none"
        />

        {/* EXAM BADGE */}
        <div className="relative flex justify-center">
          <div className="bg-gradient-to-r from-yellow-400 to-amber-400 text-[#07153B] px-7 py-1 rounded-full font-black text-xs uppercase tracking-wider shadow-md">
            {exam.examName} — Result Sheet
          </div>
        </div>
        <p className="relative text-center text-[10px] text-slate-500 mt-1 mb-2">
          Academic Session: {exam.academicSession}
        </p>

        {/* PHOTO (LEFT) | INFO (MIDDLE) | GRADING SYSTEM (RIGHT) */}
        <div className="relative flex-shrink-0 grid grid-cols-12 gap-3 items-stretch">
          {/* Photo */}
          <div className="col-span-3 flex flex-col">
            <div className="flex-1 border border-slate-200 rounded-xl p-1.5 bg-white shadow-sm flex flex-col">
              {student.photo ? (
                <img
                  src={student.photo}
                  alt={student.name}
                  className="flex-1 w-full min-h-0 object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <div className="flex-1 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-4xl bg-slate-50">
                  👤
                </div>
              )}
            </div>
            {/* <div className="mt-1.5 bg-gradient-to-r from-[#07153B] to-[#12308F] text-white rounded-md py-1 text-center font-bold tracking-widest text-[11px]">
              {student.studentId}
            </div> */}
          </div>

          {/* Info (middle) */}
          <div className="col-span-5 flex flex-col">
            <div className="bg-gradient-to-r from-[#07153B] to-[#12308F] rounded-lg px-4 py-2.5">
              <h2 className="text-lg font-black text-white leading-tight">{student.name}</h2>
              <p className="text-[10px] text-indigo-200 mt-0.5">Student Profile</p>
            </div>

            <div className="mt-0.5 flex-1 divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {[
                { label: "Class", value: student.className },
                { label: "Section", value: student.section },
                { label: "Student ID", value: student.studentId },
                { label: "Session", value: exam.academicSession },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between px-3 py-1.5 bg-white odd:bg-slate-50/50">
                  <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wide">{row.label}</span>
                  <span className="text-xs font-bold text-[#07153B]">{row.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-0.5 flex items-center gap-2">
              {isHifz && (
                <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-700 text-[10px] font-black uppercase tracking-wider">
                  Hifz Student
                </span>
              )}
              {/* <span className={`px-3 py-1 rounded-full font-black text-[11px] ${isFail ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                {isFail ? "❌ Failed" : "✅ Passed"}
              </span> */}
            </div>
          </div>

          {/* Grading System (right) */}
          <div className="col-span-4 flex flex-col h-full">
            <div className="flex-1 border border-slate-200 rounded-lg overflow-hidden shadow-sm flex flex-col">
              <div className="bg-gradient-to-r from-[#07153B] to-[#12308F] text-white px-2 py-1 text-center">
                <h3 className="text-[10px] font-bold tracking-wide uppercase">Grading System</h3>
              </div>
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="bg-slate-100 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-2 py-0.5 text-center">Grade</th>
                    <th className="px-2 py-0.5 text-center">Percentage</th>
                    <th className="px-2 py-0.5 text-center">Point</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {GRADING_SYSTEM.map((row, i) => (
                    <tr key={row.grade} className={i % 2 ? "bg-slate-50/50" : "bg-white"}>
                      <td className="px-2 py-0.5 text-center font-black text-[#07153B]">{row.grade}</td>
                      <td className="px-2 py-0.5 text-center text-slate-600">{row.range}</td>
                      <td className="px-2 py-0.5 text-center font-semibold text-slate-600">{row.point}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* MARKS TABLE */}
        <div className="relative mt-0.5 flex-1 min-h-0 rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col print:mt-0">
          <div className="flex-shrink-0 bg-gradient-to-r from-[#07153B] to-[#12308F] text-white px-3 py-1.5 flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide">Marks Sheet</h2>
            <span className="text-[10px] text-indigo-200 font-medium">{entries.length} Subjects</span>
          </div>
          <div className="bg-white flex-1 min-h-0 overflow-auto">
            {exam.isCombined ? (
              <table className="w-full text-[10px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 uppercase tracking-wider">
                    <th className="px-2 py-2 text-left font-bold border border-slate-200" rowSpan={2}>Subjects</th>
                    {(result.examColumns || []).map((c) => (
                      <th key={c._id} className="px-2 py-1.5 text-center font-bold border border-slate-200" colSpan={2}>
                        {c.examName}<div className="normal-case font-medium text-[9px] text-slate-400">({c.weight}%)</div>
                      </th>
                    ))}
                    <th className="px-2 py-2 text-center font-bold border border-slate-200" rowSpan={2}>Total</th>
                    <th className="px-2 py-2 text-center font-bold border border-slate-200" rowSpan={2}>GPA</th>
                    <th className="px-2 py-2 text-center font-bold border border-slate-200" rowSpan={2}>Grade</th>
                  </tr>
                  <tr className="bg-slate-50 text-slate-500">
                    {(result.examColumns || []).map((c) => (
                      <Fragment key={c._id}>
                        <th className="px-1 py-1 text-center font-semibold border border-slate-200">Counted</th>
                        <th className="px-1 py-1 text-center font-semibold border border-slate-200">Actual</th>
                      </Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entries.filter((e) => e.subjectName !== "Attendance").map((e, i) => {
                    const theme = SUBJECT_THEMES[i % SUBJECT_THEMES.length];
                    return (
                      <Fragment key={i}>
                        <tr className={theme.soft}>
                          <td className={`px-2 py-1 font-bold border border-slate-200 ${theme.text}`} rowSpan={2}>{e.subjectName}</td>
                          {(result.examColumns || []).map((c) => {
                            const p = (e.parts || []).find((x) => String(x.examId) === String(c._id));
                            return (
                              <Fragment key={c._id}>
                                <td className="px-1 py-0.5 print:py-[2px] text-center border border-slate-200 font-semibold">{p ? (p.notApplicable ? "-" : Math.round(Number(p.countedMarks||0))) : "-"}</td>
                                <td className="px-1 py-0.5 print:py-[2px] text-center border border-slate-200 text-slate-500">{p ? (p.notApplicable ? "N/A" : p.obtainedMarks) : "-"}</td>
                              </Fragment>
                            );
                          })}
                          <td className="px-2 py-0.5 print:py-[2px] text-center border border-slate-200 font-bold" rowSpan={2}>{Math.round(Number(e.weightedMarks ?? 0))}</td>
                          <td className="px-2 py-0.5 print:py-[2px] text-center border border-slate-200 font-bold" rowSpan={2}>{Number(e.gradePoint || 0).toFixed(2)}</td>
                          <td className="px-2 py-0.5 print:py-[2px] text-center border border-slate-200 font-bold" rowSpan={2}>{e.grade || "-"}</td>
                        </tr>
                        <tr className="bg-white/70">
                          {(result.examColumns || []).map((c) => {
                            const p = (e.parts || []).find((x) => String(x.examId) === String(c._id));
                            return (
                              <td key={c._id} colSpan={2} className="px-1 py-[1px] text-center border border-slate-200 text-[8px] text-slate-400">
                                {p ? `Actual ${p.fullMarks}` : ""}
                              </td>
                            );
                          })}
                        </tr>
                      </Fragment>
                    );
                  })}
                  {result.attendance?.weight > 0 && (
                    <tr className="bg-amber-50">
                      <td className="px-2 py-0.5 print:py-[2px] font-bold border border-slate-200 text-amber-700">Attendance</td>
                      {(result.examColumns || []).map((c) => <td key={c._id} colSpan={2} className="px-1 py-1 text-center border border-slate-200 text-slate-400">-</td>)}
                      <td className="px-2 py-0.5 print:py-[2px] text-center border border-slate-200 font-bold">{Math.round((Number(result.attendance.percentage) * Number(result.attendance.weight)) / 100)}</td>
                      <td className="px-2 py-1 text-center border border-slate-200 text-[9px] text-slate-500" colSpan={2}>{result.attendance.presentDays}/{result.attendance.markedDays} days ({Math.round(Number(result.attendance.percentage))}%)</td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-[#07153B] text-white font-bold">
                    <td className="px-2 py-1.5 border border-slate-300">Total</td>
                    {(result.examColumns || []).map((c) => <td key={c._id} colSpan={2} className="px-1 py-1 text-center border border-slate-300">{c.weight}%</td>)}
                    <td className="px-2 py-1 text-center border border-slate-300">{Math.round(Number(result.totalObtained || 0))}</td>
                    <td className="px-2 py-1 text-center border border-slate-300">{isAbsent ? "-" : Number(result.gpa || 0).toFixed(2)}</td>
                    <td className="px-2 py-1 text-center border border-slate-300">{result.grade || "-"}</td>
                  </tr>
                </tfoot>
              </table>
            ) : (
            <table className="w-full text-xs flex-1 flex flex-col">
              <thead className="flex-shrink-0">
                <tr className="bg-slate-100 text-left text-[10px] text-slate-500 uppercase tracking-wider flex">
                  <th className="px-3 py-2 font-bold text-slate-600 flex-[2]">Subject</th>
                  <th className="px-2 py-2 text-center font-bold text-slate-600 flex-1">Full</th>
                  <th className="px-2 py-2 text-center font-bold text-slate-600 flex-1">Obtained</th>
                  <th className="px-2 py-2 text-center font-bold text-slate-600 flex-1">Grade</th>
                  <th className="px-2 py-2 text-center font-bold text-slate-600 flex-1">Point</th>
                  <th className="px-2 py-2 text-center font-bold text-slate-600 flex-1">Result</th>
                </tr>
              </thead>
              <tbody className="flex-1 flex flex-col divide-y divide-gray-100 overflow-hidden">
                {entries.map((e, i) => {
                  const theme = SUBJECT_THEMES[i % SUBJECT_THEMES.length];
                  return (
                    <tr key={i} className={`flex flex-1 items-center ${theme.soft}`}>
                      <td className="px-3 py-1 flex items-center gap-2 flex-[2] min-w-0">
                        <span className={`w-1.5 h-4 rounded-full flex-shrink-0 ${theme.accent}`} />
                        <span className={`font-bold truncate ${theme.text}`}>{e.subjectName}</span>
                      </td>
                      <td className="px-2 text-center text-slate-500 flex-1">{e.fullMarks}</td>
                      <td className={`px-2 text-center font-bold flex-1 ${e.status === "Fail" ? "text-red-600" : e.status === "Absent" ? "text-amber-600" : theme.text}`}>
                        {e.status === "Absent" ? "—" : e.obtainedMarks}
                      </td>
                      <td className="px-2 text-center flex-1">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${e.status === "Fail" ? "bg-red-50 text-red-700" : e.status === "Absent" ? "bg-amber-50 text-amber-700" : `${theme.soft} ${theme.text}`}`}>
                          {e.grade}
                        </span>
                      </td>
                      <td className={`px-2 text-center font-bold flex-1 ${e.status === "Absent" ? "text-slate-400" : theme.text}`}>
                        {e.status === "Absent" ? "—" : e.gradePoint.toFixed(1)}
                      </td>
                      <td className={`px-2 text-center font-bold flex-1 ${e.status === "Fail" ? "text-red-600" : e.status === "Absent" ? "text-amber-600" : theme.text}`}>
                        {e.status === "Absent" ? "Absent" : e.status}
                      </td>
                    </tr>
                  );
                })}
                <tr className="flex flex-shrink-0 bg-gradient-to-r from-[#07153B] to-[#12308F] font-bold text-white items-center">
                  <td className="px-3 py-1.5 flex-[2]">Total</td>
                  <td className="px-2 py-1.5 text-center flex-1">{result.totalFullMarks}</td>
                  <td className="px-2 py-1.5 text-center flex-1">{result.totalObtained}</td>
                  <td className="px-2 py-1.5 text-center flex-1">{result.grade || "—"}</td>
                  <td className="px-2 py-1.5 text-center flex-1">{isAbsent ? "—" : isFail ? "0.00" : result.gpa.toFixed(2)}</td>
                  <td className={`px-2 py-1.5 text-center font-black flex-1 ${isFail ? "text-red-300" : isAbsent ? "text-amber-300" : "text-emerald-300"}`}>{result.status}</td>
                </tr>
              </tbody>
            </table>
            )}
          </div>
        </div>

        {/* FINAL RESULT SUMMARY */}
        <div className="relative mt-0.5 flex-shrink-0 grid grid-cols-4 gap-2">
          {[
            { label: "GPA", value: isAbsent ? "—" : isFail ? "0.00" : result.gpa.toFixed(2), color: isFail ? "text-red-600" : isAbsent ? "text-amber-600" : "text-indigo-700" },
            { label: "Grade", value: result.grade || "—", color: isFail ? "text-red-600" : isAbsent ? "text-amber-600" : "text-emerald-600" },
            { label: "Remarks", value: isAbsent ? "Absent" : isFail ? "Fail" : getRemark(result.percentage), color: isAbsent ? "text-amber-600" : "text-indigo-700" },
            { label: "Percentage", value: isAbsent ? "—" : `${result.percentage}%`, color: "text-[#07153B]" },
          ].map((item) => (
            <div key={item.label} className="bg-gradient-to-b from-slate-50 to-white border border-slate-200 rounded-lg py-1.5 text-center shadow-sm">
              <p className="text-[9px] text-slate-400 uppercase font-medium tracking-wide">{item.label}</p>
              <p className={`text-base font-black ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </div>

        {/* QR + VERIFICATION + SEAL */}
        <div className="relative mt-1 flex-shrink-0 grid grid-cols-3 gap-3 items-center">
          <div className="border rounded-xl p-1 text-center bg-slate-50">
            <div className="flex justify-center">
              <QRCodeSVG
                value={JSON.stringify({
                  school: "Ruhama United School",
                  type: "Result Card",
                  exam: exam?.examName || "",
                  session: exam?.academicSession || "",
                  className: student.className || "",
                  section: student.section || "",
                  studentId: student.studentId || "",
                  name: student.name || "",
                  subjects: (entries || []).filter((e)=>e.subjectName!=="Attendance").map((e) => ({
                    name: e.subjectName,
                    total: Math.round(Number(e.weightedMarks ?? 0)),
                    gpa: Number(e.gradePoint || 0),
                    grade: e.grade || "",
                    parts: (e.parts || []).map((p) => ({ exam: p.examName, actual: p.notApplicable ? "N/A" : Math.round(Number(p.obtainedMarks||0)), counted: p.notApplicable ? "-" : Math.round(Number(p.countedMarks||0)) }))
                  })),
                  attendance: result.attendance?.weight > 0 ? { present: result.attendance.presentDays, total: result.attendance.markedDays, percentage: Math.round(Number(result.attendance.percentage||0)), weight: result.attendance.weight } : null,
                  total: Math.round(Number(result.totalObtained || 0)),
                  percentage: Math.round(Number(result.percentage || 0)),
                  gpa: isAbsent ? 0 : Number(result.gpa || 0),
                  grade: result.grade || "",
                  status: result.status || ""
                })}
                size={78}
                includeMargin
                level="M"
              />
            </div>
            <p className="mt-0.5 text-[8px] text-slate-500 font-medium">Scan for Verification</p>
          </div>

          <div className="flex flex-col justify-center items-center text-center">
            <p className={`text-3xl font-black ${isFail ? "text-red-500" : isAbsent ? "text-amber-500" : "text-emerald-500"}`}>
              {isFail ? "X" : isAbsent ? "!" : "OK"}
            </p>
            <p className={`text-base font-black tracking-wide ${isFail ? "text-red-600" : isAbsent ? "text-amber-600" : "text-emerald-600"}`}>
              {isFail ? "FAILED" : isAbsent ? "ABSENT" : "PASSED"}
            </p>
            <p className="text-[10px] text-slate-500">Final Result</p>
          </div>

          <div className="border-2 border-dashed rounded-full w-24 h-24 mx-auto flex flex-col items-center justify-center text-center">
            <p className="text-[9px] font-bold text-slate-400">Official Seal</p>
          </div>
        </div>

        {/* SIGNATURES */}
        <div className="relative mt-2 print:mt-1 grid grid-cols-2 gap-12">
          <SignatureBlock image={signatureController} title="Exam Controller" />
          <SignatureBlock image={signaturePrincipal} title="Principal" />
        </div>
      </div>
    </div>
  );
};

export default ReportCard;
