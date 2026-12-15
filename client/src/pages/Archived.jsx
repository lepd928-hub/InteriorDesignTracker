import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import LogoutButton from '../components/LogoutButton.jsx';
import { formatDate, peso } from '../utils/format.js';

// Archived Projects: projects land here automatically once they are Completed or Rejected.
// Archived rooms and furnishings (from the Archive buttons on a project) are listed below, with Restore.
export default function Archived() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api('/archived'));
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function restore(path, label) {
    setActionError('');
    setSuccess('');
    setBusy(true);
    try {
      await api(path, { method: 'POST' });
      setSuccess(`${label} was restored.`);
      await load();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const projects = data?.projects ?? [];
  const completedCount = projects.filter((p) => p.ProjectStatus === 'Completed').length;
  const rejectedCount = projects.filter((p) => p.ProjectStatus === 'Rejected').length;
  const hostName = user ? `${user.FirstName ?? ''} ${user.LastName ?? ''}`.trim() : 'User Account';

  return (
    <>
      <header className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <Link to="/dashboard" className="text-decoration-none text-secondary d-inline-block mb-2">
            ← Back to Dashboard
          </Link>
          <h1 className="h2 m-0 fw-bold text-dark">Archived Projects</h1>
        </div>
        <div className="d-flex align-items-center gap-3">
          <span>
            Connected Host: <strong>{hostName}</strong>
          </span>
          <LogoutButton />
        </div>
      </header>

      <p className="text-secondary mb-4" style={{ maxWidth: 720 }}>
        Projects land here automatically once they are marked <strong>Completed</strong> or <strong>Rejected</strong>.
      </p>

      {loadError && <div className="alert alert-danger">{loadError}</div>}
      {actionError && (
        <div className="alert alert-danger alert-dismissible">
          {actionError}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setActionError('')} />
        </div>
      )}
      {success && (
        <div className="alert alert-success alert-dismissible">
          {success}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setSuccess('')} />
        </div>
      )}
      {!data && !loadError && <p className="text-muted">Loading...</p>}

      {data && (
        <>
          <section className="row g-3 mb-4">
            <div className="col-md-6">
              <div className="card p-3 shadow-sm">
                <h6>Completed Projects</h6>
                <div className="h3 text-success">{completedCount}</div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card p-3 shadow-sm">
                <h6>Rejected Projects</h6>
                <div className="h3 text-danger">{rejectedCount}</div>
              </div>
            </div>
          </section>

          <div className="card p-3 shadow-sm mb-4">
            <h5>Archive</h5>
            {projects.length === 0 ? (
              <p className="text-secondary m-0">
                No archived projects yet. Completed or rejected projects will appear here.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Location</th>
                      <th>Client</th>
                      <th>Timeline</th>
                      <th>Valuation</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => {
                      const open = () => navigate(`/projects/${p.Project_ID}`);
                      const clientName =
                        `${p.ClientFirst ?? ''} ${p.ClientLast ?? ''}`.trim() || p.ClientEmail || 'Unassigned';
                      return (
                        <tr
                          key={p.Project_ID}
                          className="project-row"
                          onClick={open}
                          onKeyDown={(e) => e.key === 'Enter' && open()}
                          tabIndex={0}
                          role="link"
                        >
                          <td>
                            <strong>{p.LocationAddress}</strong>
                          </td>
                          <td>{clientName}</td>
                          <td>
                            {formatDate(p.StartDate)} – {formatDate(p.EndDate)}
                          </td>
                          <td>{peso(p.ProjectTotalCost)}</td>
                          <td>
                            <span
                              className={`badge ${p.ProjectStatus === 'Completed' ? 'bg-success' : 'bg-danger'} px-2 py-1`}
                            >
                              {p.ProjectStatus}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card p-3 shadow-sm">
            <h5>Archived Rooms &amp; Furnishings</h5>
            <p className="text-secondary small mb-3">
              Rooms and furnishings archived from a project. Restore puts them back with everything attached.
            </p>

            <h6 className="text-uppercase text-secondary small fw-bold">Rooms</h6>
            <div className="table-responsive mb-4">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Project</th>
                    <th>Furnishings</th>
                    <th>Archived</th>
                    <th style={{ width: 130 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rooms.length === 0 && <EmptyRow cols={5} text="No archived rooms." />}
                  {data.rooms.map((room) => (
                    <tr key={room.Room_ID}>
                      <td className="fw-semibold">{room.RoomName}</td>
                      <td>
                        <ProjectLink id={room.Project_ID} address={room.LocationAddress} />
                      </td>
                      <td>{room.furnishingCount}</td>
                      <td>{formatDate(room.ArchivedDate)}</td>
                      <td>
                        <RestoreCell
                          isClient={room.isClient}
                          projectArchived={room.projectArchived}
                          disabled={busy}
                          onRestore={() =>
                            restore(`/projects/${room.Project_ID}/rooms/${room.Room_ID}/restore`, `"${room.RoomName}"`)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h6 className="text-uppercase text-secondary small fw-bold">Furnishings</h6>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Room</th>
                    <th>Project</th>
                    <th>Total</th>
                    <th>Archived</th>
                    <th style={{ width: 130 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.furnishings.length === 0 && <EmptyRow cols={6} text="No archived furnishings." />}
                  {data.furnishings.map((f) => (
                    <tr key={f.RoomFurnishing_ID}>
                      <td className="fw-semibold">
                        {f.ItemName} <span className="text-muted fw-normal">x{f.ItemQuantity}</span>
                      </td>
                      <td>
                        {f.RoomName}
                        {f.roomArchived && <span className="badge bg-secondary ms-2">room archived</span>}
                      </td>
                      <td>
                        <ProjectLink id={f.Project_ID} address={f.LocationAddress} />
                      </td>
                      <td>{peso(f.ItemPrice * f.ItemQuantity)}</td>
                      <td>{formatDate(f.ArchivedDate)}</td>
                      <td>
                        <RestoreCell
                          isClient={f.isClient}
                          projectArchived={f.projectArchived}
                          disabled={busy || f.roomArchived}
                          title={f.roomArchived ? 'Restore the room first' : undefined}
                          onRestore={() =>
                            restore(
                              `/projects/${f.Project_ID}/furnishings/${f.RoomFurnishing_ID}/restore`,
                              `"${f.ItemName}"`,
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.furnishings.some((f) => f.roomArchived && !f.projectArchived) && (
              <p className="text-muted small mt-2 mb-0">
                Items marked &quot;room archived&quot; can be restored after their room is restored.
              </p>
            )}
          </div>
        </>
      )}
    </>
  );
}

// Restore button, or the reason it isn't available
function RestoreCell({ isClient, projectArchived, disabled, title, onRestore }) {
  if (projectArchived) return <span className="text-muted small">Project archived</span>;
  if (isClient) return <span className="text-muted small">Designer only</span>;
  return (
    <button type="button" className="btn btn-success btn-sm w-100" disabled={disabled} title={title} onClick={onRestore}>
      Restore
    </button>
  );
}

function EmptyRow({ cols, text }) {
  return (
    <tr>
      <td colSpan={cols} className="text-center text-muted py-3">
        {text}
      </td>
    </tr>
  );
}

function ProjectLink({ id, address }) {
  return (
    <>
      <Link to={`/projects/${id}`} className="text-decoration-none">
        Project #{id}
      </Link>
      <br />
      <small className="text-muted">{address}</small>
    </>
  );
}
