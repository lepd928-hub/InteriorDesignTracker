import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import LogoutButton from '../../components/LogoutButton.jsx';
import Modal from '../../components/Modal.jsx';
import { formatDate, peso } from '../../utils/format.js';
import MilestoneCard from './MilestoneCard.jsx';
import RoomsPanel from './RoomsPanel.jsx';
import { AddFurnishingForm, AddMilestoneForm, AddRoomForm, EditFurnishingForm } from './ProjectForms.jsx';
import '../../styles/project.css';

const labelStyle = { fontSize: '0.75rem', letterSpacing: '0.5px' };

export default function ProjectPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  // Which popup is open: { type: 'room' | 'milestone' | 'furnishing' | 'editFurnishing', ... }
  const [modal, setModal] = useState(null);
  const closeModal = useCallback(() => setModal(null), []);

  const load = useCallback(async () => {
    try {
      setData(await api(`/projects/${id}`));
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, [id]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  // Run an API call, then reload the page data (like the PHP header("Location: ...") refresh)
  async function runAction(fn) {
    setActionError('');
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const base = `/projects/${id}`;

  if (loadError && !data) {
    return (
      <div>
        <Link to="/dashboard" className="text-decoration-none text-secondary d-inline-block mb-3">
          ← Back to Dashboard
        </Link>
        <div className="alert alert-danger">{loadError}</div>
      </div>
    );
  }
  if (!data) return <p className="text-muted">Loading...</p>;

  const { project, rooms, milestones, inventory, isClient, isProjectCreator, isArchived } = data;
  // Designers can edit only while the project is not archived (Completed / Rejected)
  const canEdit = !isClient && !isArchived;
  const allMilestonesCompleted =
    milestones.length > 0 && milestones.every((m) => m.MilestoneStatus === 'Completed');

  return (
    <div className="project-page">
      <header className="project-header d-flex justify-content-between align-items-center mb-4">
        <div>
          <Link to="/dashboard" className="text-decoration-none text-secondary d-inline-block mb-2 fw-bold">
            ← Back to Dashboard
          </Link>
          <h1 className="h2 m-0 fw-bold text-dark">Project Execution Details</h1>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Link to="/transactions" className="btn btn-outline-dark btn-sm fw-semibold">
            Transaction Report
          </Link>
          <LogoutButton />
        </div>
      </header>

      {actionError && (
        <div className="alert alert-danger alert-dismissible">
          {actionError}
          <button type="button" className="btn-close" onClick={() => setActionError('')} />
        </div>
      )}

      {/* Archived notice (Completed or Rejected projects are locked) */}
      {isArchived && (
        <div className="alert alert-secondary d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 p-3 mb-4 border rounded-3 shadow-sm">
          <div>
            <h3 className="h6 fw-bold mb-1 text-dark">This project has been archived ({project.ProjectStatus})</h3>
            <p className="m-0 text-secondary" style={{ fontSize: '0.85rem' }}>
              The project status is now locked and can no longer be changed. You can find it anytime on the Archived
              Projects page.
            </p>
          </div>
          <Link to="/archived" className="btn btn-outline-dark btn-sm fw-semibold text-nowrap">
            View Archived Projects
          </Link>
        </div>
      )}

      {/* Completion review banner (creator marked the project Completed) */}
      {!isArchived && project.ProjectStatus === 'Pending Completion' && (
        <div className="alert alert-info d-flex flex-column flex-md-row justify-content-between align-items-md-center p-4 mb-4 border border-info-subtle rounded-3 shadow-sm">
          <div>
            <h3 className="h5 text-info-emphasis fw-bold mb-1">
              {isClient
                ? 'Project Marked as Completed - Approval Required'
                : 'Awaiting Client Approval for Project Completion'}
            </h3>
            <p className="m-0 text-secondary" style={{ fontSize: '0.9rem' }}>
              All milestones have been finished and the project creator has marked this project for final review.
            </p>
          </div>
          {isClient && (
            <div className="d-flex gap-2 align-items-center mt-3 mt-md-0">
              <button
                type="button"
                className="btn btn-outline-danger btn-sm fw-semibold"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Reject completion and return project to In Progress?')) {
                    runAction(() => api(`${base}/completion`, { method: 'POST', body: { action: 'reject' } }));
                  }
                }}
              >
                Reject Request
              </button>
              <button
                type="button"
                className="btn btn-success btn-sm fw-semibold"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Confirm project completion? The project will be archived.')) {
                    runAction(() => api(`${base}/completion`, { method: 'POST', body: { action: 'approve' } }));
                  }
                }}
              >
                Approve &amp; Mark Completed
              </button>
            </div>
          )}
        </div>
      )}

      {/* Proposal banner (only while the project is still Pending) */}
      {!isArchived && (isClient || isProjectCreator) && project.ProjectStatus === 'Pending' && (
        <div className="alert alert-success d-flex flex-column flex-md-row justify-content-between align-items-md-center p-4 mb-4 border border-success-subtle rounded-3 shadow-sm">
          <div className="mb-3 mb-md-0">
            <h3 className="h5 text-success-emphasis fw-bold mb-1">
              {isClient ? 'New Project Proposal Received!' : 'Proposal Awaiting Client Review'}
            </h3>
            <p className="m-0 text-success" style={{ fontSize: '0.9rem' }}>
              Valuation Cost: {peso(project.ProjectTotalCost)}
            </p>
          </div>
          <div className="d-flex gap-2 align-items-center">
            {project.ProjectProposalFile && (
              <a
                href={project.ProjectProposalFile}
                target="_blank"
                rel="noreferrer"
                className="btn btn-dark btn-sm d-inline-flex align-items-center"
              >
                View Proposal PDF
              </a>
            )}
            {isClient && (
              <>
                <button
                  type="button"
                  className="btn btn-danger btn-sm fw-semibold"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('Decline this project proposal?')) {
                      runAction(() => api(`${base}/proposal`, { method: 'POST', body: { action: 'decline' } }));
                    }
                  }}
                >
                  Decline
                </button>
                <button
                  type="button"
                  className="btn btn-success btn-sm fw-semibold"
                  disabled={busy}
                  onClick={() => runAction(() => api(`${base}/proposal`, { method: 'POST', body: { action: 'accept' } }))}
                >
                  Accept &amp; Confirm Project
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Project summary */}
      <div className="card p-4 mb-4 border border-light-subtle rounded-3 shadow-sm bg-white">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center mb-3 pb-2 border-bottom border-light">
          <h2 className="h4 m-0 text-dark fw-bold">{project.LocationAddress}</h2>
          {project.ProjectProposalFile && (
            <a
              href={project.ProjectProposalFile}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-1 mt-2 mt-sm-0 fw-semibold"
            >
              View Proposal Document
            </a>
          )}
        </div>
        <div className="row g-3">
          <div className="col-6 col-md-3">
            <label className="text-uppercase text-secondary fw-semibold mb-1 d-block" style={labelStyle}>
              Client
            </label>
            <span className="text-dark fw-bold">
              {project.ClientFirst || project.ClientLast
                ? `${project.ClientFirst ?? ''} ${project.ClientLast ?? ''}`.trim()
                : project.ClientEmail || 'Unassigned'}
            </span>
          </div>
          <div className="col-6 col-md-3">
            <label className="text-uppercase text-secondary fw-semibold mb-1 d-block" style={labelStyle}>
              Duration
            </label>
            <span className="text-dark fw-bold">
              {formatDate(project.StartDate)} - {formatDate(project.EndDate)}
            </span>
          </div>
          <div className="col-6 col-md-3">
            <label className="text-uppercase text-secondary fw-semibold mb-1 d-block" style={labelStyle}>
              Total Cost
            </label>
            <span className="text-dark fw-bold">{peso(project.ProjectTotalCost)}</span>
          </div>
          <div className="col-6 col-md-3">
            <label className="text-uppercase text-secondary fw-semibold mb-1 d-block" style={labelStyle}>
              Project Status
            </label>
            {isArchived ? (
              <>
                <span
                  className={`badge ${project.ProjectStatus === 'Completed' ? 'bg-success' : 'bg-danger'} text-white p-2 rounded-2`}
                  style={{ fontSize: '0.85rem' }}
                >
                  {project.ProjectStatus}
                </span>
                <small className="text-secondary d-block mt-2" style={{ fontSize: '0.7rem' }}>
                  Archived: status is locked
                </small>
              </>
            ) : isProjectCreator && allMilestonesCompleted && project.ProjectStatus !== 'Pending' ? (
              <>
                <select
                  aria-label="Project status"
                  className="form-select form-select-sm fw-bold text-dark border border-secondary-subtle"
                  style={{ maxWidth: 180 }}
                  disabled={busy}
                  value={project.ProjectStatus === 'Pending Completion' ? 'Completed' : 'In Progress'}
                  onChange={(e) => {
                    const status = e.target.value;
                    runAction(() => api(`${base}/status`, { method: 'POST', body: { status } }));
                  }}
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
                {project.ProjectStatus === 'Pending Completion' && (
                  <small className="text-info d-block mt-1 fw-semibold" style={{ fontSize: '0.75rem' }}>
                    Awaiting Client Approval
                  </small>
                )}
              </>
            ) : (
              <>
                <span className="badge bg-primary text-white p-2 rounded-2" style={{ fontSize: '0.85rem' }}>
                  {project.ProjectStatus}
                </span>
                {isProjectCreator && project.ProjectStatus !== 'Pending' && (
                  <small
                    className="text-danger d-block mt-2"
                    style={{ fontSize: '0.7rem' }}
                    title="Every milestone must be marked Completed before the project status can be changed."
                  >
                    Complete all milestones to change status
                  </small>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="row g-4 mt-2">
        {/* Milestones & tasks */}
        <div className="col-lg-8">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h4 m-0 text-dark fw-bold">Milestones &amp; Tasks</h2>
            {canEdit && (
              <button type="button" className="btn btn-primary btn-sm fw-bold" onClick={() => setModal({ type: 'milestone' })}>
                + Add Milestone
              </button>
            )}
          </div>

          <div className="milestone-container">
            {milestones.length === 0 ? (
              <div className="card p-4 text-center border-dashed rounded-3 bg-white">
                <p className="text-secondary m-0">No milestones defined for this project yet.</p>
              </div>
            ) : (
              milestones.map((milestone) => (
                <MilestoneCard
                  key={milestone.Milestone_ID}
                  milestone={milestone}
                  isClient={isClient}
                  isArchived={isArchived}
                  busy={busy}
                  onReview={(action, feedback) =>
                    runAction(() =>
                      api(`${base}/milestones/${milestone.Milestone_ID}/review`, {
                        method: 'POST',
                        body: { action, feedback },
                      }),
                    )
                  }
                  onTaskStatus={(taskId, status) =>
                    runAction(() => api(`${base}/tasks/${taskId}`, { method: 'PATCH', body: { status } }))
                  }
                />
              ))
            )}
          </div>
        </div>

        {/* Rooms */}
        <div className="col-lg-4">
          <RoomsPanel
            rooms={rooms}
            isClient={!canEdit}
            busy={busy}
            onAddRoom={() => setModal({ type: 'room' })}
            onAddFurnishing={(room) => setModal({ type: 'furnishing', room })}
            onEditFurnishing={(furnishing) => setModal({ type: 'editFurnishing', furnishing })}
            onArchiveRoom={(room) => {
              if (
                window.confirm(
                  `Archive "${room.RoomName}"? It will be hidden with its contractor and furnishings. You can restore it from the Archived page.`,
                )
              ) {
                runAction(() => api(`${base}/rooms/${room.Room_ID}/archive`, { method: 'POST' }));
              }
            }}
            onArchiveFurnishing={(furnishing) => {
              if (window.confirm(`Archive "${furnishing.ItemName}"? You can restore it from the Archived page.`)) {
                runAction(() =>
                  api(`${base}/furnishings/${furnishing.RoomFurnishing_ID}/archive`, { method: 'POST' }),
                );
              }
            }}
          />
        </div>
      </div>

      {/* Popups (designer only) */}
      {canEdit && (
        <>
          <Modal open={modal?.type === 'room'} onClose={closeModal} width={420}>
            <AddRoomForm
              onCancel={closeModal}
              onSubmit={async (values) => {
                await api(`${base}/rooms`, { method: 'POST', body: values });
                closeModal();
                await load();
              }}
            />
          </Modal>

          <Modal open={modal?.type === 'milestone'} onClose={closeModal} width={550}>
            <AddMilestoneForm
              rooms={rooms}
              onCancel={closeModal}
              onSubmit={async (values) => {
                await api(`${base}/milestones`, { method: 'POST', body: values });
                closeModal();
                await load();
              }}
            />
          </Modal>

          <Modal open={modal?.type === 'furnishing'} onClose={closeModal} width={420}>
            {modal?.room && (
              <AddFurnishingForm
                room={modal.room}
                inventory={inventory}
                onCancel={closeModal}
                onSubmit={async (values) => {
                  await api(`${base}/rooms/${modal.room.Room_ID}/furnishings`, { method: 'POST', body: values });
                  closeModal();
                  await load();
                }}
              />
            )}
          </Modal>

          <Modal open={modal?.type === 'editFurnishing'} onClose={closeModal} width={420}>
            {modal?.furnishing && (
              <EditFurnishingForm
                furnishing={modal.furnishing}
                inventory={inventory}
                onCancel={closeModal}
                onSubmit={async (values) => {
                  await api(`${base}/furnishings/${modal.furnishing.RoomFurnishing_ID}`, {
                    method: 'PUT',
                    body: values,
                  });
                  closeModal();
                  await load();
                }}
              />
            )}
          </Modal>
        </>
      )}
    </div>
  );
}
