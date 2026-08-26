import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { encryptToken } from '../services/crypto.service.js';
import { getGithubProfile } from '../services/github.service.js';

const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: env.nodeEnv === 'production', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' };
const stateCookieOptions = { httpOnly: true, sameSite: 'lax', secure: env.nodeEnv === 'production', maxAge: 10 * 60 * 1000, path: '/' };
const publicUser = (user) => ({ id: user.id, username: user.username, email: user.email, avatarUrl: user.avatarUrl, plan: user.plan, createdAt: user.createdAt });

export function startGithubAuth(req, res) {
  const state = jwt.sign({ nonce: crypto.randomBytes(16).toString('hex') }, env.jwtSecret, { expiresIn: '10m' });
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', env.githubClientId);
  url.searchParams.set('redirect_uri', env.githubRedirectUri);
  url.searchParams.set('scope', 'read:user user:email repo admin:repo_hook');
  url.searchParams.set('state', state);
  res.cookie('mergesage_oauth_state', state, stateCookieOptions);
  return res.redirect(url.toString());
}

export async function githubCallback(req, res, next) {
  try {
    const { code, state } = req.query;
    if (!code || !state || !req.cookies?.mergesage_oauth_state || state !== req.cookies.mergesage_oauth_state) throw new Error('GitHub did not return a valid authorization response');
    jwt.verify(state, env.jwtSecret);
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: env.githubClientId, client_secret: env.githubClientSecret, code, redirect_uri: env.githubRedirectUri }) });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) throw new Error(tokenData.error_description || 'Unable to exchange GitHub authorization code');
    const profile = await getGithubProfile(tokenData.access_token);
    const user = await User.findOneAndUpdate({ githubId: profile.githubId }, { ...profile, githubAccessToken: encryptToken(tokenData.access_token) }, { upsert: true, new: true, setDefaultsOnInsert: true });
    const session = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
    res.clearCookie('mergesage_oauth_state', stateCookieOptions);
    res.cookie('mergesage_token', session, cookieOptions);
    return res.redirect(`${env.clientUrl}/dashboard`);
  } catch (error) { return next(error); }
}

export function getCurrentUser(req, res) { return res.json({ success: true, data: publicUser(req.user) }); }
export function logout(req, res) { res.clearCookie('mergesage_token', { ...cookieOptions, maxAge: undefined }); return res.json({ success: true, message: 'Logged out' }); }
