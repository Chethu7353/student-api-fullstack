import { useId, useState } from 'react';
import { createStudent } from '../api/studentService';
import './ContactEnrollForm.css';

export function ContactEnrollForm({ onStudentCreated }) {
  const headingId = useId();
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [marks, setMarks] = useState([{ subject: 'AI Lab', score: '92' }]);
  const [status, setStatus] = useState('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleMarkChange = (index, field, value) => {
    setMarks((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addMarkRow = () => {
    setMarks((prev) => [...prev, { subject: '', score: '' }]);
  };

  const removeMarkRow = (index) => {
    setMarks((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(':invalid');
      if (firstInvalid) {
        firstInvalid.classList.add('user-invalid-fallback');
        firstInvalid.setAttribute('aria-invalid', 'true');
        firstInvalid.focus();
      }
      setStatus('error');
      setStatusMessage('Please fix the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    setStatus('idle');
    setStatusMessage('');

    try {
      const parsedMarks = marks
        .filter((m) => m.subject.trim() && m.score !== '')
        .map((m) => ({ subject: m.subject.trim(), score: Number(m.score) }));

      const res = await createStudent({
        name: name.trim(),
        rollNumber: rollNumber.trim().toUpperCase(),
        email: email.trim(),
        marks: parsedMarks
      });

      setStatus('success');
      setStatusMessage(`Enrolled ${res.data.name} (${res.data.rollNumber}) in MongoDB.`);
      setName('');
      setRollNumber('');
      setEmail('');
      setMarks([{ subject: 'AI Lab', score: '92' }]);
      form.querySelectorAll('.user-invalid-fallback').forEach((el) => {
        el.classList.remove('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'false');
      });
      onStudentCreated?.();
    } catch (err) {
      setStatus('error');
      setStatusMessage(err.message || 'Could not save student record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card enroll-card" aria-labelledby={headingId}>
      <div className="enroll-card-banner">
        <span className="enroll-banner-badge" aria-hidden="true">+</span>
        <span className="enroll-banner-kicker">NEW ENROLLMENT · POST /API/STUDENTS</span>
      </div>

      <div className="enroll-card-body">
        <h3 id={headingId}>Student Enrollment Form</h3>
        <p className="enroll-subtitle">
          Register a new student record directly into the department MongoDB collection.
        </p>

        <form onSubmit={handleSubmit} noValidate aria-labelledby={headingId}>
          <div className="form-field">
            <label htmlFor="student-name">
              Student Name <span aria-hidden="true">*</span>
            </label>
            <span id="name-hint" className="field-hint">
              Minimum 2 characters
            </span>
            <input
              id="student-name"
              name="name"
              type="text"
              required
              minLength={2}
              placeholder="e.g. Student 101"
              autoComplete="name"
              aria-describedby="name-hint"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                e.target.classList.remove('user-invalid-fallback');
                e.target.setAttribute('aria-invalid', 'false');
              }}
            />
            <span className="field-error">Error: Enter a student name (at least 2 characters).</span>
          </div>

          <div className="form-field">
            <label htmlFor="student-roll">
              Roll Number <span aria-hidden="true">*</span>
            </label>
            <span id="roll-hint" className="field-hint">
              Unique department ID (e.g., 1AT22IS042)
            </span>
            <input
              id="student-roll"
              name="rollNumber"
              type="text"
              required
              placeholder="1AT22IS042"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby="roll-hint"
              value={rollNumber}
              onChange={(e) => {
                setRollNumber(e.target.value);
                e.target.classList.remove('user-invalid-fallback');
                e.target.setAttribute('aria-invalid', 'false');
              }}
            />
            <span className="field-error">Error: Roll number is required.</span>
          </div>

          <div className="form-field">
            <label htmlFor="student-email">
              Email Address <span aria-hidden="true">*</span>
            </label>
            <span id="email-hint" className="field-hint">
              Format: student101@dept.edu
            </span>
            <input
              id="student-email"
              name="email"
              type="email"
              required
              placeholder="student101@dept.edu"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="email-hint"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                e.target.classList.remove('user-invalid-fallback');
                e.target.setAttribute('aria-invalid', 'false');
              }}
            />
            <span className="field-error">Error: Enter a valid email address.</span>
          </div>

          <fieldset className="marks-fieldset">
            <legend>Subject Marks (0–100)</legend>
            {marks.map((entry, index) => (
              <div className="marks-row" key={index}>
                <input
                  type="text"
                  aria-label={`Subject ${index + 1}`}
                  placeholder="Subject"
                  value={entry.subject}
                  onChange={(e) => handleMarkChange(index, 'subject', e.target.value)}
                />
                <input
                  type="number"
                  aria-label={`Score ${index + 1}`}
                  placeholder="Score"
                  min={0}
                  max={100}
                  value={entry.score}
                  onChange={(e) => handleMarkChange(index, 'score', e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => removeMarkRow(index)}
                  aria-label={`Remove subject ${index + 1}`}
                >
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-secondary" onClick={addMarkRow}>
              + Add Subject Mark
            </button>
          </fieldset>

          <button type="submit" className="btn btn-primary submit-full" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Enroll Student'}
          </button>

          <div role="status" aria-live="polite">
            {status !== 'idle' && (
              <p className={`form-status ${status === 'success' ? 'is-success' : 'is-error'}`}>
                {statusMessage}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
