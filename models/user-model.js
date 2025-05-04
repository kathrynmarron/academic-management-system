const pool = require('../config/database');

exports.findByEmail = async (email) => {
const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0];
};

exports.findByStudentNumber = async (studentNumber) => {
  const [rows] = await pool.query(`SELECT users.* FROM users
     JOIN students ON students.user_id = users.user_id
     WHERE student_number = ?`, [studentNumber]);
  return rows[0];
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [id]);
  return rows[0];
};