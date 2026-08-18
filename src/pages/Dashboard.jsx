import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function Dashboard() {
  const [drives, setDrives] = useState([]);
  const [driveReadiness, setDriveReadiness] = useState({}); // { driveId: percent }
  const [todaysTasks, setTodaysTasks] = useState([]); // [{ driveId, driveName, task, taskId, dayId }]
  const [loading, setLoading] = useState(true);

  const { user, logout } = useAuth();

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const driveList = await api.getDrives();
      setDrives(driveList);

      const readinessMap = {};
      const focusTasks = [];

      await Promise.all(
        driveList.map(async (drive) => {
          try {
            const roadmap = await api.getRoadmap(drive.id);
            const allTasks = roadmap.flatMap((d) => d.tasks);
            const done = allTasks.filter((t) => t.is_done).length;
            readinessMap[drive.id] = allTasks.length > 0 ? Math.round((done / allTasks.length) * 100) : 0;

            allTasks
              .filter((t) => !t.is_done)
              .slice(0, 3)
              .forEach((t) => {
                focusTasks.push({ driveId: drive.id, driveName: drive.company_name, taskId: t.id, task: t.task });
              });
          } catch {
            readinessMap[drive.id] = 0;
          }
        })
      );

      setDriveReadiness(readinessMap);
      setTodaysTasks(focusTasks.slice(0, 5));
    } finally {
      setLoading(false);
    }
  }

  const overallReadiness = drives.length > 0
    ? Math.round(
        Object.values(driveReadiness).reduce((a, b) => a + b, 0) / Object.values(driveReadiness).length || 0
      )
    : 0;

  const upcomingDrive = drives
    .filter((d) => d.deadline)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))[0];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0] || ''} 👋</h2>
        <button className="dash-btn dash-btn-ghost" onClick={logout}>Log Out</button>
      </div>

      {upcomingDrive && (
        <p className="next-interview">
          Your next deadline: <strong>{upcomingDrive.company_name}</strong> — {daysUntil(upcomingDrive.deadline)} days
        </p>
      )}

      <section className="dash-section">
        <div className="section-header-row">
          <h3>Preparation Readiness</h3>
          <span className="readiness-number">{overallReadiness}%</span>
        </div>
        <div className="match-bar-track">
          <div className="match-bar-fill" style={{ width: `${overallReadiness}%` }} />
        </div>
      </section>

      <section className="dash-section">
        <h3>Today's Focus</h3>
        {loading && <p className="dash-empty">Loading...</p>}
        {!loading && todaysTasks.length === 0 && (
          <p className="dash-empty">Generate a roadmap on one of your drives to see focused daily tasks here.</p>
        )}
        {!loading && todaysTasks.length > 0 && (
          <ul className="dash-list">
            {todaysTasks.map((t) => (
              <li key={t.taskId}>
                <Link to={`/drives/${t.driveId}`}>{t.task} <span className="task-drive-tag">— {t.driveName}</span></Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dash-section">
        <div className="section-header-row">
          <h3>Your Drives</h3>
          <AddDriveButton onAdded={loadDashboard} />
        </div>
        <ul className="dash-list">
          {drives.map((drive) => (
            <li key={drive.id}>
              <Link to={`/drives/${drive.id}`}>
                {drive.company_name} — {drive.role || 'No role set'} · {driveReadiness[drive.id] ?? 0}% ready
              </Link>
            </li>
          ))}
          {drives.length === 0 && <p className="dash-empty">No drives yet — add your first one above.</p>}
        </ul>
      </section>
    </div>
  );
}

// Small inline add-drive control, kept out of the main body to keep the dashboard visually minimal
function AddDriveButton({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');

  async function handleAdd(e) {
    e.preventDefault();
    if (!companyName.trim()) return;
    await api.createDrive({ company_name: companyName });
    setCompanyName('');
    setOpen(false);
    onAdded();
  }

  if (!open) {
    return <button className="dash-btn" onClick={() => setOpen(true)}>+ Add Drive</button>;
  }

  return (
    <form onSubmit={handleAdd} className="dash-form-inline" style={{ marginBottom: 0 }}>
      <input
        className="dash-input"
        type="text"
        placeholder="Company name"
        value={companyName}
        onChange={(e) => setCompanyName(e.target.value)}
        autoFocus
      />
      <button type="submit" className="dash-btn">Add</button>
    </form>
  );
}

export default Dashboard;
