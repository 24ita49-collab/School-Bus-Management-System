import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import Buses from "./pages/Buses";
import Drivers from "./pages/Drivers";
import RoutesPage from "./pages/Routes";
import Attendance from "./pages/Attendance";
import BusTracking from "./pages/BusTracking";
import Login from "./pages/Login";
import ParentLogin from "./pages/ParentLogin";
import ParentDashboard from "./pages/ParentDashboard";
import Reports from "./pages/Reports";
import Notifications from "./pages/Notifications";
import DriverLogin from "./pages/DriverLogin";
import DriverDashboard from "./pages/DriverDashboard";
import RoleSelection from "./pages/RoleSelection";
import ParentBusTracking from "./pages/ParentBusTracking";
import ParentNotifications from "./pages/ParentNotifications";
import ParentRateDriver from "./pages/ParentRateDriver";
import AdminReviews from "./pages/AdminReviews";
import DriverLeave from "./pages/DriverLeave";
import DriverLeaveManagement from "./pages/DriverLeaveManagement";
import DriverEmergencyAlert from "./pages/DriverEmergencyAlert";
import DriverProfile from "./pages/DriverProfile";
import Parents from "./pages/Parents";
import Settings from "./pages/Settings";
import Maintenance from "./pages/Maintenance";
import DriverSafety from "./pages/DriverSafety";
import Stops from "./pages/Stops";
import { Navigate } from "react-router-dom";
function ProtectedRoute({ children }) {

    const isLoggedIn = localStorage.getItem("isLoggedIn");

    if (isLoggedIn === "true") {
        return children;
    }

    return <Navigate to="/login" />;
}
function App() {
  return (
    <BrowserRouter>

      <Navbar />

      <div className="app">

        <Sidebar />

        <div className="content">
      <Routes>

    {/* Home Page */}
    <Route
        path="/"
        element={<RoleSelection />}
    />

    {/* Admin Login */}
    <Route
        path="/login"
        element={<Login />}
    />

    {/* Admin Dashboard */}
    <Route
        path="/dashboard"
        element={
            <ProtectedRoute>
                <Dashboard />
            </ProtectedRoute>
        }
    />

    <Route
        path="/students"
        element={
            <ProtectedRoute>
                <Students />
            </ProtectedRoute>
        }
    />

    <Route
        path="/buses"
        element={
            <ProtectedRoute>
                <Buses />
            </ProtectedRoute>
        }
    />

    <Route
        path="/drivers"
        element={
            <ProtectedRoute>
                <Drivers />
            </ProtectedRoute>
        }
    />

    <Route
        path="/routes"
        element={
            <ProtectedRoute>
                <RoutesPage />
            </ProtectedRoute>
        }
    />

    <Route
        path="/attendance"
        element={
            <ProtectedRoute>
                <Attendance />
            </ProtectedRoute>
        }
    />

    <Route
        path="/tracking"
        element={
            <ProtectedRoute>
                <BusTracking />
            </ProtectedRoute>
        }
    />

    <Route
        path="/maintenance"
        element={
            <ProtectedRoute>
                <Maintenance />
            </ProtectedRoute>
        }
    />

    <Route
        path="/driver-safety"
        element={
            <ProtectedRoute>
                <DriverSafety />
            </ProtectedRoute>
        }
    />

    <Route
        path="/stops"
        element={
            <ProtectedRoute>
                <Stops />
            </ProtectedRoute>
        }
    />

    <Route
        path="/reports"
        element={
            <ProtectedRoute>
                <Reports />
            </ProtectedRoute>
        }
    />
    <Route
        path="/admin-reviews"
        element={
            <ProtectedRoute>
                <AdminReviews />
            </ProtectedRoute>
        }
    />

    <Route
        path="/notifications"
        element={
            <ProtectedRoute>
                <Notifications />
            </ProtectedRoute>
        }
    />

    {/* Parent */}
    <Route
        path="/parent-login"
        element={<ParentLogin />}
    />

    <Route
        path="/parent-dashboard"
        element={<ParentDashboard />}
    />

    {/* Driver */}
    <Route
        path="/driver-login"
        element={<DriverLogin />}
    />

    <Route
        path="/driver/dashboard"
        element={<DriverDashboard view="dashboard" />}
    />
    <Route
        path="/driver/assigned-bus"
        element={<DriverDashboard view="bus" />}
    />
    <Route
        path="/driver/assigned-students"
        element={<DriverDashboard view="students" />}
    />
    <Route
        path="/driver/attendance"
        element={<DriverDashboard view="attendance" />}
    />
    <Route
        path="/driver/emergency-alert"
        element={<DriverDashboard view="emergency" />}
    />

    <Route
        path="/driver-dashboard"
        element={<DriverDashboard view="dashboard" />}
    />
    <Route
        path="/driver-attendance"
        element={<DriverDashboard view="attendance" />}
    />
    <Route
        path="/driver/qr-attendance"
        element={<Navigate to="/driver/dashboard" replace />}
    />
<Route
    path="/parent-bus-tracking"
    element={<ParentBusTracking />}
/>
<Route
    path="/parent-notifications"
    element={<ParentNotifications />}
/>
<Route
    path="/parent-rate-driver"
    element={<ParentRateDriver />}
/>
<Route
    path="/driver-leave"
    element={<DriverLeave />}
/>
<Route
    path="/driver-leave-management"
    element={
        <ProtectedRoute>
            <DriverLeaveManagement />
        </ProtectedRoute>
    }
/>

<Route
    path="/parents"
    element={
        <ProtectedRoute>
            <Parents />
        </ProtectedRoute>
    }
/>

<Route
    path="/settings"
    element={
        <ProtectedRoute>
            <Settings />
        </ProtectedRoute>
    }
/>

<Route
    path="/driver-emergency"
    element={<DriverEmergencyAlert />}
/>
<Route
    path="/driver-profile"
    element={<DriverProfile />}
/>

</Routes>

          

        </div>

      </div>

    </BrowserRouter>
  );
}

export default App;