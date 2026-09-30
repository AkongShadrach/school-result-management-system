import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const required = ['DB_HOST', 'DB_USER', 'DB_NAME'];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length) {
    return NextResponse.json(
      { ok: false, configured: false, message: 'Database environment variables are not configured. DB_PASSWORD may be empty for local XAMPP/MariaDB if the root account has no password.', missing },
      { status: 503 }
    );
  }

  try {
    const [rows] = await getDb().query('SELECT 1 AS ok');
    return NextResponse.json({ ok: true, configured: true, database: 'mysql', result: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown database connection error';
    return NextResponse.json({ ok: false, configured: true, database: 'mysql', message }, { status: 500 });
  }
}
