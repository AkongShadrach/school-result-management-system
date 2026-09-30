"use client";

import { useState } from "react";

type Props = {
  studentId: number;
  classId: number;
  sessionId: number;
  termId: number;
};

export default function ApproveResultButton({
  studentId,
  classId,
  sessionId,
  termId,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleApprove() {
    setLoading(true);
    setMessage("");

    const remarkElement = document.getElementById(
  "principal-remark"
) as HTMLTextAreaElement | null;

const principalRemark = remarkElement?.value.trim() ?? "";

    try {
      const response = await fetch("/api/principal/results/approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
  studentId,
  classId,
  sessionId,
  termId,
  principalRemark,
}),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Unable to approve result.");
      }

      setMessage(data.message);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to approve result."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        className="button"
        onClick={handleApprove}
        disabled={loading}
      >
        {loading ? "Approving..." : "Approve Result"}
      </button>

      {message && (
        <div className="success" style={{ marginTop: "1rem" }}>
          {message}
        </div>
      )}
    </>
  );
}