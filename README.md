# SkillBridge

SkillBridge is a full-stack job marketplace for job seekers, employers, and administrators. It combines job publishing, application management, CV uploads, notifications, AI-assisted matching, M-Pesa payments, and platform administration.

## Features

### Job seekers
- Register and verify an email address
- Browse and filter published jobs
- Add skills and project portfolios
- Receive AI qualification guidance before applying
- Submit a PDF CV and cover letter
- Track application status and filter applications
- Receive in-app notifications and messages
- Receive AI application coaching

### Employers
- Post and edit jobs with structured skill tags
- Publish jobs through M-Pesa
- Review CVs and cover letters
- Search and filter applicants
- View AI match scores and interview guidance
- Update applicant status
- Message applicants
- Generate job drafts with AI
- Download employer reports

### Administrators
- Manage employers and job seekers
- Monitor jobs and applications
- Review job publishing and AI subscription payments
- View success, pending, and failed payment summaries
- View 7-day platform activity, revenue, and payment charts
- Generate PDF reports and AI platform summaries
- Access unlimited AI use

## Technology

- Frontend: React 19, Vite, Redux Toolkit, React Router, Bootstrap, Recharts
- Backend: Node.js, Express 5, Mongoose, JWT cookies
- Database: MongoDB
- File storage: Cloudinary
- AI: Groq OpenAI-compatible API
- Email: Brevo API with SMTP fallback
- Payments: Safaricom Daraja M-Pesa STK Push
- Security: Helmet, CORS allowlists, CSRF tokens, rate limiting, HPP, Mongo input sanitization, revocable sessions

## Repository layout

```text
backend/
  controllers/
  middleware/
  models/
  routes/
  services/
  utils/
frontend/
  src/
    components/
    layout/
    pages/
    store/
```

## Local setup

### Prerequisites
- Node.js 20 or newer
- MongoDB database
- Cloudinary account
- Groq API key
- Brevo or SMTP credentials
- Safaricom Daraja credentials for payments

### Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm start
```

The backend defaults to the port declared in `PORT`.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Create `frontend/.env` if the API URL is not defined by the existing Redux configuration:

```env
VITE_API_URL=http://localhost:7000
```

## Environment variables

### Core

| Variable | Purpose |
|---|---|
| `PORT` | Backend HTTP port |
| `MONGO_URL` | MongoDB connection string |
| `JWT_SECRET` | Access-token signing secret |
| `NODE_ENV` | `development` or `production` |
| `FRONTEND_URL` | Allowed production frontend origin |

### Email

| Variable | Purpose |
|---|---|
| `BREVO_API_KEY` | Brevo HTTPS API key |
| `BREVO_SENDER_NAME` | Verified sender display name |
| `BREVO_SENDER_EMAIL` | Verified Brevo sender |
| `CONTACT_SUPPORT_EMAIL` | Destination for public contact form messages |
| `SMTP_HOST` | SMTP fallback host |
| `SMTP_PORT` | SMTP fallback port |
| `SMTP_USER` | SMTP user |
| `SMTP_PASS` | SMTP password |
| `MAIL_FROM` | SMTP sender |

### Cloudinary

| Variable | Purpose |
|---|---|
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

### Groq

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Server-side Groq API key |
| `GROQ_MODEL` | Groq model ID |

### M-Pesa / Daraja

| Variable | Purpose |
|---|---|
| `DARAJA_BASE_URL` | Daraja sandbox or production base URL |
| `DARAJA_CONSUMER_KEY` | Daraja consumer key |
| `DARAJA_CONSUMER_SECRET` | Daraja consumer secret |
| `DARAJA_SHORTCODE` | M-Pesa business shortcode |
| `DARAJA_PASSKEY` | Daraja passkey |
| `DARAJA_CALLBACK_URL` | Public M-Pesa callback URL |
| `JOB_POSTING_FEE` | Job publication charge |
| `AI_SUBSCRIPTION_FEE` | Monthly AI charge |

Never commit real secrets or `.env` files. Rotate any credentials that have been shared or committed.

## Authentication and sessions

- Passwords are hashed with bcrypt
- Session access cookies are HTTP-only
- Access tokens expire after 15 minutes
- Refresh sessions expire after 7 days
- Password changes and resets revoke sessions
- Mutating browser requests require a matching CSRF token
- Invalid or expired sessions return authorization errors instead of generic 500 responses

## API protection

The backend includes:
- Helmet security headers
- Strict CORS origin allowlisting
- CSRF validation for browser mutations
- Global API rate limiting
- Login, registration, account recovery, AI, upload, and callback-specific limits
- Mongo input sanitization
- HTTP parameter-pollution protection
- Request-size limits
- No-store caching for authentication and payment responses
- Server-owner checks for jobs and applications
- Role authorization middleware
- Audit records for security-sensitive actions

Payment callbacks are fail-closed: a successful callback is reconciled with Daraja before job publication or AI activation.

AI output is advisory. Deterministic skill/tag matching is used as a secondary guardrail, and admin accounts receive unlimited system-owned AI access.

## Main API groups

| Group | Base route |
|---|---|
| Authentication | `/api/v1/auth` |
| Job seekers | `/api/v1/jobseeker` |
| Employers | `/api/v1/employer` |
| Administrators | `/api/v1/admin` |
| Notifications | `/api/v1/notifications` |
| AI | `/api/v1/ai` |
| M-Pesa | `/api/v1/mpesa` |
| Health | `/api/v1/health` |

## Build and deployment

### Frontend

```powershell
cd frontend
npm run build
```

Deploy `frontend/dist` to Vercel or a static host. Configure the frontend production API URL.

### Backend

```powershell
cd backend
node server.js
```

Deploy to Render or another Node host. Set environment variables in the host dashboard and enable HTTPS.

Production requirements:
- `NODE_ENV=production`
- `FRONTEND_URL=https://your-frontend-domain`
- HTTPS callback URLs for M-Pesa
- MongoDB network access
- Cloudinary credentials
- Daraja production credentials
- Groq, Brevo, and payment credentials

## Security operations

Before production:
1. Rotate all previously exposed credentials.
2. Use unique production secrets.
3. Restrict MongoDB network access.
4. Use signed/private CV delivery where possible.
5. Configure Daraja callback reconciliation.
6. Review audit logs and failed payment records.
7. Configure infrastructure or Redis-backed distributed rate limits for multiple backend instances.

## Validation

```powershell
cd frontend
npm run build

cd ../backend
node --check server.js
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```
