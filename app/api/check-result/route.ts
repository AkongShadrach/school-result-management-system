import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";

const db = getDb();
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const admissionNo = String(body.admissionNo || "").trim();
    const pin = String(body.pin || "").trim();

    if (!admissionNo || !/^\d{6}$/.test(pin)) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid admission number and 6-digit PIN.",
        },
        { status: 400 }
      );
    }

    // Find the student and their active result PIN.
    const [pinRows] = await db.execute(
      `
      SELECT
        rp.id,
        rp.student_id,
        rp.pin_hash,
        rp.active,
        rp.expires_at,
        s.admission_no,
        s.first_name,
        s.middle_name,
        s.last_name,
        s.gender
      FROM result_pins rp
      INNER JOIN students s
        ON s.id = rp.student_id
      WHERE s.admission_no = ?
        AND rp.active = 1
      LIMIT 1
      `,
      [admissionNo]
    );

    const pinRecords = pinRows as any[];

    if (pinRecords.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid admission number or PIN.",
        },
        { status: 401 }
      );
    }

    const pinRecord = pinRecords[0];

    // Check PIN expiry.
    if (
      pinRecord.expires_at &&
      new Date(pinRecord.expires_at).getTime() < Date.now()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This result PIN has expired.",
        },
        { status: 401 }
      );
    }

    // Compare entered PIN with the stored bcrypt hash.
    const pinMatches = await bcrypt.compare(
      pin,
      pinRecord.pin_hash
    );

    if (!pinMatches) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid admission number or PIN.",
        },
        { status: 401 }
      );
    }

    // Get the student's published result.
    const [resultRows] = await db.execute(
      `
      SELECT
        r.id,
        r.student_id,
        r.class_id,
        r.session_id,
        r.term_id,
        r.total_score,
        r.average_score,
        r.position,
        r.status,
        r.class_teacher_remark,
        r.principal_remark,
        r.published_at,
        c.name AS class_name,
        c.arm AS class_arm,
        ses.name AS session_name,
        t.name AS term_name
      FROM results r
      INNER JOIN classes c
        ON c.id = r.class_id
      INNER JOIN academic_sessions ses
        ON ses.id = r.session_id
      INNER JOIN terms t
        ON t.id = r.term_id
      WHERE r.student_id = ?
        AND r.status = 'published'
      ORDER BY r.session_id DESC, r.term_id DESC
      LIMIT 1
      `,
      [pinRecord.student_id]
    );

    const results = resultRows as any[];

    if (results.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No published result is available for this student.",
        },
        { status: 404 }
      );
    }

    const result = results[0];

    // Get the subject scores belonging to this published result.
    const [scoreRows] = await db.execute(
      `
      SELECT
        sc.id,
        sc.subject_id,
        sub.name AS subject_name,
        sub.code AS subject_code,
        sc.ca1,
        sc.ca2,
        sc.misc,
        sc.exam,
        sc.total,
        sc.grade,
        sc.remark
      FROM scores sc
      INNER JOIN subjects sub
        ON sub.id = sc.subject_id
      WHERE sc.student_id = ?
        AND sc.class_id = ?
        AND sc.session_id = ?
        AND sc.term_id = ?
      ORDER BY sub.name ASC
      `,
      [
        pinRecord.student_id,
        result.class_id,
        result.session_id,
        result.term_id,
      ]
    );

    const scores = scoreRows as any[];

    return NextResponse.json({
      success: true,
      student: {
        id: pinRecord.student_id,
        admissionNo: pinRecord.admission_no,
        firstName: pinRecord.first_name,
        middleName: pinRecord.middle_name,
        lastName: pinRecord.last_name,
        gender: pinRecord.gender,
      },
      result: {
        id: result.id,
        className: result.class_name,
        classArm: result.class_arm,
        sessionName: result.session_name,
        termName: result.term_name,
        totalScore: result.total_score,
        averageScore: result.average_score,
        position: result.position,
        status: result.status,
        classTeacherRemark: result.class_teacher_remark,
        principalRemark: result.principal_remark,
        publishedAt: result.published_at,
      },
      scores,
    });
  } catch (error) {
    console.error("Check result error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to check result at this time.",
      },
      { status: 500 }
    );
  }
}