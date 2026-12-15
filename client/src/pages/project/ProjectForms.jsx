// The four popup forms on the Project page (designer only)
import { useState } from 'react';
import { useAsyncAction } from '../../components/Modal.jsx';
import { money } from '../../utils/format.js';

const labelClass = 'form-label fw-bold text-secondary mb-1';
const labelStyle = { fontSize: '0.85rem' };

function FormHeader({ title, color = 'primary' }) {
  return <h3 className={`h5 text-dark pb-2 mb-3 border-bottom border-${color} border-2 fw-bold`}>{title}</h3>;
}

function FormButtons({ busy, onCancel, submitLabel, submitClass = 'btn-primary' }) {
  return (
    <div className="d-flex justify-content-end gap-2">
      <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={busy}>
        Cancel
      </button>
      <button type="submit" className={`btn ${submitClass} btn-sm`} disabled={busy}>
        {busy ? 'Saving...' : submitLabel}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- Add Room
export function AddRoomForm({ onCancel, onSubmit }) {
  const { busy, error, run } = useAsyncAction();
    const [form, setForm] = useState({ roomName: '', contractorEmail: '', laborCost: '' });
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => onSubmit(form));
      }}
    >
      <FormHeader title="Add New Room" color="success" />
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="mb-3">
        <label className={labelClass} style={labelStyle}>Room Name</label>
        <input type="text" className="form-control form-control-sm" value={form.roomName} onChange={update('roomName')} required />
      </div>

      <div className="mb-3">
        <label className={labelClass} style={labelStyle}>Contractor Email</label>
        <input
          type="email"
          className="form-control form-control-sm"
          placeholder="Leave blank for no contractor"
          value={form.contractorEmail}
          onChange={update('contractorEmail')}
        />
      </div>

      <div className="mb-4">
        <label className={labelClass} style={labelStyle}>Labor Cost (₱)</label>
        <input
          type="number"
          step="0.01"
          min="0"
          className="form-control form-control-sm"
          value={form.laborCost}
          onChange={update('laborCost')}
        />
      </div>

      <FormButtons busy={busy} onCancel={onCancel} submitLabel="Save Room" submitClass="btn-success" />
    </form>
  );
}

// ---------------------------------------------------------------- Add Milestone (+ tasks)
let nextTaskKey = 1;
const newTask = () => ({ key: nextTaskKey++, name: '', roomId: '', priority: 'Medium', dueDate: '' });

export function AddMilestoneForm({ rooms, onCancel, onSubmit }) {
  const { busy, error, run } = useAsyncAction();
  const [form, setForm] = useState({ milestoneName: '', startDate: '', dueDate: '' });
  const [tasks, setTasks] = useState(() => [newTask()]);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const updateTask = (key, field, value) =>
    setTasks(tasks.map((t) => (t.key === key ? { ...t, [field]: value } : t)));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => onSubmit({ ...form, tasks: tasks.map(({ key, ...t }) => t) }));
      }}
    >
      <FormHeader title="Add New Milestone" />
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="mb-3">
        <label className={labelClass} style={labelStyle}>Milestone Name</label>
        <input
          type="text"
          className="form-control form-control-sm"
          value={form.milestoneName}
          onChange={update('milestoneName')}
          required
        />
      </div>
      <div className="row g-3 mb-3">
        <div className="col-6">
          <label className={labelClass} style={labelStyle}>Start Date</label>
          <input type="date" className="form-control form-control-sm" value={form.startDate} onChange={update('startDate')} required />
        </div>
        <div className="col-6">
          <label className={labelClass} style={labelStyle}>Due Date</label>
          <input type="date" className="form-control form-control-sm" value={form.dueDate} onChange={update('dueDate')} required />
        </div>
      </div>

      <h4 className="h6 text-secondary border-bottom pb-1 mb-3 mt-4 text-uppercase fw-bold" style={{ letterSpacing: '0.5px' }}>
        Tasks inside Milestone
      </h4>

      {rooms.length === 0 && (
        <div className="alert alert-warning py-2" style={{ fontSize: '0.85rem' }}>
          This project has no rooms yet. Add a room first so tasks can be assigned to it.
        </div>
      )}

      {tasks.map((task, index) => (
        <div key={task.key} className="p-3 mb-3 border border-secondary-subtle rounded-3 bg-light">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <strong className="text-secondary" style={labelStyle}>Task #{index + 1}</strong>
            <button
              type="button"
              className="btn btn-link btn-sm text-danger text-decoration-none fw-bold p-0"
              onClick={() => setTasks(tasks.filter((t) => t.key !== task.key))}
            >
              ✕ Delete
            </button>
          </div>
          <div className="mb-3">
            <label className={labelClass} style={labelStyle}>Task Name</label>
            <input
              type="text"
              className="form-control form-control-sm"
              value={task.name}
              onChange={(e) => updateTask(task.key, 'name', e.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label className={labelClass} style={labelStyle}>
              Assign to Room <span className="text-danger">*</span>
            </label>
            <select
              className="form-select form-select-sm"
              value={task.roomId}
              onChange={(e) => updateTask(task.key, 'roomId', e.target.value)}
              required
            >
              <option value="" disabled>
                -- Select a Room Requirement --
              </option>
              {rooms.map((room) => (
                <option key={room.Room_ID} value={room.Room_ID}>
                  {room.RoomName}
                </option>
              ))}
            </select>
          </div>
          <div className="row g-3">
            <div className="col-6">
              <label className={labelClass} style={labelStyle}>Priority</label>
              <select
                className="form-select form-select-sm"
                value={task.priority}
                onChange={(e) => updateTask(task.key, 'priority', e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div className="col-6">
              <label className={labelClass} style={labelStyle}>Due Date</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={task.dueDate}
                onChange={(e) => updateTask(task.key, 'dueDate', e.target.value)}
                required
              />
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="btn btn-outline-success btn-sm w-100 mb-4 fw-semibold"
        onClick={() => setTasks([...tasks, newTask()])}
      >
        + Add Task
      </button>

      <FormButtons busy={busy} onCancel={onCancel} submitLabel="Submit Milestone" />
    </form>
  );
}

// ---------------------------------------------------------------- Add Furnishing
export function AddFurnishingForm({ room, inventory, onCancel, onSubmit }) {
  const { busy, error, run } = useAsyncAction();
  const [form, setForm] = useState({ existingItemId: '', itemName: '', itemPrice: '', quantity: '1' });
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const useCustomItem = form.existingItemId === '';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => onSubmit(form));
      }}
    >
      <FormHeader title={`Add Furnishing to ${room.RoomName}`} />
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="mb-3">
        <label className={labelClass} style={labelStyle}>Choose from Existing Project Inventory</label>
        <select className="form-select form-select-sm" value={form.existingItemId} onChange={update('existingItemId')}>
          <option value="">-- Add a new custom item instead --</option>
          {inventory.map((item) => (
            <option key={item.Item_ID} value={item.Item_ID}>
              {item.ItemName} — ₱{money(item.ItemPrice)}
            </option>
          ))}
        </select>
      </div>

      {useCustomItem && (
        <div className="mb-3">
          <label className={labelClass} style={labelStyle}>Furnishing / Item Name</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g. Modern Velvet Sofa"
            value={form.itemName}
            onChange={update('itemName')}
            required
          />
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-6">
          <label className={labelClass} style={labelStyle}>Quantity</label>
          <input
            type="number"
            min="1"
            className="form-control form-control-sm"
            value={form.quantity}
            onChange={update('quantity')}
            required
          />
        </div>
        {useCustomItem && (
          <div className="col-6">
            <label className={labelClass} style={labelStyle}>Price per Unit (₱)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              className="form-control form-control-sm"
              value={form.itemPrice}
              onChange={update('itemPrice')}
              required
            />
          </div>
        )}
      </div>

      <FormButtons busy={busy} onCancel={onCancel} submitLabel="Add Item" />
    </form>
  );
}

// ---------------------------------------------------------------- Edit Furnishing
export function EditFurnishingForm({ furnishing, inventory, onCancel, onSubmit }) {
  const { busy, error, run } = useAsyncAction();
  const [form, setForm] = useState({
    itemId: String(furnishing.Item_ID),
    quantity: String(furnishing.ItemQuantity),
  });
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => onSubmit(form));
      }}
    >
      <FormHeader title="Edit Furnishing" />
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="mb-3">
        <label className={labelClass} style={labelStyle}>Item</label>
        <select className="form-select form-select-sm" value={form.itemId} onChange={update('itemId')} required>
          {inventory.map((item) => (
            <option key={item.Item_ID} value={item.Item_ID}>
              {item.ItemName} — ₱{money(item.ItemPrice)}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4">
        <label className={labelClass} style={labelStyle}>Quantity</label>
        <input
          type="number"
          min="1"
          className="form-control form-control-sm"
          value={form.quantity}
          onChange={update('quantity')}
          required
        />
      </div>

      <FormButtons busy={busy} onCancel={onCancel} submitLabel="Save Changes" />
    </form>
  );
}
