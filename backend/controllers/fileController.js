// fileController.js
const multer = require("multer");
const path = require("path");
const mongoose = require("mongoose");
const File = require("../models/fileModel");
const Firm = require("../models/firmModel");
const r2Service = require("../services/r2Service");
const AppError = require("../utils/appError");

// Configure multer to use memory storage
const multerStorage = multer.memoryStorage();

// File filter function
const multerFilter = (req, file, cb) => {
  // Define allowed file types
  const allowedTypes = [
    // Documents
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/csv",
    // Images
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    // Archives
    "application/zip",
  ];

  // Also check by file extension for safety
  const allowedExtensions = [
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".ppt",
    ".pptx",
    ".txt",
    ".csv",
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".webp",
    ".zip",
  ];

  const fileExtension = path.extname(file.originalname).toLowerCase();

  if (
    allowedTypes.includes(file.mimetype) &&
    allowedExtensions.includes(fileExtension)
  ) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        `Invalid file type. File type ${file.mimetype} (${fileExtension}) is not allowed.`,
        400,
      ),
      false,
    );
  }
};

// Configure multer upload
const upload = multer({
  storage: multerStorage,
  fileFilter: multerFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 10, // Max 10 files
  },
});

// Middleware exports
exports.uploadSingle = upload.single("file");
exports.uploadMultiple = upload.array("files", 10); // Max 10 files
exports.uploadFields = upload.fields([
  { name: "documents", maxCount: 10 },
  { name: "images", maxCount: 5 },
]);

/**
 * Helper function to validate and sanitize entityId
 */
const validateEntityId = (entityId) => {
  if (!entityId || entityId === "undefined" || entityId === "null") {
    return null;
  }

  // Check if it's a valid MongoDB ObjectId
  if (mongoose.Types.ObjectId.isValid(entityId)) {
    return entityId;
  }

  return null;
};

const validateFileSignature = (file) => {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length < 4) {
    return false;
  }

  const bytes = file.buffer.subarray(0, 16);
  const ext = path.extname(file.originalname).toLowerCase();
  const pdf = bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const gif = bytes.subarray(0, 6).toString("ascii").startsWith("GIF8");
  const webp = bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP";
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b;

  if (ext === ".pdf") return pdf;
  if ([".png"].includes(ext)) return png;
  if ([".jpg", ".jpeg"].includes(ext)) return jpeg;
  if (ext === ".gif") return gif;
  if (ext === ".webp") return webp;
  if ([".docx", ".xlsx", ".pptx", ".zip"].includes(ext)) return zip;
  if ([".txt", ".csv"].includes(ext)) return true;

  // Legacy Office documents require the OLE Compound File signature.
  if ([".doc", ".xls", ".ppt"].includes(ext)) {
    return bytes.subarray(0, 8).equals(Buffer.from("d0cf11e0a1b11ae1", "hex"));
  }

  return false;
};

/**
 * Helper function to check storage limits
 */
const checkStorageLimit = async (firmId, fileSizeBytes) => {
  const firm = await Firm.findById(firmId);
  if (!firm) {
    throw new AppError("Firm not found", 404);
  }

  // Check if subscription is active
  if (!firm.isSubscriptionActive()) {
    throw new AppError(
      "Your subscription has expired. Please renew to upload files.",
      403,
    );
  }

  // Convert bytes to GB
  const fileSizeGB = fileSizeBytes / (1024 * 1024 * 1024);

  // Check storage limit
  if (!firm.hasStorageAvailable(fileSizeGB)) {
    throw new AppError(
      `Storage limit exceeded. You have ${(
        firm.limits.storageGB - firm.usage.storageUsedGB
      ).toFixed(2)}GB available.`,
      403,
    );
  }

  return firm;
};

/**
 * Helper function to update firm storage usage
 */
const updateFirmStorage = async (firmId, fileSizeBytes) => {
  const fileSizeGB = fileSizeBytes / (1024 * 1024 * 1024);

  // Use atomic $inc operation
  await Firm.findByIdAndUpdate(firmId, {
    $inc: { "usage.storageUsedGB": fileSizeGB },
  });

  // Clamp to 0 on deletion to avoid negative values
  if (fileSizeGB < 0) {
    await Firm.findByIdAndUpdate(firmId, [
      {
        $set: {
          "usage.storageUsedGB": {
            $max: [0, "$usage.storageUsedGB"],
          },
        },
      },
    ]);
  }
};

/**
 * Upload file controller
 */
exports.uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError("Please upload a file", 400));
    }
    if (!validateFileSignature(req.file)) {
      return next(new AppError("File content does not match its declared type", 400));
    }

    const {
      description,
      category = "general",
      entityType = "General",
      entityId,
      tags,
    } = req.body;

    // Check storage limit before uploading
    await checkStorageLimit(req.firmId, req.file.size);

    // Validate and sanitize entityId
    const validEntityId = validateEntityId(entityId);

    // Upload to R2
    const uploadResult = await r2Service.uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      {
        category,
        entityType,
        entityId: validEntityId,
        uploadedBy: req.user._id,
        firmId: req.firmId,
        metadata: {
          uploadType: "general",
          entityType,
          entityId: validEntityId,
          uploadedBy: req.user._id.toString(),
          firmId: req.firmId.toString(),
        },
      },
    );

    // Create file record in database
    const fileRecord = await File.create({
      firmId: req.firmId,
      fileName: req.file.originalname,
      originalName: req.file.originalname,
      objectKey: uploadResult.objectKey,
      bucket: uploadResult.bucket,
      storageProvider: uploadResult.storageProvider,
      fileUrl: uploadResult.fileUrl,
      presignedUrl: uploadResult.presignedUrl,
      uploadedBy: req.user._id,
      fileSize: req.file.size,
      fileType: path.extname(req.file.originalname).substring(1).toLowerCase(),
      mimeType: req.file.mimetype,
      description: description || "",
      category,
      entityType,
      entityId: validEntityId,
      tags: tags
        ? tags
            .split(",")
            .map((tag) => tag.trim())
            .filter((tag) => tag.length > 0)
        : [],
      metadata: {
        uploadType: "general",
        entityType,
        entityId: validEntityId,
        uploadedBy: req.user._id.toString(),
        originalName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
      },
    });

    // Update firm storage usage
    await updateFirmStorage(req.firmId, req.file.size);

    res.status(201).json({
      status: "success",
      data: {
        file: fileRecord,
      },
    });
  } catch (error) {
    console.error("Upload error:", error);

    // Handle Mongoose validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return next(
        new AppError(`Validation Error: ${messages.join(", ")}`, 400),
      );
    }

    next(new AppError(error.message || "File upload failed", 500));
  }
};

/**
 * Upload multiple files controller
 */
exports.uploadMultipleFiles = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next(new AppError("Please upload at least one file", 400));
    }
    const invalidFile = req.files.find((file) => !validateFileSignature(file));
    if (invalidFile) {
      return next(
        new AppError(
          `File content does not match its declared type: ${invalidFile.originalname}`,
          400,
        ),
      );
    }

    const {
      description,
      category = "general",
      entityType = "General",
      entityId,
      tags,
    } = req.body;

    // Calculate total file size
    const totalSize = req.files.reduce((sum, file) => sum + file.size, 0);

    // Check storage limit before uploading
    await checkStorageLimit(req.firmId, totalSize);

    // Validate entityId
    const validEntityId = validateEntityId(entityId);

    const uploadPromises = req.files.map(async (file, index) => {
      try {
        // Upload to R2
        const uploadResult = await r2Service.uploadFile(
          file.buffer,
          file.originalname,
          file.mimetype,
          {
            category,
            entityType,
            entityId: validEntityId,
            uploadedBy: req.user._id,
            firmId: req.firmId,
            metadata: {
              firmId: req.firmId.toString(),
            },
          },
        );

        // Create file record
        return await File.create({
          firmId: req.firmId,
          fileName: file.originalname,
          originalName: file.originalname,
          objectKey: uploadResult.objectKey,
          bucket: uploadResult.bucket,
          storageProvider: uploadResult.storageProvider,
          fileUrl: uploadResult.fileUrl,
          presignedUrl: uploadResult.presignedUrl,
          uploadedBy: req.user._id,
          fileSize: file.size,
          fileType: path.extname(file.originalname).substring(1).toLowerCase(),
          mimeType: file.mimetype,
          description: description || "",
          category,
          entityType,
          entityId: validEntityId,
          tags: tags
            ? tags
                .split(",")
                .map((tag) => tag.trim())
                .filter((tag) => tag.length > 0)
            : [],
          metadata: {
            uploadOrder: index + 1,
            totalFiles: req.files.length,
          },
        });
      } catch (fileError) {
        console.error(`Error uploading file ${file.originalname}:`, fileError);
        throw fileError;
      }
    });

    const fileRecords = await Promise.all(uploadPromises);

    // Update firm storage usage
    await updateFirmStorage(req.firmId, totalSize);

    res.status(201).json({
      status: "success",
      results: fileRecords.length,
      data: {
        files: fileRecords,
      },
    });
  } catch (error) {
    console.error("Multiple upload error:", error);

    // Handle Mongoose validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return next(
        new AppError(`Validation Error: ${messages.join(", ")}`, 400),
      );
    }

    next(new AppError(error.message || "Multiple file upload failed", 500));
  }
};

/**
 * Get file download URL
 */
exports.getFileDownloadUrl = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    // Check if file is deleted
    if (file.isDeleted) {
      return next(new AppError("This file has been deleted", 410));
    }

    // Generate presigned URL (valid for 1 hour)
    const downloadUrl = await r2Service.getPresignedUrl(file.objectKey, 3600);

    // Update presigned URL in database
    file.presignedUrl = downloadUrl;
    await file.save();

    // Increment download count asynchronously (don't wait for it)
    file
      .incrementDownloadCount()
      .catch((err) => console.error("Error incrementing download count:", err));

    res.status(200).json({
      status: "success",
      data: {
        downloadUrl,
        expiresIn: 3600,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSize: file.fileSize,
      },
    });
  } catch (error) {
    console.error("Get download URL error:", error);
    next(new AppError(error.message || "Failed to get download URL", 500));
  }
};

/**
 * Get file preview URL (longer expiration for external viewers)
 */
exports.getFilePreviewUrl = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    if (file.isDeleted) {
      return next(new AppError("This file has been deleted", 410));
    }

    // Generate presigned URL valid for 5 hours (Office Viewer needs longer expiration)
    const previewUrl = await r2Service.getPresignedUrl(file.objectKey, 18000);

    res.status(200).json({
      status: "success",
      data: {
        previewUrl,
        expiresIn: 18000,
        fileName: file.fileName,
        fileType: file.fileType,
        mimeType: file.mimeType,
      },
    });
  } catch (error) {
    console.error("Get preview URL error:", error);
    next(new AppError(error.message || "Failed to get preview URL", 500));
  }
};

// Reconstructed missing function
exports.getFileDownloadUrl = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    if (file.isDeleted) {
      return next(new AppError("This file has been deleted", 410));
    }

    // Generate presigned URL valid for 1 hour (3600 seconds)
    const downloadUrl = await r2Service.getPresignedUrl(file.objectKey, 3600);

    res.status(200).json({
      status: "success",
      data: {
        downloadUrl,
        expiresIn: 3600,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSize: file.fileSize, // Kept this exactly as it was in your snippet
      },
    });
  } catch (error) {
    console.error("Get download URL error:", error);
    next(new AppError(error.message || "Failed to get download URL", 500));
  }
};

/**
 * Get all files for an entity
 */
exports.getEntityFiles = async (req, res, next) => {
  try {
    const { entityType, entityId } = req.params;

    // If entityId is "null" or "undefined", return empty array
    if (!entityId || entityId === "null" || entityId === "undefined") {
      return res.status(200).json({
        status: "success",
        results: 0,
        data: {
          files: [],
        },
      });
    }

    const files = await File.getEntityFiles(req.firmId, entityType, entityId);

    res.status(200).json({
      status: "success",
      results: files.length,
      data: {
        files,
      },
    });
  } catch (error) {
    console.error("Get entity files error:", error);
    next(new AppError(error.message || "Failed to get entity files", 500));
  }
};

/**
 * Get user's files (general files)
 */
exports.getMyFiles = async (req, res, next) => {
  try {
    const {
      category,
      isArchived,
      search,
      sortBy = "createdAt",
      sortOrder = "desc",
      page = 1,
      limit = 50,
    } = req.query;

    const query = {
      firmId: req.firmId,
      uploadedBy: req.user._id,
      isDeleted: false,
    };

    // Filter by category if provided
    if (category && category !== "all") {
      query.category = category;
    }

    // Filter by archive status
    if (isArchived !== undefined) {
      query.isArchived = isArchived === "true";
    }

    // Search functionality
    if (search) {
      query.$or = [
        { fileName: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } },
      ];
    }

    // Get total count for pagination
    const totalFiles = await File.countDocuments(query);

    // Determine sort order
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === "desc" ? -1 : 1;

    // Pagination
    const skip = (page - 1) * limit;

    const files = await File.find(query)
      .populate("uploadedBy", "firstName lastName email avatar")
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    // Get statistics
    const stats = await File.aggregate([
      { $match: { ...query, isDeleted: false } },
      {
        $group: {
          _id: null,
          totalFiles: { $sum: 1 },
          totalSize: { $sum: "$fileSize" },
          categories: { $addToSet: "$category" },
        },
      },
    ]);

    const statistics = stats[0] || {
      totalFiles: 0,
      totalSize: 0,
      categories: [],
    };

    res.status(200).json({
      status: "success",
      results: files.length,
      total: totalFiles,
      page: parseInt(page),
      totalPages: Math.ceil(totalFiles / limit),
      data: {
        files,
        statistics: {
          ...statistics,
          totalSizeMB: (statistics.totalSize / (1024 * 1024)).toFixed(2),
        },
      },
    });
  } catch (error) {
    console.error("Get my files error:", error);
    next(new AppError(error.message || "Failed to get files", 500));
  }
};

/**
 * Delete file
 */
exports.deleteFile = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    // Check ownership or admin privileges
    if (
      file.uploadedBy.toString() !== req.user._id.toString() &&
      !req.user.isAdmin()
    ) {
      return next(
        new AppError("You do not have permission to delete this file", 403),
      );
    }

    // Store file size before deletion
    const fileSize = file.fileSize;

    // Soft delete in database
    await file.softDelete(req.user._id);

    // Update firm storage usage (decrease)
    await updateFirmStorage(req.firmId, -fileSize);

    // Note: We're not deleting from R2 to allow recovery if needed
    // If you want to delete from R2, uncomment the line below
    // await r2Service.deleteFile(file.objectKey);

    res.status(200).json({
      status: "success",
      message: "File deleted successfully",
      data: null,
    });
  } catch (error) {
    console.error("Delete file error:", error);
    next(new AppError(error.message || "Failed to delete file", 500));
  }
};

/**
 * Permanently delete file
 */
exports.permanentlyDeleteFile = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    // Only admins can permanently delete
    if (!req.user.isAdmin()) {
      return next(
        new AppError(
          "You do not have permission to permanently delete files",
          403,
        ),
      );
    }

    // Store file size before deletion
    const fileSize = file.fileSize;

    // Delete from R2
    await r2Service.deleteFile(file.objectKey);

    // Delete from database
    await File.findOneAndDelete({ _id: req.params.id, firmId: req.firmId });

    // Update firm storage usage (decrease)
    await updateFirmStorage(req.firmId, -fileSize);

    res.status(200).json({
      status: "success",
      message: "File permanently deleted",
      data: null,
    });
  } catch (error) {
    console.error("Permanently delete file error:", error);
    next(
      new AppError(error.message || "Failed to permanently delete file", 500),
    );
  }
};

/**
 * Archive/Unarchive file
 */
exports.toggleArchive = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    if (file.uploadedBy.toString() !== req.user._id.toString()) {
      return next(
        new AppError("You do not have permission to modify this file", 403),
      );
    }

    const updatedFile = file.isArchived
      ? await file.unarchive()
      : await file.archive();

    res.status(200).json({
      status: "success",
      data: {
        file: updatedFile,
      },
    });
  } catch (error) {
    console.error("Toggle archive error:", error);
    next(new AppError(error.message || "Failed to toggle archive status", 500));
  }
};

/**
 * Get user storage usage
 */
exports.getStorageUsage = async (req, res, next) => {
  try {
    // Get firm-wide storage usage
    const firmUsage = await File.getFirmStorageUsage(req.firmId);
    const firmUsageGB = firmUsage.totalSize / (1024 * 1024 * 1024);

    // Get user-specific storage usage (for display)
    const userUsage = await File.getUserStorageUsage(req.firmId, req.user._id);

    // Get firm limits
    const firm = await Firm.findById(req.firmId);
    const limits = firm
      ? {
          storageGB: firm.limits.storageGB,
          usedGB: firm.usage.storageUsedGB,
          availableGB: firm.limits.storageGB - firm.usage.storageUsedGB,
          plan: firm.subscription.plan,
        }
      : null;

    res.status(200).json({
      status: "success",
      data: {
        firm: {
          totalFiles: firmUsage.totalFiles || 0,
          storageUsedGB: parseFloat(firmUsageGB.toFixed(4)),
        },
        user: {
          totalFiles: userUsage.totalFiles || 0,
          totalSizeMB: ((userUsage.totalSize || 0) / (1024 * 1024)).toFixed(2),
        },
        limits,
      },
    });
  } catch (error) {
    console.error("Get storage usage error:", error);
    next(new AppError(error.message || "Failed to get storage usage", 500));
  }
};

/**
 * Upload task reference documents
 */
exports.uploadTaskReferenceDocuments = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next(new AppError("Please upload at least one file", 400));
    }

    const { taskId, description, tags } = req.body;

    if (!taskId) {
      return next(new AppError("Task ID is required", 400));
    }

    // Calculate total file size
    const totalSize = req.files.reduce((sum, file) => sum + file.size, 0);

    // Check storage limit
    await checkStorageLimit(req.firmId, totalSize);

    // Verify task exists and belongs to firm
    const Task = require("../models/taskModel");
    const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
    if (!task) {
      return next(new AppError("Task not found", 404));
    }

    const uploadPromises = req.files.map(async (file) => {
      const uploadResult = await r2Service.uploadFile(
        file.buffer,
        file.originalname,
        file.mimetype,
        {
          category: "task-document",
          entityType: "Task",
          entityId: taskId,
          uploadedBy: req.user._id,
          firmId: req.firmId,
          metadata: {
            uploadType: "task-reference",
            taskId: taskId,
            firmId: req.firmId.toString(),
          },
        },
      );

      // Create file record
      const fileRecord = await File.create({
        firmId: req.firmId,
        fileName: file.originalname,
        originalName: file.originalname,
        objectKey: uploadResult.objectKey,
        bucket: uploadResult.bucket,
        storageProvider: uploadResult.storageProvider,
        fileUrl: uploadResult.fileUrl,
        presignedUrl: uploadResult.presignedUrl,
        uploadedBy: req.user._id,
        fileSize: file.size,
        fileType: path.extname(file.originalname).substring(1).toLowerCase(),
        mimeType: file.mimetype,
        description: description || "",
        category: "task-document",
        entityType: "Task",
        entityId: taskId,
        tags: tags
          ? tags
              .split(",")
              .map((tag) => tag.trim())
              .filter((tag) => tag.length > 0)
          : [],
        metadata: {
          uploadType: "task-reference",
          taskId: taskId,
          taskTitle: task.title,
        },
      });

      // Add to task's reference documents
      await Task.findOneAndUpdate(
        { _id: taskId, firmId: req.firmId },
        { $addToSet: { referenceDocuments: fileRecord._id } },
      );

      return fileRecord;
    });

    const fileRecords = await Promise.all(uploadPromises);

    // Update firm storage usage
    await updateFirmStorage(req.firmId, totalSize);

    res.status(201).json({
      status: "success",
      results: fileRecords.length,
      data: {
        files: fileRecords,
      },
    });
  } catch (error) {
    console.error("Upload task reference error:", error);
    next(
      new AppError(
        error.message || "Failed to upload task reference documents",
        500,
      ),
    );
  }
};

/**
 * Upload task response documents
 */
exports.uploadTaskResponseDocuments = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next(new AppError("Please upload at least one file", 400));
    }

    const { taskId, responseId, description, tags } = req.body;

    if (!taskId || !responseId) {
      return next(new AppError("Task ID and Response ID are required", 400));
    }

    // Calculate total file size
    const totalSize = req.files.reduce((sum, file) => sum + file.size, 0);

    // Check storage limit
    await checkStorageLimit(req.firmId, totalSize);

    // Verify task and response exist and belong to firm
    const Task = require("../models/taskModel");
    const task = await Task.findOne({ _id: taskId, firmId: req.firmId });
    if (!task) {
      return next(new AppError("Task not found", 404));
    }

    const response = task.taskResponses.id(responseId);
    if (!response) {
      return next(new AppError("Task response not found", 404));
    }

    const uploadPromises = req.files.map(async (file) => {
      const uploadResult = await r2Service.uploadFile(
        file.buffer,
        file.originalname,
        file.mimetype,
        {
          category: "task-document",
          entityType: "Task",
          entityId: taskId,
          uploadedBy: req.user._id,
          firmId: req.firmId,
          metadata: {
            uploadType: "task-response",
            taskId: taskId,
            responseId: responseId,
            firmId: req.firmId.toString(),
          },
        },
      );

      // Create file record
      const fileRecord = await File.create({
        firmId: req.firmId,
        fileName: file.originalname,
        originalName: file.originalname,
        objectKey: uploadResult.objectKey,
        bucket: uploadResult.bucket,
        storageProvider: uploadResult.storageProvider,
        fileUrl: uploadResult.fileUrl,
        presignedUrl: uploadResult.presignedUrl,
        uploadedBy: req.user._id,
        fileSize: file.size,
        fileType: path.extname(file.originalname).substring(1).toLowerCase(),
        mimeType: file.mimetype,
        description: description || "",
        category: "task-document",
        entityType: "Task",
        entityId: taskId,
        tags: tags
          ? tags
              .split(",")
              .map((tag) => tag.trim())
              .filter((tag) => tag.length > 0)
          : [],
        metadata: {
          uploadType: "task-response",
          taskId: taskId,
          responseId: responseId,
          taskTitle: task.title,
        },
      });

      // Add to response documents
      response.documents.push(fileRecord._id);
      await task.save();

      return fileRecord;
    });

    const fileRecords = await Promise.all(uploadPromises);

    // Update firm storage usage
    await updateFirmStorage(req.firmId, totalSize);

    res.status(201).json({
      status: "success",
      results: fileRecords.length,
      data: {
        files: fileRecords,
      },
    });
  } catch (error) {
    console.error("Upload task response error:", error);
    next(
      new AppError(
        error.message || "Failed to upload task response documents",
        500,
      ),
    );
  }
};

/**
 * Bulk delete files
 */
exports.bulkDeleteFiles = async (req, res, next) => {
  try {
    const { fileIds } = req.body;

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return next(
        new AppError("Please provide an array of file IDs to delete", 400),
      );
    }

    // Get all files first to check permissions
    const files = await File.find({
      _id: { $in: fileIds },
      firmId: req.firmId,
    });

    // Check if user has permission to delete all files
    const unauthorizedFiles = files.filter(
      (file) =>
        file.uploadedBy.toString() !== req.user._id.toString() &&
        !req.user.isAdmin(),
    );

    if (unauthorizedFiles.length > 0) {
      return next(
        new AppError(
          `You don't have permission to delete ${unauthorizedFiles.length} file(s)`,
          403,
        ),
      );
    }

    // Calculate total size to be deleted
    const totalSize = files.reduce((sum, file) => sum + file.fileSize, 0);

    // Soft delete all files
    const deletePromises = files.map((file) => file.softDelete(req.user._id));
    await Promise.all(deletePromises);

    // Update firm storage usage (decrease)
    await updateFirmStorage(req.firmId, -totalSize);

    res.status(200).json({
      status: "success",
      message: `Successfully deleted ${files.length} file(s)`,
      data: {
        deletedCount: files.length,
      },
    });
  } catch (error) {
    console.error("Bulk delete error:", error);
    next(new AppError(error.message || "Failed to bulk delete files", 500));
  }
};

/**
 * Restore deleted file
 */
exports.restoreFile = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    if (file.uploadedBy.toString() !== req.user._id.toString()) {
      return next(
        new AppError("You do not have permission to restore this file", 403),
      );
    }

    // Store file size before restoration
    const fileSize = file.fileSize;

    // Restore file
    file.isDeleted = false;
    file.deletedAt = undefined;
    file.deletedBy = undefined;
    await file.save();

    // Update firm storage usage (increase)
    await updateFirmStorage(req.firmId, fileSize);

    res.status(200).json({
      status: "success",
      message: "File restored successfully",
      data: {
        file,
      },
    });
  } catch (error) {
    console.error("Restore file error:", error);
    next(new AppError(error.message || "Failed to restore file", 500));
  }
};

/**
 * Update file metadata
 */
exports.updateFile = async (req, res, next) => {
  try {
    const { description, category, tags } = req.body;
    const file = await File.findOne({
      _id: req.params.id,
      firmId: req.firmId,
    });

    if (!file) {
      return next(new AppError("File not found", 404));
    }

    if (file.uploadedBy.toString() !== req.user._id.toString()) {
      return next(
        new AppError("You do not have permission to update this file", 403),
      );
    }

    // Update fields if provided
    if (description !== undefined) file.description = description;
    if (category !== undefined) file.category = category;
    if (tags !== undefined) {
      file.tags = Array.isArray(tags)
        ? tags.map((tag) => tag.trim()).filter((tag) => tag.length > 0)
        : tags
            .split(",")
            .map((tag) => tag.trim())
            .filter((tag) => tag.length > 0);
    }

    await file.save();

    res.status(200).json({
      status: "success",
      message: "File updated successfully",
      data: {
        file,
      },
    });
  } catch (error) {
    console.error("Update file error:", error);
    next(new AppError(error.message || "Failed to update file", 500));
  }
};

/**
 * Get firm files (admin only)
 */
exports.getFirmFiles = async (req, res, next) => {
  try {
    // Only admins can view all firm files
    if (!req.user.isAdmin()) {
      return next(
        new AppError("You do not have permission to view all firm files", 403),
      );
    }

    const {
      category,
      entityType,
      isArchived,
      search,
      sortBy = "createdAt",
      sortOrder = "desc",
      page = 1,
      limit = 50,
    } = req.query;

    const query = {
      firmId: req.firmId,
      isDeleted: false,
    };

    if (category && category !== "all") {
      query.category = category;
    }

    if (entityType && entityType !== "all") {
      query.entityType = entityType;
    }

    if (isArchived !== undefined) {
      query.isArchived = isArchived === "true";
    }

    if (search) {
      query.$or = [
        { fileName: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } },
      ];
    }

    const totalFiles = await File.countDocuments(query);

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === "desc" ? -1 : 1;

    const skip = (page - 1) * limit;

    const files = await File.find(query)
      .populate("uploadedBy", "firstName lastName email avatar")
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      status: "success",
      results: files.length,
      total: totalFiles,
      page: parseInt(page),
      totalPages: Math.ceil(totalFiles / limit),
      data: {
        files,
      },
    });
  } catch (error) {
    console.error("Get firm files error:", error);
    next(new AppError(error.message || "Failed to get firm files", 500));
  }
};
