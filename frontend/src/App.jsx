import { lazy, Suspense, useEffect, useRef, useMemo, useState } from "react";
import PropTypes from "prop-types";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  RouterProvider,
  Outlet,
  useNavigate,
  Navigate,
} from "react-router-dom";
import { ConfigProvider, Result, Button, App as AntdApp } from "antd";
import { Link } from "react-router-dom";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { getLoginStatus, getUser } from "./redux/features/auth/authSlice.js";
import { ThemeProvider } from "./providers/ThemeProvider";

// ============================================
// EAGER LOADED COMPONENTS (Critical Path)
// ============================================
import HomeLayout from "./components/HomeLayout";
import DashboardLayout from "./components/DashboardLayout.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Error from "./components/Error.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import NotificationHost from "./components/NotificationHost.jsx";
import LoadingSpinner from "./components/LoadingSpinner.jsx";
import {
  ShowOnlyVerifiedUser,
  ShowStaff,
  ShowHRAdminRoute,
} from "./components/protect/Protect.jsx";

// ============================================
// LAZY LOADED COMPONENTS (Code Splitting)
// ============================================

// Auth Pages
const HomePage = lazy(() => import("./components/HomePage.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));
const ForgotPasswordReset = lazy(
  () => import("./pages/ForgotPasswordReset.jsx"),
);
const LoginWithCode = lazy(() => import("./components/LoginWithCode.jsx"));
const VerifyAccount = lazy(() => import("./components/VerifyAccount.jsx"));

// Profile & Settings
const Profile = lazy(() => import("./pages/Profile.jsx"));
const Settings = lazy(() => import("./pages/Settings.jsx"));
const ContactList = lazy(() => import("./pages/ContactList.jsx"));

// Staff Management
const StaffDetails = lazy(() => import("./pages/StaffDetails.jsx"));
const AddUserForm = lazy(() => import("./pages/AddUserForm.jsx"));
const ArchivedUsers = lazy(() => import("./pages/ArchivedUsers.jsx"));
const UserManagement = lazy(() => import("./pages/UserManagement.jsx"));

// Calendar Management
const CalendarPage = lazy(() => import("./pages/calender/CalendarPage.jsx"));
const CalendarDashboard = lazy(
  () => import("./pages/calender/CalendarDashboard.jsx"),
);
const BlockedDatesPage = lazy(
  () => import("./pages/calender/BlockedDatesPage.jsx"),
);

// Leave Management
const LeaveAppForm = lazy(() => import("./pages/LeaveAppForm.jsx"));
const LeaveApplicationList = lazy(
  () => import("./pages/LeaveApplicationList.jsx"),
);
const LeaveApplicationDetails = lazy(
  () => import("./pages/LeaveApplicationDetails.jsx"),
);
const LeaveBalanceList = lazy(() => import("./pages/leaveBalanceList.jsx"));

// Matters Management
const MatterListView = lazy(
  () => import("./components/matters/MatterListView.jsx"),
);
const MatterDetails = lazy(() => import("./pages/matters/MatterDetails.jsx"));
const MatterFormContainer = lazy(
  () => import("./components/matters/MatterForm/MatterFormContainer.jsx"),
);
const LowerCourtCases = lazy(
  () => import("./pages/lowerCourt/LowerCourtCases.jsx"),
);
// Litigation Management
const LitigationDashboardPage = lazy(
  () => import("./pages/dashboard/litigation/LitigationDashboardPage"),
);
const CreateLitigation = lazy(
  () => import("./pages/litigation/CreateLitigation.jsx"),
);
const LitigationDetails = lazy(
  () => import("./pages/litigation/LitigationDetails.jsx"),
);
const EditLitigation = lazy(
  () => import("./pages/litigation/EditLitigation.jsx"),
);

// Corporate Matters Management
const CorporateMatterList = lazy(
  () => import("./pages/corporate/CorporateList.jsx"),
);
const CreateCorporateMatter = lazy(
  () => import("./pages/corporate/CreateCorporate.jsx"),
);
const CorporateMatterDetails = lazy(
  () => import("./pages/corporate/CorporateDetails.jsx"),
);

// Property Management
const PropertyList = lazy(() => import("./pages/property/PropertyList.jsx"));
const CreateProperty = lazy(
  () => import("./pages/property/CreateProperty.jsx"),
);
const EditProperty = lazy(() => import("./pages/property/EditProperty.jsx"));
const PropertyDetails = lazy(
  () => import("./pages/property/PropertyDetails.jsx"),
);
const LeaseDashboard = lazy(
  () => import("./pages/property/LeaseDashboard.jsx"),
);

// Retainer Management
const RetainerList = lazy(() => import("./pages/retainer/RetainerList.jsx"));
const CreateRetainerPage = lazy(() =>
  import("./pages/retainer/RetainerPageWrappers.jsx").then((module) => ({
    default: module.CreateRetainerPage,
  })),
);
const RetainerDetailsPage = lazy(() =>
  import("./pages/retainer/RetainerPageWrappers.jsx").then((module) => ({
    default: module.RetainerDetailsPage,
  })),
);

// General Matter Management
const GeneralList = lazy(() => import("./pages/general/GeneralList.jsx"));
const CreateGeneral = lazy(() => import("./pages/general/CreateGeneral.jsx"));
const GeneralDetails = lazy(() => import("./pages/general/GeneralDetails.jsx"));

// Advisory Matter Management
const AdvisoryDashboardPage = lazy(
  () => import("./components/advisory/AdvisoryDashboardPage.jsx"),
);
const AdvisoryCreatePage = lazy(
  () => import("./pages/advisory/AdvisoryCreatePage.jsx"),
);
const AdvisoryDetailPage = lazy(
  () => import("./pages/advisory/AdvisoryDetailPage.jsx"),
);
const AdvisoryEditPage = lazy(
  () => import("./pages/advisory/AdvisoryEditPage.jsx"),
);

// Tasks Management
const TaskList = lazy(() => import("./components/TaskList.jsx"));
const CreateTaskForm = lazy(() => import("./pages/CreateTaskForm.jsx"));
const TaskDetails = lazy(() => import("./pages/TaskDetails.jsx"));
const EditTaskForm = lazy(() => import("./pages/EditTaskForm.jsx"));

// Clients Management

const ClientDetails = lazy(() => import("./pages/ClientDetails.jsx"));

// Billing Management
const InvoiceList = lazy(() => import("./pages/InvoiceList.jsx"));
const CreateInvoiceForm = lazy(
  () => import("./components/CreateInvoiceForm.jsx"),
);
const InvoiceDetails = lazy(() => import("./pages/InvoiceDetails.jsx"));
const UpdateInvoice = lazy(() => import("./pages/UpdateInvoice.jsx"));
const PaymentMadeOnMatter = lazy(
  () => import("./pages/PaymentMadeOnMatter.jsx"),
);

// Documents Management
const DocumentsList = lazy(() => import("./components/DocumentsList.jsx"));
const DocumentRecordForm = lazy(() => import("./pages/DocumentRecordForm.jsx"));
const DocumentRecordList = lazy(() => import("./pages/DocumentRecordList.jsx"));
const DocumentRecordDetails = lazy(
  () => import("./pages/DocumentRecordDetails.jsx"),
);

// Notes Management
const NoteForm = lazy(() => import("./pages/NoteForm.jsx"));
const NoteList = lazy(() => import("./pages/NoteList.jsx"));
const UpdateNote = lazy(() => import("./pages/UpdateNote.jsx"));
const NoteDetail = lazy(() => import("./pages/NoteDetail.jsx"));

// Calendar & Events
const EventDetail = lazy(() => import("./pages/EventDetail.jsx"));

// Settings & Integrations
const AuditLogList = lazy(() => import("./pages/AuditLogList.jsx"));
const WebhookList = lazy(() => import("./pages/WebhookList.jsx"));
const InvitationList = lazy(() => import("./pages/InvitationList.jsx"));

// Platform Admin
const PlatformAdminPanel = lazy(
  () => import("./components/PlatformAdminPanel.jsx"),
);

// Upgrade Accept Page
const UpgradeAccept = lazy(() => import("./pages/UpgradeAccept.jsx"));

// Support
const ContactForm = lazy(() => import("./components/ContactForm.jsx"));

// Legal Pages
const TermsOfService = lazy(() => import("./pages/TermsOfService.jsx"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy.jsx"));

// Templates
const TemplateLibrary = lazy(
  () => import("./pages/templates/TemplateLibrary.jsx"),
);
const GeneratedDocumentsList = lazy(
  () => import("./pages/templates/GeneratedDocumentsList.jsx"),
);

// Premium Features - Deadlines
const DeadlineManager = lazy(
  () => import("./pages/deadlines/DeadlineManager.jsx"),
);
const PerformanceReportPage = lazy(
  () => import("./pages/deadlines/PerformanceReportPage.jsx"),
);

// Premium Features - Compliance

// CAC Compliance Module
const CACDashboard = lazy(
  () => import("./pages/cacCompliance/CACDashboard.jsx"),
);
const CACCompaniesList = lazy(
  () => import("./pages/cacCompliance/CACCompaniesList.jsx"),
);
const CACCompanyDetail = lazy(
  () => import("./pages/cacCompliance/CACCompanyDetail.jsx"),
);
const CACTasksPage = lazy(
  () => import("./pages/cacCompliance/CACTasksPage.jsx"),
);

// Premium Features - Watchdog
const WatchdogDashboard = lazy(
  () => import("./pages/watchdog/WatchdogDashboard.jsx"),
);

// Premium Features - Automation
const AutomationBuilderPage = lazy(
  () => import("./pages/automations/AutomationBuilderPage.jsx"),
);

// Premium Features - Fee Protector
const FeeProtectorPage = lazy(
  () => import("./pages/feeProtector/FeeProtectorPage.jsx"),
);

// Public Pages
const PublicPreviewPage = lazy(
  () => import("./pages/public/PublicPreviewPage"),
);
const PublicDownloadPage = lazy(
  () => import("./pages/public/PublicDownloadPage"),
);
const CookiePolicy = lazy(() => import("./pages/CookiePolicy.jsx"));

// ============================================
// AXIOS CONFIGURATION
// ============================================
axios.defaults.withCredentials = true;

// ============================================
// ANTD THEME CONFIGURATION
// ============================================
const getAntdTheme = (isDarkMode) => ({
  token: {
    colorPrimary: isDarkMode ? "#3b82f6" : "#2563eb",
    colorInfo: isDarkMode ? "#3b82f6" : "#2563eb",
    colorSuccess: isDarkMode ? "#10b981" : "#059669",
    colorWarning: isDarkMode ? "#f59e0b" : "#d97706",
    colorError: isDarkMode ? "#ef4444" : "#dc2626",
    fontFamily: "'Poppins', sans-serif",
    borderRadius: 8,
    colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff",
    colorBgElevated: isDarkMode ? "#1f2937" : "#ffffff",
    colorBgLayout: isDarkMode ? "#111827" : "#f3f4f6",
    colorText: isDarkMode ? "#f9fafb" : "#111827",
    colorTextSecondary: isDarkMode ? "#d1d5db" : "#6b7280",
    colorBorder: isDarkMode ? "#4b5563" : "#d1d5db",
    colorBorderSecondary: isDarkMode ? "#374151" : "#e5e7eb",
  },
  components: {
    Layout: {
      colorBgHeader: isDarkMode ? "#1f2937" : "#ffffff",
      colorBgBody: isDarkMode ? "#111827" : "#f3f4f6",
    },
    Card: {
      colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff",
      borderRadius: 12,
      boxShadow: isDarkMode
        ? "0 1px 3px 0 rgba(0, 0, 0, 0.3), 0 1px 2px 0 rgba(0, 0, 0, 0.2)"
        : "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)",
    },
    Button: { borderRadius: 8 },
    Input: {
      colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff",
      borderRadius: 8,
    },
    Select: {
      colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff",
      borderRadius: 8,
    },
    Table: {
      colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff",
      colorText: isDarkMode ? "#d1d5db" : "#111827",
      headerColor: isDarkMode ? "#9ca3af" : "#6b7280",
      headerBg: isDarkMode ? "#111827" : "#f9fafb",
      rowHoverBg: isDarkMode ? "#374151" : "#f3f4f6",
      borderColor: isDarkMode ? "#374151" : "#e5e7eb",
    },
    Menu: {
      colorBgContainer: isDarkMode ? "#1f2937" : "#001529",
      colorItemBg: isDarkMode ? "#1f2937" : "#001529",
      colorItemBgSelected: isDarkMode ? "#1e40af" : "#1890ff",
      colorItemText: isDarkMode ? "#d1d5db" : "#ffffff",
      colorItemTextSelected: isDarkMode ? "#ffffff" : "#ffffff",
    },
    Modal: {
      colorBgMask: isDarkMode ? "rgba(0, 0, 0, 0.7)" : "rgba(0, 0, 0, 0.45)",
      colorBgElevated: isDarkMode ? "#1f2937" : "#ffffff",
    },
    Drawer: { colorBgElevated: isDarkMode ? "#1f2937" : "#ffffff" },
    Form: { labelColor: isDarkMode ? "#d1d5db" : "#374151" },
    DatePicker: { colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff" },
    TimePicker: { colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff" },
    Upload: { colorBgContainer: isDarkMode ? "#1f2937" : "#ffffff" },
    Tag: { colorBgContainer: isDarkMode ? "#374151" : "#f3f4f6" },
  },
});

// ============================================
// LOADING COMPONENTS
// ============================================
const PageLoader = () => (
  <LoadingSpinner fullScreen tip="Loading page..." />
);

// Full-screen initial boot loader — only shown ONCE on first load
const AppBootLoader = () => (
  <LoadingSpinner fullScreen tip="Loading LawMaster..." />
);

// ============================================
// 404 NOT FOUND COMPONENT
// ============================================
const NotFound = () => (
  <Result
    status="404"
    title="404"
    subTitle="Sorry, the page you visited does not exist."
    extra={
      <Link to="/dashboard">
        <Button type="primary">Back to Dashboard</Button>
      </Link>
    }
  />
);

// ============================================
// PROTECTED ROUTE WRAPPER
// ============================================
const ProtectedStaffRoute = ({ children }) => (
  <ShowOnlyVerifiedUser>
    <ProtectedRoute isStaffRoute={true}>{children}</ProtectedRoute>
  </ShowOnlyVerifiedUser>
);

ProtectedStaffRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

// ============================================
// AUTH ROUTE HANDLER
// Handles post-login redirect only.
// ✅ FIX: No loading spinner here — that was causing the full-page flash
//    every time auth state changed (e.g. during login dispatch).
// ============================================
const AuthRouteHandler = () => {
  const navigate = useNavigate();
  const { isLoggedIn } = useSelector((state) => state.auth);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    if (isLoggedIn) {
      const redirectPath = sessionStorage.getItem("redirectAfterLogin");
      if (redirectPath) {
        sessionStorage.removeItem("redirectAfterLogin");
        navigate(redirectPath, { replace: true });
      }
    }
  }, [isLoggedIn, navigate]);

  // ✅ Just render children — no spinner, no conditional blocking
  return <Outlet />;
};

// ============================================
// ROUTER (stable — created once, never recreated)
// ============================================
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AuthRouteHandler />}>
      <Route path="/" element={<HomeLayout />} errorElement={<Error />}>
        {/* Home Page */}
        <Route
          index
          element={
            <Suspense fallback={<PageLoader />}>
              <HomePage />
            </Suspense>
          }
        />

        {/* Legal Pages */}
        <Route
          path="terms-of-service"
          element={
            <Suspense fallback={<PageLoader />}>
              <TermsOfService />
            </Suspense>
          }
        />
        <Route
          path="privacy-policy"
          element={
            <Suspense fallback={<PageLoader />}>
              <PrivacyPolicy />
            </Suspense>
          }
        />

        <Route
          path="cookie-policy"
          element={
            <Suspense fallback={<PageLoader />}>
              <CookiePolicy />
            </Suspense>
          }
        />

        {/* Public Fee Protector Preview */}
        <Route
          path="preview/:id"
          element={
            <Suspense fallback={<PageLoader />}>
              <PublicPreviewPage />
            </Suspense>
          }
        />
        <Route
          path="download/:id"
          element={
            <Suspense fallback={<PageLoader />}>
              <PublicDownloadPage />
            </Suspense>
          }
        />

        {/* Auth Routes */}
        <Route
          path="users/login"
          element={
            <Suspense fallback={<PageLoader />}>
              <Login />
            </Suspense>
          }
        />
        <Route
          path="register"
          element={
            <Suspense fallback={<PageLoader />}>
              <Register />
            </Suspense>
          }
        />
        <Route
          path="register-firm"
          element={
            <Suspense fallback={<PageLoader />}>
              <Register />
            </Suspense>
          }
        />
        <Route
          path="forgotpassword"
          element={
            <Suspense fallback={<PageLoader />}>
              <ForgotPassword />
            </Suspense>
          }
        />
        <Route
          path="resetPassword/:token"
          element={
            <Suspense fallback={<PageLoader />}>
              <ForgotPasswordReset />
            </Suspense>
          }
        />
        <Route
          path="loginWithCode/:email"
          element={
            <Suspense fallback={<PageLoader />}>
              <LoginWithCode />
            </Suspense>
          }
        />
        <Route
          path="dashboard/verify-account/:token"
          element={
            <Suspense fallback={<PageLoader />}>
              <VerifyAccount />
            </Suspense>
          }
        />

        {/* Platform Admin - Public route, no auth required */}
        <Route
          path="platform-admin"
          element={
            <Suspense fallback={<PageLoader />}>
              <PlatformAdminPanel />
            </Suspense>
          }
        />

        {/* Upgrade Accept - Public route for upgrade invitation */}
        <Route
          path="upgrade"
          element={
            <Suspense fallback={<PageLoader />}>
              <UpgradeAccept />
            </Suspense>
          }
        />

        {/* Dashboard Routes */}
        <Route path="dashboard" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />

          {/* Profile */}
          <Route
            path="profile"
            element={
              <Suspense fallback={<PageLoader />}>
                <Profile />
              </Suspense>
            }
          />

          {/* Staff Management */}
          <Route
            path="staff"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <UserManagement />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="staff/add"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <AddUserForm />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="staff/:id/details"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <StaffDetails />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="staff-status"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <UserManagement />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="users"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <UserManagement />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="archived-users"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <ArchivedUsers />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Leave Management */}
          {/* Leave is a staff benefit — clients have no leave balance. */}
          <Route
            path="leave-application"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <LeaveAppForm />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="staff/leave-application"
            element={
              <Suspense fallback={<PageLoader />}>
                <ShowHRAdminRoute>
                  <LeaveApplicationList />
                </ShowHRAdminRoute>
              </Suspense>
            }
          />
          <Route
            path="staff/leave-application/:id/details"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <LeaveApplicationDetails />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="staff/leave-balance"
            element={
              <Suspense fallback={<PageLoader />}>
                <ShowHRAdminRoute>
                  <LeaveBalanceList />
                </ShowHRAdminRoute>
              </Suspense>
            }
          />

          {/* Matters Management */}
          <Route
            path="matters"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <MatterListView />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="matters/create"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <MatterFormContainer />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route path="matters/lower-court">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <LowerCourtCases />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <LowerCourtCases />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":caseId"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <LowerCourtCases />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":caseId/edit"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <LowerCourtCases />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>
          <Route
            path="matters/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <MatterDetails />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="matters/:id/edit"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <MatterFormContainer isEditMode={true} />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route path="matters/litigation">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <LitigationDashboardPage />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CreateLitigation />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <LitigationDetails />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/edit"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <EditLitigation />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* Corporate Matters Management */}
          <Route path="matters/corporate">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CorporateMatterList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CreateCorporateMatter />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CreateCorporateMatter />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CorporateMatterDetails />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* Property Management */}
          <Route path="matters/property">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <PropertyList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="lease-dashboard"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <LeaseDashboard />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CreateProperty />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/edit"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <EditProperty />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/details"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <PropertyDetails />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* Retainer Management */}
          <Route path="matters/retainers">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <RetainerList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CreateRetainerPage />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/details"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <RetainerDetailsPage />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/edit"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <RetainerDetailsPage editMode />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* General Matter Management */}
          <Route path="matters/general">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <GeneralList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CreateGeneral />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/details"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <GeneralDetails />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* Advisory Matter Management */}
          <Route path="matters/advisory">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <AdvisoryDashboardPage />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/create"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <AdvisoryCreatePage />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/details"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <AdvisoryDetailPage />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path=":matterId/edit"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <AdvisoryEditPage editMode />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* Calendar Management — firm-wide (all chambers, blocked dates) */}
          <Route
            path="calendar"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <CalendarPage />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="calendar/dashboard"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <CalendarDashboard />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="calendar/blocked-dates"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <BlockedDatesPage />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Tasks Management — firm-wide task desk */}
          <Route
            path="tasks"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <TaskList />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="tasks/add-task"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <CreateTaskForm />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="tasks/:id/details"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <TaskDetails />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="tasks/:id/edit"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <EditTaskForm />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Clients Management — the client directory is staff-only; a client
              must not be able to enumerate the firm's other clients. */}
          <Route
            path="clients"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <UserManagement defaultUserType="clients" />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          {/* <Route
            path="clients/add-client"
            element={
              <Suspense fallback={<PageLoader />}>
                <AddClientForm />
              </Suspense>
            }
          /> */}
          <Route
            path="clients/:id/details"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <ClientDetails />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Billing Management */}
          <Route
            path="billings"
            element={
              <Suspense fallback={<PageLoader />}>
                <ShowOnlyVerifiedUser>
                  <InvoiceList />
                </ShowOnlyVerifiedUser>
              </Suspense>
            }
          />
          <Route
            path="billings/invoices/add-invoices"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <CreateInvoiceForm />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="billings/invoices/:id/details"
            element={
              <Suspense fallback={<PageLoader />}>
                <ShowOnlyVerifiedUser>
                  <InvoiceDetails />
                </ShowOnlyVerifiedUser>
              </Suspense>
            }
          />
          <Route
            path="billings/invoices/:id/update"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <UpdateInvoice />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="billings/payments/client/:clientId/matter/:matterId"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <PaymentMadeOnMatter />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Documents Management — internal firm vault */}
          <Route
            path="documents"
            element={
              <Suspense fallback={<PageLoader />}>
                <ShowOnlyVerifiedUser>
                  <ShowStaff>
                    <DocumentsList />
                  </ShowStaff>
                </ShowOnlyVerifiedUser>
              </Suspense>
            }
          />
          <Route
            path="record-documents/:id?"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <DocumentRecordForm />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="record-document-list"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <DocumentRecordList />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="record-document-list/:id/details"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <DocumentRecordDetails />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Notes Management — internal case notes */}
          <Route
            path="add-notes"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <NoteForm />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="notes"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <NoteList />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="note/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <NoteDetail />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="update-note/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <UpdateNote />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Cause List & Events */}
          <Route
            path="events/:id/details"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <EventDetail />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Settings & Integrations */}
          <Route
            path="settings"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <Settings />
                </ProtectedStaffRoute>
              </Suspense>
            }>
            <Route
              path="audit-logs"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <AuditLogList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="webhooks"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <WebhookList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="invitations"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <InvitationList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* Support Tickets (Admin) */}
          <Route
            path="contact-list"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <ContactList />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Support */}
          <Route
            path="contact-dev"
            element={
              <Suspense fallback={<PageLoader />}>
                <ContactForm />
              </Suspense>
            }
          />

          {/* Templates Library — staff prepare documents on a client's behalf */}
          <Route
            path="templates"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <TemplateLibrary />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="templates/generated"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <GeneratedDocumentsList />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* ── PREMIUM FEATURES ─────────────────────────────────── */}

          {/* Deadline Manager */}
          <Route
            path="premium/deadlines"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <DeadlineManager />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
          <Route
            path="premium/deadlines/performance"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <PerformanceReportPage />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* CAC Compliance Tracker - Redirect to new module */}
          <Route
            path="premium/compliance"
            element={<Navigate to="/dashboard/cac-compliance" replace />}
          />

          {/* CAC Compliance Module */}
          <Route path="cac-compliance">
            <Route
              index
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CACDashboard />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="companies"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CACCompaniesList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="companies/new"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CACCompaniesList />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="companies/:id"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CACCompanyDetail />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
            <Route
              path="tasks"
              element={
                <Suspense fallback={<PageLoader />}>
                  <ProtectedStaffRoute>
                    <CACTasksPage />
                  </ProtectedStaffRoute>
                </Suspense>
              }
            />
          </Route>

          {/* CAC Status Watchdog */}
          <Route
            path="premium/watchdog"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <WatchdogDashboard />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Automation Builder */}
          <Route
            path="premium/automations"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <AutomationBuilderPage />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />

          {/* Fee Protector */}
          <Route
            path="premium/fee-protector"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProtectedStaffRoute>
                  <FeeProtectorPage />
                </ProtectedStaffRoute>
              </Suspense>
            }
          />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Route>,
  ),
);

// ============================================
// MAIN APP COMPONENT
// ============================================
function App() {
  const dispatch = useDispatch();
  const isDarkMode = useSelector((state) => state.theme?.isDarkMode) || false;
  const hasInitialized = useRef(false);

  // ✅ FIX: Track ONLY the initial boot check with local state.
  //    Never use global isLoading (loader slice) to gate the whole app —
  //    that caused the full-screen flash on every login button click.
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    async function initialAuthCheck() {
      try {
        const loginStatus = await dispatch(getLoginStatus()).unwrap();
        if (loginStatus) {
          await dispatch(getUser()).unwrap();
        }
      } catch (error) {
        console.error("Initial auth check failed:", error);
      } finally {
        // ✅ Only set this once — never set it back to false
        setIsAuthReady(true);
      }
    }

    initialAuthCheck();
  }, [dispatch]);

  const antdTheme = useMemo(() => getAntdTheme(isDarkMode), [isDarkMode]);

  // ✅ FIX: Only show the boot loader during the very first auth check.
  //    After isAuthReady = true, this NEVER shows again — not during
  //    login, logout, or any other Redux state changes.
  if (!isAuthReady) {
    return <AppBootLoader />;
  }

  return (
    <ThemeProvider>
      <ConfigProvider theme={antdTheme}>
        {/* ✅ Router is defined OUTSIDE the component (module level)
            so it's never recreated on re-renders */}
        <AntdApp>
          <RouterProvider router={router} />
          <NotificationHost />
        </AntdApp>
      </ConfigProvider>
    </ThemeProvider>
  );
}

export default App;
