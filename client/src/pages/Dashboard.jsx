import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';
import ReviewCard from '../components/ReviewCard';

function Stat({ label, value }) { return <div className="stat"><p>{label}</p><strong>{value ?? '—'}</strong></div>; }
export default function Dashboard() {
  const stats = useQuery({ queryKey: ['review-stats'], queryFn: () => api.get('/reviews/stats').then((response) => response.data) });
  const reviews = useQuery({ queryKey: ['reviews', 1], queryFn: () => api.get('/reviews?limit=10').then((response) => response.data) });
  if (stats.isError || reviews.isError) return <main className="page section"><p className="error">{stats.error?.message || reviews.error?.message}</p></main>;
  return <main className="page section"><div className="page-heading"><div><h1>Reviews</h1><p>Recent pull request reviews across your connected repositories.</p></div></div><div className="stats-grid"><Stat label="Pull requests reviewed" value={stats.data?.totalReviews} /><Stat label="Issues found" value={stats.data?.issuesFound} /><Stat label="Repositories connected" value={stats.data?.reposConnected} /></div><section className="panel"><div className="panel-title"><h2>Recent reviews</h2></div>{reviews.isLoading ? <p className="empty">Loading reviews…</p> : reviews.data?.length ? <div>{reviews.data.map((review) => <ReviewCard key={review._id} review={review} />)}</div> : <p className="empty">No reviews yet. Connect a repository, then open a pull request.</p>}</section></main>;
}
