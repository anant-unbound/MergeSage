import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

export default function Settings() {
  const { user } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const remove = useMutation({ mutationFn: () => api.delete('/account'), onSuccess: () => { client.clear(); navigate('/'); } });
  const deleteAccount = () => { if (window.confirm('Delete your account, review history, and connected repository webhooks? This cannot be undone.')) remove.mutate(); };
  return <main className="page section"><div className="page-heading"><div><h1>Settings</h1><p>Account and connection management.</p></div></div><section className="panel settings-panel"><h2>GitHub account</h2><dl><div><dt>Username</dt><dd>{user?.username}</dd></div><div><dt>Email</dt><dd>{user?.email || 'Not shared by GitHub'}</dd></div><div><dt>Plan</dt><dd className="capitalize">{user?.plan}</dd></div></dl></section><section className="panel danger-panel"><h2>Danger zone</h2><p>Deleting your account also removes connected webhooks and stored review history.</p>{remove.isError && <p className="error">{remove.error.message}</p>}<button className="button button-danger" onClick={deleteAccount} disabled={remove.isPending}>{remove.isPending ? 'Deleting account…' : 'Delete account'}</button></section></main>;
}
