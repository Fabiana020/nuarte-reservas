const path = require('path');
const pastaUploads = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.resolve(__dirname, '../../uploads');
const URL_PUBLICA = (process.env.URL_PUBLICA ?? (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000')).replace(/\/+$/, '');
module.exports = { pastaUploads, URL_PUBLICA };
