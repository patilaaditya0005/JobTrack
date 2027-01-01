#test_main.py
from fastapi.testclient import TestClient

from main import app


client = TestClient(app)

def test_home():
    response = client.get("/")

    assert response.status_code == 200

    assert response.json()["message"] == (
        "Welcome to JobTrack API!"
    )

def test_register_user():
    response = client.post(
        "/register",
        json={
            "email": "pytest_user@example.com",
            "password": "JobTrack@123"
        }
    )

    assert response.status_code in [201, 400]

    if response.status_code == 201:
        assert response.json()["email"] == (
            "pytest_user@example.com"
        )

def test_invalid_application_without_token():
    response = client.post(
        "/applications",
        json={
            "company": "",
            "role": "Developer",
            "status": "Applied"
        }
    )

    assert response.status_code == 401

def test_applications_require_login():
    response = client.get("/applications")

    assert response.status_code == 401
    


def test_authenticated_application_validation():

    login_response = client.post(
        "/login",
        data={
            "username": "pytest_user@example.com",
            "password": "JobTrack@123"
        }
    )

    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    headers = {
        "Authorization": f"Bearer {token}"
    }

    # Empty company name test
    response = client.post(
        "/applications",
        json={
            "company": "",
            "role": "Developer",
            "status": "Applied"
        },
        headers=headers
    )

    assert response.status_code == 422

    # Invalid status test
    response = client.post(
        "/applications",
        json={
            "company": "Google",
            "role": "Developer",
            "status": "Random"
        },
        headers=headers
    )

    assert response.status_code == 422