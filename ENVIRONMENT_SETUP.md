# Smart Attendance System — Environment Setup Guide

This document lists all environment variables required to run the Smart Attendance System backend and frontend.

---

## 🛠️ Backend Environment Variables (`server/.env`)

Below is the list of supported and validated environment variables.

### 🌐 Server Configuration
* **`NODE_ENV`**: Defines the application runtime context.
  * Values: `development`, `test`, `staging`, `production`
  * Default: `development`
* **`PORT`**: Port number for the express API server.
  * Default: `5000`
* **`HOST`**: Binding host address.
  * Default: `0.0.0.0`
* **`APP_URL`**: Public URL of the frontend application.
  * Default: `http://localhost:5173`
* **`API_BASE_URL`**: Base URL of the API.
  * Default: `http://localhost:5000`

### 🗄️ Database (MongoDB) Configuration
* **`MONGODB_URI`**: MongoDB connection string.
  * Default: `mongodb://127.0.0.1:27017/smartattend_db`
* **`MONGODB_DB_NAME`**: Database name.
  * Default: `smartattend_db`
* **`MONGODB_MAX_POOL_SIZE`**: Maximum connections in pool.
  * Default: `20`

### 🔑 Security & Session Settings
* **`JWT_ACCESS_SECRET`**: HMAC secret key used for signing short-lived access tokens.
  * Default: `development_access_secret_change`
* **`JWT_REFRESH_SECRET`**: HMAC secret key used for signing long-lived refresh tokens.
  * Default: `development_refresh_secret_change`
* **`JWT_ACCESS_EXPIRES_IN`**: Access token expiration.
  * Default: `15m`
* **`JWT_REFRESH_EXPIRES_IN`**: Refresh token expiration.
  * Default: `7d`

### 📧 Email Configuration (SMTP)
* **`SMTP_HOST`**: Hostname of SMTP mail server.
* **`SMTP_PORT`**: Port for SMTP connection.
* **`SMTP_USER`**: Username for SMTP authentication.
* **`SMTP_PASS`**: Password/Token for SMTP authentication.
* **`SMTP_FROM`**: Sender email address.
  * Example: `"Smart Attendance" <noreply@smartattendance.edu>`

---

## 💻 Frontend Environment Variables (`client/.env.production`)

* **`VITE_API_URL`**: Points to the backend API base endpoint.
  * Value: `http://localhost:5000`
