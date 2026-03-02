const AuditLog = require('../models/AuditLog');

const auditMiddleware = (action, resource) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    
    res.json = async (data) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          await AuditLog.create({
            user: req.user?.id,
            action,
            resource,
            resourceId: data._id || data.id,
            changes: req.body,
            ipAddress: req.ip,
            userAgent: req.get('user-agent')
          });
        } catch (err) {
          // Log error but don't fail the request
          console.error('Audit log error:', err);
        }
      }
      return originalJson(data);
    };
    
    next();
  };
};

module.exports = auditMiddleware;
