
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

applications = [
    {
        "id": 1,
        "company": "Google",
        "role": "Python Developer",
        "status": "Applied"
    },
    {
        "id": 2,
        "company": "Microsoft",
        "role": "Backend Developer",
        "status": "Interview"
    }
]

class JobApplication(BaseModel):
    company: str
    role: str
    status: str

@app.get("/")
def home():
    return {
        "message": "Welcome to JobTrack API!",
        "status": "Backend is running successfully"
    }

@app.get("/applications")
def get_applications():
    return {
        "applications": applications
    }

@app.post("/applications")
def add_application(application: JobApplication):
    new_application = {
        "id": len(applications) + 1,
        "company": application.company,
        "role": application.role,
        "status": application.status
    }

    applications.append(new_application)

    return {
        "message": "Application added successfully!",
        "application": new_application
    }
