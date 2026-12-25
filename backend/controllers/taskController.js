const Task = require("../models/taskModel");
const File = require("../models/fileModel");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const {
  canViewTask,
  getTaskVisibilityFilter,
} = require("../utils/taskVisibility");
const r2Service = require("../services/r2Service");
const path = require("path");

exports.checkTaskVisibility = catchAsync(async (req, res, next, taskId) => {
  const task = await Task.findOne({
    _id: taskId,
    firmId: req.firmId,
  }).select("isPrivate createdBy assignees.user");

  if (task && !canViewTask(task, req.user._id)) {
    return next(new AppError("Task not found", 404));
  }

  next();
});

/**
 * @typedef {import('../models/taskModel').Task} Task
 */

/**
 * @typedef {Object} TaskResponse
 * @property {string} status - Response status
 * @property {Object} data - Response data
 */

/**
 * Creates a new task with assignees and reference documents
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware
 * @returns {Promise<void>}
 */
exports.createTask = catchAsync(async (req, res, next) => {
  const {
    assignees = [],
    referenceDocuments,
    matter,
    matterType,
    litigationDetailId,
    hearingId,
    ...rest
  } = req.body;

  const taskData = {
    ...rest,
    createdBy: req.user.id,
    firmId: req.firmId,
  };

  // Handle matter linking
  if (matter) {
    taskData.matter = matter;
    taskData.matterType = matterType || "other";
  }

  // Handle litigation-specific linking
  if (litigationDetailId) {
    taskData.litigationDetailId = litigationDetailId;
    taskData.matterType = "litigation";
  }

  // Handle hearing-specific linking
  if (hearingId) {
    taskData.hearingId = hearingId;
  }

  // Build assignees array - only add creator as primary if no assignees provided
  let allAssignees = [];
  
  // If assignees are provided, use them (frontend already includes creator if needed)
  if (assignees && assignees.length > 0) {
    for (const assigneeData of assignees) {
      const isDuplicate = allAssignees.some(
        (a) => a.user?.toString() === assigneeData.user?.toString()
      );
      if (!isDuplicate) {
        allAssignees.push({
          user: assigneeData.user,
          role: assigneeData.role || "collaborator",
          assignedBy: req.user.id,
          assignedAt: new Date(),
          isClient: assigneeData.isClient || false,
        });
      }
    }
  } else {
    // No assignees provided - add creator as primary
    allAssignees = [
      {
        user: req.user.id,
        role: "primary",
        assignedBy: req.user.id,
        assignedAt: new Date(),
        isClient: false,
      },
    ];
  }

  taskData.assignees = allAssignees;

  // Add reference documents if provided
  if (referenceDocuments && referenceDocuments.length > 0) {
    taskData.referenceDocuments = referenceDocuments;
  }

  // Create the task with everything in one shot
  const task = await Task.create(taskData);

  // Populate and return
  const populatedTask = await Task.findOne({
    _id: task._id,
    firmId: req.firmId,
  })
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("matter", "matterNumber title matterType status client")
    .populate("litigationDetailId", "suitNo courtName courtNo nextHearingDate")
    .populate("referenceDocuments");

  res.status(201).json({
    status: "success",
    data: populatedTask,
  });
});

// Get all tasks with advanced filtering and population
exports.getTasks = catchAsync(async (req, res, next) => {
  const {
    status,
    priority,
    category,
    assignedTo,
    matterId,
    matterType,
    litigationDetailId,
    startDate,
    endDate,
    includeDeleted,
    onlyDeleted,
    sort = "-dateCreated",
    limit = 50,
    page = 1,
    isClient,
    clientUserId,
    matterOnly,
    openOnly,
  } = req.query;

  // Build filter object with firmId
  const filter = { firmId: req.firmId };

  // Handle deleted tasks
  if (onlyDeleted === "true") {
    filter.isDeleted = true;
  } else if (includeDeleted !== "true") {
    filter.isDeleted = { $ne: true };
  }
  filter.$and = [getTaskVisibilityFilter(req.user._id)];

  // Add filters
  if (status) filter.status = status;
  if (priority) filter.taskPriority = priority;
  if (category) filter.category = category;

  // Filter by client user - check both assignees and matter's client
  if (clientUserId) {
    filter.$or = [
      { "assignees.user": clientUserId },
      { matter: { $exists: true } } // We'll handle this in a second query
    ];
    
    // Get matters owned by this client and add to filter
    const Matter = require("../models/matterModel");
    const clientMatters = await Matter.find({ client: clientUserId }).select("_id");
    const matterIds = clientMatters.map(m => m._id);
    
    filter.$or = [
      { "assignees.user": clientUserId },
      { matter: { $in: matterIds } }
    ];
  } else if (assignedTo) {
    // Filter by assignee - simplified to only use assignees array
    filter["assignees.user"] = assignedTo;

    // If isClient filter is provided, check the isClient field in assignees
    if (isClient === "true") {
      filter["assignees.isClient"] = true;
    } else if (isClient === "false") {
      filter["assignees.isClient"] = false;
    }
  }

  // Filter by matter
  if (matterId) filter.matter = matterId;
  if (matterOnly === "true") {
    filter.matter = { $exists: true, $ne: null };
  }
  if (openOnly === "true") {
    filter.status = { $nin: ["completed", "cancelled"] };
  }

  // Filter by matter type
  if (matterType) filter.matterType = matterType;

  // Filter by litigation detail
  if (litigationDetailId) filter.litigationDetailId = litigationDetailId;

  // Date filters
  if (startDate || endDate) {
    filter.dueDate = {};
    if (startDate) filter.dueDate.$gte = new Date(startDate);
    if (endDate) filter.dueDate.$lte = new Date(endDate);
  }

  // Pagination
  const skip = (page - 1) * limit;
  const tasksQuery = Task.find(filter)
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("matter", "matterNumber title matterType status client")
    .populate("litigationDetailId", "suitNo courtName courtNo nextHearingDate")
    .populate("referenceDocuments", "fileName fileUrl fileType fileSize")
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit));

  const [tasks, total] = await Promise.all([
    tasksQuery,
    Task.countDocuments(filter),
  ]);

  res.status(200).json({
    status: "success",
    results: tasks.length,
    data: tasks,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// Get single task with full population
exports.getTask = catchAsync(async (req, res, next) => {
  const task = await Task.findOne({
    _id: req.params.taskId,
    firmId: req.firmId,
  })
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate(
      "matter",
      "matterNumber title matterType status client accountOfficer",
    )
    .populate({
      path: "matter",
      populate: [
        { path: "client", select: "firstName lastName companyName" },
        { path: "accountOfficer", select: "firstName lastName email" },
      ],
    })
    .populate(
      "litigationDetailId",
      "suitNo courtName courtNo division courtLocation nextHearingDate currentStage",
    )
    .populate("referenceDocuments")
    .populate({
      path: "taskResponses.documents",
      match: { isArchived: false },
    })
    .populate({
      path: "taskResponses.submittedBy",
      select: "firstName lastName email position",
    })
    .populate({
      path: "taskResponses.reviewedBy",
      select: "firstName lastName email position",
    })
    .populate("reminders.sender", "firstName lastName email");

  if (!task) {
    return next(new AppError("The task does not exist", 404));
  }

  res.status(200).json({
    status: "success",
    data: task,
  });
});

// Update task
exports.updateTask = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const {
    matter,
    matterType,
    litigationDetailId,
    hearingId,
    referenceDocuments,
    ...updateData
  } = req.body;
  delete updateData.createdBy;

  // Handle matter linking updates
  if (matter !== undefined) {
    updateData.matter = matter;
  }
  if (matterType !== undefined) {
    updateData.matterType = matterType;
  }
  if (litigationDetailId !== undefined) {
    updateData.litigationDetailId = litigationDetailId;
  }
  if (hearingId !== undefined) {
    updateData.hearingId = hearingId;
  }

  // Handle reference documents update
  if (referenceDocuments) {
    const existingTask = await Task.findOne({
      _id: taskId,
      firmId: req.firmId,
    });
    if (!existingTask) {
      return next(new AppError("No task found with that ID", 404));
    }
    updateData.referenceDocuments = [
      ...existingTask.referenceDocuments,
      ...referenceDocuments,
    ];
  }

  const updatedTask = await Task.findOneAndUpdate(
    { _id: taskId, firmId: req.firmId },
    updateData,
    {
      new: true,
      runValidators: true,
    },
  )
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("matter", "matterNumber title matterType status")
    .populate("litigationDetailId", "suitNo courtName courtNo")
    .populate("referenceDocuments");

  if (!updatedTask) {
    return next(new AppError("No task found with that ID", 404));
  }

  res.status(200).json({
    status: "success",
    data: updatedTask,
  });
});

// Soft delete task
exports.deleteTask = catchAsync(async (req, res, next) => {
  const task = await Task.findOne({
    _id: req.params.taskId,
    firmId: req.firmId,
  });

  if (!task) {
    return next(new AppError("No task found with that ID", 404));
  }

  // Check if user is creator or has permission
  const isCreator = task.createdBy.toString() === req.user.id;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isCreator && !isAdmin) {
    return next(
      new AppError("You are not authorized to delete this task", 403),
    );
  }

  // Get all document IDs associated with this task
  const allDocumentIds = [
    ...(task.referenceDocuments || []),
    ...task.taskResponses.flatMap(r => r.documents || [])
  ];

  // Soft delete all associated documents
  if (allDocumentIds.length > 0) {
    await File.updateMany(
      { _id: { $in: allDocumentIds } },
      { 
        isDeleted: true, 
        deletedAt: new Date(),
        deletedBy: req.user.id
      }
    );
  }

  // Soft delete the task
  task.isDeleted = true;
  task.deletedAt = new Date();
  task.deletedBy = req.user.id;
  await task.save();

  res.status(200).json({
    status: "success",
    message: "Task and all associated documents deleted successfully",
    data: {
      deletedTaskId: task._id,
      deletedDocumentsCount: allDocumentIds.length
    },
  });
});

// Restore soft-deleted task
exports.restoreTask = catchAsync(async (req, res, next) => {
  const task = await Task.findOne({
    _id: req.params.taskId,
    firmId: req.firmId,
    isDeleted: true,
  });

  if (!task) {
    return next(new AppError("No deleted task found with that ID", 404));
  }

  // Check if user is creator or has permission
  const isCreator = task.createdBy.toString() === req.user.id;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isCreator && !isAdmin) {
    return next(
      new AppError("You are not authorized to restore this task", 403),
    );
  }

  // Get all document IDs associated with this task
  const allDocumentIds = [
    ...(task.referenceDocuments || []),
    ...task.taskResponses.flatMap(r => r.documents || [])
  ];

  // Restore all associated documents
  if (allDocumentIds.length > 0) {
    await File.updateMany(
      { _id: { $in: allDocumentIds } },
      { 
        isDeleted: false, 
        deletedAt: null,
        deletedBy: null
      }
    );
  }

  // Restore the task
  task.isDeleted = false;
  task.deletedAt = null;
  task.deletedBy = null;
  await task.save();

  res.status(200).json({
    status: "success",
    message: "Task and all associated documents restored successfully",
    data: {
      restoredTaskId: task._id,
      restoredDocumentsCount: allDocumentIds.length
    },
  });
});

// Add reference documents to task
exports.addReferenceDocuments = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { documentIds } = req.body;

  if (!documentIds || !Array.isArray(documentIds)) {
    return next(new AppError("Document IDs array is required", 400));
  }

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Verify documents exist and belong to this task
  const documents = await File.find({
    _id: { $in: documentIds },
    firmId: req.firmId,
    entityType: "Task",
    entityId: taskId,
  });

  if (documents.length !== documentIds.length) {
    return next(
      new AppError(
        "Some documents not found or don't belong to this task",
        400,
      ),
    );
  }

  // Add documents to task
  documentIds.forEach((docId) => {
    if (!task.referenceDocuments.includes(docId)) {
      task.referenceDocuments.push(docId);
    }
  });

  await task.save();

  // Populate and return updated task
  const updatedTask = await Task.findOne({
    _id: taskId,
    firmId: req.firmId,
  }).populate("referenceDocuments");

  res.status(200).json({
    status: "success",
    message: "Documents added to task successfully",
    data: updatedTask,
  });
});

// Submit task response with document upload
exports.submitTaskResponse = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const {
    status,
    completionPercentage,
    comment,
    documentIds = [],
    timeSpent,
  } = req.body;

  // 1. Find task with firmId
  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // 2. Get authenticated user ID as string
  const userId = req.user.id.toString();

  // 3. Correct assignment verification
  const isAssigned = task.assignees.some((assignee) => {
    if (!assignee.user) return false;

    console.log(assignee)

    const assignedUserId =
      typeof assignee.user === "object" && assignee.user._id
        ? assignee.user._id.toString()
        : assignee.user.toString();

    return assignedUserId === userId;
  });

  if (!isAssigned) {
    return next(new AppError("You are not assigned to this task", 403));
  }

  // 4. Build response payload
  const responseData = {
    submittedBy: req.user.id,
    status: status || "in-progress",
    completionPercentage: completionPercentage || 0,
    comment,
    timeSpent: timeSpent || 0,
    documents: documentIds,
  };

  // 5. Save response
  await task.addResponse(responseData);

  // 6. Return populated updated task
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate({
      path: "taskResponses.documents",
      match: { isArchived: false },
    })
    .populate({
      path: "taskResponses.submittedBy",
      select: "firstName lastName email position",
    });

  // 7. Send success response
  res.status(200).json({
    status: "success",
    message: "Task response submitted successfully",
    data: updatedTask,
  });
});

// Review task response
exports.reviewTaskResponse = catchAsync(async (req, res, next) => {
  const { taskId, responseIndex } = req.params;
  const { approved, reviewComment } = req.body;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check if user is authorized to review (should be creator or reviewer role)
  const isCreator = task.createdBy.toString() === req.user.id;
  const isReviewer = task.assignees.some(
    (assignee) =>
      assignee.user.toString() === req.user.id &&
      ["reviewer", "primary"].includes(assignee.role),
  );

  if (!isCreator && !isReviewer) {
    return next(
      new AppError("You are not authorized to review responses", 403),
    );
  }

  const reviewData = {
    reviewedBy: req.user.id,
    approved: approved === true,
    reviewComment,
  };

  await task.reviewResponse(parseInt(responseIndex), reviewData);

  // Get updated task
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate({
      path: "taskResponses.documents",
      match: { isArchived: false },
    })
    .populate({
      path: "taskResponses.submittedBy",
      select: "firstName lastName email position",
    })
    .populate({
      path: "taskResponses.reviewedBy",
      select: "firstName lastName email position",
    });

  res.status(200).json({
    status: "success",
    message: `Task response ${approved ? "approved" : "returned for review"}`,
    data: updatedTask,
  });
});

// Get user's tasks
exports.getMyTasks = catchAsync(async (req, res, next) => {
  const { status, priority, fromDate, toDate } = req.query;

  const tasks = await Task.getUserTasks(req.user.id, {
    status,
    priority,
    fromDate,
    toDate,
    firmId: req.firmId,
  })
    .populate("createdBy", "firstName lastName email position")
    .populate("matter", "matterNumber title matterType status")
    .populate("litigationDetailId", "suitNo courtName")
    .populate("referenceDocuments", "fileName fileUrl fileType");

  res.status(200).json({
    status: "success",
    results: tasks.length,
    data: tasks,
  });
});

// Get overdue tasks
exports.getOverdueTasks = catchAsync(async (req, res, next) => {
  const tasks = await Task.find({
    firmId: req.firmId,
    dueDate: { $lt: new Date() },
    status: { $nin: ["completed", "cancelled"] },
    isDeleted: { $ne: true },
    $and: [getTaskVisibilityFilter(req.user._id)],
  })
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("matter", "matterNumber title matterType")
    .populate("litigationDetailId", "suitNo courtName");

  res.status(200).json({
    status: "success",
    results: tasks.length,
    data: tasks,
  });
});

// Add assignee to task
exports.addAssignee = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { userId, role = "primary", isClient = false } = req.body;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check if user has permission to add assignees (creator or admin)
  const isCreator = task.createdBy.toString() === req.user.id;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isCreator && !isAdmin) {
    return next(new AppError("You are not authorized to add assignees", 403));
  }

  await task.addAssignee(userId, role, req.user.id, isClient);

  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("assignees.user", "firstName lastName email position")
    .populate("createdBy", "firstName lastName email position");

  res.status(200).json({
    status: "success",
    message: "Assignee added successfully",
    data: updatedTask,
  });
});

// Remove assignee from task
exports.removeAssignee = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { userId } = req.body;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check if user has permission to remove assignees (creator or admin)
  const isCreator = task.createdBy.toString() === req.user.id;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isCreator && !isAdmin) {
    return next(
      new AppError("You are not authorized to remove assignees", 403),
    );
  }

  await task.removeAssignee(userId);

  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("assignees.user", "firstName lastName email position")
    .populate("createdBy", "firstName lastName email position");

  res.status(200).json({
    status: "success",
    message: "Assignee removed successfully",
    data: updatedTask,
  });
});

// Get task documents (both reference and response documents)
exports.getTaskDocuments = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Get all documents related to this task
  const [referenceDocuments, responseDocuments] = await Promise.all([
    // Reference documents
    File.find({
      firmId: req.firmId,
      entityType: "Task",
      entityId: taskId,
      "metadata.uploadType": "task-reference",
      isDeleted: { $ne: true },
      isArchived: { $ne: true },
    }).populate("uploadedBy", "firstName lastName email"),

    // Response documents
    File.find({
      firmId: req.firmId,
      entityType: "Task",
      entityId: taskId,
      "metadata.uploadType": "task-response",
      isDeleted: { $ne: true },
      isArchived: { $ne: true },
    }).populate("uploadedBy", "firstName lastName email"),
  ]);

  res.status(200).json({
    status: "success",
    data: {
      task: {
        _id: task._id,
        title: task.title,
        description: task.description,
      },
      referenceDocuments,
      responseDocuments,
      totalDocuments: referenceDocuments.length + responseDocuments.length,
    },
  });
});

// Upload reference documents for task with pre-signed URLs
exports.uploadReferenceDocuments = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;

  if (!req.files || req.files.length === 0) {
    return next(new AppError("Please upload at least one file", 400));
  }

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  const { description } = req.body;
  const uploadedFiles = [];

  // Process each file
  for (const file of req.files) {
    // Upload to R2 with pre-signed URL generation
    const uploadResult = await r2Service.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      {
        category: "task-document",
        entityType: "Task",
        entityId: taskId,
        uploadedBy: req.user.id,
        firmId: req.firmId,
        metadata: {
          uploadType: "task-reference",
          taskId: taskId,
          taskTitle: task.title,
          uploadedBy: req.user.id.toString(),
        },
      },
    );

    // Create file record with both URLs
    const fileRecord = await File.create({
      firmId: req.firmId,
      fileName: file.originalname,
      originalName: file.originalname,
      objectKey: uploadResult.objectKey,
      bucket: uploadResult.bucket,
      storageProvider: uploadResult.storageProvider,
      fileUrl: uploadResult.fileUrl,
      presignedUrl: uploadResult.presignedUrl,
      uploadedBy: req.user.id,
      fileSize: file.size,
      fileType: path.extname(file.originalname).substring(1),
      mimeType: file.mimetype,
      description,
      category: "task-document",
      entityType: "Task",
      entityId: taskId,
      metadata: {
        uploadType: "task-reference",
        taskId: taskId,
        taskTitle: task.title,
        uploadedBy: req.user.id.toString(),
        originalName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
      },
    });

    // Add to task's reference documents
    if (!task.referenceDocuments.includes(fileRecord._id)) {
      task.referenceDocuments.push(fileRecord._id);
    }

    uploadedFiles.push(fileRecord);
  }

  await task.save();

  // Populate and return updated task
  const updatedTask = await Task.findOne({
    _id: taskId,
    firmId: req.firmId,
  }).populate({
    path: "referenceDocuments",
    select:
      "fileName fileSize fileUrl presignedUrl description uploadedBy createdAt",
  });

  res.status(201).json({
    status: "success",
    message: `Successfully uploaded ${uploadedFiles.length} reference document(s)`,
    data: {
      files: uploadedFiles.map((file) => ({
        _id: file._id,
        fileName: file.fileName,
        fileSize: file.fileSize,
        fileUrl: file.fileUrl,
        presignedUrl: file.presignedUrl,
        description: file.description,
        uploadedBy: file.uploadedBy,
        createdAt: file.createdAt,
      })),
      task: updatedTask,
    },
  });
});

// Upload response documents for task with pre-signed URLs
exports.uploadResponseDocuments = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { responseId, description } = req.body;

  if (!req.files || req.files.length === 0) {
    return next(new AppError("Please upload at least one file", 400));
  }

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Verify user is assigned to this task
  if (!task.isUserAssigned(req.user.id)) {
    return next(new AppError("You are not assigned to this task", 403));
  }

  // If responseId is provided, add to specific response
  let targetResponse;
  if (responseId) {
    targetResponse = task.taskResponses.id(responseId);
    if (!targetResponse) {
      return next(new AppError("Task response not found", 404));
    }
  }

  const uploadedFiles = [];

  for (const file of req.files) {
    // Upload to R2 with pre-signed URL generation
    const uploadResult = await r2Service.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      {
        category: "task-document",
        entityType: "Task",
        entityId: taskId,
        uploadedBy: req.user.id,
        firmId: req.firmId,
        metadata: {
          uploadType: "task-response",
          taskId: taskId,
          responseId: responseId,
          taskTitle: task.title,
          uploadedBy: req.user.id.toString(),
        },
      },
    );

    // Create file record with both URLs
    const fileRecord = await File.create({
      firmId: req.firmId,
      fileName: file.originalname,
      originalName: file.originalname,
      objectKey: uploadResult.objectKey,
      bucket: uploadResult.bucket,
      storageProvider: uploadResult.storageProvider,
      fileUrl: uploadResult.fileUrl,
      presignedUrl: uploadResult.presignedUrl,
      uploadedBy: req.user.id,
      fileSize: file.size,
      fileType: path.extname(file.originalname).substring(1),
      mimeType: file.mimetype,
      description,
      category: "task-document",
      entityType: "Task",
      entityId: taskId,
      metadata: {
        uploadType: "task-response",
        taskId: taskId,
        responseId: responseId,
        taskTitle: task.title,
        uploadedBy: req.user.id.toString(),
        originalName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
      },
    });

    // Add to task response or create new response
    if (targetResponse) {
      targetResponse.documents.push(fileRecord._id);
    } else {
      // Create a new response
      task.taskResponses.push({
        submittedBy: req.user.id,
        status: "in-progress",
        documents: [fileRecord._id],
        comment: description || "Files uploaded",
        submittedAt: new Date(),
      });
    }

    uploadedFiles.push(fileRecord);
  }

  await task.save();

  // Populate and return updated task with document URLs
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("referenceDocuments")
    .populate({
      path: "taskResponses.documents",
      select:
        "fileName fileSize fileUrl presignedUrl description uploadedBy createdAt",
    })
    .populate("taskResponses.submittedBy", "firstName lastName email");

  res.status(201).json({
    status: "success",
    message: `Successfully uploaded ${uploadedFiles.length} response document(s)`,
    data: {
      files: uploadedFiles.map((file) => ({
        _id: file._id,
        fileName: file.fileName,
        fileSize: file.fileSize,
        fileUrl: file.fileUrl,
        presignedUrl: file.presignedUrl,
        description: file.description,
        uploadedBy: file.uploadedBy,
        createdAt: file.createdAt,
      })),
      task: updatedTask,
    },
  });
});

// Generate fresh pre-signed URL for a file
exports.refreshFileDownloadUrl = catchAsync(async (req, res, next) => {
  const { fileId } = req.params;

  const file = await File.findOne({ _id: fileId, firmId: req.firmId });
  if (!file) {
    return next(new AppError("File not found", 404));
  }

  // Verify the user has access to this file
  const task = await Task.findOne({
    firmId: req.firmId,
    $or: [
      { referenceDocuments: fileId },
      { "taskResponses.documents": fileId },
    ],
  });

  if (!task) {
    return next(new AppError("File not associated with any task", 404));
  }

  // Check if user is assigned to the task
  const isAssigned = task.isUserAssigned(req.user.id);
  const isUploader = file.uploadedBy.toString() === req.user.id;
  const isCreator = task.createdBy.toString() === req.user.id;

  if (!isAssigned && !isUploader && !isCreator) {
    return next(new AppError("Not authorized to access this file", 403));
  }

  try {
    const newPresignedUrl = await r2Service.getPresignedUrl(file.objectKey, 3600);
    file.presignedUrl = newPresignedUrl;
    await file.save();

    res.status(200).json({
      status: "success",
      data: {
        downloadUrl: newPresignedUrl,
        fileName: file.fileName,
        expiresIn: 3600,
        message: "Download URL refreshed successfully",
      },
    });
  } catch (error) {
    console.error("Error refreshing download URL:", error);
    return next(new AppError("Failed to generate download URL", 500));
  }
});

// Delete task response
exports.deleteTaskResponse = catchAsync(async (req, res, next) => {
  const { taskId, responseId } = req.params;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Find the response index
  const responseIndex = task.taskResponses.findIndex(
    (response) => response._id.toString() === responseId,
  );

  if (responseIndex === -1) {
    return next(new AppError("Response not found", 404));
  }

  const response = task.taskResponses[responseIndex];

  // Check authorization
  const userId = req.user.id.toString();
  let isSubmitter = false;

  if (response.submittedBy) {
    if (typeof response.submittedBy === "object" && response.submittedBy._id) {
      isSubmitter = response.submittedBy._id.toString() === userId;
    } else {
      isSubmitter = response.submittedBy.toString() === userId;
    }
  }

  const isAdmin =
    req.user.role && ["admin", "super-admin"].includes(req.user.role);

  if (!isSubmitter && !isAdmin) {
    return next(
      new AppError("You are not authorized to delete this response", 403),
    );
  }

  // Soft delete all documents associated with this response
  const responseDocumentIds = response.documents || [];
  if (responseDocumentIds.length > 0) {
    await File.updateMany(
      { _id: { $in: responseDocumentIds } },
      { 
        isDeleted: true, 
        deletedAt: new Date(),
        deletedBy: req.user.id
      }
    );
  }

  // Remove the response from the array
  task.taskResponses.splice(responseIndex, 1);

  await task.save();

  // Get updated task
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate({
      path: "taskResponses.submittedBy",
      select: "firstName lastName email position",
    })
    .populate({
      path: "taskResponses.reviewedBy",
      select: "firstName lastName email position",
    })
    .populate("createdBy", "firstName lastName email position");

  res.status(200).json({
    status: "success",
    message: "Task response and associated documents deleted successfully",
    data: {
      task: updatedTask,
      deletedDocumentsCount: responseDocumentIds.length
    },
  });
});

// Delete single document from task response
exports.deleteTaskResponseDocument = catchAsync(async (req, res, next) => {
  const { taskId, responseId, documentId } = req.params;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Find the response
  const response = task.taskResponses.id(responseId);
  if (!response) {
    return next(new AppError("Response not found", 404));
  }

  // Check authorization
  const userId = req.user.id.toString();
  let isSubmitter = false;

  if (response.submittedBy) {
    if (typeof response.submittedBy === "object" && response.submittedBy._id) {
      isSubmitter = response.submittedBy._id.toString() === userId;
    } else {
      isSubmitter = response.submittedBy.toString() === userId;
    }
  }

  const isCreator = task.createdBy.toString() === userId;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isSubmitter && !isCreator && !isAdmin) {
    return next(
      new AppError("You are not authorized to delete this document", 403),
    );
  }

  // Check if document exists in response
  const documentIndex = response.documents.findIndex(
    (docId) => docId.toString() === documentId
  );

  if (documentIndex === -1) {
    return next(new AppError("Document not found in this response", 404));
  }

  // Soft delete the document
  await File.findByIdAndUpdate(documentId, {
    isDeleted: true,
    deletedAt: new Date(),
    deletedBy: req.user.id
  });

  // Remove document from response array
  response.documents.splice(documentIndex, 1);
  await task.save();

  res.status(200).json({
    status: "success",
    message: "Document deleted successfully",
    data: { documentId },
  });
});

// Delete reference document from task
exports.deleteTaskReferenceDocument = catchAsync(async (req, res, next) => {
  const { taskId, documentId } = req.params;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check authorization - only task creator or admin can delete reference documents
  const userId = req.user.id.toString();
  const isCreator = task.createdBy.toString() === userId;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isCreator && !isAdmin) {
    return next(
      new AppError("You are not authorized to delete reference documents", 403),
    );
  }

  // Check if document exists in referenceDocuments
  const documentIndex = task.referenceDocuments.findIndex(
    (docId) => docId.toString() === documentId
  );

  if (documentIndex === -1) {
    return next(new AppError("Document not found in task references", 404));
  }

  // Soft delete the document
  await File.findByIdAndUpdate(documentId, {
    isDeleted: true,
    deletedAt: new Date(),
    deletedBy: req.user.id
  });

  // Remove document from task's referenceDocuments array
  task.referenceDocuments.splice(documentIndex, 1);
  await task.save();

  res.status(200).json({
    status: "success",
    message: "Reference document deleted successfully",
    data: { documentId },
  });
});

// Update task response (for assignee to edit their submission)
exports.updateTaskResponse = catchAsync(async (req, res, next) => {
  const { taskId, responseId } = req.params;
  const { comment, status, completionPercentage, timeSpent, addDocumentIds = [], removeDocumentIds = [] } = req.body;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Find the response
  const responseIndex = task.taskResponses.findIndex(
    (response) => response._id.toString() === responseId,
  );

  if (responseIndex === -1) {
    return next(new AppError("Response not found", 404));
  }

  const response = task.taskResponses[responseIndex];

  // Check authorization - only the submitter can update
  const userId = req.user.id.toString();
  let isSubmitter = false;

  if (response.submittedBy) {
    if (typeof response.submittedBy === "object" && response.submittedBy._id) {
      isSubmitter = response.submittedBy._id.toString() === userId;
    } else {
      isSubmitter = response.submittedBy.toString() === userId;
    }
  }

  // Also allow task creator and admin to update
  const isCreator = task.createdBy.toString() === userId;
  const isAdmin = req.user.role && ["admin", "super-admin"].includes(req.user.role);

  if (!isSubmitter && !isCreator && !isAdmin) {
    return next(new AppError("You are not authorized to update this response", 403));
  }

  // Check if task is in a state that allows updates (not under review or completed)
  if (task.status === "under-review") {
    return next(new AppError("Cannot update response while task is under review", 400));
  }

  // Update fields if provided
  if (comment !== undefined) response.comment = comment;
  if (status !== undefined) response.status = status;
  if (completionPercentage !== undefined) response.completionPercentage = completionPercentage;
  if (timeSpent !== undefined) response.timeSpent = timeSpent;

  // Add new documents
  if (addDocumentIds.length > 0) {
    addDocumentIds.forEach((docId) => {
      if (!response.documents.includes(docId)) {
        response.documents.push(docId);
      }
    });
  }

  // Remove documents
  if (removeDocumentIds.length > 0) {
    response.documents = response.documents.filter(
      (docId) => !removeDocumentIds.includes(docId.toString())
    );
  }

  // Update timestamp
  response.updatedAt = new Date();

  await task.save();

  // Get updated task
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate({
      path: "taskResponses.documents",
      match: { isArchived: false },
    })
    .populate({
      path: "taskResponses.submittedBy",
      select: "firstName lastName email position",
    })
    .populate({
      path: "taskResponses.reviewedBy",
      select: "firstName lastName email position",
    })
    .populate("createdBy", "firstName lastName email position");

  res.status(200).json({
    status: "success",
    message: "Task response updated successfully",
    data: updatedTask,
  });
});

// Check task access and permissions
exports.checkTaskAccess = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  const isAssigned = task.isUserAssigned(req.user.id);
  const isCreator = task.createdBy.toString() === req.user.id;
  const canSubmitResponse = isAssigned && task.canSubmitResponse(req.user.id);

  res.status(200).json({
    status: "success",
    data: {
      canAccess: isAssigned || isCreator,
      isAssigned,
      isCreator,
      canSubmitResponse,
      isAdmin: ["admin", "super-admin"].includes(req.user.role),
      task: {
        _id: task._id,
        title: task.title,
        status: task.status,
        dueDate: task.dueDate,
      },
    },
  });
});

// Get tasks for specific assignee
exports.getTasksByAssignee = catchAsync(async (req, res, next) => {
  const { userId } = req.params;
  const { status, priority, fromDate, toDate } = req.query;

  let query = {
    firmId: req.firmId,
    "assignees.user": userId,
    isDeleted: false,
    $and: [getTaskVisibilityFilter(req.user._id)],
  };

  if (status) query.status = status;
  if (priority) query.taskPriority = priority;
  if (fromDate || toDate) {
    query.dueDate = {};
    if (fromDate) query.dueDate.$gte = new Date(fromDate);
    if (toDate) query.dueDate.$lte = new Date(toDate);
  }

  const tasks = await Task.find(query)
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("matter", "matterNumber title matterType status")
    .populate("litigationDetailId", "suitNo courtName")
    .sort({ dueDate: 1, taskPriority: -1 });

  res.status(200).json({
    status: "success",
    results: tasks.length,
    data: tasks,
  });
});

// Submit task for review (Assignee action)
exports.submitTaskForReview = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { comment, documentIds = [] } = req.body;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check if user is assigned to this task
  const isAssigned = task.isUserAssigned(req.user.id);
  if (!isAssigned) {
    return next(new AppError("You are not assigned to this task", 403));
  }

  // Check current status - only allow submission from "in-progress"
  if (task.status !== "in-progress" && task.status !== "rejected") {
    return next(
      new AppError(
        `Task cannot be submitted for review from ${task.status} status`,
        400,
      ),
    );
  }

  // Update task status
  task.status = "under-review";
  task.submittedForReviewAt = new Date();
  task.lastSubmittedBy = req.user.id;

  // Create a task response entry for this submission
  const responseData = {
    submittedBy: req.user.id,
    status: "needs-review",
    comment: comment || "Task submitted for review",
    documents: documentIds,
    submittedAt: new Date(),
  };

  await task.addResponse(responseData);

  // Create history entry
  await task.addHistoryEntry({
    action: "submitted_for_review",
    description: "Task submitted for review and approval",
    by: req.user.id,
    changes: { status: "needs-review" },
  });

  await task.save();

  // Populate and return updated task
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate({
      path: "taskResponses.submittedBy",
      select: "firstName lastName email position",
    })
    .populate("lastSubmittedBy", "firstName lastName email position");

  res.status(200).json({
    status: "success",
    message: "Task submitted for review successfully",
    data: updatedTask,
  });
});

// Review task and mark as completed (Task Giver action)
// NOTE: This reviews the task as a whole (approve/reject the submitted work)
exports.reviewTask = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { approve, reviewComment, rating, sendNotification = true } = req.body;

  if (approve === undefined) {
    return next(new AppError("Approve status is required", 400));
  }

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("createdBy", "firstName lastName email")
    .populate("assignees.user", "firstName lastName email");

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check if user is the task creator/assigner
  const isCreator = task.createdBy._id.toString() === req.user.id;
  const isAssignedBy = task.assignees.some(
    (assignee) =>
      assignee.assignedBy && assignee.assignedBy.toString() === req.user.id,
  );
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isCreator && !isAssignedBy && !isAdmin) {
    return next(
      new AppError("Only task creator/assigner can review tasks", 403),
    );
  }

  // Validate status transition
  const validTransitions = {
    "under-review": ["completed", "rejected"],
    "in-progress": ["under-review", "pending"],
    rejected: ["in-progress", "under-review"],
  };

  const allowedNextStatuses = validTransitions[task.status];
  const targetStatus = approve ? "completed" : "rejected";

  if (!allowedNextStatuses?.includes(targetStatus)) {
    return next(
      new AppError(
        `Cannot ${approve ? "approve" : "reject"} task from ${task.status} status. Task must be under review.`,
        400,
      ),
    );
  }

  // Update task based on review decision
  const previousStatus = task.status;

  if (approve) {
    // Approve and mark as completed
    task.status = "completed";
    task.completedAt = new Date();
    task.completionPercentage = 100;
    task.reviewedBy = req.user.id;
    task.reviewedAt = new Date();
    task.reviewComment = reviewComment;
    task.rating = rating;

    // Mark all in-progress responses as completed
    task.taskResponses.forEach((response) => {
      if (
        response.status === "in-progress" ||
        response.status === "needs-review"
      ) {
        response.status = "completed";
        response.completionPercentage = 100;
        response.reviewedBy = req.user.id;
        response.reviewedAt = new Date();
        response.reviewComment = reviewComment;
      }
    });
  } else {
    // Reject and return for revision
    task.status = "rejected";
    task.reviewedBy = req.user.id;
    task.reviewedAt = new Date();
    task.reviewComment = reviewComment;

    // Mark pending responses as needs-review
    task.taskResponses.forEach((response) => {
      if (
        response.status === "in-progress" ||
        response.status === "needs-review"
      ) {
        response.status = "needs-review";
        response.reviewedBy = req.user.id;
        response.reviewedAt = new Date();
        response.reviewComment = reviewComment;
      }
    });
  }

  // Create history entry
  await task.addHistoryEntry({
    action: approve ? "approved" : "rejected",
    description: approve
      ? "Task approved and marked as completed"
      : "Task returned for revision",
    by: req.user.id,
    changes: {
      status: task.status,
      rating,
      reviewComment,
      previousStatus,
    },
  });

  await task.save();

  // Send email notification if requested
  if (sendNotification) {
    try {
      // Get assignee's email
      const assignee = task.assignees[0]?.user;
      if (assignee?.email) {
        const emailData = {
          subject: approve
            ? `Task Approved: ${task.title}`
            : `Task Requires Revision: ${task.title}`,
          send_to: assignee.email,
          reply_to: "noreply@atlukman.com",
          template: approve ? "taskApproved" : "taskRevision",
          url: "/dashboard/tasks",
          context: {
            recipient: `${assignee.firstName} ${assignee.lastName}`,
            taskTitle: task.title,
            reviewer: `${req.user.firstName} ${req.user.lastName}`,
            reviewComment: reviewComment,
            rating: rating,
            completionDate: task.completedAt
              ? formatDate(task.completedAt)
              : null,
          },
        };

        // You need to import your email service
        // await dispatch(sendAutomatedCustomEmail(emailData));
      }
    } catch (emailError) {
      console.error("Failed to send email notification:", emailError);
      // Don't fail the request if email fails
    }
  }

  // Populate and return updated task
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("reviewedBy", "firstName lastName email position")
    .populate({
      path: "taskResponses.submittedBy",
      select: "firstName lastName email position",
    })
    .populate({
      path: "taskResponses.reviewedBy",
      select: "firstName lastName email position",
    });

  res.status(200).json({
    status: "success",
    message: approve
      ? "Task approved and marked as completed"
      : "Task returned for revision",
    data: updatedTask,
  });
});

// Force mark task as complete (Admin/Task Giver action)
exports.forceCompleteTask = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { completionComment, completionPercentage = 100 } = req.body;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check permissions
  const isCreator = task.createdBy.toString() === req.user.id;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isCreator && !isAdmin) {
    return next(
      new AppError("Only task creator or admin can force complete tasks", 403),
    );
  }

  // Update task
  const previousStatus = task.status;
  task.status = "completed";
  task.completedAt = new Date();
  task.completionPercentage = completionPercentage;
  task.forceCompletedBy = req.user.id;
  task.forceCompletedAt = new Date();
  task.forceCompletionComment = completionComment;

  // Create history entry
  await task.addHistoryEntry({
    action: "force_completed",
    description: "Task force marked as completed",
    by: req.user.id,
    changes: {
      status: "completed",
      previousStatus,
      completionPercentage,
      forceCompletedBy: req.user.id,
    },
  });

  await task.save();

  // Populate and return updated task
  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("forceCompletedBy", "firstName lastName email position");

  res.status(200).json({
    status: "success",
    message: "Task force marked as completed",
    data: updatedTask,
  });
});

// Get tasks pending review (for task givers)
exports.getTasksPendingReview = catchAsync(async (req, res, next) => {
  const {
    createdByMe = "false",
    assignedToMe = "false",
    page = 1,
    limit = 20,
  } = req.query;

  const filter = {
    firmId: req.firmId,
    status: "under-review",
    isDeleted: { $ne: true },
    $and: [getTaskVisibilityFilter(req.user._id)],
  };

  // If user wants tasks created by them
  if (createdByMe === "true") {
    filter.createdBy = req.user.id;
  }

  // If user wants tasks assigned to them (they are reviewers)
  if (assignedToMe === "true") {
    filter["assignees.user"] = req.user.id;
    filter["assignees.role"] = { $in: ["primary", "reviewer"] };
  }

  // Pagination
  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate("createdBy", "firstName lastName email position")
      .populate("assignees.user", "firstName lastName email position")
      .populate("lastSubmittedBy", "firstName lastName email position")
      .populate("matter", "matterNumber title matterType status")
      .populate("litigationDetailId", "suitNo courtName")
      .sort({ submittedForReviewAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({
    status: "success",
    results: tasks.length,
    data: tasks,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// Get task history/audit trail
exports.getTaskHistory = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check if user has access to this task
  const isAssigned = task.isUserAssigned(req.user.id);
  const isCreator = task.createdBy.toString() === req.user.id;

  if (!isAssigned && !isCreator) {
    return next(new AppError("You do not have access to this task", 403));
  }

  const history = task.history || [];

  res.status(200).json({
    status: "success",
    results: history.length,
    data: history,
  });
});

// ============================================================
// REMINDER MANAGEMENT
// ============================================================

// Create reminder for task
exports.createReminder = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { message, scheduledFor } = req.body;

  if (!message || !scheduledFor) {
    return next(new AppError("Message and scheduledFor are required", 400));
  }

  const scheduledDate = new Date(scheduledFor);
  if (scheduledDate <= new Date()) {
    return next(new AppError("Scheduled time must be in the future", 400));
  }

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Check authorization - task creator or assignee can create reminders
  const isAssigned = task.isUserAssigned(req.user.id);
  const isCreator = task.createdBy.toString() === req.user.id;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isAssigned && !isCreator && !isAdmin) {
    return next(
      new AppError("Not authorized to create reminders for this task", 403),
    );
  }

  const reminder = {
    message: message.substring(0, 150),
    scheduledFor: scheduledDate,
    sender: req.user.id,
    timestamp: new Date(),
    isSent: false,
  };

  task.reminders.push(reminder);
  await task.save();

  const createdReminder = task.reminders[task.reminders.length - 1];

  // Populate sender for response
  await task.populate("reminders.sender", "firstName lastName email");

  res.status(201).json({
    status: "success",
    message: "Reminder created successfully",
    data: {
      _id: createdReminder._id,
      message: createdReminder.message,
      scheduledFor: createdReminder.scheduledFor,
      isSent: createdReminder.isSent,
      sender: task.reminders.find(
        (r) => r._id.toString() === createdReminder._id.toString(),
      )?.sender,
    },
  });
});

// Get reminders for task
exports.getReminders = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId }).populate(
    "reminders.sender",
    "firstName lastName email",
  );

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  res.status(200).json({
    status: "success",
    results: task.reminders.length,
    data: task.reminders,
  });
});

// Delete reminder
exports.deleteReminder = catchAsync(async (req, res, next) => {
  const { taskId, reminderId } = req.params;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  const reminder = task.reminders.id(reminderId);
  if (!reminder) {
    return next(new AppError("Reminder not found", 404));
  }

  // Check authorization - only sender or admin can delete
  const isSender = reminder.sender?.toString() === req.user.id;
  const isAdmin = ["admin", "super-admin"].includes(req.user.role);

  if (!isSender && !isAdmin) {
    return next(new AppError("Not authorized to delete this reminder", 403));
  }

  // Only allow deletion if not already sent
  if (reminder.isSent) {
    return next(
      new AppError("Cannot delete a reminder that has already been sent", 400),
    );
  }

  task.reminders.pull({ _id: reminderId });
  await task.save();

  res.status(200).json({
    status: "success",
    message: "Reminder deleted successfully",
    data: null,
  });
});

// ============================================================
// TASK DEPENDENCY MANAGEMENT
// ============================================================

// Get task dependencies
exports.getDependencies = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId }).populate(
    "dependencies",
    "title status dueDate taskPriority category",
  );

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  res.status(200).json({
    status: "success",
    results: task.dependencies.length,
    data: task.dependencies,
  });
});

// Add task dependency
exports.addDependency = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const { dependentTaskId } = req.body;

  if (!dependentTaskId) {
    return next(new AppError("dependentTaskId is required", 400));
  }

  if (taskId === dependentTaskId) {
    return next(new AppError("A task cannot depend on itself", 400));
  }

  const [task, dependentTask] = await Promise.all([
    Task.findOne({ _id: taskId, firmId: req.firmId }),
    Task.findOne({ _id: dependentTaskId, firmId: req.firmId }),
  ]);

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  if (!dependentTask) {
    return next(new AppError("Dependent task not found", 404));
  }

  // Check for circular dependency
  const checkCircularDependency = async (
    taskId,
    targetId,
    visited = new Set(),
  ) => {
    if (visited.has(targetId)) return false;
    visited.add(targetId);

    const targetTask = await Task.findById(targetId);
    if (!targetTask) return false;

    for (const depId of targetTask.dependencies || []) {
      if (depId.toString() === taskId.toString()) return true;
      if (await checkCircularDependency(taskId, depId, visited)) return true;
    }
    return false;
  };

  if (await checkCircularDependency(taskId, dependentTaskId)) {
    return next(
      new AppError(
        "Cannot add dependency: would create circular reference",
        400,
      ),
    );
  }

  // Check if already exists
  if (task.dependencies.includes(dependentTaskId)) {
    return next(new AppError("This dependency already exists", 400));
  }

  task.dependencies.push(dependentTaskId);
  await task.save();

  await task.populate(
    "dependencies",
    "title status dueDate taskPriority category",
  );

  res.status(201).json({
    status: "success",
    message: "Dependency added successfully",
    data: task.dependencies,
  });
});

// Remove task dependency
exports.removeDependency = catchAsync(async (req, res, next) => {
  const { taskId, dependencyId } = req.params;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  if (!task.dependencies.includes(dependencyId)) {
    return next(new AppError("Dependency not found", 404));
  }

  task.dependencies.pull(dependencyId);
  await task.save();

  await task.populate(
    "dependencies",
    "title status dueDate taskPriority category",
  );

  res.status(200).json({
    status: "success",
    message: "Dependency removed successfully",
    data: task.dependencies,
  });
});

// Get available tasks for dependency (excluding self and existing dependencies)
exports.getAvailableDependencies = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Get all tasks except self, already linked dependencies, and completed tasks
  const excludeIds = [taskId, ...(task.dependencies || [])];

  const availableTasks = await Task.find({
    firmId: req.firmId,
    _id: { $nin: excludeIds },
    status: { $nin: ["completed", "cancelled"] },
    isDeleted: { $ne: true },
  })
    .select("title status dueDate taskPriority category matter")
    .populate("matter", "matterNumber title")
    .sort({ dueDate: 1 })
    .limit(50);

  res.status(200).json({
    status: "success",
    results: availableTasks.length,
    data: availableTasks,
  });
});

// ============================================================
// TASK UPDATE (Enhanced with history)
// ============================================================

// Enhanced update with history tracking
exports.updateTaskEnhanced = catchAsync(async (req, res, next) => {
  const taskId = req.params.taskId;
  const updates = req.body;

  const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Track changes for history
  const changes = {};
  const fieldsToTrack = [
    "title",
    "description",
    "instruction",
    "dueDate",
    "startDate",
    "taskPriority",
    "status",
    "category",
    "estimatedEffort",
    "matter",
    "matterType",
    "litigationDetailId",
    "customCaseReference",
  ];

  for (const field of fieldsToTrack) {
    if (updates[field] !== undefined && updates[field] !== task[field]) {
      changes[field] = { from: task[field], to: updates[field] };
    }
  }

  // Apply updates
  const allowedUpdates = [
    "title",
    "description",
    "instruction",
    "dueDate",
    "startDate",
    "taskPriority",
    "status",
    "category",
    "estimatedEffort",
    "matter",
    "matterType",
    "litigationDetailId",
    "customCaseReference",
    "tags",
  ];

  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) {
      task[key] = updates[key];
    }
  }

  // Add history entry if there were changes
  if (Object.keys(changes).length > 0) {
    await task.addHistoryEntry({
      action: "updated",
      description: "Task details updated",
      by: req.user.id,
      changes,
    });
  }

  await task.save();

  const updatedTask = await Task.findOne({ _id: taskId, firmId: req.firmId })
    .populate("createdBy", "firstName lastName email position")
    .populate("assignees.user", "firstName lastName email position")
    .populate("matter", "matterNumber title matterType status")
    .populate("litigationDetailId", "suitNo courtName courtNo")
    .populate("referenceDocuments");

  res.status(200).json({
    status: "success",
    message: "Task updated successfully",
    data: updatedTask,
  });
});
