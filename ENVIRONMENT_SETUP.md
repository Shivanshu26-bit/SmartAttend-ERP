# SmartAttend ERP — Environment Setup Guide

This document lists all environment variables required to run the SmartAttend ERP backend and frontend systems in Development, Staging, and Production.

---

## 🛠️ Backend Environment Variables (`server/.env`)

Create a `.env` file in the `server` directory. Below is the list of supported and validated variables.

### 🌐 Server Configuration
* **`NODE_ENV`**: Defines the application runtime context.
  * Values: `development`, `test`, `staging`, `production`
  * Default: `development`
* **`PORT`**: Port number for the express API server.
  * Default: `5000`
* **`HOST`**: Binding host address.
  * Default: `0.0.0.0`
* **`APP_URL`**: Public URL of the frontend application (used for CORS and redirect URLs).
  * Default: `http://localhost:5173`
* **`CLIENT_URL`**: Alias configuration for client cross-origin routing (CORS).
  * Default: Same as `APP_URL`
* **`API_BASE_URL`**: Base URL of the API itself.
  * Default: `http://localhost:5000`

### 🗄️ Database (MongoDB) Configuration
* **`MONGODB_URI`**: MongoDB connection string. **(Required in production)**
  * Default: `mongodb://127.0.0.1:27017/smartattend_erp`
* **`MONGODB_DB_NAME`**: Database name.
  * Default: `smartattend_erp`
* **`MONGODB_MAX_POOL_SIZE`**: Maximum connections in pool.
  * Default: `20`

### 🔑 Security & Session Settings
* **`JWT_ACCESS_SECRET`**: HMAC secret key used for signing short-lived access tokens. **(Required in production, minimum 32 chars)**
  * Default: `development_access_secret_change_before_production`
* **`JWT_REFRESH_SECRET`**: HMAC secret key used for signing long-lived refresh tokens. **(Required in production, minimum 32 chars)**
  * Default: `development_refresh_secret_change_before_production`
* **`JWT_ACCESS_EXPIRES_IN`**: Access token expiration.
  * Default: `15m`
* **`JWT_REFRESH_EXPIRES_IN`**: Refresh token expiration.
  * Default: `7d`

### 📧 Email Configuration (SMTP)
* **`SMTP_HOST`**: Hostname of SMTP mail server (e.g., SendGrid, Mailgun, AWS SES).
* **`SMTP_PORT`**: Port for SMTP connection (e.g., 587 or 465).
* **`SMTP_USER`**: Username for SMTP authentication.
* **`SMTP_PASS`**: Password/Token for SMTP authentication.
* **`SMTP_FROM`**: Sender email address.
  * Example: `"SmartAttend Alert" <noreply@smartattend.edu>`

---

## 💻 Frontend Environment Variables (`client/.env.production`)

Create `.env.production` in the `client` directory.

* **`VITE_API_URL`**: Points to the backend API base endpoint.
  * Value: `http://localhost:5000` (or your domain, e.g. `https://api.smartattend.edu`)
