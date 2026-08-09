import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

function Dashboard() {
  const [drives, setDrives] = useState([]);
  const [companyName, setCompanyName] = useState('');

  const [skills, setSkills] = useState([]);
  const [skillName, setSkillName] = useState('');

  const [missingSummary, setMissingSummary] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const { logout } = useAuth();

  useEffect(() => {
    api.getDrives().then((d) => {
      setDrives(d);
      loadSkillGapSummary(d);
    }).catch(console.error);
    api.getSkills().then(setSkills).catch(console.error);
  }, []);

  // Pulls each drive's JD (if analyzed) and tallies how often each missing skill appears
  async function loadSkillGapSummary(driveList) {
    setSummaryLoading(true);
    try {
      const jdResults = await Promise.all(
        driveList.map((d) => api.getJD(d.id).catch(() => []))
      );

      const counts = {};
      jdResults.forEach((rows) => {
        const parsed = rows[0]?.parsed_skills;
        if (parsed?.missingSkills) {
          parsed.missingSkills.forEach((skill) => {
            counts[skill] = (counts[skill] || 0) + 1;
          });
        }
      });

      const sorted = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([skill, count]) => ({ skill, count }));

      setMissingSummary(sorted);
    } finally {
      setSummaryLoading(false);
    }
  }

  async function handleAddDrive(e) {
    e.preventDefault();
    if (!companyName.trim()) return;
    const newDrive = await api.createDrive({ company_name: companyName });
    setDrives((prev) => [newDrive, ...prev]);
    setCompanyName('');
  }

  async function handleAddSkill(e) {
    e.preventDefault();
    if (!skillName.trim()) return;
    const newSkill = await api.addSkill({ skill_name: skillName });
    setSkills((prev) => [...prev, newSkill]);
    setSkillName('');
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Your Drives</h2>
        <button className="dash-btn dash-btn-ghost" onClick={logout}>Log Out</button>
      </div>

      <section className="dash-section">
        <h3>Skill Gap Summary</h3>
        <p className="dash-hint">
          The skills that show up most often as "missing" across all your analyzed drives — a good place to prioritize prep.
        </p>
        {summaryLoading && <p className="dash-empty">Loading...</p>}
        {!summaryLoading && missingSummary.length === 0 && (
          <p className="dash-empty">Run "Get AI Guidance" on a drive to start building this summary.</p>
        )}
        {!summaryLoading && missingSummary.length > 0 && (
          <div className="skill-chips">
            {missingSummary.map(({ skill, count }) => (
              <span key={skill} className="skill-chip skill-chip-amber">
                {skill} {count > 1 && <span className="chip-count">×{count}</span>}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="dash-section">
        <h3>Your Skills</h3>
        <form onSubmit={handleAddSkill} className="dash-form-inline">
          <input
            className="dash-input"
            type="text"
            placeholder="e.g. Python, React, SQL"
            value={skillName}
            onChange={(e) => setSkillName(e.target.value)}
          />
          <button type="submit" className="dash-btn">Add Skill</button>
        </form>
        <div className="skill-chips">
          {skills.map((s) => (
            <span key={s.id} className="skill-chip">{s.skill_name}</span>
          ))}
          {skills.length === 0 && <p className="dash-empty">No skills added yet.</p>}
        </div>
      </section>

      <section className="dash-section">
        <h3>Drives</h3>
        <form onSubmit={handleAddDrive} className="dash-form-inline">
          <input
            className="dash-input"
            type="text"
            placeholder="Company name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
          <button type="submit" className="dash-btn">Add Drive</button>
        </form>
        <ul className="dash-list">
          {drives.map((drive) => (
            <li key={drive.id}>
              <Link to={`/drives/${drive.id}`}>
                {drive.company_name} — {drive.role || 'No role set'} ({drive.status})
              </Link>
            </li>
          ))}
          {drives.length === 0 && <p className="dash-empty">No drives yet — add your first one above.</p>}
        </ul>
      </section>
    </div>
  );
}

export default Dashboard;
