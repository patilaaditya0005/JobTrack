# UPDATING THE CODE WITH NEW CODE FOR BETTER UNDERSTANDING 
import os
from datetime import datetime, timedelta, timezone
from typing import Annotated
from typing import Literal

import jwt
from jwt.exceptions import InvalidTokenError

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, EmailStr, ConfigDict, Field

from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from database import engine, get_db, Base
from models import JobApplication, User

from sqlalchemy.exc import SQLAlchemyError


# --------------------------------------------------
# DATABASE
# --------------------------------------------------

Base.metadata.create_all(bind=engine)

app = FastAPI(title="JobTrack API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# AUTHENTICATION CONFIGURATION
# --------------------------------------------------

SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    raise ValueError("SECRET_KEY is missing. Check your .env file.")

ALGORITHM = os.getenv("ALGORITHM", "HS256")

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

password_hash = PasswordHash.recommended()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")


# --------------------------------------------------
# PYDANTIC SCHEMAS
# --------------------------------------------------

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class UserResponse(BaseModel):
    id: int
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str


class ApplicationCreate(BaseModel):
    company: str = Field(
        min_length=2,
        max_length=100,
        description="Company name"
    )

    role: str = Field(
        min_length=2,
        max_length=100,
        description="Job role"
    )

    status: Literal[
    "Applied",
    "Interview",
    "Assessment",
    "Selected",
    "Rejected",
    "Offer"
]


class ApplicationUpdate(BaseModel):
    company: str = Field(
        min_length=2,
        max_length=100
    )

    role: str = Field(
        min_length=2,
        max_length=100
    )

    status: Literal[
    "Applied",
    "Interview",
    "Assessment",
    "Selected",
    "Rejected",
    "Offer"
]



class ApplicationResponse(BaseModel):
    id: int
    company: str
    role: str
    status: str
    user_id: int

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# JWT TOKEN
# --------------------------------------------------

def create_access_token(data: dict):

    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    encoded_jwt = jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return encoded_jwt


# --------------------------------------------------
# GET CURRENT USER
# --------------------------------------------------

def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Session = Depends(get_db)
):

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"}
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        email = payload.get("sub")

        if email is None:
            raise credentials_exception

    except InvalidTokenError:
        raise credentials_exception

    user = db.query(User).filter(
        User.email == email
    ).first()

    if user is None:
        raise credentials_exception

    return user


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to JobTrack API!",
        "status": "Backend is running successfully"
    }


# --------------------------------------------------
# REGISTER
# --------------------------------------------------

@app.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    user: UserCreate,
    db: Session = Depends(get_db)
):

    existing_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    hashed_password = password_hash.hash(user.password)

    new_user = User(
        email=user.email,
        hashed_password=hashed_password
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

@app.post("/login", response_model=Token)
def login(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Session = Depends(get_db)
):

    user = db.query(User).filter(
        User.email == form_data.username
    ).first()

    if not user or not password_hash.verify(
        form_data.password,
        user.hashed_password
    ):

        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    access_token = create_access_token(
        data={"sub": user.email}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# --------------------------------------------------
# CURRENT USER
# --------------------------------------------------

@app.get("/me", response_model=UserResponse)
def read_current_user(
    current_user: User = Depends(get_current_user)
):

    return current_user


# --------------------------------------------------
# GET MY APPLICATIONS
# --------------------------------------------------

@app.get(
    "/applications",
    response_model=list[ApplicationResponse]
)
def get_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    applications = db.query(JobApplication).filter(
        JobApplication.user_id == current_user.id
    ).all()

    return applications


# --------------------------------------------------
# CREATE APPLICATION
# --------------------------------------------------


@app.post(
    "/applications",
    response_model=ApplicationResponse,
    status_code=201
)
def add_application(
    application: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    try:
        new_application = JobApplication(
            company=application.company,
            role=application.role,
            status=application.status,
            user_id=current_user.id
        )

        db.add(new_application)
        db.commit()
        db.refresh(new_application)

        return new_application

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save application. Please try again."
        )

# --------------------------------------------------
# UPDATE MY APPLICATION
# --------------------------------------------------

@app.put(
    "/applications/{application_id}",
    response_model=ApplicationResponse
)
def update_application(
    application_id: int,
    application: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    existing_application = db.query(JobApplication).filter(
        JobApplication.id == application_id,
        JobApplication.user_id == current_user.id
    ).first()

    if existing_application is None:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    existing_application.company = application.company
    existing_application.role = application.role
    existing_application.status = application.status

    db.commit()
    db.refresh(existing_application)

    return existing_application


# --------------------------------------------------
# DELETE MY APPLICATION
# --------------------------------------------------


@app.delete("/applications/{application_id}")
def delete_application(
    application_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    existing_application = db.query(JobApplication).filter(
        JobApplication.id == application_id,
        JobApplication.user_id == current_user.id
    ).first()

    if existing_application is None:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    try:
        db.delete(existing_application)
        db.commit()

        return {
            "message": "Application deleted successfully"
        }

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete application."
        )  
        
        
        #Updating the code with new code for better understanding                                                                                                                                                                                                  