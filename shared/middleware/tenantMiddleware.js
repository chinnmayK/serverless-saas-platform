function extractTenant(req, res, next) {
  const tenantId = req.headers['x-tenant-id'];

  if (!tenantId) {
    return res.status(400).json({ error: 'Missing tenant ID' });
  }

  req.tenantId = tenantId;
  next();
}

module.exports = { extractTenant };
