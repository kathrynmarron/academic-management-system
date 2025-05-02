const pool = require('../config/database');

exports.findByEmail = async (email) => {
const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0];
};

exports.findByStudentNumber = async (studentNumber) => {
  const [rows] = await pool.query(`SELECT u.* FROM users u
     JOIN students s ON s.user_id = u.user_id
     WHERE s.student_number = ?`, [studentNumber]);
  return rows[0];
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [id]);
  return rows[0];
};
