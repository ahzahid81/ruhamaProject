const ExamResult = require("../models/ExamResult");
const ExamSubject = require("../models/ExamSubject");
const ExamSetting = require("../models/ExamSetting");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const { sortStudents } = require("../utils/sort");

const XLSX = require("xlsx");

const { getGrade, getDivision } = require("../utils/grading");

const calcPercentage = (totalObtained, totalFullMarks) =>
  totalFullMarks ? Math.round((totalObtained / totalFullMarks) * 1000) / 10 : 0;

// ==========================================
// HELPER: apply the Absent status on read so
// already-saved results are corrected without
// re-saving marks.
// ==========================================

const normalizeAbsent = (result) => {
  const entries = result.entries || [];
  const totalFullMarks = Number(result.totalFullMarks) || 0;
  const totalObtained = Number(result.totalObtained) || 0;
  if (totalFullMarks > 0 && totalObtained === 0 && entries.length > 0) {
    result.status = "Absent";
    result.grade = "Abs";
    result.gpa = 0;
    result.percentage = 0;
    result.entries = entries.map((e) => {
      if (Number(e.obtainedMarks) === 0) {
        if (e.status === "Fail") e.status = "Absent";
        if (e.grade === "F") e.grade = "Abs";
        e.gradePoint = 0;
      }
      return e;
    });
  }
  return result;
};

// ==========================================
// HELPER: compute result summary for entries
// ==========================================

const computeResult = (entries) => {
  let totalFullMarks = 0;
  let totalObtained = 0;
  let gradeSum = 0;
  let hasFail = false;

  entries.forEach((e) => {
    totalFullMarks += Number(e.fullMarks) || 0;
    totalObtained += Number(e.obtainedMarks) || 0;
    gradeSum += Number(e.gradePoint) || 0;
    if (e.status === "Fail") hasFail = true;
  });

  const count = entries.length || 1;
  let gpa = Math.round((gradeSum / count) * 100) / 100;
  if (hasFail) gpa = 0;
  const division = getDivision(gpa);

  // A student with zero total marks is marked Absent,
  // not Fail.
  const isAbsent = totalFullMarks > 0 && totalObtained === 0;

  if (isAbsent) {
    return {
      totalFullMarks,
      totalObtained,
      percentage: 0,
      gpa: 0,
      grade: "Abs",
      division: division.division,
      status: "Absent",
    };
  }

  return {
    totalFullMarks,
    totalObtained,
    percentage: calcPercentage(totalObtained, totalFullMarks),
    gpa,
    grade: division.grade,
    division: division.division,
    status: hasFail ? "Fail" : "Pass",
  };
};

// ==========================================
// HELPER: apply the Hifz rule on read. For a
// hifz student, zero-mark subjects are not
// applicable, so results saved before the
// skip rule was added are corrected without
// re-saving marks.
// ==========================================

const normalizeHifz = (result) => {
  if (!result || !result.isHifz) return result;

  const entries = result.entries || [];
  const kept = entries.filter((e) => Number(e.obtainedMarks) !== 0);

  // Nothing to drop, or every subject is zero
  // (nothing was taken — leave Absent handling alone).
  if (kept.length === 0 || kept.length === entries.length) return result;

  const summary = computeResult(kept);
  result.entries = kept;
  result.totalFullMarks = summary.totalFullMarks;
  result.totalObtained = summary.totalObtained;
  result.percentage = summary.percentage;
  result.gpa = summary.gpa;
  result.grade = summary.grade;
  result.division = summary.division;
  result.status = summary.status;

  return result;
};

// ==========================================
// COMBINED EXAM HELPERS
//
// A combined exam is a virtual exam (ExamSetting.isCombined). It has no
// marks of its own — its result is derived from every other exam in the
// same academic session. Each source exam contributes its percentage, then
// attendance is blended in using the user-selected weight.
// ==========================================

const round1 = (value) => Math.round((Number(value) || 0) * 10) / 10;

const combinedExamPayload = (exam) => ({
  _id: exam._id,
  examName: exam.examName,
  examCode: exam.examCode,
  academicSession: exam.academicSession,
  isCombined: true,
  combineAttendanceWeight: exam.combineAttendanceWeight,
  combineExamWeights: (exam.combineExamWeights || []).map((w) => ({
    exam: w.exam?._id || w.exam,
    weight: Number(w.weight) || 0,
  })),
});

const ATTENDANCE_SUBJECT = {
  _id: "attendance",
  subjectName: "Attendance",
  fullMarks: 100,
  passMarks: 33,
  order: 9999,
};

const buildCombinedData = async (exam, className, options = {}) => {
  const allSessionExams = await ExamSetting.find({
    academicSession: exam.academicSession,
    isCombined: { $ne: true },
  }).sort({ createdAt: 1, _id: 1 });

  const configured = (exam.combineExamWeights || [])
    .map((w) => ({ id: String(w.exam?._id || w.exam), weight: Number(w.weight) || 0 }))
    .filter((w) => w.id && w.weight > 0);
  const weightByExam = new Map(configured.map((w) => [w.id, w.weight]));

  const byId = new Map(allSessionExams.map((e) => [String(e._id), e]));
  const sourceExams = configured.filter((w) => byId.has(w.id)).map((w) => byId.get(w.id)); // only exams with % 
  const sourceExamIds = sourceExams.map((e) => e._id);

  const [rawResults, allSubjects, classAttendance] = await Promise.all([
    sourceExamIds.length
      ? ExamResult.find({ exam: { $in: sourceExamIds }, className }).populate("student", "photo studentId name className section")
      : [],
    sourceExamIds.length
      ? ExamSubject.find({ exam: { $in: sourceExamIds }, className }).sort({ order: 1, subjectName: 1 })
      : [],
    Attendance.find({ className, academicSession: exam.academicSession }),
  ]);

  const results = rawResults.map((r) => normalizeHifz(normalizeAbsent(r.toObject())));

  const subjectGroups = new Map();
  allSubjects.forEach((sub) => {
    const key = String(sub.subjectName || "").trim().toLowerCase();
    if (!key) return;
    if (!subjectGroups.has(key)) subjectGroups.set(key, { key, subjectName: sub.subjectName, examSubjectIds: [], fullMarks: 0, order: 9999 });
    const g = subjectGroups.get(key);
    g.examSubjectIds.push({ examId: String(sub.exam), subjectId: String(sub._id), fullMarks: Number(sub.fullMarks) || 0, passMarks: Number(sub.passMarks) || 0 });
    g.fullMarks += Number(sub.fullMarks) || 0;
    g.order = Math.min(g.order, Number(sub.order) || 0);
  });
  const subjectListDefs = [...subjectGroups.values()].sort((a, b) => (a.order - b.order) || a.subjectName.localeCompare(b.subjectName));

  const resultsByStudent = new Map();
  results.forEach((r) => {
    const sid = String(r.student?._id || r.student);
    if (!resultsByStudent.has(sid)) resultsByStudent.set(sid, new Map());
    resultsByStudent.get(sid).set(String(r.exam), r);
  });

  const attendanceByStudent = new Map();
  classAttendance.forEach((a) => {
    const sid = String(a.student);
    const rec = attendanceByStudent.get(sid) || { markedDays: 0, presentDays: 0 };
    rec.markedDays += 1;
    if (a.status === "Present" || a.status === "Late") rec.presentDays += 1;
    attendanceByStudent.set(sid, rec);
  });

  let students = await sortStudents(
    await Student.find({ className, status: { $ne: "Inactive" }, session: exam.academicSession }).lean()
  );
  const knownStudents = new Set(students.map((s) => String(s._id)));
  results.forEach((r) => {
    const st = r.student;
    if (st && typeof st === "object" && st._id && !knownStudents.has(String(st._id))) {
      students.push({ _id: st._id, studentId: st.studentId, name: st.name, className: st.className || className, section: st.section || "", photo: st.photo });
      knownStudents.add(String(st._id));
    }
  });
  if (options.studentId) students = students.filter((s) => String(s._id) === String(options.studentId));
  else students = students.filter((s) => resultsByStudent.has(String(s._id)));

  const attendanceWeight = Math.max(0, Math.min(100, Number(exam.combineAttendanceWeight) || 0));
  const totalExamWeight = sourceExams.reduce((sum, e) => sum + (Number(weightByExam.get(String(e._id))) || 0), 0);
  const totalAssignedWeight = round1(totalExamWeight + attendanceWeight);
  const hasWeights = totalAssignedWeight > 0;

  const examColumns = sourceExams.map((e) => ({
    _id: String(e._id),
    examName: e.examName,
    weight: round1(Number(weightByExam.get(String(e._id))) || 0),
  }));

  const examSubjects = subjectListDefs.map((g, index) => ({
    _id: g.key,
    subjectName: g.subjectName,
    fullMarks: g.fullMarks || 100,
    passMarks: Math.round((g.fullMarks || 100) * 0.33),
    order: index,
  }));

  const subjectList = [
    ...examSubjects,
    ...(attendanceWeight > 0 ? [{ ...ATTENDANCE_SUBJECT, weight: attendanceWeight }] : []),
  ];

  const rows = students.map((s) => {
    const sid = String(s._id);
    const byExam = resultsByStudent.get(sid) || new Map();
    const att = attendanceByStudent.get(sid) || { markedDays: 0, presentDays: 0 };
    const studentIsHifz = [...byExam.values()].some((r) => !!r.isHifz);

    let totalFull = 0;
    let totalObtained = 0;
    let weightedTotal = 0;
    const entries = [];

    subjectListDefs.forEach((g) => {
      let subFull = 0;
      let subObtained = 0;
      let subCounted = 0;
      let applicableWeight = 0;
      let found = false;
      const parts = [];

      sourceExams.forEach((examDoc) => {
        const examId = String(examDoc._id);
        const result = byExam.get(examId);
        const e = result ? (result.entries || []).find((en) => String(en.subjectName || "").trim().toLowerCase() === g.key || g.examSubjectIds.some((x) => x.subjectId === String(en.subject))) : null;
        const fm = e ? Number(e.fullMarks) || 0 : 0;
        const ob = e ? Number(e.obtainedMarks) || 0 : 0;
        const ew = Number(weightByExam.get(examId)) || 0;
        const isExamHifz = !!result?.isHifz;
        const notApplicable = !e && (studentIsHifz || isExamHifz);

        if (e) { found = true; subFull += fm; subObtained += ob; applicableWeight += ew; }
        else if (!notApplicable) { applicableWeight += ew; } // missing in a required exam counts as absent

        const pct = fm ? (ob / fm) * 100 : 0;
        // round each exam counted mark; subject total = sum of these rounded values (consistent cells)
        const counted = (e && fm) ? Math.round((ob / fm) * ew) : 0;
        if (e) subCounted += counted;
        parts.push({
          examId, examName: examDoc.examName, weight: Math.round(ew), fullMarks: fm, obtainedMarks: ob,
          percentage: Math.round(pct), countedMarks: counted,
          status: e ? e.status : (notApplicable ? "N/A" : "Absent"), notApplicable
        });
      });

      // Hifz students: only include subjects they actually took (not applicable otherwise)
      if (!found) return;

      const actualPercentage = subFull ? (subObtained / subFull) * 100 : 0;
      // Renormalize to totalExamWeight when some exams were not applicable (hifz)
      const baseWeight = applicableWeight > 0 ? applicableWeight : (totalExamWeight || 100);
      let countedMarks;
      if (studentIsHifz && applicableWeight > 0 && applicableWeight !== totalExamWeight) {
        // scale each applicable part so displayed cells sum to rounded total
        const target = Math.round((subCounted / baseWeight) * (totalExamWeight || 100));
        let running = 0;
        const applicableParts = parts.filter((p) => !p.notApplicable && p.fullMarks > 0);
        applicableParts.forEach((p, idx) => {
          if (idx === applicableParts.length - 1) {
            p.countedMarks = target - running;
          } else {
            p.countedMarks = Math.round((p.countedMarks / (subCounted || 1)) * target);
            running += p.countedMarks;
          }
        });
        countedMarks = target;
      } else {
        countedMarks = Math.round(subCounted); // sum of rounded per-exam counted
      }
      weightedTotal += countedMarks;
      // grade/GPA based on rounded subject total (out of totalExamWeight)
      const subjectMax = totalExamWeight > 0 ? totalExamWeight : 100;
      const subjectPct = subjectMax ? (countedMarks / subjectMax) * 100 : 0;
      const gradeInfo = getGrade(subjectPct, 33, 100);
      entries.push({
        subject: g.key,
        subjectName: g.subjectName,
        fullMarks: Math.round(subjectMax),
        passMarks: Math.round(subjectMax * 0.33),
        obtainedMarks: subObtained,
        actualPercentage: Math.round(actualPercentage),
        weightedMarks: countedMarks,
        parts,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint,
        status: gradeInfo.status,
      });
    });

    const attendancePercentage = att.markedDays ? (att.presentDays / att.markedDays) * 100 : 0;
    const attendanceCounted = Math.round((attendancePercentage * attendanceWeight) / 100);
    if (attendanceWeight > 0) weightedTotal += attendanceCounted;

    const attGrade = getGrade(attendancePercentage, 33, 100);
    if (attendanceWeight > 0) {
      entries.push({
        subject: null,
        subjectName: "Attendance",
        fullMarks: 100,
        passMarks: 33,
        obtainedMarks: att.markedDays ? Math.round(attendancePercentage) : 0,
        actualPercentage: Math.round(attendancePercentage),
        weightedMarks: attendanceCounted,
        weight: Math.round(attendanceWeight),
        grade: att.markedDays ? attGrade.grade : "Abs",
        gradePoint: att.markedDays ? attGrade.gradePoint : 0,
        status: att.markedDays ? attGrade.status : "Absent",
        attendanceDays: att.markedDays,
        presentDays: att.presentDays,
        parts: [],
      });
    }

    // Final: sum of rounded subject totals; GPA = average of subject grade points (based on rounded subject totals)
    const subjectEntries = entries.filter((e) => e.subjectName !== "Attendance");
    const graded = subjectEntries.filter((e) => e.status !== "Absent");
    const isAbsent = subjectEntries.length > 0 && graded.length === 0;
    const finalGpa = graded.length ? Math.round(((graded.reduce((sum, e) => sum + (Number(e.gradePoint) || 0), 0) / graded.length)) * 100) / 100 : 0;
    const finalMax = (subjectEntries.length * (totalExamWeight > 0 ? totalExamWeight : 100)) + (attendanceWeight > 0 ? Math.round(attendanceWeight) : 0);
    const finalTotal = Math.round(weightedTotal);
    const finalPercentage = finalMax ? Math.round((finalTotal / finalMax) * 100) : 0;
    const finalGrade = getGrade(finalPercentage, 33, 100);
    const division = getDivision(isAbsent ? 0 : finalGpa);

    return {
      _id: s._id,
      exam: exam._id,
      student: s,
      studentName: s.name,
      studentId: s.studentId,
      className,
      academicSession: exam.academicSession,
      entries,
      examColumns,
      isHifz: studentIsHifz,
      totalFullMarks: finalMax || 100,
      totalObtained: finalTotal,
      percentage: finalPercentage,
      gpa: isAbsent ? 0 : finalGpa,
      grade: isAbsent ? "Abs" : finalGrade.grade,
      division: division.division,
      status: isAbsent ? "Absent" : (subjectEntries.some((e) => e.status === "Fail") ? "Fail" : "Pass"),
      examPercentage: finalPercentage,
      weightedPercentage: finalPercentage,
      attendance: { markedDays: att.markedDays, presentDays: att.presentDays, percentage: Math.round(attendancePercentage), weight: Math.round(attendanceWeight) },
      weighting: { hasWeights, hasExplicitWeights: configured.length > 0, totalAssignedWeight: Math.round(totalAssignedWeight), attendanceWeight: Math.round(attendanceWeight) },
    };
  });

  return {
    examSubjects,
    subjectList,
    rows: rows.map((r) => ({ ...r, examColumns })),
    examColumns,
    meta: { hasWeights, hasExplicitWeights: configured.length > 0, totalAssignedWeight, attendanceWeight, examCount: examSubjects.length },
  };
};

const sortCombinedRows = (rows) =>
  rows.slice().sort((a, b) => {
    const c = b.percentage - a.percentage;
    if (c !== 0) return c;
    const g = b.gpa - a.gpa;
    if (g !== 0) return g;
    return String(a.studentId).localeCompare(String(b.studentId), undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

const combinedStudentsPayload = (subjectList, rows, className, exam) => {
  const students = rows.map((row) => {
    const entryMap = {};
    row.entries.forEach((e) => {
      entryMap[e.subject ? String(e.subject) : "attendance"] = e;
    });
    const marks = subjectList.map((sub) => {
      const e = entryMap[String(sub._id)];
      return {
        subjectId: sub._id,
        subjectName: sub.subjectName,
        fullMarks: sub.fullMarks,
        passMarks: sub.passMarks,
        obtainedMarks: e ? e.obtainedMarks : "",
        grade: e ? e.grade : "",
        status: e ? e.status : "",
      };
    });
    return {
      studentId: row.student._id,
      studentCode: row.student.studentId,
      name: row.student.name,
      section: row.student.section,
      photo: row.student.photo,
      isHifz: false,
      saved: true,
      resultId: null,
      marks,
    };
  });

  return {
    success: true,
    exam: combinedExamPayload(exam),
    className,
    subjects: subjectList,
    students,
  };
};

// ==========================================
// GET STUDENTS FOR MARKS ENTRY
// ==========================================

const getStudentsForMarks = async (req, res) => {
  try {
    const { examId } = req.params;
    const { className } = req.query;

    if (!className) {
      return res.status(400).json({ success: false, message: "className is required." });
    }

    const exam = await ExamSetting.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found." });
    }

    if (exam.isCombined) {
      const { subjectList, rows, meta, examSubjects } = await buildCombinedData(exam, className);
      return res
        .status(200)
        .json({ ...combinedStudentsPayload(subjectList, rows, className, exam), meta, examSubjects });
    }

    const subjects = await ExamSubject.find({ exam: examId, className }).sort({ order: 1, subjectName: 1 });

    const students = await sortStudents(
      await Student.find({
        className,
        status: { $ne: "Inactive" },
        session: exam.academicSession || req.activeSession,
      }).lean()
    );

    const results = await ExamResult.find({ exam: examId, className });

    const resultMap = {};
    results.forEach((r) => {
      resultMap[r.student.toString()] = r;
    });

    const rows = students.map((s) => {
      const existing = resultMap[s._id.toString()];
      const isHifz = existing ? !!existing.isHifz : false;
      const marks = subjects.map((sub) => {
        const entry = existing?.entries?.find((e) => e.subject && e.subject.toString() === sub._id.toString());
        const obtained = entry ? entry.obtainedMarks : "";
        return {
          subjectId: sub._id,
          subjectName: sub.subjectName,
          fullMarks: sub.fullMarks,
          passMarks: sub.passMarks,
          // A zero on a hifz result is "not applicable",
          // so show it as blank instead of a real 0.
          obtainedMarks: isHifz && Number(obtained) === 0 ? "" : obtained,
          grade: entry ? entry.grade : "",
          status: entry ? entry.status : "",
        };
      });
      return {
        studentId: s._id,
        studentCode: s.studentId,
        name: s.name,
        section: s.section,
        photo: s.photo,
        marks,
        saved: !!existing,
        resultId: existing ? existing._id : null,
        isHifz,
      };
    });

    return res.status(200).json({
      success: true,
      exam: { _id: exam._id, examName: exam.examName, examCode: exam.examCode, academicSession: exam.academicSession },
      className,
      subjects,
      students: rows,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// SAVE MARKS (bulk upsert per student)
// ==========================================

const saveMarks = async (req, res) => {
  try {
    const { examId } = req.params;
    const { className, students } = req.body;

    const exam = await ExamSetting.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found." });
    }
    if (exam.isCombined) {
      return res.status(400).json({
        success: false,
        message: "Combined exams are computed automatically and have no marks entry.",
      });
    }
    if (!className || !Array.isArray(students)) {
      return res.status(400).json({ success: false, message: "className and students array are required." });
    }

    const subjects = await ExamSubject.find({ exam: examId, className });
    if (subjects.length === 0) {
      return res.status(400).json({ success: false, message: "No subjects defined for this class. Add subjects first." });
    }

    const subjectMap = {};
    subjects.forEach((s) => {
      subjectMap[s._id.toString()] = s;
    });

    let savedCount = 0;

    for (const row of students) {
      if (!row.studentId) continue;

      const student = await Student.findById(row.studentId);
      if (!student) continue;

      const isHifz = !!row.isHifz;
      const entries = [];

      for (const m of row.marks || []) {
        const sub = subjectMap[m.subjectId];
        if (!sub) continue;

        const raw = m.obtainedMarks;
        const isEmpty =
          raw === "" ||
          raw === null ||
          raw === undefined;

        // For a hifz student, a blank or zero subject is
        // not applicable and is skipped entirely.
        if (isHifz && (isEmpty || Number(raw) === 0)) continue;

        const obtained = isEmpty ? 0 : Math.max(0, Number(raw));
        const capped = Math.min(obtained, sub.fullMarks);

        // Blank marks mean the student was absent for
        // that subject, not failed.
        if (isEmpty) {
          entries.push({
            subject: sub._id,
            subjectName: sub.subjectName,
            fullMarks: sub.fullMarks,
            passMarks: sub.passMarks,
            obtainedMarks: 0,
            grade: "Abs",
            gradePoint: 0,
            status: "Absent",
          });
          continue;
        }

        const grading = getGrade(capped, sub.passMarks, sub.fullMarks);

        entries.push({
          subject: sub._id,
          subjectName: sub.subjectName,
          fullMarks: sub.fullMarks,
          passMarks: sub.passMarks,
          obtainedMarks: capped,
          grade: grading.grade,
          gradePoint: grading.gradePoint,
          status: grading.status,
        });
      }

      if (entries.length === 0) continue;

      const summary = computeResult(entries);

      await ExamResult.findOneAndUpdate(
        { exam: examId, student: student._id },
        {
          $set: {
            className,
            academicSession: exam.academicSession,
            studentName: student.name,
            studentId: student.studentId,
            entries,
            isHifz,
            ...summary,
            enteredBy: req.user?._id || null,
          },
        },
        { upsert: true, new: true }
      );

      savedCount += 1;
    }

    return res.status(200).json({
      success: true,
      message: `Marks saved for ${savedCount} student(s).`,
      savedCount,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// EXPORT CLASS RESULTS TO EXCEL (notice board)
// ==========================================

const exportResults = async (req, res) => {
  try {
    const { examId } = req.params;
    const { className } = req.query;

    const exam = await ExamSetting.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found." });
    }

    if (exam.isCombined) {
      if (!className) {
        return res.status(400).json({ success: false, message: "className is required." });
      }

      const { examSubjects, rows } = await buildCombinedData(exam, className);
      const sorted = sortCombinedRows(rows);

      const header = [
        "Serial",
        "ID",
        "Name",
        "Section",
        ...examSubjects.map((s) => `${s.subjectName} (${s.fullMarks})`),
        "Attendance %",
        "Combined %",
        "GPA",
        "Grade",
        "Status",
      ];

      const rowsData = sorted.map((r, i) => {
        const byExam = {};
        r.entries.forEach((e) => {
          if (e.subject) byExam[String(e.subject)] = e;
        });
        const cells = examSubjects.map((s) => {
          const e = byExam[String(s._id)];
          return e ? e.obtainedMarks : "";
        });
        return [
          i + 1,
          r.studentId,
          r.studentName,
          r.className,
          ...cells,
          `${r.attendance.percentage}%`,
          `${r.percentage}%`,
          r.gpa.toFixed(2),
          r.grade || "",
          r.status || "",
        ];
      });

      const sheetName = (className || "All").slice(0, 31);
      const title = `${exam.examName} \u2014 ${sheetName} Combined Result`;
      const meta = `Academic Session: ${exam.academicSession} | Attendance Weight: ${Number(exam.combineAttendanceWeight) || 0}% | Total Students: ${sorted.length}`;
      const ws = XLSX.utils.aoa_to_sheet([[title], [meta], [], header, ...rowsData]);

      ws["!cols"] = [
        { wch: 8 },
        { wch: 12 },
        { wch: 28 },
        { wch: 8 },
        ...examSubjects.map(() => ({ wch: 18 })),
        { wch: 14 },
        { wch: 14 },
        { wch: 8 },
        { wch: 8 },
        { wch: 10 },
      ];
      ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: header.length - 1 } },
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, sheetName);

      const buffer = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
      const safeClass = (className || "All").replace(/[^a-zA-Z0-9\-_ ]/g, "");
      const filename = `${exam.examName.replace(/[^a-zA-Z0-9\-_ ]/g, "")}_${safeClass}_Combined.xlsx`;

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`);
      return res.send(buffer);
    }

    const subjects = await ExamSubject.find({ exam: examId, className }).sort({ order: 1, subjectName: 1 });

    const filter = { exam: examId };
    if (className) filter.className = className;

    const results = (await ExamResult.find(filter)).map((r) => normalizeHifz(r.toObject()));

    results.sort((a, b) => {
      const c = String(a.studentId).localeCompare(String(b.studentId), undefined, { numeric: true, sensitivity: "base" });
      return c !== 0 ? c : String(a.studentName).localeCompare(String(b.studentName), undefined, { sensitivity: "base" });
    });

    const header = [
      "Serial",
      "ID",
      "Name",
      "Section",
      "Hifz",
      ...subjects.map((s) => `${s.subjectName} (${s.fullMarks})`),
      "Total Obtained",
      "Total Full",
      "Percentage",
      "GPA",
      "Grade",
      "Status",
    ];

    const rows = results.map((r, i) => {
      const entryMap = {};
      r.entries.forEach((e) => {
        entryMap[e.subject.toString()] = e;
      });
      const subjectCells = subjects.map((s) => {
        const e = entryMap[s._id.toString()];
        return e ? e.obtainedMarks : "";
      });
      return [
        i + 1,
        r.studentId,
        r.studentName,
        r.className,
        r.isHifz ? "Yes" : "",
        ...subjectCells,
        r.totalObtained,
        r.totalFullMarks,
        r.totalFullMarks ? `${calcPercentage(r.totalObtained, r.totalFullMarks)}%` : "0%",
        r.gpa.toFixed(2),
        r.grade || "",
        r.status || "",
      ];
    });

    const sheetName = (className || "All").slice(0, 31);

    const title = `${exam.examName} — ${sheetName} Result`;
    const ws = XLSX.utils.aoa_to_sheet([[title], [`Academic Session: ${exam.academicSession} | Total Students: ${results.length}`], [], header, ...rows]);

    ws["!cols"] = [
      { wch: 8 },
      { wch: 12 },
      { wch: 28 },
      { wch: 8 },
      { wch: 12 },
      { wch: 6 },
      ...subjects.map(() => ({ wch: 14 })),
      { wch: 14 },
      { wch: 10 },
      { wch: 12 },
      { wch: 8 },
      { wch: 8 },
      { wch: 10 },
    ];

    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: header.length - 1 } },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const buffer = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
    const safeClass = (className || "All").replace(/[^a-zA-Z0-9\-_ ]/g, "");
    const filename = `${exam.examName.replace(/[^a-zA-Z0-9\-_ ]/g, "")}_${safeClass}_Result.xlsx`;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`);
    return res.send(buffer);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// GET RESULTS (with merit positions)
// ==========================================

const getResults = async (req, res) => {
  try {
    const { examId } = req.params;
    const { className } = req.query;

    const exam = await ExamSetting.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found." });
    }

    if (exam.isCombined) {
      if (!className) {
        return res.status(400).json({ success: false, message: "className is required." });
      }
      const { examSubjects, rows, meta } = await buildCombinedData(exam, className);
      const results = sortCombinedRows(rows);

      let lastRank = 0;
      results.forEach((r, i) => {
        const sameAsPrev =
          i > 0 &&
          r.totalObtained === results[i - 1].totalObtained &&
          r.gpa === results[i - 1].gpa;
        r.position = sameAsPrev ? lastRank : i + 1;
        lastRank = r.position;
        r.totalStudents = results.length;
        r.resultPublished = true;
      });

      return res.status(200).json({
        success: true,
        exam: combinedExamPayload(exam),
        className,
        subjects: [...examSubjects, { ...ATTENDANCE_SUBJECT, weight: meta?.attendanceWeight || 0 }],
        results,
        meta,
      });
    }

    const subjects = await ExamSubject.find({ exam: examId, className }).sort({ order: 1, subjectName: 1 });

    const filter = { exam: examId };
    if (className) filter.className = className;

    let results = await ExamResult.find(filter)
      .populate("student", "photo studentId name className section")
      .sort({ totalObtained: -1, gpa: -1 });

    results = results.map((r) => {
      const obj = r.toObject();
      obj.percentage = calcPercentage(obj.totalObtained, obj.totalFullMarks);
      return normalizeHifz(normalizeAbsent(obj));
    });

    let lastRank = 0;
    results.forEach((r, i) => {
      const sameAsPrev =
        i > 0 &&
        r.totalObtained === results[i - 1].totalObtained &&
        r.gpa === results[i - 1].gpa;
      r.position = sameAsPrev ? lastRank : i + 1;
      lastRank = r.position;
      r.totalStudents = results.length;
    });

    return res.status(200).json({
      success: true,
      exam: { _id: exam._id, examName: exam.examName, examCode: exam.examCode, academicSession: exam.academicSession },
      className,
      subjects,
      results,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// GET SINGLE STUDENT RESULT (report card)
// ==========================================

const getResult = async (req, res) => {
  try {
    const { examId, studentId } = req.params;

    const exam = await ExamSetting.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found." });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    if (exam.isCombined) {
      const { rows, meta } = await buildCombinedData(exam, student.className, {
        studentId: student._id,
      });
      const hasExamEntries = rows[0]?.entries?.some((e) => e.subject);
      const combinedResult =
        hasExamEntries
          ? { ...rows[0], weighting: rows[0].weighting || meta || { hasWeights: false, totalAssignedWeight: 0, attendanceWeight: 0 } }
          : {
              entries: [],
              totalFullMarks: 0,
              totalObtained: 0,
              percentage: 0,
              gpa: 0,
              grade: "",
              division: "",
              status: "Not Submitted",
              weighting: meta || { hasWeights: false, totalAssignedWeight: 0, attendanceWeight: 0 },
            };

      return res.status(200).json({
        success: true,
        exam: combinedExamPayload(exam),
        student: {
          _id: student._id,
          studentId: student.studentId,
          name: student.name,
          className: student.className,
          section: student.section,
          photo: student.photo,
          fatherName: student.fatherName,
          motherName: student.motherName,
          dateOfBirth: student.dateOfBirth,
        },
        result: combinedResult,
      });
    }

    let result = await ExamResult.findOne({ exam: examId, student: studentId });

    if (result) {
      result = result.toObject();
      result.percentage = calcPercentage(result.totalObtained, result.totalFullMarks);
      result = normalizeHifz(normalizeAbsent(result));
    } else {
      result = { entries: [], totalObtained: 0, gpa: 0, status: "Not Submitted" };
    }

    return res.status(200).json({
      success: true,
      exam: { _id: exam._id, examName: exam.examName, examCode: exam.examCode, academicSession: exam.academicSession, resultPublishDate: exam.resultPublishDate },
      student: {
        _id: student._id,
        studentId: student.studentId,
        name: student.name,
        className: student.className,
        section: student.section,
        photo: student.photo,
        fatherName: student.fatherName,
        motherName: student.motherName,
        dateOfBirth: student.dateOfBirth,
      },
      result,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// PUBLISH / UNPUBLISH RESULTS
// ==========================================

const publishResults = async (req, res) => {
  try {
    const { examId } = req.params;
    const { className, published } = req.body;

    const exam = await ExamSetting.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: "Exam not found." });
    }

    if (exam.isCombined) {
      return res.status(200).json({
        success: true,
        message: "Combined results are computed live from the existing exams.",
        modifiedCount: 0,
      });
    }

    const filter = { exam: examId };
    if (className) filter.className = className;

    const update = { resultPublished: !!published };

    const updated = await ExamResult.updateMany(filter, { $set: update });

    return res.status(200).json({
      success: true,
      message: `Results ${published ? "published" : "unpublished"} for ${updated.modifiedCount} student(s).`,
      modifiedCount: updated.modifiedCount,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getStudentsForMarks,
  saveMarks,
  getResults,
  getResult,
  publishResults,
  exportResults,
  normalizeHifz,
};
