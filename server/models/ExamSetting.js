const mongoose = require("mongoose");

const requiredFeeSchema = new mongoose.Schema(
  {
    feeCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeeCategory",
      required: true,
    },

    applicableType: {
      type: String,
      enum: [
        "Month",
        "Exam",
        "Year",
        "One Time",
        "Custom",
      ],
      required: true,
    },

    month: {
      type: Number,
      min: 1,
      max: 12,
      default: null,
    },

    // For a "Month" applicable fee this is the START month of the required
    // range. The end of the range is `month` (inclusive), so a row with
    // monthFrom: 1 and month: 9 requires every month from January to
    // September. Defaults to 1 (January) when only `month` is set.
    monthFrom: {
      type: Number,
      min: 1,
      max: 12,
      default: null,
    },

    year: {
      type: Number,
      default: null,
    },

    customTitle: {
      type: String,
      default: "",
    },
  },
  {
    _id: false,
  }
);

const examSettingSchema = new mongoose.Schema(
  {
    examName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    examCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    academicSession: {
      type: String,
      required: true,
      default: () => String(new Date().getFullYear()),
    },

    startDate: Date,

    endDate: Date,

    // How many days this exam's attendance runs (scan marked per day).
    attendanceDays: {
      type: Number,
      default: 1,
      min: 1,
      max: 30,
    },

    // Admit Card Fee (BDT) — the amount a student must pay to obtain the
    // admit card for this exam. Configured here in Exam Management, never
    // hardcoded. 0 means no payment is required for the admit card.
    admitCardFee: {
      type: Number,
      default: 0,
    },

    resultPublishDate: Date,

    // A combined exam has no marks entry of its own. Its results are computed
    // from selected (non-combined) exams in the same academic session.
    // Each exam can have an optional percentage weight; attendance can also
    // carry a weight. When weights are provided they must total 100%.
    isCombined: {
      type: Boolean,
      default: false,
    },

    combineAttendanceWeight: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    combineExamWeights: [
      {
        exam: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "ExamSetting",
          required: true,
        },
        weight: {
          type: Number,
          default: 0,
          min: 0,
          max: 100,
        },
      },
    ],

    requiredFees: [requiredFeeSchema],

    isActive: {
      type: Boolean,
      default: true,
    },

    remarks: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "ExamSetting",
  examSettingSchema
);