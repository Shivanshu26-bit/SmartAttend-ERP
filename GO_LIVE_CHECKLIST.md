# SmartAttend ERP - Go-Live Checklist

This checklist evaluates the production readiness of SmartAttend ERP prior to pilot launching.

---

## ✅ READY
- **Database Backend**: MongoDB Atlas is fully connected and verified (`cluster0.smtrz0t.mongodb.net`).
- **Core ERP Services**: Timetables, courses, and department databases are populated and verified.
- **Smart Attendance Logic**: Face descriptors (128-dimensional matches), Liveness challenge/attempts, and GPS Geofencing algorithms are fully verified and unit-tested.
- **Authentication Pages**: Full Forgot Password, Reset Password, and Email Verification frontend routes and state actions are ready and tested.
- **Mailing Engine**: Nodemon SMTP delivery is integrated; dynamic Ethereal test accounts run successfully in non-production.
- **Static Assets & Models**: Locally served face-api weights located in `client/public/models/` resolve without external HTTP fetching blocks.

---

## ⚠️ NEEDS ATTENTION
- **Production Secrets**: Secure 256-bit environment variable strings (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`) must be explicitly set in the hosting environment (they fallback to development defaults if missing).
- **CORS Allowed Origins**: Whitelist domains (`CORS_ORIGINS`) must be updated from local developer ports to the final production domain name.

---

## 🚫 BLOCKERS
- **Domain & SSL Cert Installation**: Certbot must run on the destination Nginx server to configure SSL paths. Webcams and GPS locations require a secure `https://` context to function on client devices.
- **Reverse Proxy Setup**: The Nginx configuration files `/infra/nginx/nginx.conf` and `/infra/nginx/default.conf` are complete but need to be copied and activated in the hosting server's Nginx configuration directory (`/etc/nginx/`).
