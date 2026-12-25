const getTaskVisibilityFilter = (userId) => ({
  $or: [
    { isPrivate: { $ne: true } },
    { createdBy: userId },
    { "assignees.user": userId },
  ],
});

const toId = (value) => String(value?._id || value);

const canViewTask = (task, userId) =>
  !task.isPrivate ||
  toId(task.createdBy) === toId(userId) ||
  (task.assignees || []).some(
    (assignee) => toId(assignee.user) === toId(userId),
  );

module.exports = { canViewTask, getTaskVisibilityFilter };
