const {
  canViewTask,
  getTaskVisibilityFilter,
} = require("../utils/taskVisibility");

describe("task visibility", () => {
  const creatorId = "creator";
  const assigneeId = "assignee";
  const otherUserId = "other";

  it("allows every firm member to view a public task", () => {
    expect(
      canViewTask(
        { isPrivate: false, createdBy: creatorId, assignees: [] },
        otherUserId,
      ),
    ).toBe(true);
  });

  it("limits private tasks to their creator and assignees", () => {
    const privateTask = {
      isPrivate: true,
      createdBy: creatorId,
      assignees: [{ user: { _id: assigneeId } }],
    };

    expect(canViewTask(privateTask, creatorId)).toBe(true);
    expect(canViewTask(privateTask, assigneeId)).toBe(true);
    expect(canViewTask(privateTask, otherUserId)).toBe(false);
  });

  it("builds the same visibility rule into list queries", () => {
    expect(getTaskVisibilityFilter(creatorId)).toEqual({
      $or: [
        { isPrivate: { $ne: true } },
        { createdBy: creatorId },
        { "assignees.user": creatorId },
      ],
    });
  });
});
