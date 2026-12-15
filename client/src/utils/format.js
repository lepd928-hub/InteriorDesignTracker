const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-07-05' -> 'Jul 05, 2026'  (same as PHP date('M d, Y'))
export function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  if (!year || !month || !day) return value;
  return `${MONTHS[Number(month) - 1]} ${day}, ${year}`;
}

// 450000 -> '450,000.00'  (same as PHP number_format($x, 2))
export function money(value) {
  return Number(value ?? 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Badge colour for a project status (same mapping as the PHP dashboard)
export function statusBadgeClass(status) {
  switch (status) {
    case 'Pending':
    case 'Waiting for Confirmation':
      return 'bg-warning text-dark';
    case 'In Progress':
      return 'bg-primary';
    case 'Pending Completion':
      return 'bg-info text-dark';
    case 'Approved':
    case 'Completed':
      return 'bg-success';
    case 'Cancelled':
    case 'Declined':
    case 'Rejected':
      return 'bg-danger';
    default:
      return 'bg-secondary';
  }
}

export function peso(value) {
  return `₱${money(value)}`;
}
