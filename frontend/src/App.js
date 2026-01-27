import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import ActiveAirdrops from "@/pages/ActiveAirdrops";
import UpcomingAirdrops from "@/pages/UpcomingAirdrops";
import MyParticipations from "@/pages/MyParticipations";
import Portfolio from "@/pages/Portfolio";
import ProjectExplorer from "@/pages/ProjectExplorer";
import Settings from "@/pages/Settings";
import Analytics from "@/pages/Analytics";
import Auth from "@/pages/Auth";
import "@/App.css";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-cyber-black flex items-center justify-center">
        <div className="text-neon-blue text-xl font-orbitron animate-pulse">
          Loading...
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  
  return children;
};

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  
  return (
    <Routes>
      <Route 
        path="/auth" 
        element={isAuthenticated ? <Navigate to="/" replace /> : <Auth />} 
      />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route index element={<Dashboard />} />
                <Route path="airdrops" element={<ActiveAirdrops />} />
                <Route path="upcoming" element={<UpcomingAirdrops />} />
                <Route path="participations" element={<MyParticipations />} />
                <Route path="portfolio" element={<Portfolio />} />
                <Route path="explorer" element={<ProjectExplorer />} />
                <Route path="settings" element={<Settings />} />
                <Route path="analytics" element={<Analytics />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster 
          position="top-right"
          toastOptions={{
            style: {
              background: '#0a0e27',
              border: '1px solid rgba(0, 240, 255, 0.3)',
              color: '#fff',
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
