const fs = require('fs');
const path = require('path');
const csvParser = require('csv-parser');
const bcrypt = require('bcrypt');
const db = require('../../config/database');

async function checkStudentExists(studentNumber) {
  const [rows] = await db.query('SELECT 1 FROM students WHERE student_number = ?', [studentNumber]);
  return rows.length > 0;
}

async function importCSVData() {
  //getting advisors user_id 
  const [advisorRows] = await db.query(`SELECT user_id FROM users WHERE role = 'advisor'`);
  const advisorIds = advisorRows.map(row => row.user_id);

  //getting admins user_id
  const [adminRows] = await db.query(`SELECT user_id FROM users WHERE role = 'admin'`);
  const adminIds = adminRows.map(row => row.user_id);

  //getting map of module codes to admin IDs 
  const [moduleAdminRows] = await db.query(`SELECT module_code, admin_user_id FROM module_admins`);
  const [admins] = await db.query(`SELECT m.module_code, u.user_id FROM module_admins m JOIN users u ON m.admin_user_id = u.user_id`);
  const moduleAdminMap = new Map(moduleAdminRows.map(row => [row.module_code, row.admin_user_id]));
  admins.forEach(admin => {
    moduleAdminMap.set(admin.module_code, admin.user_id);
  });

  const passwordHash = await bcrypt.hash('Student@123', 12);

  //to avoid duplicates
  const students = new Set();
  const modules = new Set();
  const rows = [];
  const filePath = path.join(__dirname, 'student_module_grade_data.csv');

  fs.createReadStream(filePath)
    .pipe(csvParser())
    .on('data', (row) => rows.push(row))
    .on('end', async () => {
        console.log(rows);
      for (const row of rows) {
      try {
        //trim whitespace in column names
        Object.keys(row).forEach(key => {
          const cleanKey = key.trim();
          if (cleanKey !== key) {
            row[cleanKey] = row[key];
            delete row[key];
          }
        });

        //insert students and users and assign advisor 
        const studentNumber = row.sId?.trim();
        const lastName = row.lastName || 'Unknown';
        const firstName = row.firstName || 'Unknown';
        const pathwayCode = row.subjCode || null;
        const email = `${studentNumber}@qub.ac.uk`;
        const statusStudy = row.statusStudy || 'F';
        const entryLevel = row.entryLevel || null;

        if (!students.has(studentNumber)) {
          students.add(studentNumber);
          const advisorId = advisorIds[Math.floor(Math.random() * advisorIds.length)];

          //check if the user already exists
          const [existingUser] = await db.query(`SELECT user_id FROM users WHERE email = ?`, [email]);
          if (!existingUser.length) {
            await db.query(`INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)`, [email, passwordHash, 'student']);
          }

          const [userRow] = await db.query(`SELECT user_id FROM users WHERE email = ?`, [email]);
          const userId = userRow[0]?.user_id;
          if (!userId) throw new Error(`Missing user ID for email: ${email}`);

          //insert student info - only if not already in the table
          await db.query(`INSERT IGNORE INTO students 
            (student_number, user_id, advisor_id, first_name, last_name, status_of_study, entry_level, email, pathway_code)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [studentNumber, userId, advisorId, firstName, lastName, statusStudy, entryLevel, email, pathwayCode]);
          
        }

        //insert pathways and modules
        if (pathwayCode) {
          const pathwayNames = {
            'IFSY': 'Information Systems', 'BSAS': 'Business Data Analytics', 'FINA': 'Financial Mathematics',
            'MECH': 'Mechanical Engineering', 'MATA': 'Mathematical Sciences', 'PMEC': 'Mathematics with Education and Computation',
            'NUMS': 'Numerical and Statistical Sciences', 'SOUN': 'Sound Engineering and Audio Technology',
            'MIND': 'Psychology, Language, and Cognitive Science', 'ECIV': 'Civil and Environmental Engineering',
            'LEGA': 'Law and Legal Analytics', 'SCIE': 'Physics and Computational Science',
            'SMAT': 'Smart Mathematics and Computational Modelling', 'STAT': 'Statistical Science and Data Analytics'
          };
          const degreeTypes = {
            'IFSY': 'BSc', 'BSAS': 'BSc', 'FINA': 'BSc', 'MECH': 'BSc', 'MATA': 'BSc', 'PMEC': 'BSc',
            'NUMS': 'BSc', 'SOUN': 'BA', 'MIND': 'BA', 'ECIV': 'BSc', 'LEGA': 'BSc',
            'SCIE': 'BSc', 'SMAT': 'BSc', 'STAT': 'BSc'
          };

          const pathwayName = pathwayNames[pathwayCode] || 'Unknown Pathway';
          const degreeType = degreeTypes[pathwayCode] || 'Unknown Degree';

          await db.query(`INSERT INTO pathways (pathway_code, pathway_name, degree_type) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE pathway_name = VALUES(pathway_name), degree_type = VALUES(degree_type)`, [pathwayCode, pathwayName, degreeType]);
        }

        const subjCode = (row.subjCode || '').trim();
        const subjCatalog = (row.subjCatalog || '').trim();
        const moduleCode = `${subjCode}${subjCatalog}`;

        //insert module only once
        if (!modules.has(moduleCode)) {
            modules.add(moduleCode);

        //get admin for module 
        const moduleAdminEmail = `admin_${moduleCode}@qub.ac.uk`;
        const [adminUser] = await db.query(`SELECT user_id FROM users WHERE email = ?`, [moduleAdminEmail]);

        let uploadedBy = null; 

        if (adminUser.length) {
            const adminUserId = adminUser[0].user_id;
            uploadedBy = adminUserId;

        //check if module is already assigned an admin
        const [existingAdmin] = await db.query('SELECT 1 FROM module_admins WHERE module_code = ?', [moduleCode]);

        if (existingAdmin.length === 0) {
            console.log('Inserting into module_admins:', moduleCode, adminUserId);
            await db.query(`INSERT INTO module_admins (module_code, admin_user_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE admin_user_id = VALUES(admin_user_id)`,
            [moduleCode, adminUserId]
          ); 

            console.log(`Admin assigned to module: ${moduleCode}`);
          }
            moduleAdminMap.set(moduleCode, adminUserId);
        } else { 
            console.log(`No admin found for module: ${moduleCode}`);
        }
            const moduleTitle = row.moduleTitle?.trim() || 'Unknown';
            const creditCount = parseInt(row.creditCount?.trim(), 10) || 0;
            const isCore = ['IFSY259', 'IFSY240', 'IFSY257'].includes(moduleCode) ? 1 : 0;
            const semester = row.semModule?.trim() || 'Unknown';
          
            await db.query(`INSERT INTO modules (module_code, module_title, credit_count, pathway_code, is_core, semester) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE module_title = VALUES(module_title), credit_count = VALUES(credit_count), pathway_code = VALUES(pathway_code), is_core = VALUES(is_core), semester = VALUES(semester)`, [moduleCode, moduleTitle, creditCount, pathwayCode, isCore, semester]);
          }
          
        //insert enrollments and grades
        const academicYear = row.acad_Yr?.trim() || 'Unknown';
        const enrollmentStatus = (academicYear === 'AY2023_24' || academicYear === 'AY2024_25' || academicYear === 'AY23_24') ? 'active' : 'completed';

        const [enrollmentRows] = await db.query(`
          SELECT enrollment_id FROM enrollments WHERE student_number = ? AND module_code = ? AND academic_year = ?`,
          [studentNumber, moduleCode, academicYear]);

        let enrollmentId;
        if (enrollmentRows.length === 0) {
          const [result] = await db.query(`
            INSERT INTO enrollments (student_number, module_code, academic_year, enrollment_status)
            VALUES (?, ?, ?, ?)`,
            [studentNumber, moduleCode, academicYear, enrollmentStatus]);

          enrollmentId = result.insertId;
        } else {
          enrollmentId = enrollmentRows[0].enrollment_id;
        }

        const firstGrade = row.firstGrade ? parseFloat(row.firstGrade) : null;
        const gradeResult = row.gradeResult || null;
        const resitGrade = row.resitGrade ? parseFloat(row.resitGrade) : null;
        const resitResult = row.resitResult || null;
        const isResit = row.assessAttempt === '2' ? 1 : 0;
        const resitRequired = firstGrade === null || firstGrade < 40 ? 1 : 0;
        const uploadedBy = moduleAdminMap.get(moduleCode) || null;

        await db.query(`
          INSERT IGNORE INTO grades (enrollment_id, student_number, module_code, academic_year, first_grade, grade_result, resit_grade, resit_result, is_resit, resit_required, uploaded_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            first_grade = VALUES(first_grade),
            grade_result = VALUES(grade_result),
            resit_grade = VALUES(resit_grade),
            resit_result = VALUES(resit_result),
            is_resit = VALUES(is_resit),
            resit_required = VALUES(resit_required),
            uploaded_by = VALUES(uploaded_by)
        `, [enrollmentId, studentNumber, moduleCode, academicYear, firstGrade, gradeResult, resitGrade, resitResult, isResit, resitRequired, uploadedBy]);

      } catch (err) {
        console.error(`Error inserting data for student ${row.sId}:`, err);
      }
     }

     console.log('Data import complete.');
    });
}

importCSVData();