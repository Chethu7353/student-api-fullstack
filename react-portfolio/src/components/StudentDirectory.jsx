import { useEffect, useId, useRef, useState } from 'react';
import { deleteStudent, patchStudent } from '../api/studentService';
import './StudentDirectory.css';

function computeAverage(marks = []) {
  if (!Array.isArray(marks) || marks.length === 0) return '—';
  const sum = marks.reduce((acc, m) => acc + Number(m.score || 0), 0);
  return `${(sum / marks.length).toFixed(1)}%`;
}

export function StudentDirectory({
  students,
  total,
  page,
  totalPages,
  search,
  sort,
  loading,
  error,
  token,
  onSearchChange,
  onSortChange,
  onPageChange,
  onRefresh,
  onRequireAuth
}) {
  const captionId = useId();
  const deleteDialogRef = useRef(null);
  const deleteTitleId = useId();
  const [viewMode, setViewMode] = useState('cards');
  const [targetStudent, setTargetStudent] = useState(null);
  const [actionMessage, setActionMessage] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (targetStudent && !dialog.open) {
      dialog.showModal();
    } else if (!targetStudent && dialog.open) {
      dialog.close();
    }
  }, [targetStudent]);

  const handleConfirmDelete = async () => {
    if (!targetStudent) return;
    if (!token) {
      setTargetStudent(null);
      onRequireAuth();
      return;
    }

    setBusyId(targetStudent._id);
    setActionMessage('');
    try {
      await deleteStudent(targetStudent._id, token);
      setActionMessage(`Deleted ${targetStudent.name}.`);
      setTargetStudent(null);
      onRefresh();
    } catch (err) {
      setActionMessage(err.message || 'Delete failed.');
      setTargetStudent(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (student) => {
    if (!token) {
      onRequireAuth();
      return;
    }
    setBusyId(student._id);
    setActionMessage('');
    try {
      await patchStudent(student._id, { isActive: !student.isActive }, token);
      onRefresh();
    } catch (err) {
      setActionMessage(err.message || 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="card" aria-labelledby="directory-heading">
      <div className="directory-header">
        <div>
          <h3 id="directory-heading">Enrolled Student Directory</h3>
          <span className="directory-meta">
            Showing {students.length} of {total} records (Page {page} of {totalPages})
          </span>
        </div>

        <div className="directory-controls">
          <div className="view-toggle" role="group" aria-label="Layout view">
            <button
              type="button"
              className={viewMode === 'cards' ? 'is-selected' : ''}
              onClick={() => setViewMode('cards')}
            >
              Cards
            </button>
            <button
              type="button"
              className={viewMode === 'table' ? 'is-selected' : ''}
              onClick={() => setViewMode('table')}
            >
              Table
            </button>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
            Refresh
          </button>
        </div>
      </div>

      <search>
        <form
          className="filter-bar"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <div className="filter-group">
            <label htmlFor="student-search">Search name, roll no, or email</label>
            <input
              id="student-search"
              type="search"
              name="search"
              placeholder="e.g. 1AT22IS or Student 101"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="student-sort">Sort order</label>
            <select
              id="student-sort"
              name="sort"
              value={sort}
              onChange={(e) => onSortChange(e.target.value)}
            >
              <option value="-enrolledAt">Newest Enrolled</option>
              <option value="-marks">Highest Marks</option>
              <option value="marks">Lowest Marks</option>
              <option value="name">Name (A–Z)</option>
              <option value="-name">Name (Z–A)</option>
            </select>
          </div>
        </form>
      </search>

      {actionMessage && (
        <p role="status" aria-live="polite" className="directory-meta">
          {actionMessage}
        </p>
      )}

      {error && (
        <p role="alert" className="form-status is-error">
          {error}
        </p>
      )}

      {loading ? (
        <p className="empty-state">Loading student records...</p>
      ) : students.length === 0 ? (
        <div className="empty-state">
          <p>No student records match your current query. Enroll one using the form.</p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="nptel-cards-grid">
          {students.map((student, index) => {
            const rankNumber = (page - 1) * 6 + index + 1;
            const themeClass = `nptel-theme-${index % 6}`;
            return (
              <article key={student._id} className={`nptel-card ${themeClass}`}>
                <div className="nptel-card-top">
                  <span className="nptel-rank-badge">{rankNumber}</span>
                  <span className="nptel-rank-label">
                    RECORD {rankNumber} · {student.rollNumber}
                  </span>
                </div>

                <div className="nptel-card-body">
                  <h4 className="nptel-card-title">{student.name}</h4>
                  <p className="nptel-card-sub">{student.email}</p>

                  <div className="nptel-card-footer">
                    <span className="nptel-score">{computeAverage(student.marks)}</span>
                    <span className={`nptel-status-tag ${student.isActive ? 'is-active' : ''}`}>
                      {student.isActive ? 'ENROLLED' : 'INACTIVE'}
                    </span>
                  </div>
                </div>

                <div className="nptel-card-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busyId === student._id}
                    onClick={() => handleToggleActive(student)}
                  >
                    {student.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busyId === student._id}
                    onClick={() => setTargetStudent(student)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="table-wrapper"
        >
          <table className="student-table">
            <caption id={captionId}>
              Paginated ISE Student Directory (protected actions require JWT login)
            </caption>
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No</th>
                <th>Email</th>
                <th>Avg Marks</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student._id}>
                  <th>{student.name}</th>
                  <td>{student.rollNumber}</td>
                  <td>{student.email}</td>
                  <td>{computeAverage(student.marks)}</td>
                  <td>
                    <span
                      className={`status-pill ${student.isActive ? 'is-active' : 'is-inactive'}`}
                    >
                      {student.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === student._id}
                        onClick={() => handleToggleActive(student)}
                      >
                        {student.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === student._id}
                        onClick={() => setTargetStudent(student)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pagination-bar">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <span className="directory-meta">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>

      <dialog
        ref={deleteDialogRef}
        className="modal-dialog"
        aria-labelledby={deleteTitleId}
        onClose={() => setTargetStudent(null)}
      >
        <h1 id={deleteTitleId}>Delete student record?</h1>
        <p>
          {targetStudent
            ? `Are you sure you want to permanently remove ${targetStudent.name} (${targetStudent.rollNumber})?`
            : ''}
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            autoFocus
            onClick={() => setTargetStudent(null)}
          >
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleConfirmDelete}>
            Delete
          </button>
        </div>
      </dialog>
    </section>
  );
}
