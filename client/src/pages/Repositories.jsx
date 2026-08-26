import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import RepoCard from '../components/RepoCard';

export default function Repositories() {
  const client = useQueryClient();
  const repos = useQuery({ queryKey: ['repositories'], queryFn: () => api.get('/repos').then((response) => response.data) });
  const refresh = () => { client.invalidateQueries({ queryKey: ['repositories'] }); client.invalidateQueries({ queryKey: ['review-stats'] }); };
  const connect = useMutation({ mutationFn: (repo) => api.post('/repos/connect', { githubRepoId: repo.githubRepoId, fullName: repo.fullName }), onSuccess: refresh });
  const disconnect = useMutation({ mutationFn: (id) => api.delete(`/repos/${id}/disconnect`), onSuccess: refresh });
  return <main className="page section"><div className="page-heading"><div><h1>Repositories</h1><p>Enable review automation only where you need it.</p></div></div>{(connect.isError || disconnect.isError) && <p className="error">{connect.error?.message || disconnect.error?.message}</p>}<section className="panel">{repos.isLoading ? <p className="empty">Loading repositories…</p> : repos.isError ? <p className="error">{repos.error.message}</p> : repos.data?.length ? repos.data.map((repo) => <RepoCard key={repo.githubRepoId} repository={repo} onConnect={connect.mutate} onDisconnect={disconnect.mutate} pending={connect.isPending || disconnect.isPending} />) : <p className="empty">GitHub did not return any repositories for this account.</p>}</section></main>;
}
