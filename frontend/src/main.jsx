import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import './styles.css';

const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <NavBar />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route element={<ProtectedRoute role="patient" />}>
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
        </Route>
        <Route element={<ProtectedRoute role="doctor" />}>
          <Route path="/doctor" element={
            <Suspense fallback={<main className="page"><p className="notice" role="status">Loading doctor tools…</p></main>}>
              <DoctorPanel />
            </Suspense>
          } />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/admin" element={
            <Suspense fallback={<main className="page"><p className="notice" role="status">Loading admin dashboard…</p></main>}>
              <AdminPanel />
            </Suspense>
          } />
        </Route>
        <Route path="*" element={<main className="page"><h1>Page not found.</h1></main>} />
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);
