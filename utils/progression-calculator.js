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

  const rules = ruleRows[0] || null;

  if (!rules) {
    return {
      student_number: studentNumber,
      academic_year: academicYear,
      decision_type: 'Contact Study Advisor',
      average_grade: null,
      total_credits: 0,
      credits_required: 0,
      grade_threshold_met: false,
      decision_notes: `No progression rules defined for pathway ${pathwayCode}.`
    };
  }  

  //get all grades for students up to and including selected academic year
  const [gradeRows] = await db.query(`
    SELECT g.first_grade, g.grade_result, g.is_resit, g.academic_year,
           m.module_code, m.credit_count, m.is_core
    FROM grades g
    JOIN modules m ON g.module_code = m.module_code
    WHERE g.student_number = ?
      AND g.academic_year <= ?
  `, [studentNumber, academicYear]);

  const [yearRows] = await db.query(`
    SELECT DISTINCT academic_year
    FROM grades
    WHERE student_number = ?
      AND academic_year <= ?
  `, [studentNumber, academicYear]);
  
  
  const yearsCount = yearRows.length || 1;
  const creditsRequired = yearsCount * 100;

  //response structure for result output
  const response = {
    student_number: studentNumber,
    academic_year: academicYear,
    decision_type: 'No Decision Found',
    average_grade: null,
    total_credits: 0,
    credits_required: creditsRequired,
    grade_threshold_met: false,
    decision_notes: 'No grade records found for this academic year.'
  };

  if (!gradeRows || !gradeRows.length) {
    return response;
  }

  //process grades via each module
  let totalCredits = 0;
  let totalGrades = 0;
  let gradeCount = 0;
  let failedCore = false;
  let resits = [];
  let hasExcusedModules = false;

  for (const mod of gradeRows) {
    const grade = parseFloat(mod.first_grade);
    const isExcused = mod.grade_result?.toLowerCase() === 'excused';
    const passed = grade >= rules.min_module_pass_grade;

    if (passed || isExcused) totalCredits += mod.credit_count;
    if (!passed && mod.is_core && rules.core_modules_required) failedCore = true;
    if (!isExcused && !isNaN(grade)) {
      totalGrades += grade;
      gradeCount++;
    } else if (isExcused) {
      hasExcusedModules = true;
    }

    if (!passed && !isExcused && !resits.includes(mod.module_code)) {
      resits.push(mod.module_code);
    }
  }

  const average = gradeCount > 0 ? parseFloat((totalGrades / gradeCount).toFixed(2)) : null;
  const gradeThresholdMet = average !== null && rules && average >= rules.min_avg_grade && !failedCore;
  const creditsThresholdMet = totalCredits >= creditsRequired;

  //progression decisions
  if (!['IFSY', 'BSAS'].includes(pathwayCode)) {
    response.decision_type = 'Withdrawn';
    response.decision_notes = `Withdrawn from previous degree (${pathwayCode}).`;
  } else if (gradeCount === 0 && hasExcusedModules) {
    response.decision_type = 'Contact Study Advisor';
    response.decision_notes = 'All modules excused - special consideration required.';
  } else if (failedCore) {
    response.decision_type = 'Resit(s) Required';
    response.decision_notes = `Failed core module(s). Average: ${average}, Credits Earned/Required: ${totalCredits}/${creditsRequired}`;
  } else if (!creditsThresholdMet) {
    response.decision_type = 'Resit(s) Required';
    response.decision_notes = `Insufficient credits (${totalCredits}/${creditsRequired}). Average: ${average}`;
  } else if (!gradeThresholdMet) {
    response.decision_type = 'Resit(s) Required';
    response.decision_notes = `Average grade too low (${average} < ${rules.min_avg_grade}). Credits: ${totalCredits}/${creditsRequired}`;
  } else if (resits.length) {
    response.decision_type = 'Resit(s) Required';
    response.decision_notes = `Resits required for: ${resits.join(', ')}. Average: ${average}, Credits: ${totalCredits}/${creditsRequired}`;
  } else {
    response.decision_type = 'Progress to Year 2';
    response.decision_notes = `Meets requirements. Average: ${average}, Credits Passed: ${totalCredits}/${yearsCount * 120}, Required: ${creditsRequired}`;
  }

  //update response with calculated values
  response.average_grade = average;
  response.total_credits = totalCredits;
  response.credits_required = creditsRequired;
  response.grade_threshold_met = gradeThresholdMet && creditsThresholdMet;

  return response;
}

module.exports = { calculateProgressionForStudent };