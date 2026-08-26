import { useAuth } from '../hooks/useAuth';
import { Navigate } from 'react-router-dom';

export default function Landing() {
  const { user, isLoading } = useAuth();
  if (!isLoading && user) return <Navigate to="/dashboard" replace />;
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return <main className="landing"><section className="landing-copy"><p className="eyebrow">Code review for pull requests</p><h1>Review changes before they become incidents.</h1><p className="lead">MergeSage reads connected GitHub pull requests, checks their diffs, and posts focused review comments back to GitHub.</p><a className="button button-primary button-large" href={`${apiUrl}/auth/github`}>Continue with GitHub</a><p className="small-note">You choose which repositories to connect. You can disconnect them at any time.</p></section><section className="feature-list" aria-label="How it works"><div><strong>1. Connect a repository</strong><p>MergeSage adds a pull-request webhook.</p></div><div><strong>2. Open or update a pull request</strong><p>The review is queued without blocking GitHub.</p></div><div><strong>3. Receive inline feedback</strong><p>Actionable comments are posted on changed lines.</p></div></section></main>;
}
