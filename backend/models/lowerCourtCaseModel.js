const mongoose = require("mongoose");

const clientContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 200 },
    phone: { type: String, trim: true, maxlength: 50 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  },
  { _id: false },
);

const hearingSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    purpose: { type: String, trim: true },
    outcome: { type: String, trim: true },
    nextHearingDate: Date,
    dateToBeCommunicated: { type: Boolean, default: false },
    hearingNoticeRequired: { type: Boolean, default: false },
    hearingNoticeServed: { type: Boolean, default: false },
    lateReport: { type: Boolean, default: false },
    lateReason: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 10000 },
    historicalEntry: { type: Boolean, default: false },
    historyEnteredAt: Date,
    historyEnteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    preparedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    lawyerPresent: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    ],
    reportFiledAt: Date,
    reportFiledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    editReason: { type: String, trim: true },
    auditTrail: [
      {
        action: {
          type: String,
          enum: [
            "filed",
            "edited",
            "late_filed",
            "historical_entry",
            "adjourned_date_changed",
          ],
        },
        by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
        reason: String,
        diff: Object,
      },
    ],
  },
  { timestamps: true },
);

const lowerCourtCaseSchema = new mongoose.Schema(
  {
    matterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Matter",
      required: true,
      unique: true,
      index: true,
    },
    firmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Firm",
      required: true,
      index: true,
    },
    courtType: {
      type: String,
      required: true,
      enum: [
        "magistrate",
        "area",
        "upper-area",
        "customary",
        "small-claims",
        "district",
        "other",
      ],
    },
    courtName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    state: { type: String, trim: true, maxlength: 100 },
    lga: { type: String, trim: true, maxlength: 100 },
    division: { type: String, trim: true, maxlength: 120 },
    courtRoom: { type: String, trim: true, maxlength: 80 },
    suitNumber: { type: String, trim: true, maxlength: 120 },
    caseCategory: {
      type: String,
      enum: ["civil", "criminal", "other"],
      default: "civil",
    },
    caseType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    initiatingParty: { type: String, trim: true, maxlength: 200 },
    respondingParty: { type: String, trim: true, maxlength: 200 },
    clientContact: { type: clientContactSchema, default: undefined },
    presidingOfficer: { type: String, trim: true, maxlength: 200 },
    caseStage: {
      type: String,
      enum: [
        "filed",
        "service",
        "pleadings",
        "mention",
        "pre-trial",
        "hearing",
        "ruling",
        "judgment",
        "appeal",
        "enforcement",
        "other",
      ],
      default: "filed",
    },
    nextHearingDate: Date,
    nextHearingPurpose: { type: String, trim: true, maxlength: 200 },
    hearings: [hearingSchema],
    notes: { type: String, trim: true, maxlength: 5000 },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

lowerCourtCaseSchema.index({ firmId: 1, courtType: 1, caseStage: 1 });
lowerCourtCaseSchema.index({ firmId: 1, suitNumber: 1 });

module.exports =
  mongoose.models.LowerCourtCase ||
  mongoose.model("LowerCourtCase", lowerCourtCaseSchema);
