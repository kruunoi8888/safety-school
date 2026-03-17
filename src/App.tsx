import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Schools from './pages/Schools';
import MapPage from './pages/MapPage';
import Reports from './pages/Reports';
import News from './pages/News';
import NewsDetail from './pages/NewsDetail';
import Documents from './pages/Documents';
import IncidentReport from './pages/IncidentReport';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';

import ManageSchools from './pages/admin/ManageSchools';
import ManageIncidents from './pages/admin/ManageIncidents';
import ManageUsers from './pages/admin/ManageUsers';
import ManageNews from './pages/admin/ManageNews';
import ManageDocuments from './pages/admin/ManageDocuments';
import ManageReports from './pages/admin/ManageReports';
import Settings from './pages/admin/Settings';
import SystemSettings from './pages/admin/SystemSettings';
import LoadingScreen from './components/LoadingScreen';

function AppContent() {
  const location = useLocation();
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const isMapPage = location.pathname === '/map';
  const isAdminPage = location.pathname.startsWith('/admin');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    // Simulate initial data loading/connection
    const timer = setTimeout(() => {
      setIsInitialLoading(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <LoadingScreen isLoading={isInitialLoading} />
      <div className="min-h-screen flex flex-col">
        {!isAdminPage && <Navbar />}
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/schools" element={<Schools />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/news" element={<News />} />
            <Route path="/news/:id" element={<NewsDetail />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/report-incident" element={<IncidentReport />} />
            
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="schools" element={<ManageSchools />} />
              <Route path="incidents" element={<ManageIncidents />} />
              <Route path="users" element={<ManageUsers />} />
              <Route path="news" element={<ManageNews />} />
              <Route path="documents" element={<ManageDocuments />} />
              <Route path="reports" element={<ManageReports />} />
              <Route path="settings" element={<Settings />} />
              <Route path="system" element={<SystemSettings />} />
            </Route>
          </Routes>
        </main>
        {!isMapPage && !isAdminPage && <Footer />}
      </div>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
