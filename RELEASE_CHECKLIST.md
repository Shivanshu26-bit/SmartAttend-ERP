# SmartAttend ERP — Release Checklist

Verify all points in this checklist prior to launching SmartAttend ERP to live production.

---

## 🔏 1. Security & Token Protection
- [ ] Ensure `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are customized, random, and at least 32 characters in length.
- [ ] Confirm Socket.io CORS wildcard `*` is disabled and scoped only to your validated `CLIENT_URL`.
- [ ] Verify rate limiting is enabled on public endpoints (`/auth/login`, `/auth/password-reset/*`).
- [ ] Check that no debug passwords, mock API bypasses, or testing simulator keys are present in production configs.

---

## 🧪 2. Test Suite & Validation
- [ ] Run `npm test` inside `server` and confirm all tests compile and pass successfully.
- [ ] Run `npm run build` inside `client` to verify Vite bundle output.
- [ ] Check logs for warning events or unhandled promise rejections.

---

## 🛜 3. Integrations & Infrastructure
- [ ] Verify MongoDB connection pool size and timeouts match Atlas capacity.
- [ ] Ensure SMTP email settings (`SMTP_HOST`, credentials) are verified, and templates are validated for mailings.
- [ ] Test Socket.io event emissions end-to-end (connecting to live server).

---

## 📋 4. Backup & Rollback
- [ ] Establish automated daily MongoDB database snapshots.
- [ ] Verify PM2 logs are configured to write to permanent log files.
- [ ] Document code rollback steps in case of service failures.
