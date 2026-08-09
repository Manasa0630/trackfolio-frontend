import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import './DriveDetail.css';

function DriveDetail() {
  const { id } = useParams();

  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');

  const [checklist, setChecklist] = useState([]);
  const [taskText, setTaskText] = useState('');

  const [jd, setJd] = useState(null);
  const [jdText, setJdText] = useState('');

  const [guidance, setGuidance] = useState(null);
  const [loadingGuidance, setLoadingGuidance] = useState(false);
  const [guidanceError, setGuidanceError] = useState('');

  useEffect(() => {
    loadAll();
  }, [id]);

  function loadAll() {
    api.getNotes(id).then(setNotes).catch(console.error);
    api.getChecklist(id).then(setChecklist).catch(console.error);
    api.getJD(id).then((rows) => {
      if (rows.length > 0) {
        setJd(rows[0]);
        if (rows[0].parsed_skills) setGuidance(rows[0].parsed_skills);
      }
    }).catch(console.error);
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!noteText.trim()) return;
    const newNote = await api.addNote(id, { content: noteText });
    setNotes((prev) => [newNote, ...prev]);
    setNoteText('');
  }

  async function handleAddTask(e) {
    e.preventDefault();
    if (!taskText.trim()) return;
    const newTask = await api.addChecklistItem(id, { task: taskText });
    setChecklist((prev) => [...prev, newTask]);
    setTaskText('');
  }

  async function handleToggleTask(item) {
    const updated = await api.updateChecklistItem(id, item.id, { is_done: !item.is_done });
    setChecklist((prev) => prev.map((c) => (c.id === item.id ? updated : c)));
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

  return (
    <div className="drive-detail">
      <h2>Drive #{id}</h2>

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
        <h3>Notes</h3>
        <p className="section-hint">Free-form context you want to remember — recruiter comments, interview feedback, things you learn along the way.</p>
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

      <section className="drive-section">
        <h3>Checklist</h3>
        <p className="section-hint">Actionable to-dos for this drive — track what's done and what's still pending.</p>
        <form onSubmit={handleAddTask} className="drive-form-inline">
          <input
            className="drive-input"
            type="text"
            placeholder="Add a task..."
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
          />
          <button type="submit" className="drive-btn">Add</button>
        </form>
        <ul className="drive-list">
          {checklist.map((c) => (
            <li key={c.id}>
              <label>
                <input type="checkbox" checked={c.is_done} onChange={() => handleToggleTask(c)} />
                {' '}{c.task}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="drive-section">
        <h3>AI Guidance</h3>
        <button onClick={handleGetGuidance} disabled={loadingGuidance} className="drive-btn">
          {loadingGuidance ? 'Analyzing JD against your skills...' : 'Get AI Guidance'}
        </button>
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
              <p className="chip-label">Matched skills</p>
              <div className="chip-row">
                {guidance.matchedSkills?.map((s) => (
                  <span key={s} className="chip chip-green">{s}</span>
                ))}
              </div>
            </div>

            <div className="chip-group">
              <p className="chip-label">Missing skills</p>
              <div className="chip-row">
                {guidance.missingSkills?.map((s) => (
                  <span key={s} className="chip chip-amber">{s}</span>
                ))}
              </div>
            </div>

            <div className="chip-group">
              <p className="chip-label">Suggested topics</p>
              <div className="chip-row">
                {guidance.suggestedTopics?.map((s) => (
                  <span key={s} className="chip chip-neutral">{s}</span>
                ))}
              </div>
            </div>

            <div className="prep-plan">
              <p className="chip-label">Prep plan</p>
              <p>{guidance.prepPlan}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default DriveDetail;
