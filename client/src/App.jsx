import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Repositories from './pages/Repositories';
import ReviewDetail from './pages/ReviewDetail';
import Settings from './pages/Settings';

const protectedPage = (page) => <ProtectedRoute>{page}</ProtectedRoute>;
export default function App() {
  return <><Navbar /><Routes><Route path="/" element={<Landing />} /><Route path="/dashboard" element={protectedPage(<Dashboard />)} /><Route path="/repositories" element={protectedPage(<Repositories />)} /><Route path="/reviews/:id" element={protectedPage(<ReviewDetail />)} /><Route path="/settings" element={protectedPage(<Settings />)} /><Route path="*" element={<Landing />} /></Routes></>;
}
