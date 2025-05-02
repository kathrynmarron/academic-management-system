const db = require('../config/database');

async function findUserByUsername(username) {
  const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
  return rows[0];
}

async function createUser(username, passwordHash, role) {
  await db.query('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', 
    [username, passwordHash, role]);
}

module.exports = { findUserByUsername, createUser };
