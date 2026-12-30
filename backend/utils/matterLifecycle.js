const AppError = require("./appError");

const FINAL_JUDGMENT_OUTCOMES = new Set([
  "won",
  "lost",
  "partially-won",
  "dismissed",
  "struck-out",
]);

const APPEAL_OUTCOMES = {
  won: "won",
  lost: "lost",
  withdrawn: "withdrawn",
  dismissed: "dismissed",
};

const validateLitigationStage = (detail, stage = detail.currentStage) => {
  if (stage === "judgment" || stage === "execution") {
    if (!detail.judgment?.judgmentDate || !detail.judgment?.outcome) {
      throw new AppError(
        "Record the judgment date and outcome before moving the case to judgment or execution.",
        400,
      );
    }

    if (
      stage === "execution" &&
      !FINAL_JUDGMENT_OUTCOMES.has(detail.judgment.outcome)
    ) {
      throw new AppError(
        "Execution requires a final judgment outcome; a pending judgment cannot be enforced.",
        400,
      );
    }

    if (
      stage === "execution" &&
      detail.appeal?.isAppealed &&
      detail.appeal.appealStatus === "pending"
    ) {
      throw new AppError(
        "Execution cannot proceed while an appeal is pending.",
        400,
      );
    }

    if (
      stage === "execution" &&
      (!detail.execution?.applicationDate || !detail.execution?.method)
    ) {
      throw new AppError(
        "Record the execution application date and enforcement method before moving the case to execution.",
        400,
      );
    }

    if (
      stage === "execution" &&
      detail.execution.status === "satisfied" &&
      !detail.execution.satisfactionDate
    ) {
      throw new AppError(
        "Record the satisfaction date before marking execution satisfied.",
        400,
      );
    }
  }

  if (stage === "appeal") {
    const { appeal } = detail;
    if (
      !appeal?.isAppealed ||
      !appeal.appealDate ||
      !appeal.appealCourt ||
      !appeal.appealSuitNo ||
      !appeal.appealStatus
    ) {
      throw new AppError(
        "Record the appeal date, court, and suit number before moving the case to appeal.",
        400,
      );
    }

    if (
      appeal.appealStatus &&
      appeal.appealStatus !== "pending" &&
      !appeal.decisionDate
    ) {
      throw new AppError(
        "Record the appeal decision date for a concluded appeal.",
        400,
      );
    }
  }

  if (stage === "settled") {
    if (
      !detail.settlement?.isSettled ||
      !detail.settlement.settlementDate ||
      !detail.settlement.settlementTerms?.trim()
    ) {
      throw new AppError(
        "Record the settlement date and terms before moving the case to settled.",
        400,
      );
    }
  }
};

const recordStageTransition = (
  detail,
  previousStage,
  changedBy,
  reason,
) => {
  if (previousStage === detail.currentStage) return false;

  if (!Array.isArray(detail.stageHistory)) detail.stageHistory = [];
  detail.stageHistory.push({
    from: previousStage,
    to: detail.currentStage,
    changedBy,
    reason,
  });
  return true;
};

const syncMatterDisposition = (matter, detail, source, changedBy, reason) => {
  const previous = {
    status: matter.status,
    outcome: matter.outcome || null,
    actualClosureDate: matter.actualClosureDate,
  };
  if (!Array.isArray(matter.lifecycleHistory)) matter.lifecycleHistory = [];

  if (detail.currentStage === "settled" && detail.settlement?.isSettled) {
    matter.status = "completed";
    matter.outcome = "settled";
    matter.actualClosureDate = detail.settlement.settlementDate;
  } else if (
    detail.currentStage === "judgment" &&
    FINAL_JUDGMENT_OUTCOMES.has(detail.judgment?.outcome)
  ) {
    matter.status = "completed";
    matter.outcome = detail.judgment.outcome;
    matter.actualClosureDate = detail.judgment.judgmentDate;
  } else if (detail.currentStage === "judgment") {
    matter.status = "active";
    matter.outcome = null;
    matter.actualClosureDate = undefined;
  } else if (detail.currentStage === "appeal" && detail.appeal?.isAppealed) {
    if (detail.appeal.appealStatus === "pending") {
      matter.status = "active";
      matter.outcome = null;
      matter.actualClosureDate = undefined;
    } else if (APPEAL_OUTCOMES[detail.appeal.appealStatus]) {
      matter.status = "completed";
      matter.outcome = APPEAL_OUTCOMES[detail.appeal.appealStatus];
      matter.actualClosureDate = detail.appeal.decisionDate;
    }
  } else if (detail.currentStage === "execution") {
    if (detail.execution?.status === "satisfied") {
      matter.status = "completed";
      matter.outcome = detail.judgment?.outcome;
      matter.actualClosureDate = detail.execution.satisfactionDate;
    } else {
      matter.status = "active";
      matter.actualClosureDate = undefined;
    }
  } else if (detail.currentStage === "closed") {
    matter.status = "closed";
    matter.actualClosureDate = matter.actualClosureDate || new Date();
  }

  const nextOutcome = matter.outcome || null;
  if (
    previous.status !== matter.status ||
    previous.outcome !== nextOutcome ||
    String(previous.actualClosureDate || "") !==
      String(matter.actualClosureDate || "")
  ) {
    matter.lifecycleHistory.push({
      statusFrom: previous.status,
      statusTo: matter.status,
      outcomeFrom: previous.outcome,
      outcomeTo: nextOutcome,
      closureDateFrom: previous.actualClosureDate,
      closureDateTo: matter.actualClosureDate,
      source,
      changedBy,
      reason,
    });
  }

  return (
    previous.status !== matter.status ||
    previous.outcome !== nextOutcome ||
    String(previous.actualClosureDate || "") !==
      String(matter.actualClosureDate || "")
  );
};

const validateMatterDisposition = (matter, detail) => {
  const hasFinalJudgment =
    ["judgment", "execution"].includes(detail?.currentStage) &&
    Boolean(detail.judgment?.judgmentDate) &&
    FINAL_JUDGMENT_OUTCOMES.has(detail.judgment?.outcome);
  const executionSatisfied =
    detail?.currentStage === "execution" &&
    detail.execution?.status === "satisfied" &&
    Boolean(detail.execution?.satisfactionDate);
  const hasSettlement =
    detail?.currentStage === "settled" &&
    detail.settlement?.isSettled &&
    Boolean(detail.settlement.settlementDate) &&
    Boolean(detail.settlement.settlementTerms?.trim());
  const hasFinalAppeal =
    detail?.currentStage === "appeal" &&
    Boolean(APPEAL_OUTCOMES[detail.appeal?.appealStatus]) &&
    Boolean(detail.appeal?.decisionDate);
  const hasConcludedDisposition =
    (hasFinalJudgment &&
      (detail.currentStage !== "execution" || executionSatisfied)) ||
    hasSettlement ||
    hasFinalAppeal;

  if (matter.status === "completed") {
    if (!hasConcludedDisposition) {
      throw new AppError(
        "A litigation matter can only be completed after a final judgment, settlement, or concluded appeal is recorded.",
        400,
      );
    }

    const expectedClosureDate = detail?.appeal?.isAppealed
      ? detail.appeal.decisionDate
      : detail?.currentStage === "execution"
        ? detail.execution?.satisfactionDate
        : detail?.settlement?.isSettled
          ? detail.settlement.settlementDate
          : detail?.judgment?.judgmentDate;
    if (
      !matter.actualClosureDate ||
      String(new Date(matter.actualClosureDate).getTime()) !==
        String(new Date(expectedClosureDate).getTime())
    ) {
      throw new AppError(
        "The matter closure date must match the recorded judgment, settlement, appeal decision, or execution satisfaction date.",
        400,
      );
    }
  }

  if (
    detail &&
    ["settled", "judgment", "appeal"].includes(detail.currentStage) &&
    hasConcludedDisposition &&
    !["completed", "closed"].includes(matter.status)
  ) {
    throw new AppError(
      "A concluded litigation disposition requires the matter to be completed or closed.",
      400,
    );
  }

  if (matter.status === "closed") {
    if (detail?.currentStage !== "closed") {
      throw new AppError(
        "Move the litigation case to the closed stage before closing the matter.",
        400,
      );
    }
    if (!matter.actualClosureDate) {
      throw new AppError(
        "A closure date is required when closing a litigation matter.",
        400,
      );
    }
  }

  if (
    detail?.appeal?.isAppealed &&
    detail.appeal?.appealStatus === "pending" &&
    matter.outcome
  ) {
    throw new AppError(
      "A pending appeal cannot have a final matter outcome; record the appeal decision first.",
      400,
    );
  }

  if (matter.outcome && detail) {
    const recordedOutcome = detail.appeal?.isAppealed
      ? APPEAL_OUTCOMES[detail.appeal.appealStatus]
      : detail.settlement?.isSettled
        ? "settled"
        : detail.judgment?.outcome;
    if (recordedOutcome && matter.outcome !== recordedOutcome) {
      throw new AppError(
        "The matter outcome must match its recorded judgment, settlement, or appeal disposition.",
        400,
      );
    }
  } else if (matter.outcome && !detail) {
    throw new AppError(
      "Record the litigation disposition in its case details before setting a matter outcome.",
      400,
    );
  }
};

module.exports = {
  validateLitigationStage,
  recordStageTransition,
  syncMatterDisposition,
  validateMatterDisposition,
};
