# MergeSage

MergeSage is a local-first AI code reviewer for GitHub pull requests. I built it to make the first pass of code review quicker: connect a repository, open or update a pull request, and get focused feedback directly on the changed lines.

It is intentionally straightforward. The dashboard stays out of the way, while the real feedback lands where the work happens: on the pull request itself.

> This project is set up for local development. Deployment is deliberately out of scope for now.

## What happens when a pull request changes?

1. You sign in with GitHub and choose a repository to connect.
2. MergeSage creates a GitHub webhook for pull-request events.
3. GitHub tells MergeSage when a pull request is opened or updated.
4. The review is queued so GitHub is never held up waiting for AI.
5. A background worker fetches the changed files, asks Gemini to review them, and validates the returned line locations.
6. Useful findings are posted as inline GitHub comments and saved to the dashboard.

Behind the scenes, MergeSage uses React, Express, MongoDB, Redis, BullMQ, GitHub OAuth, GitHub webhooks, and Gemini.

## Before you begin

You will need:

- Node.js 18 or newer
- Docker Desktop
- A GitHub account
- A Google account for a Gemini API key
- A free [ngrok](https://dashboard.ngrok.com/signup) account so GitHub can reach your computer while you are testing locally

## Install the project

Open PowerShell and move into the project folder:

```powershell
cd C:\Users\kaura\Downloads\MergeSage
npm install
```

Next, create the two local environment files:

```powershell
Copy-Item .\server\.env.example .\server\.env
Copy-Item .\client\.env.example .\client\.env
```

Those files live here:

```text
C:\Users\kaura\Downloads\MergeSage\server\.env
C:\Users\kaura\Downloads\MergeSage\client\.env
```

They contain private credentials. Keep them off GitHub and never paste their contents into chats or screenshots.

## Start MongoDB and Redis

Open Docker Desktop, wait until it is running, then run:

```powershell
docker run --name mergesage-mongo -p 27017:27017 -d mongo:8
docker run --name mergesage-redis -p 6379:6379 -d redis:7-alpine
```

These commands only create the containers once. The next time you work on the project, use:

```powershell
docker start mergesage-mongo
docker start mergesage-redis
```

You can confirm both services are running with:

```powershell
docker ps
```

## Configure the server

Open the server environment file:

```powershell
notepad C:\Users\kaura\Downloads\MergeSage\server\.env
```

Leave these local settings as they are:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/mergesage
REDIS_URL=redis://localhost:6379
JWT_EXPIRES_IN=7d
GITHUB_REDIRECT_URI=http://localhost:5000/api/auth/callback
GEMINI_MODEL=gemini-2.0-flash
```

### Generate the local secrets

Run this command three times:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the three separate results into these fields:

```env
JWT_SECRET=first_generated_value
TOKEN_ENCRYPTION_KEY=second_generated_value
GITHUB_WEBHOOK_SECRET=third_generated_value
```

`TOKEN_ENCRYPTION_KEY` must be the entire 64-character value. Do not add quotation marks.

## Create the GitHub sign-in app

1. Go to <https://github.com/settings/developers>.
2. Select **OAuth Apps**, then **New OAuth App**.
3. Complete the form with these values:

   ```text
   Application name: MergeSage Local
   Homepage URL: http://localhost:5173
   Application description: Local AI pull-request reviewer
   Authorization callback URL: http://localhost:5000/api/auth/callback
   ```

4. Click **Register application**.
5. Copy the **Client ID** and paste it after `GITHUB_CLIENT_ID=` in `server/.env`.
6. Click **Generate a new client secret**, copy it immediately, and paste it after `GITHUB_CLIENT_SECRET=`.

At this point, these lines should have real values:

```env
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
```

## Add Gemini

1. Visit <https://aistudio.google.com/app/apikey>.
2. Choose **Create API key**.
3. Select or create a Google Cloud project if Google asks.
4. Copy the key and add it to `server/.env`:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   ```

## Let GitHub reach your local server

GitHub cannot send a webhook to `localhost`. ngrok gives your computer a temporary public HTTPS address that forwards safely to your local API.

Install ngrok if you do not already have it:

```powershell
winget install ngrok.ngrok
```

Create a free ngrok account, find its authtoken, then open ngrok's configuration file:

```powershell
notepad C:\Users\kaura\AppData\Local\ngrok\ngrok.yml
```

Replace the file contents with this, inserting your own token after `authtoken:`:

```yaml
version: 3
agent:
  authtoken: PASTE_YOUR_NGROK_AUTHTOKEN_HERE
```

Save it, then check that ngrok accepts the file:

```powershell
ngrok config check
```

## Run MergeSage

Open four separate PowerShell windows. In each one, first run:

```powershell
cd C:\Users\kaura\Downloads\MergeSage
```

Then leave one of these commands running in each window:

| What it runs | Command |
| --- | --- |
| API server | `npm run dev:server` |
| Website | `npm run dev:client` |
| Review worker | `npm run worker --workspace server` |
| Public webhook tunnel | `ngrok http 5000` |

The ngrok window will show a forwarding URL, for example:

```text
https://your-random-name.ngrok-free.dev
```

Copy that address, open `server/.env`, and update this line:

```env
WEBHOOK_URL=https://your-random-name.ngrok-free.dev/api/webhooks/github
```

Save the file. Restart the API server only: press `Ctrl + C` in its window, then run `npm run dev:server` again.

Before connecting a repository, confirm that GitHub can reach the server. Open this in a browser, using your actual ngrok URL:

```text
https://your-random-name.ngrok-free.dev/api/health
```

The result should be:

```json
{"success":true,"data":{"status":"ok"}}
```

## Try a review

1. Go to <http://localhost:5173>.
2. Select **Continue with GitHub** and authorize the app.
3. Open **Repositories** and connect one repository.
4. Create a small test pull request, or push a new commit to an existing one.
5. Keep an eye on the review-worker terminal. It handles the review in the background.
6. Look for inline comments on GitHub and the review entry in the MergeSage dashboard.

## A note about ngrok URLs

Free ngrok URLs can change whenever you stop and start ngrok. If that happens:

1. Update `WEBHOOK_URL` in `server/.env`.
2. Restart the API server.
3. Disconnect and reconnect each repository in MergeSage.

The reconnect matters because it replaces the GitHub webhook with one pointing at the new ngrok address.

## Troubleshooting

### `EADDRINUSE: address already in use :::5000`

The API server is already running. Close the duplicate terminal instead of starting another server on the same port.

### A `favicon.ico` 404 appears in ngrok

Browsers automatically ask websites for a small tab icon called a favicon. It has nothing to do with MergeSage's interface or review features. The server handles this request quietly now, so it should not appear again.

### ngrok says it cannot parse `ngrok.yml`

Make sure the file contains this exact indentation. Use spaces, not tabs:

```yaml
version: 3
agent:
  authtoken: your_token_here
```

### A pull request does not receive a review

Check these four things first:

- MongoDB and Redis are both running in Docker.
- The API server, worker, and ngrok windows are still open.
- The repository is connected in MergeSage.
- The repository was disconnected and reconnected after the latest ngrok URL was set.

## Security

GitHub access tokens are encrypted before they are stored in MongoDB. GitHub webhook signatures are checked before work is added to the queue. If you no longer want to use MergeSage, **Settings** includes an account-deletion option that removes stored review data and connected repository webhooks.

## How the pieces connect

```text
GitHub sign-in → encrypted GitHub token + session cookie
Pull request event → ngrok → signature check → Redis limit → BullMQ queue
Worker → GitHub changed files → Gemini review → changed-line validation
       → GitHub inline comments + MongoDB review history → dashboard
```
