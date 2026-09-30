"use client";

import { useState } from "react";

type Props = {
  studentId: number;
  classId: number;
  sessionId: number;
  termId: number;
};

export default function LockResultButton({
  studentId,
  classId,
  sessionId,
  termId,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLock() {
    const confirmed = window.confirm(
      "Are you sure you want to lock this result? A locked result should no longer be editable."
    );

    if (!confirmed) {
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/principal/results/lock", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentId,
          classId,
          sessionId,
          termId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Unable to lock result.");
      }

      setMessage(data.message);

      window.location.reload();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to lock result."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        className="button secondary"
        onClick={handleLock}
        disabled={loading}
      >
        {loading ? "Locking..." : "Lock Result"}
      </button>

      {message && (
        <div className="success" style={{ marginTop: "1rem" }}>
          {message}
        </div>
      )}
    </div>
  );
}