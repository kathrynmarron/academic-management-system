const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const { connectDB } = require('../utils/db');
const Grade = require('../models/grade-model');
const Student = require('../models/student-model');
const Module = require('../models/module-model');

const CSV_FILE_PATH = process.argv[2] || path.join(__dirname, '..', 'data', 'student_module_grade_data.csv');
const BATCH_SIZE = 100; 

async function importCSV() {
    try {
        console.log('Starting CSV import process...');
        
    
        await connectDB();
        console.log('Connected to database');


        let records = [];
        let batchCount = 0;
        let totalCount = 0;

        
        fs.createReadStream(CSV_FILE_PATH)
            .pipe(csv())
            .on('data', async (row) => {
                
                const processedRecord = processRecord(row);
                records.push(processedRecord);

                
                if (records.length >= BATCH_SIZE) {
                    await processBatch(records);
                    batchCount++;
                    totalCount += records.length;
                    records = [];
                    console.log(`Processed batch ${batchCount} (${totalCount} total records)`);
                }
            })
            .on('end', async () => {
                
                if (records.length > 0) {
                    await processBatch(records);
                    totalCount += records.length;
                    console.log(`Processed final batch (${totalCount} total records)`);
                }

                console.log('CSV import completed successfully');
                process.exit(0);
            })
            .on('error', (error) => {
                console.error('Error reading CSV file:', error);
                process.exit(1);
            });

    } catch (error) {
        console.error('Error during import:', error);
        process.exit(1);
    }
}

function processRecord(row) {
    
    return {
        lastName: row.lastName?.trim() || '',
        firstName: row.firstName?.trim() || '',
        studentId: row.sId?.trim() || '',
        academicYear: row.acad_Yr?.trim() || '',
        subjectCode: row.subjCode?.trim() || '',
        subjectCatalog: row.subjCatalog?.trim() || '',
        moduleTitle: row.moduleTitle?.trim() || '',
        firstGrade: parseFloat(row.firstGrade) || null,
        gradeResult: row.gradeResult?.trim() || '',
        resitGrade: parseFloat(row.resitGrade) || null,
        resitResult: row.resitResult?.trim() || '',
        creditCount: parseInt(row.creditCount) || 0,
        semester: row.semModule?.trim() || '',
        status: row.statusStudy?.trim() || 'F',
        entryLevel: row.entryLevel?.trim() || 'L1' 
    };
}

async function processBatch(records) {
    try {
        // Process students
        const studentUpdates = records.map(record => ({
            updateOne: {
                filter: { studentId: record.studentId },
                update: { 
                    $set: { 
                        firstName: record.firstName,
                        lastName: record.lastName,
                        entryLevel: record.entryLevel,
                        status: record.status
                    } 
                },
                upsert: true
            }
        }));

        await Student.bulkWrite(studentUpdates);

        const moduleUpdates = records.map(record => ({
            updateOne: {
                filter: { 
                    subjectCode: record.subjectCode,
                    subjectCatalog: record.subjectCatalog
                },
                update: { 
                    $set: { 
                        moduleTitle: record.moduleTitle,
                        creditCount: record.creditCount
                    } 
                },
                upsert: true
            }
        }));

        await Module.bulkWrite(moduleUpdates);

        const gradeInserts = records.map(record => ({
            studentId: record.studentId,
            academicYear: record.academicYear,
            subjectCode: record.subjectCode,
            subjectCatalog: record.subjectCatalog,
            firstGrade: record.firstGrade,
            gradeResult: record.gradeResult,
            resitGrade: record.resitGrade,
            resitResult: record.resitResult,
            semester: record.semester,
            status: record.status,
            entryLevel: record.entryLevel,
            createdAt: new Date(),
            updatedAt: new Date()
        }));

        await Grade.insertMany(gradeInserts);

    } catch (error) {
        console.error('Error processing batch:', error);
        throw error;
    }
}

importCSV();