const PaginationServiceFactory = require("../services/PaginationServiceFactory");
const modelConfigs = require("../config/modelConfigs");
const Matter = require("../models/matterModel");
const { GeneralDetail } = require("../models/retainerAndGeneralDetailModel");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

const matterPaginationService = PaginationServiceFactory.createService(
  Matter,
  modelConfigs.Matter,
);

const readWorkType = (body, next) => {
  const payload =
    body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const unsupportedFields = Object.keys(payload).filter(
    (field) => field !== "serviceType",
  );
  if (unsupportedFields.length) {
    next(
      new AppError(
        `Unsupported general matter field(s): ${unsupportedFields.join(", ")}`,
        400,
      ),
    );
    return null;
  }

  const serviceType =
    typeof payload.serviceType === "string" ? payload.serviceType.trim() : "";
  if (serviceType.length < 2 || serviceType.length > 120) {
    next(new AppError("Work type must be between 2 and 120 characters", 400));
    return null;
  }

  return serviceType;
};

const populateMatter = {
  path: "matterId",
  select:
    "matterNumber officeFileNo title description natureOfMatter client accountOfficer status priority dateOpened expectedClosureDate actualClosureDate billingType estimatedValue currency",
  populate: [
    { path: "client", select: "firstName lastName email phone companyName" },
    {
      path: "accountOfficer",
      select: "firstName lastName email photo role",
    },
  ],
};

exports.getAllGeneralMatters = catchAsync(async (req, res) => {
  const {
    page = 1,
    limit = 50,
    sort = "-dateOpened",
    status,
    search,
    serviceType,
  } = req.query;

  const customFilter = { matterType: "general" };
  if (serviceType) {
    const details = await GeneralDetail.find({
      firmId: req.firmId,
      isDeleted: false,
      serviceType,
    }).select("matterId");
    customFilter._id = { $in: details.map(({ matterId }) => matterId) };
  }

  const result = await matterPaginationService.paginate(
    { page, limit, sort, status, search },
    customFilter,
    req.firmId,
  );

  const matters = result.data || [];
  if (matters.length) {
    const details = await GeneralDetail.find({
      matterId: { $in: matters.map(({ _id }) => _id) },
      firmId: req.firmId,
      isDeleted: false,
    })
      .select("matterId serviceType")
      .lean();
    const detailsByMatter = new Map(
      details.map((detail) => [detail.matterId.toString(), detail]),
    );
    result.data = matters.map((matter) => ({
      ...matter,
      generalDetail: detailsByMatter.get(matter._id.toString()) || null,
    }));
  }

  res.status(200).json({ status: "success", ...result });
});

exports.getGeneralStats = catchAsync(async (req, res) => {
  const [statusCounts, serviceCounts] = await Promise.all([
    Matter.aggregate([
      {
        $match: {
          firmId: req.firmId,
          matterType: "general",
          isDeleted: false,
        },
      },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    GeneralDetail.aggregate([
      { $match: { firmId: req.firmId, isDeleted: false } },
      { $group: { _id: "$serviceType", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 10 },
    ]),
  ]);

  const overview = statusCounts.reduce(
    (counts, { _id, count }) => {
      counts.total += count;
      counts[_id] = count;
      return counts;
    },
    { total: 0 },
  );

  res.status(200).json({
    status: "success",
    data: { overview, byServiceType: serviceCounts },
  });
});

exports.createGeneralDetails = catchAsync(async (req, res, next) => {
  const { matterId } = req.params;
  const serviceType = readWorkType(req.body, next);
  if (!serviceType) return;

  const matter = await Matter.findOne({
    _id: matterId,
    firmId: req.firmId,
    matterType: "general",
    isDeleted: false,
  }).select("_id");

  if (!matter) return next(new AppError("General matter not found", 404));

  let detail = await GeneralDetail.findOne({ matterId, firmId: req.firmId });
  const restoring = Boolean(detail?.isDeleted);
  if (detail && !detail.isDeleted) {
    return next(
      new AppError("General details already exist for this matter", 409),
    );
  }

  if (detail) {
    detail.serviceType = serviceType;
    detail.isDeleted = false;
    detail.deletedAt = undefined;
    detail.deletedBy = undefined;
    detail.lastModifiedBy = req.user._id;
  } else {
    detail = new GeneralDetail({
      matterId,
      firmId: req.firmId,
      serviceType,
      createdBy: req.user._id,
    });
  }

  await detail.save();
  await detail.populate(populateMatter);

  res.status(restoring ? 200 : 201).json({
    status: "success",
    data: { generalDetail: detail },
  });
});

exports.getGeneralDetails = catchAsync(async (req, res, next) => {
  const generalDetail = await GeneralDetail.findOne({
    matterId: req.params.matterId,
    firmId: req.firmId,
    isDeleted: false,
  })
    .populate(populateMatter)
    .populate("createdBy", "firstName lastName")
    .populate("lastModifiedBy", "firstName lastName");

  if (!generalDetail) {
    return next(new AppError("General matter details not found", 404));
  }

  res.status(200).json({
    status: "success",
    data: { generalDetail },
  });
});

exports.updateGeneralDetails = catchAsync(async (req, res, next) => {
  const serviceType = readWorkType(req.body, next);
  if (!serviceType) return;

  const generalDetail = await GeneralDetail.findOne({
    matterId: req.params.matterId,
    firmId: req.firmId,
    isDeleted: false,
  });
  if (!generalDetail) {
    return next(new AppError("General matter details not found", 404));
  }

  generalDetail.serviceType = serviceType;
  generalDetail.lastModifiedBy = req.user._id;
  await generalDetail.save();
  await generalDetail.populate(populateMatter);

  res.status(200).json({
    status: "success",
    data: { generalDetail },
  });
});
