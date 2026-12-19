
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function App() {
  const [token, setToken] = useState(
    localStorage.getItem("jobtrack_token") || ""
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [applications, setApplications] = useState([]);

  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("Applied");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  // Load applications whenever login token changes
  useEffect(() => {
    if (token) {
      loadApplications(token);
    } else {
      setApplications([]);
    }
  }, [token]);

  // Common response handler
  async function getErrorMessage(response) {
    const data = await response.json().catch(() => ({}));

    if (Array.isArray(data.detail)) {
      return data.detail.map((item) => item.msg).join(", ");
    }

    return data.detail || "Something went wrong";
  }

  // Register
  async function handleRegister(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setMessage("Registration successful! Now login.");
      setPassword("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Login
  async function handleLogin(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const formData = new URLSearchParams();

      formData.append("username", email);
      formData.append("password", password);

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();

      localStorage.setItem("jobtrack_token", data.access_token);

      setToken(data.access_token);
      setPassword("");
      setMessage("Login successful!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Get logged-in user's applications
  async function loadApplications(currentToken = token) {
    try {
      const response = await fetch(`${API_URL}/applications`, {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();
      setApplications(data);
    } catch (error) {
      setMessage(error.message);

      if (
        error.message.includes("authentication") ||
        error.message.includes("token")
      ) {
        handleLogout();
      }
    }
  }

  // Add application
  async function handleAddApplication(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          company,
          role,
          status,
        }),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setCompany("");
      setRole("");
      setStatus("Applied");

      setMessage("Application added successfully!");

      await loadApplications();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Edit application
  async function handleEditApplication(app) {
    const updatedCompany = window.prompt(
      "Enter company name:",
      app.company
    );

    if (updatedCompany === null) return;

    const updatedRole = window.prompt(
      "Enter job role:",
      app.role
    );

    if (updatedRole === null) return;

    const updatedStatus = window.prompt(
      "Enter status (Applied, Interview, Assessment, Selected, Rejected, Offer):",
      app.status
    );

    if (updatedStatus === null) return;

    const validStatuses = [
      "Applied",
      "Interview",
      "Assessment",
      "Selected",
      "Rejected",
      "Offer",
    ];

    if (
      updatedCompany.trim().length < 2 ||
      updatedCompany.trim().length > 100 ||
      updatedRole.trim().length < 2 ||
      updatedRole.trim().length > 100 ||
      !validStatuses.includes(updatedStatus.trim())
    ) {
      setMessage("Please enter valid application details.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/applications/${app.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            company: updatedCompany.trim(),
            role: updatedRole.trim(),
            status: updatedStatus.trim(),
          }),
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setMessage("Application updated successfully!");
      await loadApplications();
    } catch (error) {
      setMessage(error.message);
    }
  }

  // Delete application
  async function handleDeleteApplication(applicationId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/applications/${applicationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setMessage("Application deleted successfully!");

      await loadApplications();
    } catch (error) {
      setMessage(error.message);
    }
  }

  // Search and filter applications
  const filteredApplications = applications.filter((app) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      app.company.toLowerCase().includes(search) ||
      app.role.toLowerCase().includes(search);

    const matchesStatus =
      filterStatus === "All" || app.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  // Logout
  function handleLogout() {
    localStorage.removeItem("jobtrack_token");
    setToken("");
    setApplications([]);
    setMessage("You have logged out.");
  }

  // Login and registration screen
  if (!token) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <h1>JobTrack</h1>

          <p className="subtitle">
            Track your job applications in one place.
          </p>

          <form onSubmit={handleLogin}>
            <h2>Welcome Back</h2>

            <label>Email</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Please wait..." : "Login"}
            </button>
          </form>

          <div className="divider">OR REGISTER</div>

          <form onSubmit={handleRegister}>
            <button
              type="submit"
              className="secondary-button"
              disabled={loading}
            >
              Register Account
            </button>
          </form>

          {message && <p className="message">{message}</p>}
        </div>
      </main>
    );
  }

  // Dashboard screen
  return (
    <main className="dashboard">
      <header className="topbar">
        <div>
          <h1>JobTrack</h1>
          <p>Your personal job application dashboard</p>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      {message && <p className="message">{message}</p>}

      <section className="stats">
        <div className="stat-card">
          <h3>Total Applications</h3>
          <p>{applications.length}</p>
        </div>

        <div className="stat-card">
          <h3>Interviews</h3>
          <p>
            {applications.filter(
              (app) => app.status === "Interview"
            ).length}
          </p>
        </div>

        <div className="stat-card">
          <h3>Selected</h3>
          <p>
            {applications.filter(
              (app) => app.status === "Selected"
            ).length}
          </p>
        </div>
      </section>

      <section className="panel">
        <h2>Add New Application</h2>

        <form
          onSubmit={handleAddApplication}
          className="application-form"
        >
          <input
            type="text"
            placeholder="Company name"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            minLength={2}
            maxLength={100}
            required
          />

          <input
            type="text"
            placeholder="Job role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            minLength={2}
            maxLength={100}
            required
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option>Applied</option>
            <option>Interview</option>
            <option>Assessment</option>
            <option>Selected</option>
            <option>Rejected</option>
            <option>Offer</option>
          </select>

          <button type="submit" disabled={loading}>
            {loading ? "Adding..." : "Add Application"}
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>My Applications</h2>

          <button
            className="secondary-button refresh-button"
            onClick={() => loadApplications()}
          >
            Refresh
          </button>
        </div>

        {/* Search and Filter */}
        <div className="filter-section">
          <input
            type="text"
            placeholder="Search by company or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="Interview">Interview</option>
            <option value="Assessment">Assessment</option>
            <option value="Selected">Selected</option>
            <option value="Rejected">Rejected</option>
            <option value="Offer">Offer</option>
          </select>
        </div>

        {applications.length === 0 ? (
          <p>No applications found. Add your first application!</p>
        ) : filteredApplications.length === 0 ? (
          <p>No applications match your search or selected status.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredApplications.map((app) => (
                  <tr key={app.id}>
                    <td>{app.id}</td>
                    <td>{app.company}</td>
                    <td>{app.role}</td>
                    <td>
                      <span className="status">
                        {app.status}
                      </span>
                    </td>

                    <td className="action-buttons">
                      <button
                        type="button"
                        onClick={() => handleEditApplication(app)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteApplication(app.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;



{/*IMPROVING THE FRONTEND */}



