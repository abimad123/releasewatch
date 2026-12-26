import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import DashboardPage from './pages/DashboardPage';
import ServicesPage from './pages/ServicesPage';
import DeploymentsPage from './pages/DeploymentsPage';
import IncidentsPage from './pages/IncidentsPage';
import ActivityPage from './pages/ActivityPage';
export default function App() { return <BrowserRouter><AuthProvider><Routes><Route path="/login" element={<LoginPage/>}/><Route path="/register" element={<RegisterPage/>}/><Route element={<ProtectedRoute/>}><Route element={<AppLayout/>}><Route index element={<DashboardPage/>}/><Route path="services" element={<ServicesPage/>}/><Route path="deployments" element={<DeploymentsPage/>}/><Route path="incidents" element={<IncidentsPage/>}/><Route path="activity" element={<ActivityPage/>}/></Route></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></AuthProvider></BrowserRouter>; }
