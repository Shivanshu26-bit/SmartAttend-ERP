# SmartAttend ERP - Frontend Client

React + Vite + Tailwind CSS frontend application for SmartAttend ERP attendance verification system.

## Setup

### Prerequisites

- Node.js 16+ and npm

### Installation

```bash
cd client
npm install
```

### Development

```bash
npm run dev
```

Server will run on `http://localhost:5173`

### Build

```bash
npm run build
```

## Project Structure

```
src/
├── api/
│   ├── client.js          # Axios instance with interceptors
│   └── endpoints.js       # API endpoint definitions
├── components/
│   ├── Button.jsx         # Reusable button component
│   ├── Card.jsx           # Card components
│   ├── Alert.jsx          # Alert component
│   ├── Form.jsx           # Form inputs
│   ├── Navbar.jsx         # Top navigation
│   ├── Sidebar.jsx        # Side navigation
│   ├── ProtectedRoute.jsx # Route protection
├── layouts/
│   ├── MainLayout.jsx     # Authenticated layout
│   └── AuthLayout.jsx     # Auth pages layout
├── pages/
│   ├── auth/
│   │   └── LoginPage.jsx
│   ├── student/
│   │   ├── StudentDashboard.jsx
│   │   ├── AttendancePage.jsx
│   │   └── CoursesPage.jsx
│   ├── faculty/
│   │   ├── FacultyDashboard.jsx
│   │   └── SessionsPage.jsx
│   └── admin/
│       ├── AdminDashboard.jsx
│       └── UsersPage.jsx
├── store/
│   └── authStore.js       # Zustand auth store
├── styles/
│   └── index.css          # Global styles
├── App.jsx                # Main app component
└── main.jsx               # Entry point
```

## Features

### Authentication

- JWT-based authentication
- Automatic token refresh
- Session management
- Protected routes by role

### Student Portal

- Dashboard with attendance statistics
- Attendance records view
- Course enrollment management
- Attendance history

### Faculty Portal

- Dashboard with session statistics
- Session management (create, open, close)
- Student attendance monitoring
- Course management

### Admin Portal

- System overview dashboard
- User management
- Department management
- System health monitoring

## API Integration

The frontend integrates with the backend API at `/api/v1/` by default.

Configure the API base URL:

```bash
# .env or environment variable
VITE_API_URL=http://localhost:3000/api/v1
```

## Styling

- **Framework**: Tailwind CSS with dark theme
- **Colors**: Cyan (#06b6d4) primary accent, Slate-950 background
- **Icons**: Lucide React
- **Components**: Custom dark-themed components

## Development Notes

- All authentication tokens are stored in localStorage
- Protected routes require valid authentication and matching role
- API responses follow the backend ApiResponse format
- Error handling includes automatic logout on 401 responses
