const LEGACY_STATUS_OUTCOMES = {
  won: "won",
  lost: "lost",
  settled: "settled",
  withdrawn: "withdrawn",
};

const JUDGMENT_OUTCOMES = [
  "won",
  "lost",
  "partially-won",
  "dismissed",
  "struck-out",
];

const migrateLegacyMatterStatuses = async ({
  MatterModel = require("../models/matterModel"),
  LitigationDetailModel = require("../models/litigationDetailModel"),
} = {}) => {
  let migratedCount = 0;

  for (const [legacyStatus, outcome] of Object.entries(
    LEGACY_STATUS_OUTCOMES,
  )) {
    const withoutOutcome = await MatterModel.updateMany(
      {
        status: legacyStatus,
        $or: [
          { outcome: null },
          { outcome: { $exists: false } },
          { outcome: "" },
        ],
      },
      { $set: { status: "completed", outcome } },
    );
    migratedCount += withoutOutcome.modifiedCount || 0;

    const withOutcome = await MatterModel.updateMany(
      { status: legacyStatus },
      { $set: { status: "completed" } },
    );
    migratedCount += withOutcome.modifiedCount || 0;
  }

  const concludedLitigation = await LitigationDetailModel.find({
    $or: [
      { "judgment.outcome": { $in: JUDGMENT_OUTCOMES } },
      { "settlement.isSettled": true },
    ],
  })
    .select("matterId firmId judgment.outcome settlement.isSettled")
    .lean();

  const updates = concludedLitigation.flatMap((detail) => {
    const outcome =
      detail.judgment?.outcome &&
      detail.judgment.outcome !== "pending"
        ? detail.judgment.outcome
        : detail.settlement?.isSettled
          ? "settled"
          : null;

    if (!outcome || !detail.matterId || !detail.firmId) return [];

    const missingOutcomeFilter = {
      _id: detail.matterId,
      firmId: detail.firmId,
      $or: [
        { outcome: null },
        { outcome: { $exists: false } },
        { outcome: "" },
      ],
    };

    return [
      {
        updateOne: {
          filter: { ...missingOutcomeFilter, status: "archived" },
          update: { $set: { outcome } },
        },
      },
      {
        updateOne: {
          filter: { ...missingOutcomeFilter, status: { $ne: "archived" } },
          update: { $set: { status: "completed", outcome } },
        },
      },
    ];
  });

  if (updates.length > 0) {
    const result = await MatterModel.bulkWrite(updates);
    migratedCount += result.modifiedCount || 0;
  }

  return migratedCount;
};

module.exports = migrateLegacyMatterStatuses;
