from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def home():
    return {
        "message": "Welcome to JobTrack API!",
        "status": "Backend is running successfully"
    }
    
    
@app.get("/applications")
def get_applications():
    return {
        "applications": [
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
            },
            {
                "id": 3,
                "company": "Amazon",
                "role": "Software Engineer",
                "status": "Rejected"
            }
        ]
    }