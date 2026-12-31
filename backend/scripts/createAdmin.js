require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { usernameError, passwordError } = require('../validators');

function promptHidden(label) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
      reject(new Error('Run this command in an interactive terminal.'));
      return;
    }

    const input = process.stdin;
    let value = '';
    process.stdout.write(label);
    input.setRawMode(true);
    input.resume();
    const onData = (chunk) => {
      const key = chunk.toString();
      if (key === '\u0003') {
        input.removeListener('data', onData);
        input.setRawMode(false);
        input.pause();
        reject(new Error('Admin setup cancelled.'));
        return;
      }
      if (key === '\r' || key === '\n') {
        input.removeListener('data', onData);
        input.setRawMode(false);
        input.pause();
        process.stdout.write('\n');
        resolve(value);
        return;
      }
      if (key === '\u0008' || key === '\u007f') {
        value = value.slice(0, -1);
        process.stdout.write('\b \b');
        return;
      }
      if (key.length === 1 && key >= ' ') {
        value += key;
        process.stdout.write('*');
      }
    };
    input.on('data', onData);
  });
}

async function main() {
  const username = (await promptHidden('Admin username: ')).trim();
  const fullName = (await promptHidden('Admin full name: ')).trim();
  const password = await promptHidden('Admin password (12+ characters): ');
  const invalidUsername = usernameError(username);
  if (invalidUsername) throw new Error(invalidUsername);
  if (!fullName || fullName.length > 100) throw new Error('Full name is required and must be at most 100 characters.');
  const invalidPassword = passwordError(password);
  if (invalidPassword) throw new Error(invalidPassword);

  const hash = await bcrypt.hash(password, 12);
  await pool.execute(
    'INSERT INTO users (full_name, username, password_hash, role) VALUES (?, ?, ?, ?)',
    [fullName, username, hash, 'admin'],
  );
  console.log(`Administrator "${username}" created.`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
