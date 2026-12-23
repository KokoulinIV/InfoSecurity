const { createLogger, transports, format } = require('winston');
const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.printf(info => `[${info.level.toUpperCase()}] ${info.timestamp}: ${info.message}`)
  ),
  transports: [
    new transports.File({ filename: 'log/phishing.log' }),
    new transports.Console()
  ]
});
module.exports = logger;