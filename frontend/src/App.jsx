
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

  // Load applications whenever the login token changes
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

      if (error.message.includes("authentication") ||
          error.message.includes("token")) {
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
            {applications.filter((app) => app.status === "Interview").length}
          </p>
        </div>

        <div className="stat-card">
          <h3>Selected</h3>
          <p>
            {applications.filter((app) => app.status === "Selected").length}
          </p>
        </div>
      </section>

      <section className="panel">
        <h2>Add New Application</h2>

        <form onSubmit={handleAddApplication} className="application-form">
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

        {applications.length === 0 ? (
          <p>No applications found. Add your first application!</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td>{app.id}</td>
                    <td>{app.company}</td>
                    <td>{app.role}</td>
                    <td>
                      <span className="status">
                        {app.status}
                      </span>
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
