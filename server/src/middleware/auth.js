// Replaces the PHP check: if (!isset($_SESSION['Account_ID'])) header('location: login.php')
export function requireAuth(req, res, next) {
  const accountId = req.session?.accountId;
  if (!accountId) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
  req.accountId = accountId;
  next();
}
