const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');

const securityMiddleware = [
  helmet(),
  mongoSanitize(),
  hpp()
];

module.exports = securityMiddleware;
