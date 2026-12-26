import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loading } from './UI';
export default function ProtectedRoute() { const { token, loading } = useAuth(); if (loading) return <Loading/>; return token ? <Outlet/> : <Navigate to="/login" replace/>; }
