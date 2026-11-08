// ============================================
// CORPORATE CONSTANTS
// ============================================

// Transaction types supported by the corporate matter model
export const TRANSACTION_TYPES = [
  {
    value: "merger_acquisition",
    label: "Merger & Acquisition",
    icon: "🤝",
    color: "blue",
  },
  {
    value: "company_incorporation",
    label: "Company Incorporation",
    icon: "🏢",
    color: "green",
  },
  {
    value: "cac_filing",
    label: "CAC Filing / Company Changes",
    icon: "📑",
    color: "cyan",
  },
  {
    value: "joint_venture",
    label: "Joint Venture",
    icon: "🔗",
    color: "purple",
  },
  {
    value: "shareholder_agreement",
    label: "Shareholder Agreement",
    icon: "📄",
    color: "orange",
  },
  {
    value: "corporate_governance",
    label: "Corporate Governance",
    icon: "⚖️",
    color: "cyan",
  },
  {
    value: "securities_offering",
    label: "Securities Offering",
    icon: "📈",
    color: "magenta",
  },
  {
    value: "private_equity",
    label: "Private Equity",
    icon: "💼",
    color: "gold",
  },
  {
    value: "venture_capital",
    label: "Venture Capital",
    icon: "🚀",
    color: "lime",
  },
  {
    value: "debt_financing",
    label: "Debt Financing",
    icon: "💰",
    color: "red",
  },
  {
    value: "restructuring",
    label: "Restructuring",
    icon: "🔄",
    color: "volcano",
  },
  { value: "insolvency", label: "Insolvency", icon: "📉", color: "grey" },
  {
    value: "corporate_compliance",
    label: "Corporate Compliance",
    icon: "✅",
    color: "geekblue",
  },
  {
    value: "board_advisory",
    label: "Board Advisory",
    icon: "👔",
    color: "purple",
  },
  {
    value: "share_purchase",
    label: "Share Purchase",
    icon: "📊",
    color: "blue",
  },
  {
    value: "asset_purchase",
    label: "Asset Purchase",
    icon: "🏗️",
    color: "orange",
  },
  { value: "divestiture", label: "Divestiture", icon: "📤", color: "red" },
  {
    value: "partnership_formation",
    label: "Partnership Formation",
    icon: "🤝",
    color: "green",
  },
  {
    value: "franchise_agreement",
    label: "Franchise Agreement",
    icon: "🏪",
    color: "gold",
  },
  {
    value: "distribution_agreement",
    label: "Distribution Agreement",
    icon: "🚚",
    color: "cyan",
  },
  { value: "licensing", label: "Licensing", icon: "📜", color: "magenta" },
  { value: "other", label: "Other", icon: "📋", color: "default" },
];

const CORPORATE_TRANSACTION_SECTIONS = {
  shareCapital: [
    "company_incorporation",
    "cac_filing",
    "merger_acquisition",
    "shareholder_agreement",
    "securities_offering",
    "private_equity",
    "venture_capital",
    "restructuring",
    "share_purchase",
  ],
  transactionTerms: [
    "merger_acquisition",
    "joint_venture",
    "shareholder_agreement",
    "securities_offering",
    "private_equity",
    "venture_capital",
    "debt_financing",
    "restructuring",
    "insolvency",
    "share_purchase",
    "asset_purchase",
    "divestiture",
    "partnership_formation",
    "franchise_agreement",
    "distribution_agreement",
    "licensing",
    "other",
  ],
  dueDiligence: [
    "merger_acquisition",
    "joint_venture",
    "securities_offering",
    "private_equity",
    "venture_capital",
    "debt_financing",
    "restructuring",
    "insolvency",
    "share_purchase",
    "asset_purchase",
    "divestiture",
  ],
  governance: [
    "company_incorporation",
    "cac_filing",
    "merger_acquisition",
    "joint_venture",
    "shareholder_agreement",
    "corporate_governance",
    "securities_offering",
    "private_equity",
    "venture_capital",
    "restructuring",
    "corporate_compliance",
    "board_advisory",
  ],
};

const CORPORATE_TRANSACTION_DESCRIPTIONS = {
  merger_acquisition: "Capture the target or parties, deal terms, due diligence and closing timeline.",
  company_incorporation: "Record the proposed or registered entity, CAC details, share capital and initial governance.",
  cac_filing: "Specify the CAC filing or company change, such as annual returns, a director change or a registered-office update.",
  joint_venture: "Capture the venture parties, contribution and governance terms, due diligence and completion milestones.",
  shareholder_agreement: "Record the company, ownership structure, shareholder rights and relevant funding or transfer terms.",
  corporate_governance: "Focus on the board, company secretary and governance code applicable to the company or sector.",
  securities_offering: "Capture the issuer, share capital, offer terms, regulatory approvals and due diligence.",
  private_equity: "Record the investment company, ownership, deal terms, due diligence and governance arrangements.",
  venture_capital: "Record the company, investment terms, ownership, due diligence and investor rights.",
  debt_financing: "Capture the borrower, facility terms, conditions precedent and any required approvals.",
  restructuring: "Record the company, restructuring steps, affected capital, due diligence and completion obligations.",
  insolvency: "Capture the entity, insolvency process, key parties, due diligence and critical deadlines.",
  corporate_compliance: "Focus on the company, applicable compliance obligations and any sector-specific governance requirements.",
  board_advisory: "Focus on board composition, company secretary and the governance advice being provided.",
  share_purchase: "Capture the company, shares being transferred, price, due diligence and completion timeline.",
  asset_purchase: "Capture the parties, assets, price, due diligence and transfer milestones.",
  divestiture: "Record the assets or business being disposed of, transaction terms, approvals and closing steps.",
  partnership_formation: "Capture the proposed partners, contributions, sharing arrangements and formation milestones.",
  franchise_agreement: "Record the parties, commercial terms, duration and key obligations.",
  distribution_agreement: "Record the parties, territory, commercial terms and key obligations.",
  licensing: "Record the parties, licensed rights, commercial terms, duration and approvals where applicable.",
  other: "Describe the corporate transaction and complete only the sections that apply.",
};

export const getCorporateTransactionSections = (transactionType) =>
  Object.fromEntries(
    Object.entries(CORPORATE_TRANSACTION_SECTIONS).map(([section, types]) => [
      section,
      types.includes(transactionType),
    ]),
  );

export const getCorporateTransactionDescription = (transactionType) =>
  CORPORATE_TRANSACTION_DESCRIPTIONS[transactionType] || "";

// Entity Types
export const ENTITY_TYPES = [
  { value: "company", label: "Company", icon: "🏢" },
  { value: "individual", label: "Individual", icon: "👤" },
  { value: "partnership", label: "Partnership", icon: "🤝" },
  { value: "trust", label: "Trust", icon: "🏛️" },
  { value: "government", label: "Government Entity", icon: "🏛️" },
];

// Company and registered-entity forms, including legacy values
export const COMPANY_TYPES = [
  {
    value: "private_limited",
    label: "Private Company Limited by Shares",
    short: "Private Ltd",
  },
  { value: "public_limited", label: "Public Company Limited by Shares", short: "PLC" },
  {
    value: "company_limited_by_guarantee",
    label: "Company Limited by Guarantee",
    short: "Company Limited by Guarantee",
  },
  { value: "unlimited", label: "Unlimited Company", short: "Unlimited" },
  {
    value: "limited_liability_partnership",
    label: "Limited Liability Partnership",
    short: "LLP",
  },
  {
    value: "limited_partnership",
    label: "Limited Partnership",
    short: "LP",
  },
  { value: "partnership", label: "Partnership", short: "Partnership" },
  {
    value: "sole_proprietorship",
    label: "Sole Proprietorship",
    short: "Sole Prop",
  },
  {
    value: "incorporated_trustees",
    label: "Incorporated Trustees",
    short: "Inc Trustees",
  },
  { value: "business_name", label: "Business Name", short: "Business" },
  { value: "foreign_company", label: "Foreign Company", short: "Foreign" },
];

// Payment Structure
export const PAYMENT_STRUCTURES = [
  { value: "lump_sum", label: "Lump Sum", icon: "💵" },
  { value: "installments", label: "Installments", icon: "📊" },
  { value: "milestone_based", label: "Milestone-Based", icon: "🎯" },
  { value: "other", label: "Other", icon: "📋" },
];

// Milestone Status
export const MILESTONE_STATUS = [
  { value: "pending", label: "Pending", color: "blue" },
  { value: "in-progress", label: "In Progress", color: "orange" },
  { value: "completed", label: "Completed", color: "green" },
  { value: "overdue", label: "Overdue", color: "red" },
];

// Due Diligence Status
export const DUE_DILIGENCE_STATUS = [
  { value: "not-started", label: "Not Started", color: "default" },
  { value: "in-progress", label: "In Progress", color: "blue" },
  { value: "completed", label: "Completed", color: "green" },
  { value: "waived", label: "Waived", color: "grey" },
];

// Regulatory Approval Status
export const APPROVAL_STATUS = [
  { value: "pending", label: "Pending", color: "blue" },
  { value: "approved", label: "Approved", color: "green" },
  { value: "rejected", label: "Rejected", color: "red" },
  { value: "not-required", label: "Not Required", color: "grey" },
];

// Regulatory Authorities (Nigerian authorities)
export const REGULATORY_AUTHORITIES = [
  {
    value: "SEC",
    label: "Securities and Exchange Commission (SEC)",
    short: "SEC",
  },
  { value: "CAC", label: "Corporate Affairs Commission (CAC)", short: "CAC" },
  {
    value: "FRCN",
    label: "Financial Reporting Council of Nigeria (FRCN)",
    short: "FRCN",
  },
  {
    value: "FCCPC",
    label: "Federal Competition & Consumer Protection Commission",
    short: "FCCPC",
  },
  { value: "CBN", label: "Central Bank of Nigeria (CBN)", short: "CBN" },
  {
    value: "NAICOM",
    label: "National Insurance Commission (NAICOM)",
    short: "NAICOM",
  },
  {
    value: "PENCOM",
    label: "National Pension Commission (PENCOM)",
    short: "PENCOM",
  },
  { value: "NSE", label: "Nigerian Stock Exchange (NSE)", short: "NSE" },
  {
    value: "NERC",
    label: "Nigerian Electricity Regulatory Commission",
    short: "NERC",
  },
  { value: "NCC", label: "Nigerian Communications Commission", short: "NCC" },
  {
    value: "NOTAP",
    label: "National Office for Technology Acquisition and Promotion",
    short: "NOTAP",
  },
  { value: "FME", label: "Federal Ministry of Environment", short: "FME" },
  {
    value: "NIPC",
    label: "Nigerian Investment Promotion Commission",
    short: "NIPC",
  },
  { value: "Other", label: "Other Regulatory Authority", short: "Other" },
];

// Agreement Status
export const AGREEMENT_STATUS = [
  { value: "draft", label: "Draft", color: "default" },
  { value: "under-review", label: "Under Review", color: "blue" },
  { value: "executed", label: "Executed", color: "green" },
  { value: "terminated", label: "Terminated", color: "red" },
];

// Compliance Status
export const COMPLIANCE_STATUS = [
  { value: "pending", label: "Pending", color: "blue" },
  { value: "met", label: "Met", color: "green" },
  { value: "overdue", label: "Overdue", color: "red" },
  { value: "waived", label: "Waived", color: "grey" },
];

// Risk Severity
export const RISK_SEVERITY = [
  { value: "low", label: "Low", color: "green" },
  { value: "medium", label: "Medium", color: "orange" },
  { value: "high", label: "High", color: "red" },
  { value: "critical", label: "Critical", color: "volcano" },
];

// Risk Status
export const RISK_STATUS = [
  { value: "open", label: "Open", color: "red" },
  { value: "mitigated", label: "Mitigated", color: "orange" },
  { value: "accepted", label: "Accepted", color: "blue" },
  { value: "closed", label: "Closed", color: "green" },
];

// Post-Completion Obligation Status
export const OBLIGATION_STATUS = [
  { value: "pending", label: "Pending", color: "blue" },
  { value: "completed", label: "Completed", color: "green" },
  { value: "overdue", label: "Overdue", color: "red" },
];

// Agreement Types
export const AGREEMENT_TYPES = [
  "Share Purchase Agreement",
  "Asset Purchase Agreement",
  "Merger Agreement",
  "Joint Venture Agreement",
  "Shareholders Agreement",
  "Subscription Agreement",
  "Underwriting Agreement",
  "Loan Agreement",
  "Security Agreement",
  "Franchise Agreement",
  "Distribution Agreement",
  "License Agreement",
  "Non-Disclosure Agreement",
  "Service Agreement",
  "Management Agreement",
  "Escrow Agreement",
  "Other",
];

// Legal Opinion Types
export const OPINION_TYPES = [
  "Tax Opinion",
  "Regulatory Opinion",
  "Legal Due Diligence Opinion",
  "Title Opinion",
  "Corporate Opinion",
  "Compliance Opinion",
  "IP Opinion",
  "Labor Opinion",
  "Environmental Opinion",
  "Other",
];

// Nigerian States and FCT (for registered-office location)
export const NIGERIAN_STATES = [
  { value: "abia", label: "Abia" },
  { value: "adamawa", label: "Adamawa" },
  { value: "akwa-ibom", label: "Akwa Ibom" },
  { value: "anambra", label: "Anambra" },
  { value: "bauchi", label: "Bauchi" },
  { value: "bayelsa", label: "Bayelsa" },
  { value: "benue", label: "Benue" },
  { value: "borno", label: "Borno" },
  { value: "cross-river", label: "Cross River" },
  { value: "delta", label: "Delta" },
  { value: "ebonyi", label: "Ebonyi" },
  { value: "edo", label: "Edo" },
  { value: "ekiti", label: "Ekiti" },
  { value: "enugu", label: "Enugu" },
  { value: "fct", label: "Federal Capital Territory" },
  { value: "gombe", label: "Gombe" },
  { value: "imo", label: "Imo" },
  { value: "jigawa", label: "Jigawa" },
  { value: "kaduna", label: "Kaduna" },
  { value: "kano", label: "Kano" },
  { value: "katsina", label: "Katsina" },
  { value: "kebbi", label: "Kebbi" },
  { value: "kogi", label: "Kogi" },
  { value: "kwara", label: "Kwara" },
  { value: "lagos", label: "Lagos" },
  { value: "nasarawa", label: "Nasarawa" },
  { value: "niger", label: "Niger" },
  { value: "ogun", label: "Ogun" },
  { value: "ondo", label: "Ondo" },
  { value: "osun", label: "Osun" },
  { value: "oyo", label: "Oyo" },
  { value: "plateau", label: "Plateau" },
  { value: "rivers", label: "Rivers" },
  { value: "sokoto", label: "Sokoto" },
  { value: "taraba", label: "Taraba" },
  { value: "yobe", label: "Yobe" },
  { value: "zamfara", label: "Zamfara" },
];

export const getCorporateLocationDetails = (
  incorporationJurisdiction,
  registeredOfficeState,
) => {
  const legacyStateName = incorporationJurisdiction
    ?.replace(/ State, Nigeria$/i, "")
    .replace(/, Nigeria$/i, "")
    .trim()
    .toLowerCase();
  const legacyState = NIGERIAN_STATES.find(
    (state) => state.label.toLowerCase() === legacyStateName,
  );

  return {
    incorporationJurisdiction: legacyState
      ? "Nigeria"
      : incorporationJurisdiction,
    registeredOfficeState: registeredOfficeState || legacyState?.label,
  };
};

// Common Currencies
export const CURRENCIES = [
  { value: "NGN", label: "Nigerian Naira (₦)", symbol: "₦" },
  { value: "USD", label: "US Dollar ($)", symbol: "$" },
  { value: "GBP", label: "British Pound (£)", symbol: "£" },
  { value: "EUR", label: "Euro (€)", symbol: "€" },
  { value: "ZAR", label: "South African Rand (R)", symbol: "R" },
  { value: "GHS", label: "Ghanaian Cedi (₵)", symbol: "₵" },
  { value: "KES", label: "Kenyan Shilling (KSh)", symbol: "KSh" },
];

// Date Format
export const DATE_FORMAT = "DD/MM/YYYY";
export const DATETIME_FORMAT = "DD/MM/YYYY HH:mm";

// Pagination
export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = ["10", "20", "50", "100"];

// Table Columns Export
export const CORPORATE_TABLE_COLUMNS = [
  "matterNumber",
  "title",
  "transactionType",
  "companyName",
  "companyType",
  "dealValue",
  "expectedClosingDate",
  "status",
  "priority",
];

// Helper Functions
export const getTransactionTypeLabel = (value) => {
  return TRANSACTION_TYPES.find((t) => t.value === value)?.label || value;
};

export const getEntityTypeLabel = (value) => {
  return ENTITY_TYPES.find((e) => e.value === value)?.label || value;
};

export const getCompanyTypeLabel = (value) => {
  return COMPANY_TYPES.find((c) => c.value === value)?.label || value;
};

export const getMilestoneStatusColor = (status) => {
  return MILESTONE_STATUS.find((s) => s.value === status)?.color || "default";
};

export const getApprovalStatusColor = (status) => {
  return APPROVAL_STATUS.find((s) => s.value === status)?.color || "default";
};

export const getRiskSeverityColor = (severity) => {
  return RISK_SEVERITY.find((r) => r.value === severity)?.color || "default";
};

export const formatCurrency = (amount, currency = "NGN") => {
  const currencyObj = CURRENCIES.find((c) => c.value === currency);
  const symbol = currencyObj?.symbol || currency;

  if (!amount && amount !== 0) return "-";

  return `${symbol} ${new Intl.NumberFormat("en-NG").format(amount)}`;
};

export const calculateOwnershipPercentage = (numberOfShares, totalShares) => {
  if (!totalShares || totalShares === 0) return 0;
  return ((numberOfShares / totalShares) * 100).toFixed(2);
};

export const isOverdue = (dueDate) => {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date();
};

export const getDaysUntil = (date) => {
  if (!date) return null;
  const diff = new Date(date) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

export const getProgressPercentage = (completed, total) => {
  if (!total || total === 0) return 0;
  return ((completed / total) * 100).toFixed(0);
};
