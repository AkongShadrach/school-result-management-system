"use client";

import { useState } from "react";

type Props = {
  studentId: number;
  classId: number;
  sessionId: number;
  termId: number;
};

export default function ReturnForCorrectionButton({
  studentId,
  classId,
  sessionId,
  termId,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleReturn() {
    const confirmed = window.confirm(
      "Return this result to the teacher for correction?"
    );

    if (!confirmed) {
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/principal/results/return", {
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
        throw new Error(
          data.message || "Unable to return the result for correction."
        );
      }

      setMessage(data.message);

      window.location.reload();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to return the result for correction."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="button secondary"
        onClick={handleReturn}
        disabled={loading}
      >
        {loading ? "Returning..." : "Return for Correction"}
      </button>

      {message && (
        <div className="success" style={{ marginTop: "1rem" }}>
          {message}
        </div>
      )}
    </>
  );
}