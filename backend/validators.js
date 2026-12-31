function usernameError(value) {
  if (typeof value !== 'string' || value.trim().length < 3 || value.trim().length > 50) {
    return 'Username must be 3–50 characters using letters, numbers, dots, underscores, or hyphens.';
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(value.trim())) {
    return 'Username must be 3–50 characters using letters, numbers, dots, underscores, or hyphens.';
  }
  return null;
}

function passwordError(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72) {
    return 'Password must contain at least 8 characters and no more than 72 UTF-8 bytes.';
  }
  return null;
}

function monthStart(value) {
  if (
    typeof value !== 'string'
    || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)
    || Number(value.slice(0, 4)) < 1000
  ) {
    return null;
  }
  return `${value}-01`;
}

module.exports = { usernameError, passwordError, monthStart };
