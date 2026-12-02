const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  HOST: process.env.HOST || '0.0.0.0',
  SESSION_SECRET: process.env.SESSION_SECRET || 'vlms-srs-session-secret-key-change-in-prod',
  SESSION_MAX_AGE_MS: 1000 * 60 * 60 * 4, // 4 hours
  BCRYPT_SALT_ROUNDS: 10,
  MAX_FAILED_LOGIN_ATTEMPTS: 3,

  // Paths
  ROOT_DIR,
  DB_PATH: process.env.DB_PATH || path.join(ROOT_DIR, 'backend', 'db', 'vlms.db'),
  SCHEMA_PATH: path.join(ROOT_DIR, 'backend', 'db', 'schema.sql'),
  FRONTEND_DIR: path.join(ROOT_DIR, 'frontend'),
  UPLOADS_DIR: path.join(ROOT_DIR, 'uploads'),

  // Allowed values per SRS
  ROLES: {
    ADMIN: 'Administrator',
    LIBRARIAN: 'Librarian',
    MEMBER: 'Member'
  },
  VIDEO_STATUSES: ['Available', 'Issued', 'Reserved'],
  SUPPORTED_VIDEO_EXTENSIONS: ['.mp4', '.webm', '.ogg', '.ogv'],
  MIN_RELEASE_YEAR: 1888,
  MAX_RELEASE_YEAR: new Date().getFullYear() + 5,

  // Exact SRS error and status messages
  MESSAGES: {
    LOGIN_WELCOME: 'Welcome to the Video Library. Please Enter Your User ID and Password.',
    LOGIN_SUCCESS: 'Login Successful',
    LOGIN_INVALID: 'Invalid User ID or Password',
    ACCOUNT_BLOCKED: 'Account Blocked',

    NO_VIDEO_FOUND: 'No Video Found',
    INVALID_SEARCH: 'Invalid Search',

    CATEGORY_NOT_FOUND: 'Category Not Found',
    NO_VIDEOS_IN_CATEGORY: 'No Videos Available in This Category',
    UNABLE_TO_LOAD_CATEGORY: 'Unable to Load Category',

    VIDEO_NOT_FOUND: 'Video Not Found',
    UNABLE_TO_LOAD_DETAILS: 'Unable to Load Video Details',

    VIDEO_PLAYBACK_FAILED: 'Video Playback Failed',
    VIDEO_FILE_NOT_FOUND: 'Video File Not Found',
    UNSUPPORTED_VIDEO_FORMAT: 'Unsupported Video Format',

    NO_VIDEOS_AVAILABLE: 'No Videos Available',
    UNABLE_TO_RETRIEVE_RECORDS: 'Unable to Retrieve Video Records'
  }
};
