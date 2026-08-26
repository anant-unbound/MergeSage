import { Link } from 'react-router-dom';

const formatDate = (date) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
export default function ReviewCard({ review }) {
  const issues = review.parsedComments?.length || 0;
  return <Link to={`/reviews/${review._id}`} className="row-card row-link"><div><h2 className="font-medium text-[#0969da]">{review.prTitle}</h2><p className="mt-1 text-sm text-[#57606a]">{review.repositoryId?.fullName || 'Repository'} · PR #{review.prNumber}</p></div><div className="text-right"><span className={`status status-${review.status}`}>{review.status}</span><p className="mt-2 text-sm text-[#57606a]">{issues} {issues === 1 ? 'issue' : 'issues'} · {formatDate(review.createdAt)}</p></div></Link>;
}
