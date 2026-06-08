# SmartAttend ERP

SmartAttend ERP is a production-oriented university attendance management system scaffold. It is designed for attendance workflows that require JWT authentication, MongoDB Atlas, face recognition, GPS verification, liveness checks, ERP synchronization, student/faculty/admin dashboards, analytics, PWA support, Docker deployment, and CI/CD through GitHub Actions.

## Phase 1 Scope

This phase implements the root configuration, server foundation, database foundation, environment validation, logging, security middleware, CORS, JWT utilities, upload configuration, centralized API responses, and centralized API errors.

## Runtime Requirements

- Node.js 20.11 or newer
- npm 10 or newer
- MongoDB Atlas cluster or compatible MongoDB deployment

## Environment Setup

Create a `.env` file from `.env.example` and replace all secrets before running the server.

Required production values include:

- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_PASSWORD_RESET_SECRET`
- `JWT_EMAIL_VERIFICATION_SECRET`
- `COOKIE_SECRET`
- `CORS_ORIGINS`

## Commands

```bash
npm install
npm run dev
npm start
npm test
npm run lint
```

## Server Entry Points

- `server/src/server.js` starts the HTTP server and connects to MongoDB.
- `server/src/app.js` configures Express, security middleware, CORS, request parsing, health checks, routes, not-found handling, and centralized error handling.

## API Health Check

```text
GET /health
GET /api/v1/health
```

## MongoDB Atlas

The server accepts standard MongoDB Atlas connection strings through `MONGODB_URI`. Use a least-privilege database user, restrict Atlas network access to approved deployment IP ranges, and enable TLS through the Atlas URI defaults.

## Security Foundation

Phase 1 includes:

- Helmet security headers
- Strict CORS configuration
- Request size limits
- Cookie parsing with secret support
- HTTP parameter pollution protection
- MongoDB operator sanitization
- XSS sanitization
- Rate limiting
- Centralized API errors
- Winston structured logging
- Graceful shutdown handling

## Project Status

The project scaffold is intentionally broad. Remaining phases will fill authentication, database models, academic master data, attendance sessions, face recognition, GPS verification, liveness detection, dashboards, analytics, ERP sync, PWA behavior, testing, and deployment workflows.
