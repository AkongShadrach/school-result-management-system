import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = await getDb();

    const [rows] = await db.query(`
      SELECT
        tsa.id AS assignment_id,
        t.full_name AS teacher,
        sub.name AS subject,
        c.name AS class_name,
        c.arm,
        a.name AS academic_session,
        tm.name AS term,
        st.admission_no,
        CONCAT(
          st.first_name,
          ' ',
          COALESCE(CONCAT(st.middle_name, ' '), ''),
          st.last_name
        ) AS student,
        st.status AS student_status
      FROM teacher_subject_assignments tsa

      JOIN teachers t
        ON t.id = tsa.teacher_id

      JOIN subjects sub
        ON sub.id = tsa.subject_id

      JOIN classes c
        ON c.id = tsa.class_id

      JOIN academic_sessions a
        ON a.id = tsa.session_id

      JOIN terms tm
        ON tm.id = tsa.term_id

      JOIN student_class_assignments sca
        ON sca.class_id = tsa.class_id
        AND sca.session_id = tsa.session_id
        AND sca.term_id = tsa.term_id
        AND sca.status = 'active'

      JOIN students st
        ON st.id = sca.student_id

      WHERE tsa.status = 'active'
        AND st.status = 'active'

      ORDER BY st.last_name, st.first_name
    `);

    return NextResponse.json({
      ok: true,
      count: Array.isArray(rows) ? rows.length : 0,
      assignments: rows,
    });
  } catch (error) {
    console.error('Teacher assignment test failed:', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Unable to retrieve teacher assignment data.',
      },
      { status: 500 }
    );
  }
}