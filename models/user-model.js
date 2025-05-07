const pool = require('../config/database');

//user includes @ - login with email
exports.findByEmail = async (email) => {
const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
return rows.length > 0 ? { ...rows[0] } : null;;
};

//user is student number not email
exports.findByStudentNumber = async (studentNumber) => {
  const [rows] = await pool.query(`SELECT users.* FROM users
     JOIN students ON students.user_id = users.user_id
     WHERE student_number = ?`, [studentNumber]);
  return rows.length > 0 ? { ...rows[0] } : null;;
};

//used during deserialisation
exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [id]);
  return rows.length > 0 ? { ...rows[0] } : null;;
};