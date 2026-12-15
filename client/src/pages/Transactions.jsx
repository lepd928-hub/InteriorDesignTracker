import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import TopBar from '../components/TopBar.jsx';
import Modal, { useAsyncAction } from '../components/Modal.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { peso } from '../utils/format.js';

const STATUS_BADGE = {
  Pending: <span className="badge bg-warning text-dark">Pending</span>,
  Approved: <span className="badge bg-success">Approved</span>,
};

export default function Transactions() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api('/transactions'));
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(fn) {
    setActionError('');
    try {
      await fn();
      await load();
    } catch (err) {
      setActionError(err.message);
    }
  }

  // "Hide" = archive. Nothing is deleted; it moves to the Archived popup.
  function hideTransaction(id) {
    if (!window.confirm('Hide this transaction? It will no longer count in the totals. You can restore it from Archived.')) return;
    runAction(() => api(`/transactions/${id}/archive`, { method: 'POST' }));
  }

  function restoreTransaction(id) {
    runAction(() => api(`/transactions/${id}/restore`, { method: 'POST' }));
  }

  function updateStatus(id, status) {
    runAction(() => api(`/transactions/${id}/status`, { method: 'PATCH', body: { status } }));
  }

  return (
    <>
      <TopBar title="Financial Transactions" />

      <Modal open={showAdd} onClose={() => setShowAdd(false)} width={500}>
        <AddTransactionForm
          projects={data?.projects ?? []}
          onCancel={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            load();
          }}
        />
      </Modal>

      <Modal open={showArchived} onClose={() => setShowArchived(false)} width={860}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 className="m-0">Archived Transactions</h4>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowArchived(false)}>
            Close
          </button>
        </div>
        {actionError && <div className="alert alert-danger py-2">{actionError}</div>}
        {(data?.archived ?? []).length === 0 ? (
          <p className="text-muted text-center py-4 m-0">There are no archives.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-bordered align-middle mb-0">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Contact</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.archived.map((row) => (
                  <tr key={row.Transaction_ID}>
                    <td>
                      Project #{row.Project_ID}
                      <br />
                      <small className="text-muted">{row.LocationAddress}</small>
                    </td>
                    <td>{row.PartyName}</td>
                    <td>{row.TransactionType}</td>
                    <td>{peso(row.Amount)}</td>
                    <td>{row.TransactionDate}</td>
                    <td>{row.ApprovalStatus}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => restoreTransaction(row.Transaction_ID)}
                      >
                        Restore
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <hr />
      <div className="mb-4 d-flex gap-2">
        <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
          Add Transaction
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setShowArchived(true)}>
          Archived{data?.archived?.length ? ` (${data.archived.length})` : ''}
        </button>
      </div>

      {loadError && <div className="alert alert-danger">{loadError}</div>}
      {actionError && (
        <div className="alert alert-danger alert-dismissible">
          {actionError}
          <button type="button" className="btn-close" onClick={() => setActionError('')} />
        </div>
      )}

      <div className="card shadow-sm p-3">
        <h4 className="mb-3">Transaction Records</h4>
        <div className="table-responsive">
          <table className="table table-hover table-bordered align-middle">
            <thead>
              <tr>
                <th>Project</th>
                <th>Contact</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!data && !loadError && (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-3">
                    Loading...
                  </td>
                </tr>
              )}
              {data && data.transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-3">
                    No financial transactions found.
                  </td>
                </tr>
              )}
              {data?.transactions.map((row) => (
                <TransactionRow
                  key={row.Transaction_ID}
                  row={row}
                  isClientOfProject={row.ClientAccount === user?.Account_ID}
                  onUpdateStatus={updateStatus}
                  onHide={hideTransaction}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function TransactionRow({ row, isClientOfProject, onUpdateStatus, onHide }) {
  const [newStatus, setNewStatus] = useState('Approved');
  const isPending = row.ApprovalStatus === 'Pending';

  return (
    <tr>
      <td>
        Project #{row.Project_ID}
        <br />
        <small className="text-muted">{row.LocationAddress}</small>
      </td>
      <td>{row.PartyName}</td>
      <td>
        <span className="badge bg-light text-dark">{row.TransactionType}</span>
      </td>
      <td>{peso(row.Amount)}</td>
      <td>{row.TransactionDate}</td>
      <td>{STATUS_BADGE[row.ApprovalStatus] ?? <span className="badge bg-danger">Rejected</span>}</td>
      <td>
        {isPending && isClientOfProject && (
          <form
            className="mb-2"
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateStatus(row.Transaction_ID, newStatus);
            }}
          >
            <select
              className="form-select form-select-sm mb-2"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <option value="Approved">Approve</option>
              <option value="Rejected">Reject</option>
            </select>
            <button className="btn btn-warning btn-sm w-100" type="submit">
              Update Status
            </button>
          </form>
        )}
        {isPending && !isClientOfProject && (
          <span className="text-muted d-block mb-2 text-center" style={{ fontSize: '0.85rem' }}>
            Awaiting Client Review
          </span>
        )}
        {!isPending && (
          <button className="btn btn-secondary btn-sm w-100" type="button" onClick={() => onHide(row.Transaction_ID)}>
            Hide
          </button>
        )}
      </td>
    </tr>
  );
}

function AddTransactionForm({ projects, onCancel, onSaved }) {
  const { busy, error, run } = useAsyncAction();
  const [form, setForm] = useState({
    projectId: '',
    transactionType: 'Income_Payment',
    amount: '',
    transactionDate: '',
  });
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const ok = await run(() => api('/transactions', { method: 'POST', body: form }));
    if (ok) onSaved();
  }

  return (
    <>
      <h3 className="mb-1">Add Financial Transaction</h3>
      <p className="text-muted mb-4">Enter the transaction details below.</p>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label fw-semibold">Project</label>
          <select className="form-select" value={form.projectId} onChange={update('projectId')} required>
            <option value="" disabled>
              Pick a project
            </option>
            {projects.map((project) => (
              <option key={project.Project_ID} value={project.Project_ID}>
                Project #{project.Project_ID} — {project.LocationAddress}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Transaction Type</label>
          <select className="form-select" value={form.transactionType} onChange={update('transactionType')}>
            <option value="Income_Payment">Income Payment</option>
            <option value="Expense_Contractor">Expense - Contractor</option>
            <option value="Expense_Furnishing">Expense - Furnishing</option>
          </select>
        </div>
        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label fw-semibold">Amount (₱)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="form-control"
              placeholder="0.00"
              value={form.amount}
              onChange={update('amount')}
              required
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label fw-semibold">Transaction Date</label>
            <input
              type="date"
              className="form-control"
              value={form.transactionDate}
              onChange={update('transactionDate')}
              required
            />
          </div>
        </div>
        <hr />
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Save Transaction'}
          </button>
        </div>
      </form>
    </>
  );
}
