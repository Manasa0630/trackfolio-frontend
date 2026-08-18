import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import './DriveDetail.css';

function DriveDetail() {
  const { id } = useParams();

  const [drive, setDrive] = useState(null);
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');

  const [jd, setJd] = useState(null);
  const [jdText, setJdText] = useState('');

  const [guidance, setGuidance] = useState(null);
  const [loadingGuidance, setLoadingGuidance] = useState(false);
  const [guidanceError, setGuidanceError] = useState('');

  const [roadmap, setRoadmap] = useState([]);
  const [activeDay, setActiveDay] = useState(1);
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [roadmapError, setRoadmapError] = useState('');

  useEffect(() => {
    loadAll();
  }, [id]);

  async function loadAll() {
    api.getDrives().then((all) => {
      const found = all.find((d) => String(d.id) === String(id));
      setDrive(found || null);
    }).catch(console.error);

    api.getNotes(id).then(setNotes).catch(console.error);

    api.getJD(id).then((rows) => {
      if (rows.length > 0) {
        setJd(rows[0]);
        if (rows[0].parsed_skills) setGuidance(rows[0].parsed_skills);
      }
    }).catch(console.error);

    api.getRoadmap(id).then((days) => {
      setRoadmap(days);
      if (days.length > 0) setActiveDay(days[0].day_number);
    }).catch(console.error);
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!noteText.trim()) return;
    const newNote = await api.addNote(id, { content: noteText });
    setNotes((prev) => [newNote, ...prev]);
    setNoteText('');
  }

  async function handleUploadJD(e) {
    e.preventDefault();
    if (!jdText.trim()) return;
    const newJd = await api.uploadJD(id, { raw_text: jdText });
    setJd(newJd);
  }

  async function handleGetGuidance() {
    setLoadingGuidance(true);
    setGuidanceError('');
    try {
      const result = await api.getAIGuidance(id);
      setGuidance(result);
    } catch (err) {
      setGuidanceError(err.message);
    } finally {
      setLoadingGuidance(false);
    }
  }

  async function handleGenerateRoadmap() {
    setGeneratingRoadmap(true);
    setRoadmapError('');
    try {
      const days = await api.generateRoadmap(id);
      setRoadmap(days);
      setActiveDay(days[0]?.day_number || 1);
    } catch (err) {
      setRoadmapError(err.message);
    } finally {
      setGeneratingRoadmap(false);
    }
  }

  async function handleToggleRoadmapTask(task) {
    const updated = await api.toggleRoadmapTask(id, task.id, !task.is_done);
    setRoadmap((prev) =>
      prev.map((day) => ({
        ...day,
        tasks: day.tasks.map((t) => (t.id === task.id ? updated : t)),
      }))
    );
  }

  const topics = guidance?.topics || [];
  const currentDay = roadmap.find((d) => d.day_number === activeDay);

  const allRoadmapTasks = roadmap.flatMap((d) => d.tasks);
  const roadmapDone = allRoadmapTasks.filter((t) => t.is_done).length;
  const readiness = allRoadmapTasks.length > 0
    ? Math.round((roadmapDone / allRoadmapTasks.length) * 100)
    : (guidance?.matchPercent ?? 0);

  return (
    <div className="drive-detail">
      <div className="workspace-header">
        <h2>{drive ? `${drive.company_name} — ${drive.role || 'Role not set'}` : `Drive #${id}`}</h2>
        {drive && (
          <p className="workspace-subhead">
            {drive.status.charAt(0).toUpperCase() + drive.status.slice(1)}
            {drive.deadline && ` · Deadline ${new Date(drive.deadline).toLocaleDateString()}`}
          </p>
        )}
      </div>

      <section className="drive-section">
        <div className="section-header-row">
          <h3>🎯 Readiness</h3>
          <span className="readiness-number">{readiness}%</span>
        </div>
        <div className="match-bar-track">
          <div className="match-bar-fill" style={{ width: `${readiness}%` }} />
        </div>
        <p className="dash-hint" style={{ marginTop: 10 }}>
          {allRoadmapTasks.length > 0
            ? `Based on ${roadmapDone}/${allRoadmapTasks.length} roadmap tasks completed.`
            : 'Based on your skill match — generate a roadmap below for a task-based readiness score.'}
        </p>
      </section>

      <section className="drive-section">
        <h3>Job Description</h3>
        {jd ? (
          <p className="jd-preview">{jd.raw_text}</p>
        ) : (
          <form onSubmit={handleUploadJD} className="drive-form">
            <textarea
              className="drive-textarea"
              placeholder="Paste the job description here..."
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={5}
            />
            <button type="submit" className="drive-btn">Upload JD</button>
          </form>
        )}
      </section>

      <section className="drive-section">
        <div className="section-header-row">
          <h3>🤖 AI Preparation Plan</h3>
          <button onClick={handleGetGuidance} disabled={loadingGuidance} className="drive-btn">
            {loadingGuidance ? 'Analyzing...' : guidance ? 'Re-analyze' : 'Get AI Guidance'}
          </button>
        </div>
        {guidanceError && <p className="drive-error">{guidanceError}</p>}
        {loadingGuidance && (
          <div className="guidance-loading">
            <span className="spinner"></span>
            <span>Analyzing JD against your skills...</span>
          </div>
        )}

        {!loadingGuidance && guidance && (
          <div className="guidance-box">
            <div className="chip-group">
              <p className="chip-label">Your match</p>
              <div className="chip-row">
                {guidance.matchedSkills?.map((s) => (
                  <span key={s} className="chip chip-green">✓ {s}</span>
                ))}
              </div>
            </div>
            <div className="chip-group">
              <p className="chip-label">Gaps</p>
              <SkillGapList skills={guidance.missingSkills || []} driveId={id} />
            </div>

            {topics.length > 0 && (
              <div className="topics-list">
                {topics.map((t) => (
                  <div key={t.topic} className={`topic-card priority-${(t.priority || 'medium').toLowerCase()}`}>
                    <div className="topic-card-header">
                      <span className="topic-name">{t.topic}</span>
                      <span className="priority-badge">{t.priority}</span>
                    </div>
                    {t.reason && <p className="topic-reason">{t.reason}</p>}
                    {t.estimatedHours && <span className="topic-hours">~{t.estimatedHours}h</span>}
                  </div>
                ))}
              </div>
            )}

            {roadmap.length === 0 && (
              <button onClick={handleGenerateRoadmap} disabled={generatingRoadmap} className="drive-btn roadmap-generate-btn">
                {generatingRoadmap ? 'Generating your roadmap...' : 'Generate my preparation roadmap'}
              </button>
            )}
            {roadmapError && <p className="drive-error">{roadmapError}</p>}
          </div>
        )}
      </section>

      {roadmap.length > 0 && (
        <section className="drive-section">
          <div className="section-header-row">
            <h3>📅 7-Day Roadmap</h3>
            <button onClick={handleGenerateRoadmap} disabled={generatingRoadmap} className="drive-btn drive-btn-ghost">
              {generatingRoadmap ? 'Regenerating...' : 'Regenerate'}
            </button>
          </div>

          <div className="day-tabs">
            {roadmap.map((day) => {
              const dayDone = day.tasks.filter((t) => t.is_done).length;
              return (
                <button
                  key={day.id}
                  className={`day-tab ${activeDay === day.day_number ? 'active' : ''} ${dayDone === day.tasks.length && day.tasks.length > 0 ? 'complete' : ''}`}
                  onClick={() => setActiveDay(day.day_number)}
                >
                  Day {day.day_number}
                </button>
              );
            })}
          </div>

          {currentDay && (
            <div className="day-content">
              <h4>{currentDay.title}</h4>
              <ul className="drive-list">
                {currentDay.tasks.map((task) => (
                  <li key={task.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={task.is_done}
                        onChange={() => handleToggleRoadmapTask(task)}
                      />
                      {' '}{task.task}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="drive-section">
        <h3>Notes</h3>
        <p className="section-hint">Free-form context — recruiter comments, interview feedback, things you learn along the way.</p>
        <form onSubmit={handleAddNote} className="drive-form-inline">
          <input
            className="drive-input"
            type="text"
            placeholder="Add a note..."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <button type="submit" className="drive-btn">Add</button>
        </form>
        <ul className="drive-list">
          {notes.map((n) => <li key={n.id}>{n.content}</li>)}
        </ul>
      </section>
    </div>
  );
}

// One row per missing skill: click "Learn" to fetch and expand curated resources
function SkillGapList({ skills, driveId }) {
  const [openSkill, setOpenSkill] = useState(null);
  const [resources, setResources] = useState({}); // { skillName: [...] }
  const [loadingSkill, setLoadingSkill] = useState(null);

  async function handleToggle(skill) {
    if (openSkill === skill) {
      setOpenSkill(null);
      return;
    }
    setOpenSkill(skill);
    if (!resources[skill]) {
      setLoadingSkill(skill);
      try {
        const data = await api.getResources(skill);
        setResources((prev) => ({ ...prev, [skill]: data }));
      } catch {
        setResources((prev) => ({ ...prev, [skill]: [] }));
      } finally {
        setLoadingSkill(null);
      }
    }
  }

  const typeLabels = { learn: '📘 Learn', interview: '🎯 Interview Prep', practice: '📝 Practice' };

  return (
    <div className="skill-gap-list">
      {skills.map((skill) => (
        <div key={skill} className="skill-gap-row">
          <button className="chip chip-amber chip-clickable" onClick={() => handleToggle(skill)}>
            ⚠ {skill} {openSkill === skill ? '▲' : '▾'}
          </button>
          {openSkill === skill && (
            <div className="resource-panel">
              {loadingSkill === skill && <p className="dash-empty">Loading resources...</p>}
              {loadingSkill !== skill && resources[skill]?.length === 0 && (
                <p className="dash-empty">No curated resources for this skill yet — try searching it directly.</p>
              )}
              {loadingSkill !== skill && resources[skill]?.map((r) => (
                <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="resource-link">
                  <span className="resource-type-tag">{typeLabels[r.resource_type] || r.resource_type}</span>
                  <span className="resource-title">{r.platform} — {r.title}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default DriveDetail;
