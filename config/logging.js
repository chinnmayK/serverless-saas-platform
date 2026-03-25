module.exports = {
  level: process.env.LOG_LEVEL || 'info',
  format: 'json',
  silent: process.env.NODE_ENV === 'test',
  metadata: {
    service: process.env.SERVICE_NAME || 'unknown',
    version: process.env.SERVICE_VERSION || '1.0.0',
  },
};
