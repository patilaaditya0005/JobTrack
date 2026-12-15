
# JobTrack – Job Application Tracker

JobTrack is a full-stack web application designed to help users organize, manage, and track their job applications in one place.

**Status:** Under Development 🚧

## Features Implemented

- User Registration and Login
- JWT-based Authentication
- Password Hashing
- User-specific Application Management
- Add, View, Update and Delete Applications
- Search Applications by Company or Role
- Filter Applications by Status
- Dashboard Statistics
- PostgreSQL Database Integration

## Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- JWT Authentication

### Database
- PostgreSQL

## Project Structure

```text
JobTrack/
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
├── main.py
├── database.py
├── models.py
├── schemas.py
├── requirements.txt
├── .gitignore
└── README.md
```

*Note: Update this structure if your actual project filenames differ.*

## Installation and Setup

### 1. Clone Repository

```bash
git clone https://github.com/patilaaditya0005/JobTrack.git
cd JobTrack
```

### 2. Backend Setup

```bash
python -m venv venv
```

Activate virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the root directory and configure:

- DATABASE_URL
- SECRET_KEY
- ALGORITHM
- ACCESS_TOKEN_EXPIRE_MINUTES

### 3. Start Backend

```bash
python -m uvicorn main:app --reload
```

Backend: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start frontend:

```bash
npm run dev
```

Frontend: http://localhost:5173

## Security

- Passwords are hashed before database storage.
- JWT authentication protects private routes.
- Users can access only their own applications.
- Application updates and deletions are restricted to the authenticated user.

## Future Improvements

- Automated testing
- Improved dashboard analytics
- Application deadline reminders
- Interview scheduling
- Resume management
- Deployment

## Author

**Aaditya Patil**

GitHub: https://github.com/patilaaditya0005
