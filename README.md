# BSW Connect

A mobile-friendly networking app for Buffalo Startup Week. Investors and founders create profiles, express interest in each other, and get email notifications when there's a mutual match.

## Stack

- **Frontend**: React (Vite), hosted on Google Cloud Storage
- **Backend**: Flask + Gunicorn on Cloud Run
- **Database**: Cloud Firestore (native mode)
- **Email**: SendGrid for match notifications

## Features

- Investor and founder profile creation
- Browse and filter attendees by role
- Express interest in other attendees
- Mutual match detection with email notifications to both parties
- Match history tab with contact reveal
- Admin panel to enable/disable networking and manage registered users

## Local Development

### Prerequisites

- Node.js 18+
- Python 3.11+
- A GCP project with Firestore enabled (or run the backend without `GOOGLE_APPLICATION_CREDENTIALS` for in-memory fallback mode)

### Backend

```bash
cd bsw-connect/backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
python app.py
```

Runs on `http://localhost:8080`.

### Frontend

```bash
cd bsw-connect/frontend
npm install
cp .env.production.example .env.local
# Edit .env.local — set VITE_API_URL and VITE_ADMIN_PASSWORD
npm run dev
```

Runs on `http://localhost:5173`.

## Configuration

### Frontend (`bsw-connect/frontend/.env.local`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL |
| `VITE_ADMIN_PASSWORD` | Password for the admin panel |

Copy `.env.production.example` as a starting point. Do not commit `.env.local` or `.env.production`.

### Backend (Cloud Run environment variables)

| Variable | Description |
|---|---|
| `ADMIN_PASSWORD` | Must match `VITE_ADMIN_PASSWORD` in the frontend |
| `SENDGRID_API_KEY` | SendGrid API key for match email notifications |
| `SENDER_EMAIL` | Verified sender address in your SendGrid account |

## Deploying to GCP

Run the deployment script from the repo root. It will prompt for your GCP project ID, deploy the backend to Cloud Run, and upload the built frontend to Cloud Storage.

```bash
chmod +x deploy-to-gcp.sh
./deploy-to-gcp.sh
```

After the first deploy, update the `deploy` script in `bsw-connect/frontend/package.json` with your actual GCS bucket name, then set the backend environment variables:

```bash
gcloud run services update bsw-backend \
  --region us-central1 \
  --update-env-vars ADMIN_PASSWORD=your_password,SENDGRID_API_KEY=your_key,SENDER_EMAIL=your_email
```

For subsequent frontend updates only:

```bash
cd bsw-connect/frontend
npm run deploy
```

## API Reference

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/users` | List all profiles |
| `POST` | `/api/users` | Create or update a profile |
| `GET` | `/api/users/:email` | Get profile by email |
| `PATCH` | `/api/users/:email` | Update profile fields |
| `DELETE` | `/api/users/:email` | Delete a profile |
| `POST` | `/api/interests` | Express interest in another user |
| `DELETE` | `/api/interests/:from/:to` | Remove interest |
| `GET` | `/api/interests/:email` | List users you've expressed interest in |
| `GET` | `/api/matches/:email` | Get mutual matches |
| `GET` | `/api/settings` | Get networking enabled status |
| `POST` | `/api/settings` | Toggle networking (requires admin password) |
| `GET` | `/healthz` | Health check |

## Firestore Schema

| Collection | Document ID | Description |
|---|---|---|
| `users` | `{email}` | Attendee profiles |
| `interests` | `{from}_TO_{to}` | One-directional interest records |
| `matches` | `{sorted_emails}` | Mutual match records |
| `settings` | `main` | App-level settings (networking toggle) |
