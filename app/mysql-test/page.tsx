'use client';

import { useState } from 'react';

export default function MysqlTestPage() {
  const [result, setResult] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  async function runTest() {
    setLoading(true);
    setResult(null);
    try {
      const response = await fetch('/api/test/student', { method: 'POST' });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({ ok: false, message: String(error) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: '60px auto', padding: 24, fontFamily: 'Arial, sans-serif' }}>
      <h1>MySQL Database Test</h1>
      <p>
        This isolated test writes a fake student record using the restricted
        <code> school_app </code> database account and immediately reads it back.
      </p>
      <button
        onClick={runTest}
        disabled={loading}
        style={{ padding: '12px 18px', borderRadius: 8, border: 0, cursor: 'pointer' }}
      >
        {loading ? 'Testing…' : 'Run Write + Read Test'}
      </button>
      {result !== null && (
        <pre style={{ marginTop: 24, padding: 20, background: '#f4f4f4', borderRadius: 10, overflowX: 'auto' }}>
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
      <p style={{ marginTop: 24, fontSize: 14, opacity: 0.75 }}>
        Demo data only: admission number TEST-001.
      </p>
    </main>
  );
}
