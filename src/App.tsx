import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AuthorityDashboard from "./pages/AuthorityDashboard";
import MapContainer from "./pages/MapContainer";
import ReportIssue from "./pages/ReportIssue";
import Leaderboard from "./pages/Leaderboard";
import Assistant from "./pages/Assistant";

function AppRoutes() {
  const { user, isAuthority } = useAuth();
  const location = useLocation();

  const isAuthPage = location.pathname === "/landing" || location.pathname === "/login";

  const renderHome = () => {
    if (isAuthority) {
      return <AuthorityDashboard />;
    }
    if (user) {
      return <Dashboard />;
    }
    return <Navigate to="/landing" replace />;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans text-slate-900 overflow-x-hidden w-full">
      {/* Show Navbar only if not on Landing or Login page, and a session is active */}
      {!isAuthPage && (user || isAuthority) && <Navbar />}

      {/* Main Content Router */}
      <main className="flex-grow flex flex-col min-w-0 overflow-y-auto">
        <Routes>
          <Route path="/landing" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          
          {/* Main Dashboard / Authority Dashboard */}
          <Route path="/" element={renderHome()} />
          
          {/* Protected routes */}
          <Route 
            path="/map" 
            element={user || isAuthority ? <MapContainer /> : <Navigate to="/landing" replace />} 
          />
          <Route 
            path="/report" 
            element={user && !isAuthority ? <ReportIssue /> : <Navigate to="/landing" replace />} 
          />
          <Route 
            path="/leaderboard" 
            element={user || isAuthority ? <Leaderboard /> : <Navigate to="/landing" replace />} 
          />
          <Route 
            path="/assistant" 
            element={user && !isAuthority ? <Assistant /> : <Navigate to="/landing" replace />} 
          />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
