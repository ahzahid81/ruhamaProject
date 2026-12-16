import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { getSettings } from "./services/settingsCache";

import Login from "./pages/Login";
import LandingPage from "./pages/public/LandingPage";
import EventDetails from "./pages/public/EventDetails";
import EventsPage from "./pages/public/EventsPage";
import AllGallery from "./pages/public/AllGallery";
import StudentLogin from "./pages/student/StudentLogin";
import StudentPortal from "./pages/student/StudentPortal";
import SiteGate from "./components/SiteGate";

import Dashboard from "./pages/Dashboard";

import CreateReport from "./pages/CreateReport";

import ClassReport from "./pages/ClassReport";
import HifzReport from "./pages/hifz/HifzReport";
import HifzProgress from "./pages/hifz/HifzProgress";

import Admin from "./pages/Admin";

import Teachers from "./pages/Teachers";

import MainLayout from "./layouts/MainLayout";

import ProtectedRoute from "./components/ProtectedRoute";
import StaffOrStudentRoute from "./components/StaffOrStudentRoute";
import AuthRedirect from "./components/AuthRedirect";
import Students from "./pages/admin/Students";
import EditStudent from "./pages/admin/EditStudent";
import StudentAdmission from "./pages/admin/StudentAdmission";
import StudentDetails from "./pages/admin/StudentDetails";
import AdmitCard from "./pages/exam/AdmitCard";
import PrintAllAdmitCards from "./pages/exam/PrintAllAdmitCards";
import ExamAttendance from "./pages/exam/ExamAttendance";
import ExamManagement from "./pages/exam/ExamManagement";
import MarksEntry from "./pages/exam/MarksEntry";
import ExamResults from "./pages/exam/ExamResults";
import ReportCard from "./pages/exam/ReportCard";
import ResultSheet from "./pages/exam/ResultSheet";
import CollectPayment from "./pages/payment/CollectPayment";
import DiscountManagement from "./pages/payment/DiscountManagement";
import SchoolStatement from "./pages/finance/SchoolStatement";
import FeeSettings from "./pages/admin/FeeSettings";
import StudentWiseFees from "./pages/admin/StudentWiseFees";
import SystemSettings from "./pages/admin/SystemSettings";
import StudentLedger from "./pages/admin/students/StudentLedger";
import StudentFeeOverride from "./pages/admin/students/StudentFeeOverride";
import StudentFeeAssignments from "./pages/admin/students/StudentFeeAssignments";
import DailyAttendance from "./pages/attendance/DailyAttendance";
import AttendanceReport from "./pages/attendance/AttendanceReport";
import AttendanceManagement from "./pages/attendance/AttendanceManagement";
import PaymentHistory from "./pages/payment/PaymentHistory";
import FeeCategoryForm from "./pages/admin/FeeCategoryForm";
import ClassRateForm from "./pages/admin/ClassRateForm";
import ExamForm from "./pages/exam/ExamForm";
import CombineForm from "./pages/exam/CombineForm";
import ExamSubjects from "./pages/exam/ExamSubjects";
import TeacherEdit from "./pages/TeacherEdit";
import AdminEntryEdit from "./pages/AdminEntryEdit";
import PaymentReceipt from "./pages/payment/PaymentReceipt";
import AdmissionSuccess from "./pages/admin/AdmissionSuccess";
import Events from "./pages/admin/Events";
import EventForm from "./pages/admin/EventForm";
import Gallery from "./pages/admin/Gallery";
import GalleryForm from "./pages/admin/GalleryForm";

function App() {

  useEffect(() => {
    getSettings().catch(() => {});
  }, []);

  return (
    <BrowserRouter>
      <SiteGate>
      <Routes>

        {/* Public Website */}
        <Route path="/" element={<LandingPage />} />

        {/* Public Events List */}
        <Route path="/events" element={<EventsPage />} />

        {/* Public Gallery */}
        <Route path="/gallery" element={<AllGallery />} />

        {/* Public Event Detail */}
        <Route path="/events/:id" element={<EventDetails />} />

        {/* Staff Login */}
        <Route
          path="/login"
          element={
            <AuthRedirect>
              <Login />
            </AuthRedirect>
          }
        />

        {/* Student Login */}
        <Route path="/student-login" element={<StudentLogin />} />

        {/* Student Portal */}
        <Route path="/student-portal" element={<StudentPortal />} />

          {/* Payment Receipt (available to staff and students) */}
        <Route
          path="/payment/receipt/:id"
          element={
            <StaffOrStudentRoute>

              <PaymentReceipt />

            </StaffOrStudentRoute>
          }
        />

        {/* Public report card (shareable link) */}
        <Route path="/exam/report-card" element={<ReportCard />} />

        {/* Protected Layout */}
        <Route
          element={
            <ProtectedRoute>

              <MainLayout />

            </ProtectedRoute>
          }
        >

          {/* Dashboard */}
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* Create Report */}
          <Route
            path="/create-report"
            element={<CreateReport />}
          />

          {/* Class Report */}
          <Route
            path="/class-report"
            element={<ClassReport />}
          />

          {/* Hifz Report */}
          <Route
            path="/hifz-report"
            element={<HifzReport />}
          />

          {/* Hifz Progress */}
          <Route
            path="/hifz-progress"
            element={<HifzProgress />}
          />
          <Route
            path="/students"
            element={
              <ProtectedRoute
                adminOnly={false}
              >
                <Students />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students/:id"
            element={
              <ProtectedRoute>
                <StudentDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students/edit/:id"
            element={
              <ProtectedRoute>
                <EditStudent />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student-admission"
            element={
              <ProtectedRoute>
                <StudentAdmission />
              </ProtectedRoute>
            }
          />
          <Route

            path="/exam/admit-card"

            element={<AdmitCard />}

          />
          <Route

            path="/exam/admit-card/print-all"

            element={
              <ProtectedRoute>
                <PrintAllAdmitCards />
              </ProtectedRoute>
            }

          />
          <Route

            path="/admit-card/:studentId"

            element={<AdmitCard />}

          />
          <Route

            path="/exam/management"

            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <ExamManagement />

              </ProtectedRoute>
            }

          />
          <Route

            path="/exam/marks-entry"

            element={<MarksEntry />}

          />
          <Route

            path="/exam/attendance"

            element={<ExamAttendance />}

          />
          <Route

            path="/exam/results"

            element={<ExamResults />}

          />
          <Route

            path="/exam/result-sheet"

            element={
              <ProtectedRoute>
                <ResultSheet />
              </ProtectedRoute>
            }

          />
          <Route

            path="/collect-payment"

            element={<CollectPayment></CollectPayment>}

          />
          <Route

            path="/collect-payment/:studentId"

            element={<CollectPayment></CollectPayment>}

          />
          <Route

            path="/discounts"

            element={<DiscountManagement></DiscountManagement>}

          />
          <Route

            path="/discounts/:studentId"

            element={<DiscountManagement></DiscountManagement>}

          />
          <Route

            path="/statement"

            element={<SchoolStatement></SchoolStatement>}

          />
          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <Admin />

              </ProtectedRoute>
            }
          />
          {/* Teachers */}
          <Route
            path="/teachers"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <Teachers />

              </ProtectedRoute>
            }
          />

          {/* Fee Settings */}
          <Route
            path="/fees/settings"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <FeeSettings />

              </ProtectedRoute>
            }
          />

          {/* Fee Category Form */}
          <Route
            path="/fees/settings/categories/new"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <FeeCategoryForm />

              </ProtectedRoute>
            }
          />
          <Route
            path="/fees/settings/categories/:id/edit"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <FeeCategoryForm />

              </ProtectedRoute>
            }
          />

          {/* Class Rate Form */}
          <Route
            path="/fees/settings/rates/new"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <ClassRateForm />

              </ProtectedRoute>
            }
          />
          <Route
            path="/fees/settings/rates/:id/edit"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <ClassRateForm />

              </ProtectedRoute>
            }
          />

          {/* Exam Form / Subjects */}
          <Route
            path="/exam/management/new"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <ExamForm />

              </ProtectedRoute>
            }
          />
          <Route
            path="/exam/management/:id/edit"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <ExamForm />

              </ProtectedRoute>
            }
          />
          <Route
            path="/exam/management/:id/subjects"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <ExamSubjects />

              </ProtectedRoute>
            }
          />

          {/* Combined Result (computed, no marks entry) */}
          <Route
            path="/exam/combined/new"
            element={
              <ProtectedRoute adminOnly={true}>
                <CombineForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/exam/combined/:id/edit"
            element={
              <ProtectedRoute adminOnly={true}>
                <CombineForm />
              </ProtectedRoute>
            }
          />

          {/* Teacher Edit */}
          <Route
            path="/teachers/:id/edit"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <TeacherEdit />

              </ProtectedRoute>
            }
          />

          {/* Admin Entry Edit */}
          <Route
            path="/admin/report-entry"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <AdminEntryEdit />

              </ProtectedRoute>
            }
          />

          {/* Admission Success */}
          <Route
            path="/student-admission/success"
            element={
              <ProtectedRoute>

                <AdmissionSuccess />

              </ProtectedRoute>
            }
          />


          {/* System Settings */}
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute
                adminOnly={true}
              >

                <SystemSettings />

              </ProtectedRoute>
            }
          />

          {/* Student Fee Override */}
          <Route
            path="/students/:id/fee-override"
            element={
              <ProtectedRoute
                adminOnly={true}
              >
                <StudentFeeOverride></StudentFeeOverride>

              </ProtectedRoute>
            }
          />

          {/* Student Optional Fee Assignments */}
          <Route
            path="/students/:id/fees"
            element={
              <ProtectedRoute
                adminOnly={true}
              >
                <StudentFeeAssignments></StudentFeeAssignments>

              </ProtectedRoute>
            }
          />

          {/* Student Ledger */}
          <Route
            path="/students/:id/ledger"
            element={
              <ProtectedRoute
                adminOnly={false}
              >
                <StudentLedger></StudentLedger>
              </ProtectedRoute>
            }
          />

          {/* Attendance */}
          <Route
            path="/attendance/daily"
            element={<DailyAttendance />}
          />
          <Route
            path="/attendance/report"
            element={
              <ProtectedRoute adminOnly={true}>
                <AttendanceReport />
              </ProtectedRoute>
            }
          />
          <Route
            path="/attendance/manage"
            element={
              <ProtectedRoute adminOnly={true}>
                <AttendanceManagement />
              </ProtectedRoute>
            }
          />

          {/* Payment History */}
          <Route
            path="/payment-history"
            element={
              <ProtectedRoute adminOnly={true}>
                <PaymentHistory />
              </ProtectedRoute>
            }
          />

          {/* Fee Categories (old page -> unified Fee Settings) */}
          <Route
            path="/fees/categories"
            element={<Navigate to="/fees/settings" replace />}
          />

          {/* Student-wise Fee Settings & Override */}
          <Route
            path="/fees/student-wise"
            element={
              <ProtectedRoute adminOnly={true}>
                <StudentWiseFees />
              </ProtectedRoute>
            }
          />

          {/* Events */}
          <Route
            path="/admin/events"
            element={
              <ProtectedRoute adminOnly={true}>
                <Events />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/events/new"
            element={
              <ProtectedRoute adminOnly={true}>
                <EventForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/events/:id/edit"
            element={
              <ProtectedRoute adminOnly={true}>
                <EventForm />
              </ProtectedRoute>
            }
          />

          {/* Gallery */}
          <Route
            path="/admin/gallery"
            element={
              <ProtectedRoute adminOnly={true}>
                <Gallery />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/gallery/new"
            element={
              <ProtectedRoute adminOnly={true}>
                <GalleryForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/gallery/:id/edit"
            element={
              <ProtectedRoute adminOnly={true}>
                <GalleryForm />
              </ProtectedRoute>
            }
          />

        </Route>


      </Routes>
      </SiteGate>
    </BrowserRouter>
  );
}

export default App;
