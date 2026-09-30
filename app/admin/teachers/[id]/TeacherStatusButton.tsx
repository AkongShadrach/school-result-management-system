"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  teacherId: number;
  status: string;
};

export default function TeacherStatusButton({
  teacherId,
  status,
}: Props) {
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const nextStatus = status === "active" ? "inactive" : "active";

  async function handleStatusChange() {
    setSaving(true);

    try {
      const response = await fetch(
        `/api/admin/teachers/${teacherId}/status`,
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
        alert(data.error || "Failed to update teacher status.");
        setSaving(false);
        return;
      }

      setSaving(false);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Something went wrong.");
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleStatusChange}
      disabled={saving}
      className="button secondary"
    >
      {saving
        ? "Updating..."
        : status === "active"
        ? "Deactivate Teacher"
        : "Activate Teacher"}
    </button>
  );
}