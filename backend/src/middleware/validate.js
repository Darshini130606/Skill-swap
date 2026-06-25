function requireFields(fields) {
  return (req, res, next) => {
    const missing = fields.filter((field) => req.body[field] === undefined || req.body[field] === '');
    if (missing.length) return res.status(422).json({ message: 'Missing required fields', details: missing });
    next();
  };
}

function requireAllowed(field, values) {
  return (req, res, next) => {
    if (req.body[field] === undefined) return next();
    if (!values.includes(req.body[field])) {
      return res.status(422).json({ message: `Invalid ${field}`, details: { allowed: values } });
    }
    next();
  };
}

module.exports = { requireFields, requireAllowed };
