"use client";

import { useState } from "react";

type Props = {
  studentId: number;
  classId: number;
  sessionId: number;
  termId: number;
};

export default function PublishResultButton({
  studentId,
  classId,
  sessionId,
  termId,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handlePublish() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/principal/results/publish", {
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
        throw new Error(data.message || "Unable to publish result.");
      }

      setMessage(data.message);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to publish result."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        className="button"
        onClick={handlePublish}
        disabled={loading}
      >
        {loading ? "Publishing..." : "Publish Result"}
      </button>

      {message && (
        <div className="success" style={{ marginTop: "1rem" }}>
          {message}
        </div>
      )}
    </div>
  );
}