const migrateLegacyMatterStatuses = require("../utils/migrateLegacyMatterStatuses");

describe("migrateLegacyMatterStatuses", () => {
  it("converts legacy outcomes into completed lifecycle status and outcome", async () => {
    const matterModel = {
      updateMany: jest
        .fn()
        .mockResolvedValueOnce({ modifiedCount: 1 })
        .mockResolvedValue({ modifiedCount: 0 }),
      bulkWrite: jest.fn().mockResolvedValue({ modifiedCount: 0 }),
    };
    const litigationDetailModel = {
      find: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([]),
        }),
      }),
    };

    const migratedCount = await migrateLegacyMatterStatuses({
      MatterModel: matterModel,
      LitigationDetailModel: litigationDetailModel,
    });

    expect(migratedCount).toBe(1);
    expect(matterModel.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "won",
        $or: expect.any(Array),
      }),
      { $set: { status: "completed", outcome: "won" } },
    );
  });

  it("backfills concluded litigation outcomes without overwriting existing dispositions", async () => {
    const detail = {
      matterId: "matter-id",
      firmId: "firm-id",
      judgment: { outcome: "dismissed" },
      settlement: { isSettled: false },
    };
    const matterModel = {
      updateMany: jest.fn().mockResolvedValue({ modifiedCount: 0 }),
      bulkWrite: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    const litigationDetailModel = {
      find: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([detail]),
        }),
      }),
    };

    const migratedCount = await migrateLegacyMatterStatuses({
      MatterModel: matterModel,
      LitigationDetailModel: litigationDetailModel,
    });

    expect(migratedCount).toBe(1);
    expect(matterModel.bulkWrite).toHaveBeenCalledWith([
      {
        updateOne: {
          filter: expect.objectContaining({
            _id: detail.matterId,
            firmId: detail.firmId,
            status: "archived",
          }),
          update: { $set: { outcome: "dismissed" } },
        },
      },
      {
        updateOne: {
          filter: expect.objectContaining({
            _id: detail.matterId,
            firmId: detail.firmId,
            status: { $ne: "archived" },
          }),
          update: {
            $set: { status: "completed", outcome: "dismissed" },
          },
        },
      },
    ]);
  });
});
