import { Octokit } from 'octokit';

const getClient = (accessToken) => new Octokit({ auth: accessToken });
const splitRepo = (fullName) => {
  const [owner, repo] = fullName.split('/');
  if (!owner || !repo) throw new Error('Invalid repository name');
  return { owner, repo };
};

export async function getGithubProfile(accessToken) {
  const octokit = getClient(accessToken);
  const [{ data: profile }, { data: emails }] = await Promise.all([
    octokit.rest.users.getAuthenticated(),
    octokit.rest.users.listEmailsForAuthenticatedUser().catch(() => ({ data: [] }))
  ]);
  return { githubId: String(profile.id), username: profile.login, email: profile.email || emails.find((item) => item.primary)?.email || null, avatarUrl: profile.avatar_url };
}

export async function listGithubRepos(accessToken) {
  const octokit = getClient(accessToken);
  return octokit.paginate(octokit.rest.repos.listForAuthenticatedUser, { affiliation: 'owner,collaborator,organization_member', per_page: 100, sort: 'updated' });
}

export async function createWebhook(accessToken, fullName, webhookUrl, secret) {
  const { owner, repo } = splitRepo(fullName);
  const { data } = await getClient(accessToken).rest.repos.createWebhook({ owner, repo, name: 'web', active: true, events: ['pull_request'], config: { url: webhookUrl, content_type: 'json', secret, insecure_ssl: '0' } });
  return data.id;
}

export async function deleteWebhook(accessToken, fullName, hookId) {
  const { owner, repo } = splitRepo(fullName);
  await getClient(accessToken).rest.repos.deleteWebhook({ owner, repo, hook_id: hookId });
}

export async function getPullRequestFiles(accessToken, fullName, pullNumber) {
  const { owner, repo } = splitRepo(fullName);
  const octokit = getClient(accessToken);
  return octokit.paginate(octokit.rest.pulls.listFiles, { owner, repo, pull_number: pullNumber, per_page: 100 });
}

export async function createPullRequestReview(accessToken, fullName, pullNumber, headSha, comments) {
  if (!comments.length) return 0;
  const { owner, repo } = splitRepo(fullName);
  const validComments = comments.map(({ file, line, comment }) => ({ path: file, line, side: 'RIGHT', body: comment }));
  await getClient(accessToken).rest.pulls.createReview({ owner, repo, pull_number: pullNumber, commit_id: headSha, event: 'COMMENT', comments: validComments, body: 'Automated MergeSage review.' });
  return validComments.length;
}
