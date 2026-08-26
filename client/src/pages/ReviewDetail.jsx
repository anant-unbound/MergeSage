import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';

export default function ReviewDetail() {
  const { id } = useParams();
  const review = useQuery({ queryKey: ['review', id], queryFn: () => api.get(`/reviews/${id}`).then((response) => response.data) });
  if (review.isLoading) return <main className="page section"><p className="empty">Loading review…</p></main>;
  if (review.isError) return <main className="page section"><p className="error">{review.error.message}</p></main>;
  const data = review.data;
  return <main className="page section"><Link className="back-link" to="/dashboard">Back to reviews</Link><div className="page-heading review-heading"><div><p className="eyebrow">{data.repositoryId?.fullName} · PR #{data.prNumber}</p><h1>{data.prTitle}</h1><a href={data.prUrl} target="_blank" rel="noreferrer">Open pull request on GitHub</a></div><span className={`status status-${data.status}`}>{data.status}</span></div><section className="panel"><div className="panel-title"><h2>Findings</h2><span className="muted">{data.commentsPosted} posted to GitHub</span></div>{data.status === 'failed' ? <p className="error">This review could not be completed. Retry by updating the pull request.</p> : data.parsedComments?.length ? <div className="table-wrap"><table><thead><tr><th>File</th><th>Line</th><th>Severity</th><th>Comment</th></tr></thead><tbody>{data.parsedComments.map((comment, index) => <tr key={`${comment.file}-${comment.line}-${index}`}><td><code>{comment.file}</code></td><td>{comment.line}</td><td><span className={`severity severity-${comment.severity}`}>{comment.severity}</span></td><td>{comment.comment}</td></tr>)}</tbody></table></div> : <p className="empty">{data.status === 'pending' ? 'Review is in progress.' : 'No actionable issues were found in the changed lines.'}</p>}</section></main>;
}
