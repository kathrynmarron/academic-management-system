const pool = require('../config/database');

exports.findByEmail = async (email) => {
const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
return rows.length > 0 ? { ...rows[0] } : null;;
};

exports.findByStudentNumber = async (studentNumber) => {
  const [rows] = await pool.query(`SELECT users.* FROM users
     JOIN students ON students.user_id = users.user_id
     WHERE student_number = ?`, [studentNumber]);
  return rows.length > 0 ? { ...rows[0] } : null;;
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [id]);
  return rows.length > 0 ? { ...rows[0] } : null;;
};