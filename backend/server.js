const dotenv = require("dotenv").config({ path: "./config.env" });
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const cors = require("cors");
const xss = require("xss-clean");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const hpp = require("hpp");
const mongoSanitize = require("express-mongo-sanitize");
const cookieParser = require("cookie-parser");

// Route imports
const userRouter = require("./routes/userRoutes");
const matterRouter = require("./routes/mattersRoute");
const corporateRouter = require("./routes/corporateRoutes");
const litigationRouter = require("./routes/litigationRoutes");
const propertyRouter = require("./routes/propertyRoutes");
const retainerRouter = require("./routes/retainerRoutes");
const advisoryRouter = require("./routes/advisoryRoutes");
const generalRouter = require("./routes/generalRoutes");
const calendarRouter = require("./routes/calenderRoutes");
const taskRouter = require("./routes/taskRoutes");
const leaveRouter = require("./routes/leaveRoutes");
const invoiceRouter = require("./routes/invoiceRoutes");
const paymentRouter = require("./routes/paymentRoutes");
const fileRouter = require("./routes/fileRoutes");
const todoRoutes = require("./routes/todoRoutes");
const eventRouter = require("./routes/eventRoutes");
const notificationRouter = require("./routes/notificationRoutes");
const contactRouter = require("./routes/contactRoutes");
const noteRouter = require("./routes/noteRoutes");
const documentRecordRouter = require("./routes/documentRecordRoute");
const webhookRouter = require("./routes/webhookRoutes");
const auditLogRouter = require("./routes/auditLogRoutes");
const invitationRouter = require("./routes/invitationRoutes");
const { auditMiddleware } = require("./middleware/auditMiddleware");
const extractSubdomain = require("./middleware/subdomain");

const feeProtectorRouter = require("./routes/feeProtectorRoutes");
const deadlineRouter = require("./routes/deadlineRoutes");
const complianceRouter = require("./routes/complianceRoutes");
const watchdogRouter = require("./routes/watchdogRoutes");
const automationRouter = require("./routes/automationRoutes");
const cacComplianceRouter = require("./routes/cacComplianceRoutes");

const AppError = require("./utils/appError");
const errorController = require("./controllers/errorController");
const migrateLegacyMatterStatuses = require("./utils/migrateLegacyMatterStatuses");

// ============================================
// GLOBAL ERROR HANDLERS
// ============================================

/**
 * Handle Unhandled Promise Rejections
 * This prevents the server from crashing
 */
process.on("unhandledRejection", (err, promise) => {
  console.error("🚨 UNHANDLED PROMISE REJECTION:");
  console.error("Error Name:", err.name);
  console.error("Error Message:", err.message);
  console.error("Stack Trace:", err.stack);

  // Don't crash the server - just log the error
  if (process.env.NODE_ENV === "development") {
    console.error("Full Error Object:", err);
  }

  // Optionally send alert to monitoring service (Sentry, etc.)
  // sendErrorToMonitoring(err);

  // DON'T EXIT THE PROCESS - Keep server running
  console.log("⚠️ Server continuing to run despite error...");
});

/**
 * Handle Uncaught Exceptions
 */
process.on("uncaughtException", (err) => {
  console.error("🚨 UNCAUGHT EXCEPTION:");
  console.error("Error Name:", err.name);
  console.error("Error Message:", err.message);
  console.error("Stack Trace:", err.stack);

  // For uncaught exceptions, it's safer to restart
  // But we'll try to shut down gracefully
  console.log("⚠️ Attempting graceful shutdown...");

  // Give pending requests time to complete
  setTimeout(() => {
    process.exit(1);
  }, 3000);
});

/**
 * Handle SIGTERM (graceful shutdown)
 */
process.on("SIGTERM", () => {
  console.log("👋 SIGTERM RECEIVED. Shutting down gracefully...");
  server.close(() => {
    console.log("💥 Process terminated!");
    process.exit(0);
  });
});

// Handle SIGINT (Ctrl+C)
process.on("SIGINT", () => {
  console.log("👋 SIGINT RECEIVED. Shutting down gracefully...");
  server.close(() => {
    console.log("💥 Process terminated!");
    process.exit(0);
  });
});

// ============================================
// EXPRESS APP SETUP
// ============================================

// Initialize Express app
const app = express();

// MongoDB configuration
mongoose.set("strictPopulate", false);
mongoose.set("strictQuery", true);

// Enable trust proxy
app.set("trust proxy", 1);

// Security middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
  }),
);

// CORS configuration
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://case-master-app.vercel.app",
      process.env.FRONTEND_URL, // Add from environment variable
    ].filter(Boolean), // Remove any undefined values
    methods: ["GET", "POST", "PATCH", "DELETE", "PUT"],
    credentials: true,
    optionsSuccessStatus: 200,
  }),
);

const allowedOrigins = new Set(
  [
    "http://localhost:5173",
    "https://case-master-app.vercel.app",
    process.env.FRONTEND_URL,
  ].filter(Boolean),
);

// Browser cookie authentication requires an explicit origin check for state
// changing requests. This supplements CORS and blocks cross-site mutations
// even when a browser sends credentials.
app.use((req, res, next) => {
  if (process.env.NODE_ENV !== "production") return next();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();

  const origin = req.get("origin");
  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({
      status: "error",
      message: "Cross-origin request rejected",
    });
  }

  next();
});

app.use((req, res, next) => {
  if (req.query.limit) {
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
      req.query.limit = 1;
    } else {
      req.query.limit = Math.min(parsedLimit, 100);
    }
  }
  next();
});

// Body parsers
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(express.json({ limit: "10mb" }));

// Cookie parser
app.use(cookieParser());

// Data sanitization
app.use(mongoSanitize());
app.use(xss());
app.use(
  hpp({
    whitelist: [
      // Add fields that can have multiple parameters
      "duration",
      "ratingsQuantity",
      "ratingsAverage",
      "maxGroupSize",
      "difficulty",
      "price",
    ],
  }),
);

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// Set up Pug as the view engine
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

// Logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined")); // More detailed in production
}

// ==========================================
// RATE LIMITERS
// ==========================================

// 1. ✅ GENERAL API Limiter (Very Lenient for Authenticated Routes)
const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // 300 requests per 15 minutes (very lenient)
  message: {
    success: false,
    message: "Too many requests. Please slow down.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  // ✅ Skip rate limiting for authenticated users
  skip: (req) => {
    // If user is authenticated (has token), skip rate limiting
    // These routes are already protected by authentication middleware
    const hasAuth = req.headers.authorization || req.cookies?.token;
    return !!hasAuth;
  },
  handler: (req, res) => {
    console.log(`⚠️  Rate limit hit: ${req.method} ${req.path} from ${req.ip}`);
    res.status(429).json({
      success: false,
      message: "Too many requests. Please try again in a few minutes.",
    });
  },
});

// 2. ✅ STRICT Auth Limiter (For Login/Register Only)
const strictAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Only 10 attempts for login/register
  message: {
    success: false,
    message:
      "Too many authentication attempts. Please try again in 15 minutes.",
  },
  skipSuccessfulRequests: true, // Don't count successful logins
  handler: (req, res) => {
    console.log(
      `🔒 Auth rate limit hit: ${req.method} ${req.path} from ${req.ip}`,
    );
    res.status(429).json({
      success: false,
      message: "Too many login attempts. Please wait 15 minutes.",
    });
  },
});

// 3. ✅ LENIENT 2FA Limiter
const twoFactorLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10, // 10 attempts for code entry
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Too many verification attempts. Please wait 10 minutes.",
  },
  handler: (req, res) => {
    console.log(
      `🔐 2FA rate limit hit: ${req.method} ${req.path} from ${req.ip}`,
    );
    res.status(429).json({
      success: false,
      message:
        "Too many verification attempts. Request a new code or wait 10 minutes.",
    });
  },
});

// 4. Rate limiting opt-out
//
// Rate limiting used to be skipped whenever NODE_ENV === "development". That is
// dangerous, because config.env sets NODE_ENV=development — which silently
// disabled brute-force protection on /login, /forgotpassword and the 2FA
// endpoints on any deployment that shipped that config file. Rate limiting is
// now on by default and can only be turned off with an explicit
// DISABLE_RATE_LIMIT=true, so forgetting to set NODE_ENV=production can no
// longer remove the protection.
const rateLimitingDisabled =
  String(process.env.DISABLE_RATE_LIMIT).toLowerCase() === "true";

if (rateLimitingDisabled) {
  console.warn(
    "\x1b[41m%s\x1b[0m",
    "⚠️  RATE LIMITING DISABLED BY DISABLE_RATE_LIMIT=true — do not run this in production",
  );
}

// ==========================================
// APPLY RATE LIMITERS TO ROUTES
// ==========================================

if (!rateLimitingDisabled) {
  // General API limiter (lenient, skips authenticated users)
  app.use("/api/v1/", generalApiLimiter);

  // Strict limiter for authentication endpoints
  app.post("/api/v1/users/login", strictAuthLimiter);
  app.post("/api/v1/users/register", strictAuthLimiter);
  app.post("/api/v1/users/forgotpassword", strictAuthLimiter);

  // Lenient limiter for 2FA
  app.post("/api/v1/users/loginWithCode/:email", twoFactorLimiter);
  app.post("/api/v1/users/sendLoginCode/:email", twoFactorLimiter);
}

// ==========================================
// ERROR HANDLER FOR RATE LIMIT
// ==========================================

app.use((err, req, res, next) => {
  if (err.status === 429) {
    console.log(`❌ Rate limit error: ${req.method} ${req.path}`);
    return res.status(429).json({
      success: false,
      message: "Too many requests. Please slow down.",
    });
  }
  next(err);
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Server is healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// Subdomain extraction middleware (for multi-tenant)
app.use(extractSubdomain);

// API routes
app.use("/api/v1/users", userRouter);
app.use("/api/v1/matters", matterRouter);
app.use("/api/v1/litigation", litigationRouter);
app.use("/api/v1/corporate", corporateRouter);
app.use("/api/v1/property", propertyRouter);
app.use("/api/v1/retainers", retainerRouter);
app.use("/api/v1/advisory", advisoryRouter);
app.use("/api/v1/general", generalRouter);
app.use("/api/v1/calendar", calendarRouter);
app.use("/api/v1/tasks", taskRouter);
app.use("/api/v1/leaves", leaveRouter);
app.use("/api/v1/invoices", invoiceRouter);
app.use("/api/v1/payments", paymentRouter);
app.use("/api/v1/notifications", notificationRouter);
app.use("/api/v1/files", fileRouter);
app.use("/api/v1/todos", todoRoutes);
app.use("/api/v1/contacts", contactRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/notes", noteRouter);
app.use("/api/v1/documentRecord", documentRecordRouter);
app.use("/api/v1/webhooks", webhookRouter);
app.use("/api/v1/audit-logs", auditLogRouter);
app.use("/api/v1/invitations", invitationRouter);
app.use("/api/v1/templates", require("./routes/templateRoutes"));
app.use("/api/v1/fee-protector", feeProtectorRouter);
app.use("/api/v1/deadlines", deadlineRouter);
app.use("/api/v1/compliance", complianceRouter);
app.use("/api/v1/watchdog", watchdogRouter);
app.use("/api/v1/automations", automationRouter);
app.use("/api/v1/cac-compliance", cacComplianceRouter);

// Platform admin routes
app.use("/api/v1/platform", require("./routes/platformAdminRoutes"));

// ==========================================
// HEALTH CHECK ENDPOINT
// ==========================================
app.get("/health", async (req, res) => {
  const healthcheck = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: "LawMaster API",
    version: "1.0.0",
    region: "Nigeria (Africa/Lagos)",
    checks: {
      database: "unknown",
      memory: "unknown",
    },
  };

  try {
    // Check database connection
    const dbState = mongoose.connection.readyState;
    healthcheck.checks.database = dbState === 1 ? "connected" : "disconnected";

    // Check memory usage
    const memUsage = process.memoryUsage();
    healthcheck.checks.memory = {
      used: Math.round(memUsage.heapUsed / 1024 / 1024) + " MB",
      total: Math.round(memUsage.heapTotal / 1024 / 1024) + " MB",
    };

    healthcheck.status = dbState === 1 ? "healthy" : "unhealthy";

    res.status(dbState === 1 ? 200 : 503).json(healthcheck);
  } catch (error) {
    healthcheck.status = "unhealthy";
    healthcheck.error = error.message;
    res.status(503).json(healthcheck);
  }
});

// Simple JSON health check (for load balancers)
app.get("/health/json", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Welcome to Case Master API",
    version: "1.0.0",
    documentation: process.env.API_DOCS_URL || "Not available",
  });
});

// Handle 404 errors - MUST be after all routes
app.all("*", (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server`, 404));
});

// Custom error handling middleware for specific errors
app.use((err, req, res, next) => {
  console.error("🔥 Express Error Handler:");
  console.error("Error:", err.message);
  console.error("Stack:", err.stack);

  // Handle specific error types
  if (err.name === "TimeoutError") {
    return res.status(408).json({
      status: "error",
      message:
        "Request timeout. Please try again with a smaller file or check your connection.",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }

  if (err.name === "MulterError") {
    return res.status(400).json({
      status: "error",
      message: `File upload error: ${err.message}`,
    });
  }

  if (err.message?.includes("Cloudinary")) {
    return res.status(502).json({
      status: "error",
      message:
        "File storage service is temporarily unavailable. Please try again later.",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }

  // Pass to main error controller
  next(err);
});

// Main error handling middleware (MUST be last)
app.use(errorController);

// ============================================
// DATABASE CONNECTION & SERVER STARTUP
// ============================================

// Determine the environment
const isProduction = process.env.NODE_ENV === "production";

// Validate required environment variables
const requiredEnvVars = [
  "DATABASE",
  "DATABASE_PASSWORD",
  "JWT_SECRET",
  "ENCRYPTION_KEY",
];
if (isProduction) {
  requiredEnvVars.forEach((envVar) => {
    if (!process.env[envVar]) {
      console.error(`❌ Missing required environment variable: ${envVar}`);
      process.exit(1);
    }
  });
}

// Database connection strings
const DB_PROD = process.env.DATABASE?.replace(
  "<PASSWORD>",
  process.env.DATABASE_PASSWORD,
);

const DB_DEV =
  process.env.DATABASE_LOCAL || "mongodb://localhost:27017/case-master";

const DB = isProduction ? DB_PROD : DB_DEV;

if (!DB) {
  console.error("❌ No database connection string configured");
  process.exit(1);
}

// Database connection with retry logic
const connectWithRetry = async (retries = 5, delay = 5000) => {
  try {
    await mongoose.connect(DB, {
      serverSelectionTimeoutMS: 60000, //
      connectTimeoutMS: 60000,
      socketTimeoutMS: 45000,
      maxPoolSize: 50,
      retryWrites: true,
      retryReads: true,
    });
    console.log(
      `✅ Database connected (${isProduction ? "production" : "development"})`,
    );
  } catch (err) {
    console.error(
      `❌ Database connection failed (attempt ${6 - retries}/5):`,
      err.message,
    );

    if (retries > 0) {
      console.log(`🔄 Retrying connection in ${delay / 1000} seconds...`);
      setTimeout(() => connectWithRetry(retries - 1, delay), delay);
    } else {
      console.error("💥 Maximum connection retries reached. Exiting...");
      process.exit(1);
    }
  }
};

// Connect to database
connectWithRetry();

// Start reminder service after database connection
mongoose.connection.once("open", async () => {
  try {
    const migratedCount = await migrateLegacyMatterStatuses();
    if (migratedCount > 0) {
      console.log(
        `✅ Migrated ${migratedCount} legacy matter status/outcome record(s)`,
      );
    }
  } catch (error) {
    console.error("❌ Failed to migrate legacy matter statuses:", error);
    process.exit(1);
    return;
  }

  console.log("✅ Database connected, starting services...");

  // Start CAC Compliance Scheduler
  try {
    const cacScheduler = require("./services/cacScheduler");
    cacScheduler.start();
    console.log("✅ CAC Compliance Scheduler started");
  } catch (error) {
    console.error(
      "❌ Failed to start CAC Compliance Scheduler:",
      error.message,
    );
  }

  // Start the reminder service (checks every minute)
  try {
    const reminderService = require("./services/reminderService");
    reminderService.start(60000); // Check every 60 seconds
    console.log("✅ Reminder service started");
  } catch (error) {
    console.error("❌ Failed to start reminder service:", error.message);
  }

  // Initialize Premium Features Cron Jobs
  try {
    const { initDeadlineCronJobs } = require("./utils/deadlineCronJobs");
    const { initComplianceCronJobs } = require("./utils/complianceCronJobs");
    const { initWatchdogCronJobs } = require("./utils/watchdogCronJobs");

    initDeadlineCronJobs();
    initComplianceCronJobs();
    initWatchdogCronJobs();

    console.log("✅ Premium Features Cron Jobs initialized");
  } catch (error) {
    console.error(
      "❌ Failed to initialize Premium Features Cron Jobs:",
      error.message,
    );
  }
});

// Server startup
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`
🚀 Server started successfully!
📍 Port: ${PORT}
🌍 Environment: ${process.env.NODE_ENV || "development"}
📅 Started at: ${new Date().toISOString()}
  `);
});

// Handle server errors
server.on("error", (err) => {
  console.error("❌ Server error:", err);
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use`);
  }
});

// Export app for testing
module.exports = app;
