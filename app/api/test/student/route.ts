import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

const TEST_ADMISSION_NO = 'TEST-001';

export async function POST() {
  try {
    const db = getDb();

    await db.execute(
      `INSERT INTO students (admission_no, first_name, last_name, status)
       VALUES (?, ?, ?, 'active')
       ON DUPLICATE KEY UPDATE
         first_name = VALUES(first_name),
         last_name = VALUES(last_name),
         status = 'active'`,
      [TEST_ADMISSION_NO, 'Test', 'Student']
    );

    const [rows] = await db.execute(
      `SELECT id, admission_no, first_name, last_name, status
       FROM students
       WHERE admission_no = ?`,
      [TEST_ADMISSION_NO]
    );

    return NextResponse.json({
      ok: true,
      operation: 'write-read',
      student: Array.isArray(rows) ? rows[0] : null,
      note: 'Demo record only. No real student data was used.'
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown database error';
    return NextResponse.json({ ok: false, operation: 'write-read', message }, { status: 500 });
  }
}
