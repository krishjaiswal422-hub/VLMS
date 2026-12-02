const config = require('../config');

// Allowed characters for search queries (rejects script/SQL/control symbols like < > ; $ @ # % * etc.)
const SAFE_SEARCH_REGEX = /^[a-zA-Z0-9\s\-_':.,&()/+?!]+$/;
// Duration format: MM:SS or H:MM:SS or HH:MM:SS
const DURATION_REGEX = /^(\d{1,2}:)?[0-5]?\d:[0-5]\d$/;

/**
 * Normalizes and strips unsafe control characters from user strings.
 */
function sanitizeString(value) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/[\x00-\x1F\x7F]/g, '').trim();
}

/**
 * Validates search text input (SRS 3.2.2).
 */
function isValidSearchText(value) {
  if (!value) {
    return true;
  }
  return SAFE_SEARCH_REGEX.test(value);
}

/**
 * Validates release year (SRS 3.2.2 & 3.2.6).
 */
function isValidYear(value) {
  const str = String(value).trim();
  if (!/^\d{4}$/.test(str)) {
    return false;
  }
  const yearNum = Number(str);
  return Number.isInteger(yearNum) && yearNum >= config.MIN_RELEASE_YEAR && yearNum <= config.MAX_RELEASE_YEAR;
}

/**
 * Validates duration string in MM:SS or HH:MM:SS format (SRS 3.2.6).
 */
function isValidDuration(value) {
  return DURATION_REGEX.test(sanitizeString(value));
}

/**
 * Validates admin add/update video payload (SRS 3.2.6 & 3.3.1).
 */
function validateVideoPayload(body) {
  const errors = [];

  const title = sanitizeString(body.title);
  const description = sanitizeString(body.description);
  const category_id = Number(body.category_id);
  const genre = sanitizeString(body.genre);
  const language = sanitizeString(body.language);
  const director = sanitizeString(body.director);
  const releaseYearRaw = body.release_year !== undefined && body.release_year !== null ? String(body.release_year).trim() : '';
  const duration = sanitizeString(body.duration);
  const thumbnail = sanitizeString(body.thumbnail) || '/uploads/thumbnails/default.svg';
  const file_path = sanitizeString(body.file_path);
  const rawStatus = sanitizeString(body.status);
  const status = rawStatus || 'Available';

  if (!title) errors.push('Title is required.');
  if (!description) errors.push('Description is required.');
  if (!Number.isInteger(category_id) || category_id <= 0) errors.push('A valid Category is required.');
  if (!genre) errors.push('Genre is required.');
  if (!language) errors.push('Language is required.');
  if (!director) errors.push('Director is required.');

  if (!releaseYearRaw) {
    errors.push('Release Year is required.');
  } else if (!isValidYear(releaseYearRaw)) {
    errors.push(`Release Year must be a valid 4-digit year between ${config.MIN_RELEASE_YEAR} and ${config.MAX_RELEASE_YEAR}.`);
  }

  if (!duration) {
    errors.push('Duration is required.');
  } else if (!isValidDuration(duration)) {
    errors.push('Duration must be in MM:SS or HH:MM:SS format (e.g., 14:30 or 01:20:45).');
  }

  if (rawStatus && !config.VIDEO_STATUSES.includes(rawStatus)) {
    errors.push(`Status must be one of: ${config.VIDEO_STATUSES.join(', ')}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      title,
      description,
      category_id,
      genre,
      language,
      director,
      release_year: Number(releaseYearRaw),
      duration,
      thumbnail,
      file_path,
      status
    }
  };
}

/**
 * Validates category name input (SRS 3.2.6 / 3.3.4).
 */
function validateCategoryName(name) {
  const cleaned = sanitizeString(name);
  if (!cleaned) {
    return { valid: false, error: 'Category name is required.' };
  }
  if (cleaned.length < 2 || cleaned.length > 50) {
    return { valid: false, error: 'Category name must be between 2 and 50 characters.' };
  }
  if (!/^[a-zA-Z0-9\s\-&/]+$/.test(cleaned)) {
    return { valid: false, error: 'Category name contains invalid characters.' };
  }
  return { valid: true, name: cleaned };
}

module.exports = {
  sanitizeString,
  isValidSearchText,
  isValidYear,
  isValidDuration,
  validateVideoPayload,
  validateCategoryName
};
