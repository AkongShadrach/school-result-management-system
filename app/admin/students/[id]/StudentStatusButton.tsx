"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StudentStatusButton({
  studentId,
  status,
}: {
  studentId: number;
  status: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const isActive = status === "active";
  const nextStatus = isActive ? "inactive" : "active";

  async function handleStatusChange() {
    const action = isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this student?`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await fetch(
        `/api/admin/students/${studentId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Unable to update student status.");
        setSaving(false);
        return;
      }

      setSaving(false);
router.refresh();
    } catch (error) {
      console.error(error);
      alert("Unable to update student status.");
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleStatusChange}
      disabled={saving}
      style={{
        padding: "9px 14px",
        borderRadius: "8px",
        border: isActive
          ? "1px solid #fecaca"
          : "1px solid #bbf7d0",
        background: isActive ? "#fff1f2" : "#f0fdf4",
        color: isActive ? "#b91c1c" : "#15803d",
        fontSize: "13px",
        fontWeight: 700,
        cursor: saving ? "not-allowed" : "pointer",
      }}
    >
      {saving
        ? "Updating..."
        : isActive
          ? "Deactivate Student"
          : "Activate Student"}
    </button>
  );
}