const metricsCollector = require('../utils/metrics');

const metricsMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  metricsCollector.recordRequest();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    metricsCollector.recordResponseTime(responseTime);

    if (res.statusCode >= 400) {
      metricsCollector.recordError();
    }
  });

  next();
};

module.exports = metricsMiddleware;
