const {
  validateLitigationStage,
  recordStageTransition,
  syncMatterDisposition,
  validateMatterDisposition,
} = require("../utils/matterLifecycle");

describe("matter lifecycle", () => {
  it("requires a recorded judgment before judgment or execution stages", () => {
    expect(() =>
      validateLitigationStage({ currentStage: "judgment" }),
    ).toThrow("Record the judgment date and outcome");

    expect(() =>
      validateLitigationStage({
        currentStage: "execution",
        judgment: {
          judgmentDate: new Date("2025-01-01"),
          outcome: "pending",
        },
      }),
    ).toThrow("Execution requires a final judgment outcome");

    expect(() =>
      validateLitigationStage({
        currentStage: "execution",
        judgment: {
          judgmentDate: new Date("2025-01-01"),
          outcome: "won",
        },
        appeal: { isAppealed: true, appealStatus: "pending" },
        execution: {
          applicationDate: new Date("2025-02-01"),
          method: "garnishee-proceedings",
        },
      }),
    ).toThrow("Execution cannot proceed while an appeal is pending");
  });

  it("requires complete appeal details and a decision date for a concluded appeal", () => {
    expect(() =>
      validateLitigationStage({
        currentStage: "appeal",
        appeal: { isAppealed: true },
      }),
    ).toThrow("Record the appeal date, court, and suit number");

    expect(() =>
      validateLitigationStage({
        currentStage: "appeal",
        appeal: {
          isAppealed: true,
          appealDate: new Date("2025-01-01"),
          appealCourt: "court of appeal",
          appealSuitNo: "CA/L/1/2025",
          appealStatus: "dismissed",
        },
      }),
    ).toThrow("Record the appeal decision date");
  });

  it("requires settlement terms before marking a case settled", () => {
    expect(() =>
      validateLitigationStage({
        currentStage: "settled",
        settlement: {
          isSettled: true,
          settlementDate: new Date("2025-01-01"),
        },
      }),
    ).toThrow("Record the settlement date and terms");
  });

  it("requires execution details and a satisfaction date for completed enforcement", () => {
    expect(() =>
      validateLitigationStage({
        currentStage: "execution",
        judgment: {
          judgmentDate: new Date("2025-01-01"),
          outcome: "won",
        },
      }),
    ).toThrow("Record the execution application date and enforcement method");

    expect(() =>
      validateLitigationStage({
        currentStage: "execution",
        judgment: {
          judgmentDate: new Date("2025-01-01"),
          outcome: "won",
        },
        execution: {
          applicationDate: new Date("2025-02-01"),
          method: "garnishee-proceedings",
          status: "satisfied",
        },
      }),
    ).toThrow("Record the satisfaction date");
  });

  it("records stage changes with actor and reason", () => {
    const detail = { currentStage: "trial", stageHistory: [] };

    expect(
      recordStageTransition(detail, "pre-trial", "user-id", "Evidence began"),
    ).toBe(true);
    expect(detail.stageHistory).toEqual([
      {
        from: "pre-trial",
        to: "trial",
        changedBy: "user-id",
        reason: "Evidence began",
      },
    ]);
    expect(recordStageTransition(detail, "trial", "user-id")).toBe(false);
  });

  it("synchronizes judgment, pending appeal, and final appeal dispositions", () => {
    const matter = {
      status: "active",
      outcome: null,
      lifecycleHistory: [],
    };
    const judgment = {
      currentStage: "judgment",
      judgment: {
        judgmentDate: new Date("2025-01-01"),
        outcome: "won",
      },
    };

    syncMatterDisposition(matter, judgment, "judgment", "user-id");
    expect(matter).toMatchObject({ status: "completed", outcome: "won" });
    expect(matter.actualClosureDate).toEqual(judgment.judgment.judgmentDate);

    const appeal = {
      currentStage: "appeal",
      appeal: {
        isAppealed: true,
        appealStatus: "pending",
        appealDate: new Date("2025-02-01"),
      },
    };
    syncMatterDisposition(matter, appeal, "appeal", "user-id");
    expect(matter).toMatchObject({ status: "active", outcome: null });
    expect(matter.actualClosureDate).toBeUndefined();

    appeal.appeal.appealStatus = "dismissed";
    appeal.appeal.decisionDate = new Date("2025-03-01");
    syncMatterDisposition(matter, appeal, "appeal", "user-id");
    expect(matter).toMatchObject({
      status: "completed",
      outcome: "dismissed",
    });
    expect(matter.actualClosureDate).toEqual(appeal.appeal.decisionDate);
    expect(matter.lifecycleHistory).toHaveLength(3);
  });

  it("keeps execution active until satisfaction, then completes the matter", () => {
    const matter = {
      status: "completed",
      outcome: "won",
      lifecycleHistory: [],
    };
    const detail = {
      currentStage: "execution",
      judgment: {
        judgmentDate: new Date("2025-01-01"),
        outcome: "won",
      },
      execution: {
        applicationDate: new Date("2025-02-01"),
        method: "garnishee-proceedings",
        status: "in-progress",
      },
    };

    syncMatterDisposition(matter, detail, "litigation-update", "user-id");
    expect(matter.status).toBe("active");
    expect(matter.outcome).toBe("won");
    expect(() => validateMatterDisposition(matter, detail)).not.toThrow();

    detail.execution.status = "satisfied";
    detail.execution.satisfactionDate = new Date("2025-03-01");
    validateLitigationStage(detail);
    syncMatterDisposition(matter, detail, "litigation-update", "user-id");
    expect(matter).toMatchObject({ status: "completed", outcome: "won" });
    expect(matter.actualClosureDate).toEqual(
      detail.execution.satisfactionDate,
    );
    expect(() => validateMatterDisposition(matter, detail)).not.toThrow();
  });

  it("rejects matter status and outcome values that conflict with litigation records", () => {
    const matter = {
      status: "completed",
      outcome: "lost",
      actualClosureDate: new Date("2025-01-01"),
    };
    const detail = {
      currentStage: "judgment",
      judgment: {
        judgmentDate: new Date("2025-01-01"),
        outcome: "won",
      },
    };

    expect(() => validateMatterDisposition(matter, detail)).toThrow(
      "The matter outcome must match its recorded judgment",
    );
    expect(() =>
      validateMatterDisposition(
        { status: "completed", outcome: "won" },
        { currentStage: "trial" },
      ),
    ).toThrow("can only be completed after a final judgment");
    expect(() =>
      validateMatterDisposition(
        { status: "active", outcome: "won" },
        null,
      ),
    ).toThrow("Record the litigation disposition in its case details");
  });
});
