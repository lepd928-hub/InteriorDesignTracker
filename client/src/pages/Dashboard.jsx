import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import TopBar from '../components/TopBar.jsx';
import Modal, { useAsyncAction } from '../components/Modal.jsx';
import { formatDate, peso, statusBadgeClass } from '../utils/format.js';

const INITIAL_VISIBLE = 3;

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [showProposal, setShowProposal] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api('/dashboard'));
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const projects = data?.projects ?? [];
  const visibleProjects = expanded ? projects : projects.slice(0, INITIAL_VISIBLE);

  return (
    <>
      <TopBar title="Design Dashboard" />

      <button
        type="button"
        className="btn btn-primary btn-lg rounded-pill trigger-proposal-btn shadow"
        onClick={() => setShowProposal(true)}
      >
        Send Project Proposal
      </button>

      <Modal open={showProposal} onClose={() => setShowProposal(false)} width={500}>
        <ProposalForm
          onCancel={() => setShowProposal(false)}
          onSaved={() => {
            setShowProposal(false);
            load();
          }}
        />
      </Modal>

      {loadError && <div className="alert alert-danger">{loadError}</div>}
      {!data && !loadError && <p className="text-muted">Loading...</p>}

      {data && (
        <>
          <section className="row g-3 mb-4">
            <div className="col-md-6">
              <div className="card p-3 shadow-sm">
                <h6>Active Projects</h6>
                <div className="h3">{data.activeProjectsCount}</div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card p-3 shadow-sm">
                <h6>Monitored Layouts</h6>
                <div className="h3">{data.monitoredRoomsCount}</div>
              </div>
            </div>
          </section>

          <div className="row g-4">
            <div className="col-lg-8">
              <div className="card p-3 shadow-sm">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h5 className="m-0">Projects</h5>
                  <Link to="/archived" className="small text-decoration-none">
                    View Archived Projects →
                  </Link>
                </div>
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Location</th>
                        <th>Timeline</th>
                        <th>Valuation</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleProjects.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-3">
                            No projects yet.
                          </td>
                        </tr>
                      )}
                      {visibleProjects.map((project) => {
                        const open = () => navigate(`/projects/${project.Project_ID}`);
                        return (
                          <tr
                            key={project.Project_ID}
                            className="project-row"
                            onClick={open}
                            onKeyDown={(e) => e.key === 'Enter' && open()}
                            tabIndex={0}
                            role="link"
                          >
                            <td>
                              <strong>{project.LocationAddress ?? ''}</strong>
                            </td>
                            <td>
                              {formatDate(project.StartDate)} – {formatDate(project.EndDate)}
                            </td>
                            <td>{peso(project.ProjectTotalCost)}</td>
                            <td>
                              <span className={`badge ${statusBadgeClass(project.ProjectStatus)}`}>{project.ProjectStatus ?? ''}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {projects.length > INITIAL_VISIBLE && (
                  <div className="text-center">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => setExpanded(!expanded)}
                    >
                      {expanded ? 'View Less' : 'View More'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-4">
              <div className="card p-3 shadow-sm">
                <h5>Critical Assignments</h5>
                {data.tasks.length === 0 && <p className="text-muted m-0">No open tasks.</p>}
                {data.tasks.map((task) => (
                  <div
                    key={task.Task_ID}
                    className="task-item d-flex justify-content-between align-items-center p-2 border-bottom"
                  >
                    <div>
                      <div className="fw-bold">{task.TaskName}</div>
                      <small className="text-muted">Room: {task.RoomName ?? 'Unassigned'}</small>
                    </div>
                    <span className="badge bg-danger">{(task.PriorityLabel ?? '').toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

// "Send Project Proposal" form (multipart upload, same field names as the PHP form)
function ProposalForm({ onCancel, onSaved }) {
  const { busy, error, run } = useAsyncAction();

  async function handleSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const ok = await run(() => api('/projects/proposals', { method: 'POST', formData }));
    if (ok) onSaved();
  }

  return (
    <>
      <h3 className="mb-3">Send Project Proposal</h3>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="row g-2 mb-3">
          <div className="col-12">
            <label className="form-label small">Client Email</label>
            <input type="email" name="client_email" className="form-control" required />
          </div>
          <div className="col-12">
            <label className="form-label small">Project Location</label>
            <input type="text" name="location_address" className="form-control" required />
          </div>
          <div className="col-6">
            <label className="form-label small">Start Date</label>
            <input type="date" name="start_date" className="form-control" required />
          </div>
          <div className="col-6">
            <label className="form-label small">End Date</label>
            <input type="date" name="end_date" className="form-control" required />
          </div>
          <div className="col-12">
            <label className="form-label small">Total Valuation (₱)</label>
            <input type="number" name="project_cost" className="form-control" step="0.01" min="0" required />
          </div>
          <div className="col-12">
            <label className="form-label small">Attach Proposal</label>
            <input type="file" name="proposal_file" className="form-control" required />
          </div>
        </div>
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-success" disabled={busy}>
            {busy ? 'Uploading...' : 'Upload & Send'}
          </button>
        </div>
      </form>
    </>
  );
}
