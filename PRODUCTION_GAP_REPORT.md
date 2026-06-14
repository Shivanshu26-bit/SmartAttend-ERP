# SmartAttend ERP - Production Gap Report

This report documents the remaining gaps between the current codebase state and a production-grade deployable environment.

## 1. Authentication & Email Delivery Gaps

### SMTP Configuration (Critical)
- **Current State**: No SMTP server configuration exists in the `.env` file. The notification system defaults to printing emails to the console logs using a mock console transporter.
- **Production Requirement**: A valid external SMTP provider (such as SendGrid, AWS SES, or Mailgun) must be configured in the `.env` file with credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).
- **Status**: **Gap / Blocker**

## 2. Infrastructure & Deployment Gaps

### Nginx Reverse Proxy Configuration (High)
- **Current State**: The configuration files `infra/nginx/nginx.conf` and `infra/nginx/default.conf` exist but are entirely empty (0 bytes).
- **Production Requirement**: A production-ready reverse proxy configuration is required to route traffic to the client service and API backend, handle rate limiting, and serve static assets.
- **Status**: **Gap / Blocker**

### HTTPS & SSL Readiness (High)
- **Current State**: No SSL/TLS certificate configuration is present. The system is served over HTTP. Webcam and GPS verification (Face Recognition, GPS Geofencing) require secure contexts (`https://`) to be accessible on modern browsers and mobile devices.
- **Production Requirement**: SSL certificates (e.g., Let's Encrypt) must be provisioned and configured inside Nginx or on a cloud load balancer.
- **Status**: **Gap / Blocker**

### Production Environment Variables (Medium)
- **Current State**: Production secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`) default to development placeholders if not explicitly provided in the environment.
- **Production Requirement**: Secure, randomly generated 256-bit entropy keys must be configured for all secrets in the production environment.
- **Status**: **Configuration Task**

### CORS Configuration (Medium)
- **Current State**: `CORS_ORIGINS` is configured to whitelist local development origins (`http://localhost:5173`, etc.).
- **Production Requirement**: Whitelist must be set to the actual production domains.
- **Status**: **Configuration Task**
