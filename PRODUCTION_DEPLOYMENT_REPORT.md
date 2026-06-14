# SmartAttend ERP - Production Deployment Report

This report documents the final production deployment parameters, DNS configs, SSL settings, and startup steps for SmartAttend ERP.

## 🌐 Deployment Overview
- **Frontend URL**: `http://localhost:5173` (Development) / `https://smartattend.edu` (Production Target)
- **Backend URL**: `http://localhost:5000` (Development) / `https://smartattend.edu/api/v1` (Production Target)
- **Database Status**: Connected to MongoDB Atlas (`mongodb+srv://shivanshushukla335_db_user:...@cluster0.smtrz0t.mongodb.net/smartattend_erp`)
- **SMTP Status**: Ethereal sandbox configured for simulated delivery; requires real SMTP credentials in production environment.
- **SSL / HTTPS Status**: Prepared Nginx configuration files with Let's Encrypt integration. Certbot must be run on the live host to activate HTTPS.

## 🛠️ Startup Commands
To launch the backend in production mode using PM2:
```bash
cd server
npm install --only=production
pm2 start src/server.js --name "smartattend-backend" --node-args="-r dotenv/config"
```

To build and serve the client:
```bash
cd client
npm install
npm run build
# Copy dist contents to Nginx document root
sudo cp -r dist/* /var/www/smartattend/client/dist/
```
