import { useState } from 'react';
import { formatDate } from '../../utils/format.js';

const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];

function milestoneStyle(status) {
  if (status === 'Completed') {
    return { border: 'border-start border-4 border-success', badge: 'bg-success-subtle text-success-emphasis' };
  }
  if (status === 'In Progress') {
    return { border: 'border-start border-4 border-primary', badge: 'bg-primary-subtle text-primary-emphasis' };
  }
  return { border: 'border-start border-4 border-warning', badge: 'bg-warning-subtle text-warning-emphasis' };
}

function priorityColor(priority) {
  if (priority === 'High') return 'danger';
  if (priority === 'Medium') return 'warning';
  return 'secondary';
}

export default function MilestoneCard({ milestone, isClient, isArchived, busy, onReview, onTaskStatus }) {
  const [feedback, setFeedback] = useState('');
  const { border, badge } = milestoneStyle(milestone.MilestoneStatus);
  const tasks = milestone.tasks ?? [];
  const allTasksCompleted = tasks.length > 0 && tasks.every((t) => t.TaskStatus === 'Completed');
  const isLocked = milestone.MilestoneStatus === 'Completed';

  function submitReview(action) {
    if (!window.confirm('Confirm milestone action submission?')) return;
    onReview(action, feedback);
    setFeedback('');
  }

  return (
    <div className={`card p-4 mb-3 rounded-3 shadow-sm bg-white ${border}`}>
      <div className="d-flex justify-content-between align-items-start mb-3">
        <div>
          <h3 className="h5 text-dark fw-bold m-0">{milestone.MilestoneName}</h3>
          <p className="m-0 mt-1 text-secondary" style={{ fontSize: '0.85rem' }}>
            Timeline: {formatDate(milestone.StartDate)} to {formatDate(milestone.DueDate)}
          </p>
        </div>
        <span className={`badge p-2 rounded-2 ${badge}`}>{milestone.MilestoneStatus}</span>
      </div>

      {milestone.Feedback && (
        <div className="bg-light border-start border-primary border-4 p-3 my-3 rounded-end">
          <strong className="d-block text-dark mb-1" style={{ fontSize: '0.85rem' }}>
            Client Remarks:
          </strong>
          <p className="m-0 text-muted fst-italic" style={{ fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
            {milestone.Feedback}
          </p>
        </div>
      )}

      {/* Client review box */}
      {isClient && !isLocked && !isArchived &&
        (allTasksCompleted ? (
          <div className="p-3 mb-3 bg-info-subtle border border-info rounded-3">
            <p className="fw-bold text-dark-emphasis mb-2" style={{ fontSize: '0.9rem' }}>
              All tasks are completed! Approve this milestone phase or submit remarks below:
            </p>
            <div className="mb-3">
              <textarea
                rows={2}
                className="form-control form-control-sm"
                placeholder="Type your feedback/remarks here... (optional for approval, recommended for rejection)"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
            </div>
            <div className="d-flex gap-2 justify-content-end">
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => submitReview('reject')}>
                ✗ Reject Phase with Feedback
              </button>
              <button type="button" className="btn btn-success btn-sm" disabled={busy} onClick={() => submitReview('approve')}>
                ✓ Approve Phase
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 mb-3 bg-warning-subtle border border-warning-subtle rounded-3">
            <p className="text-warning-emphasis m-0" style={{ fontSize: '0.9rem' }}>
              <strong>Pending Tasks:</strong> Milestone cannot be approved yet because some tasks are still in
              progress.
            </p>
          </div>
        ))}

      <h4 className="text-secondary mb-3" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Tasks
      </h4>

      {tasks.length === 0 ? (
        <p className="text-muted fst-italic m-0" style={{ fontSize: '0.9rem' }}>
          No scheduled tasks for this milestone.
        </p>
      ) : (
        <ul className="list-group">
          {tasks.map((task) => (
            <li
              key={task.Task_ID}
              className="list-group-item d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 py-3 bg-white border border-light-subtle rounded-2 mb-2"
            >
              <div className="task-info">
                <span className="task-name fw-semibold d-block text-dark">{task.TaskName}</span>
                <span className="task-sub text-muted">
                  Room: {task.RoomName ?? 'Unassigned'} | Due: {formatDate(task.DueDate)}
                </span>
              </div>
              <div className="d-flex align-items-center gap-3">
                <span
                  className="badge rounded-pill bg-light text-dark border d-flex align-items-center gap-1 py-1 px-2"
                  style={{ fontSize: '0.8rem' }}
                >
                  <span
                    className={`rounded-circle d-inline-block bg-${priorityColor(task.PriorityLabel)}`}
                    style={{ width: 8, height: 8 }}
                  />
                  {task.PriorityLabel}
                </span>

                {!isClient && !isArchived ? (
                  <select
                    className="form-select form-select-sm fw-bold text-dark border border-secondary-subtle"
                    value={task.TaskStatus ?? ''}
                    disabled={busy || isLocked}
                    title={isLocked ? 'Milestone approved: tasks are locked' : undefined}
                    onChange={(e) => onTaskStatus(task.Task_ID, e.target.value)}
                  >
                    {!TASK_STATUSES.includes(task.TaskStatus) && (
                      <option value={task.TaskStatus ?? ''} disabled>
                        {task.TaskStatus || 'No status'}
                      </option>
                    )}
                    {TASK_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    className={`badge p-2 rounded-2 ${
                      task.TaskStatus === 'Completed'
                        ? 'bg-success-subtle text-success-emphasis'
                        : 'bg-primary-subtle text-primary-emphasis'
                    }`}
                  >
                    {task.TaskStatus}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
