
from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from database import engine, get_db, Base
from models import JobApplication

app = FastAPI()

# Create database tables
Base.metadata.create_all(bind=engine)

# Request and response validation
class ApplicationSchema(BaseModel):
    company: str
    role: str
    status: str

class ApplicationResponse(ApplicationSchema):
    id: int

    model_config = ConfigDict(from_attributes=True)

# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to JobTrack API!",
        "status": "Backend connected to PostgreSQL"
    }

# GET - Fetch all applications
@app.get("/applications")
def get_applications(db: Session = Depends(get_db)):

    applications = db.query(JobApplication).all()

    return applications

# POST - Add application
@app.post("/applications", response_model=ApplicationResponse)
def add_application(
    application: ApplicationSchema,
    db: Session = Depends(get_db)
):

    new_application = JobApplication(
        company=application.company,
        role=application.role,
        status=application.status
    )

    db.add(new_application)
    db.commit()
    db.refresh(new_application)

    return new_application

# PUT - Update application
@app.put(
    "/applications/{application_id}",
    response_model=ApplicationResponse
)
def update_application(
    application_id: int,
    updated_data: ApplicationSchema,
    db: Session = Depends(get_db)
):

    application = db.query(JobApplication).filter(
        JobApplication.id == application_id
    ).first()

    if application is None:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    application.company = updated_data.company
    application.role = updated_data.role
    application.status = updated_data.status

    db.commit()
    db.refresh(application)

    return application

# DELETE - Delete application
@app.delete("/applications/{application_id}")
def delete_application(
    application_id: int,
    db: Session = Depends(get_db)
):

    application = db.query(JobApplication).filter(
        JobApplication.id == application_id
    ).first()

    if application is None:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    db.delete(application)
    db.commit()

    return {
        "message": "Application deleted successfully!"
    }