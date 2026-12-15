import { peso } from '../../utils/format.js';

const smallBtn = { fontSize: '0.75rem', fontWeight: 600 };

export default function RoomsPanel({
  rooms,
  isClient,
  busy,
  onAddRoom,
  onAddFurnishing,
  onEditFurnishing,
  onArchiveRoom,
  onArchiveFurnishing,
}) {
  return (
    <div className="card p-4 bg-white border border-light-subtle rounded-3 shadow-sm sticky-top" style={{ top: 20 }}>
      <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3">
        <h2 className="h5 m-0 fw-bold text-dark">Project Rooms</h2>
        {!isClient && (
          <button
            type="button"
            className="btn btn-outline-success btn-sm fw-semibold"
            style={{ padding: '2px 8px', fontSize: '0.8rem' }}
            onClick={onAddRoom}
          >
            + Add Room
          </button>
        )}
      </div>

      <div className="d-flex flex-column gap-3">
        {rooms.length === 0 && (
          <div className="text-muted fst-italic text-center py-3" style={{ fontSize: '0.9rem' }}>
            No rooms defined for this project yet.
          </div>
        )}

        {rooms.map((room) => (
          <div key={room.Room_ID} className="p-3 bg-light border rounded-3 d-flex flex-column gap-2 shadow-sm">
            <div className="d-flex justify-content-between align-items-center gap-2">
              <span className="fw-bold text-dark">🚪 {room.RoomName}</span>
              {!isClient && (
                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary py-0 px-2"
                    style={smallBtn}
                    onClick={() => onAddFurnishing(room)}
                  >
                    + Add Furnishing
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary py-0 px-2"
                    style={smallBtn}
                    title="Archive Room"
                    disabled={busy}
                    onClick={() => onArchiveRoom(room)}
                  >
                    Archive
                  </button>
                </div>
              )}
            </div>

            <div className="text-secondary ps-3" style={{ fontSize: '0.8rem', marginTop: -5 }}>
              {room.ContractorFirst || room.ContractorLast || room.ContractorEmail ? (
  <>Contractor: {`${room.ContractorFirst ?? ''} ${room.ContractorLast ?? ''}`.trim() || room.ContractorEmail}</>
) : (
                <span className="fst-italic text-muted">No Contractor Assigned</span>
              )}
            </div>

            {room.furnishings?.length > 0 && (
              <div className="mt-2 border-top pt-2 ps-3">
                <div className="fw-semibold text-secondary mb-1" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  Room Furnishings:
                </div>
                <ul className="list-unstyled m-0" style={{ fontSize: '0.8rem' }}>
                  {room.furnishings.map((f) => (
                    <li
                      key={f.RoomFurnishing_ID}
                      className="d-flex justify-content-between align-items-center border-bottom border-light py-1 gap-2"
                    >
                      <span className="text-dark">
                        {f.ItemName} <span className="text-muted">x{f.ItemQuantity}</span>
                      </span>
                      <div className="d-flex align-items-center gap-2">
                        <span className="fw-bold text-dark">{peso(f.ItemPrice * f.ItemQuantity)}</span>
                        {!isClient && (
                          <>
                            <button
                              type="button"
                              className="btn btn-link btn-sm text-primary text-decoration-none p-0 fw-bold"
                              title="Edit Furnishing"
                              style={{ fontSize: '0.75rem' }}
                              onClick={() => onEditFurnishing(f)}
                            >
                              ✎
                            </button>
                            <button
                              type="button"
                              className="btn btn-link btn-sm text-secondary text-decoration-none p-0 fw-bold"
                              title="Archive Furnishing"
                              aria-label={`Archive ${f.ItemName}`}
                              style={{ fontSize: '0.75rem' }}
                              disabled={busy}
                              onClick={() => onArchiveFurnishing(f)}
                            >
                              ✕
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
