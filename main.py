
from fastapi import FastAPI, HTTPException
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


# GET - Fetch all applications
@app.get("/applications")
def get_applications():
    return {
        "applications": applications
    }


# POST - Add a new application
@app.post("/applications")
def add_application(application: JobApplication):

    new_id = max(
        [item["id"] for item in applications],
        default=0
    ) + 1

    new_application = {
        "id": new_id,
        "company": application.company,
        "role": application.role,
        "status": application.status
    }

    applications.append(new_application)

    return {
        "message": "Application added successfully!",
        "application": new_application
    }


# PUT - Update an existing application
@app.put("/applications/{application_id}")
def update_application(
    application_id: int,
    updated_data: JobApplication
):

    for application in applications:

        if application["id"] == application_id:

            application["company"] = updated_data.company
            application["role"] = updated_data.role
            application["status"] = updated_data.status

            return {
                "message": "Application updated successfully!",
                "application": application
            }

    raise HTTPException(
        status_code=404,
        detail="Application not found"
    )


# DELETE - Delete an application
@app.delete("/applications/{application_id}")
def delete_application(application_id: int):

    for application in applications:

        if application["id"] == application_id:

            applications.remove(application)

            return {
                "message": "Application deleted successfully!"
            }

    raise HTTPException(
        status_code=404,
        detail="Application not found"
    )
