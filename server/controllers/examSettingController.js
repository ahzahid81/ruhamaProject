const ExamSetting = require("../models/ExamSetting");

const normalizeCombinePayload = (body) => {
  if (!body?.isCombined) return body;

  const combineExamWeights = Array.isArray(body.combineExamWeights)
    ? body.combineExamWeights
        .map((w) => ({
          exam: w.exam?._id || w.exam,
          weight: Math.max(0, Math.min(100, Number(w.weight) || 0)),
        }))
        .filter((w) => w.exam)
    : [];

  const attendanceWeight = Math.max(0, Math.min(100, Number(body.combineAttendanceWeight) || 0));
  const total = combineExamWeights.reduce((sum, w) => sum + (Number(w.weight) || 0), 0) + attendanceWeight;
  const hasAnyWeight = combineExamWeights.some((w) => w.weight > 0) || attendanceWeight > 0;

  if (hasAnyWeight && Math.abs(total - 100) > 0.01) {
    const err = new Error(`Total assigned percentage must be 100%. Current total: ${Number(total.toFixed(2))}%.`);
    err.statusCode = 400;
    throw err;
  }

  return {
    ...body,
    combineAttendanceWeight: attendanceWeight,
    combineExamWeights,
    requiredFees: [],
  };
};

// ==========================================
// CREATE EXAM
// ==========================================

const createExam = async (req, res) => {

    try {

        const academicSession = req.body.academicSession || req.activeSession;

        const exists = await ExamSetting.findOne({

            examCode: req.body.examCode,

            academicSession,

        });

        if (exists) {

            return res.status(400).json({

                success: false,

                message: "Exam already exists.",

            });

        }

        const payload = normalizeCombinePayload({ ...req.body, academicSession });
        const exam = await ExamSetting.create(payload);

        return res.status(201).json({

            success: true,

            message: "Exam created successfully.",

            exam,

        });

    }

    catch (error) {

        console.log(error);

        return res.status(error.statusCode || 500).json({

            success: false,

            message: error.message,

        });

    }

};

// ==========================================
// GET ALL EXAMS
// ==========================================

const getExams = async (req, res) => {

    try {

        const exams = await ExamSetting.find({ academicSession: req.activeSession })

            .populate(

                "requiredFees.feeCategory",

                "name category"

            )

            .sort({

                createdAt: -1,

            });

        return res.status(200).json({

            success: true,

            exams,

        });

    }

    catch (error) {

        console.log(error);

        return res.status(500).json({

            success: false,

            message: error.message,

        });

    }

};

// ==========================================
// GET SINGLE EXAM
// ==========================================

const getExam = async (req, res) => {

    try {

        const exam = await ExamSetting.findById(

            req.params.id

        ).populate(

            "requiredFees.feeCategory",

            "name category"

        );

        if (!exam) {

            return res.status(404).json({

                success: false,

                message: "Exam not found.",

            });

        }

        return res.status(200).json({

            success: true,

            exam,

        });

    }

    catch (error) {

        console.log(error);

        return res.status(500).json({

            success: false,

            message: error.message,

        });

    }

};

// ==========================================
// UPDATE EXAM
// ==========================================

const updateExam = async (req, res) => {

    try {

        const payload = normalizeCombinePayload(req.body);

        const exam = await ExamSetting.findByIdAndUpdate(

            req.params.id,

            payload,

            {

                new: true,

                runValidators: true,

            }

        );

        if (!exam) {

            return res.status(404).json({

                success: false,

                message: "Exam not found.",

            });

        }

        return res.status(200).json({

            success: true,

            message: "Exam updated successfully.",

            exam,

        });

    }

    catch (error) {

        console.log(error);

        return res.status(error.statusCode || 500).json({

            success: false,

            message: error.message,

        });

    }

};

// ==========================================
// DELETE EXAM
// ==========================================

const deleteExam = async (req, res) => {

    try {

        const exam = await ExamSetting.findByIdAndDelete(

            req.params.id

        );

        if (!exam) {

            return res.status(404).json({

                success: false,

                message: "Exam not found.",

            });

        }

        return res.status(200).json({

            success: true,

            message: "Exam deleted successfully.",

        });

    }

    catch (error) {

        console.log(error);

        return res.status(500).json({

            success: false,

            message: error.message,

        });

    }

};

module.exports = {

    createExam,

    getExams,

    getExam,

    updateExam,

    deleteExam,

};