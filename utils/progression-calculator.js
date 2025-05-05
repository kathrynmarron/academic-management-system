const db = require('../config/database');

async function calculateProgressionForStudent(studentNumber, academicYear) {

  //get info from pathways, progression rules and grades before processing
  const [studentRows] = await db.query(`
    SELECT pathway_code FROM students WHERE student_number = ?
  `, [studentNumber]);

  if (!studentRows.length) throw new Error(`Student ${studentNumber} not found.`);
  const pathwayCode = studentRows[0].pathway_code;

  const [ruleRows] = await db.query(`
    SELECT * FROM progression_rules WHERE pathway_code = ?
  `, [pathwayCode]);

  if (!ruleRows.length) throw new Error(`Progression rules for ${pathwayCode} not found.`);
  const rules = ruleRows[0];

  const [gradeRows] = await db.query(`
    SELECT g.first_grade, g.grade_result, g.is_resit, m.module_code, m.credit_count, m.is_core
    FROM grades g
    JOIN modules m ON g.module_code = m.module_code
    WHERE g.student_number = ? AND g.academic_year = ?
  `, [studentNumber, academicYear]);

  const response = {
    student_number: studentNumber,
    academic_year: academicYear,
    decision_type: 'No Decision Found',
    average_grade: null,
    total_credits: 0,
    credits_required: rules.total_credits_req,
    grade_threshold_met: false,
    decision_notes: 'No grade records found for this academic year.'
  };

  //no grades = default response ^ 
  if (!gradeRows || !gradeRows.length) {
    return response;
  }

  let totalCredits = 0;
  let totalGrades = 0;
  let gradeCount = 0;
  let failedCore = false;
  let resits = [];
  let hasExcusedModules = false;

  //process grades via each module
  for (const mod of gradeRows) {
    const grade = parseFloat(mod.first_grade);
    const isExcused = mod.grade_result?.toLowerCase() === 'excused';
    const passed = grade >= rules.min_module_pass_grade;

    if (passed || isExcused) {
      totalCredits += mod.credit_count;
    }

    if (!passed && mod.is_core && rules.core_modules_required) {
      failedCore = true;
    }

    if (!isExcused && !isNaN(grade)) {
      totalGrades += grade;
      gradeCount++;
    }
     else if (isExcused) {
      hasExcusedModules = true;
    }

    if (!passed && !isExcused && !resits.includes(mod.module_code)) {
      resits.push(mod.module_code);
    }
  }

  const average = gradeCount > 0 ? parseFloat((totalGrades / gradeCount).toFixed(2)) : null;
  const gradeThresholdMet = average !== null && average >= rules.min_avg_grade;
  const creditsThresholdMet = totalCredits >= rules.total_credits_req;

  //progression decisions
  if (gradeCount === 0 && hasExcusedModules) {
    response.decision_type = 'Contact Study Advisor';
    response.decision_notes = 'All modules excused - special consideration required.';
  } else if (failedCore) {
    response.decision_type = 'Resit Required';
    response.decision_notes = `Failed core module(s). Average: ${average}, Credits: ${totalCredits}/${rules.total_credits_req}`;
  } else if (!creditsThresholdMet) {
    response.decision_type = 'Resit Required';
    response.decision_notes = `Insufficient credits (${totalCredits}/${rules.total_credits_req}). Average: ${average}`;
  } else if (!gradeThresholdMet) {
    response.decision_type = 'Resit Required';
    response.decision_notes = `Average grade too low (${average} < ${rules.min_avg_grade}). Credits: ${totalCredits}/${rules.total_credits_req}`;
  } else if (resits.length) {
    response.decision_type = 'Resit Required';
    response.decision_notes = `Resits required for: ${resits.join(', ')}. Average: ${average}, Credits: ${totalCredits}/${rules.total_credits_req}`;
  } else {
    response.decision_type = 'Progress to Year 2';
    response.decision_notes = `Meets requirements. Average: ${average}, Credits: ${totalCredits}/${rules.total_credits_req}`;
  }

  // Update response with calculated values
  response.average_grade = average;
  response.total_credits = totalCredits;
  response.grade_threshold_met = gradeThresholdMet;

  return response;
}

module.exports = { calculateProgressionForStudent };