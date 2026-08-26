import { NavLink, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

const navClass = ({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`;
export default function Navbar() {
  const { user } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const logout = useMutation({ mutationFn: () => api.post('/auth/logout'), onSuccess: () => { client.removeQueries({ queryKey: ['auth'] }); navigate('/'); } });
  if (!user) return null;
  return <header className="border-b border-[#d0d7de] bg-white"><nav className="page flex min-h-14 items-center gap-5"><NavLink to="/dashboard" className="brand">MergeSage</NavLink><div className="flex gap-1"><NavLink to="/dashboard" className={navClass}>Reviews</NavLink><NavLink to="/repositories" className={navClass}>Repositories</NavLink><NavLink to="/settings" className={navClass}>Settings</NavLink></div><div className="ml-auto flex items-center gap-3"><span className="hidden text-sm text-[#57606a] sm:block">{user.username}</span><button className="button button-secondary" onClick={() => logout.mutate()} disabled={logout.isPending}>Sign out</button></div></nav></header>;
}
