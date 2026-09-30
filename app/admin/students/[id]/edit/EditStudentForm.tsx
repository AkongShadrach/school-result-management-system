"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Student = {
  id: number;
  admission_no: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  gender: string;
  date_of_birth: string | Date | null;
  status: string;
};

export default function EditStudentForm({
  student,
}: {
  student: Student;
}) {
  const router = useRouter();

  const formatDate = (value: string | Date | null) => {
  if (!value) return "";

  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

  const [form, setForm] = useState({
    admissionNo: student.admission_no || "",
    firstName: student.first_name || "",
    middleName: student.middle_name || "",
    lastName: student.last_name || "",
    gender: student.gender || "",
    dateOfBirth: formatDate(student.date_of_birth),
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(field: string, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/students/${student.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong while updating the student.");
        setSaving(false);
        return;
      }

      router.push(`/admin/students/${student.id}`);
      router.refresh();
    } catch (error) {
      console.error(error);
      setError("Unable to update the student.");
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "14px",
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "20px",
        }}
      >
        <div>
          <label>Admission Number</label>
          <input
            value={form.admissionNo}
            onChange={(e) =>
              updateField("admissionNo", e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Gender</label>
          <select
            value={form.gender}
            onChange={(e) =>
              updateField("gender", e.target.value)
            }
            required
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>

        <div>
          <label>First Name</label>
          <input
            value={form.firstName}
            onChange={(e) =>
              updateField("firstName", e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Middle Name</label>
          <input
            value={form.middleName}
            onChange={(e) =>
              updateField("middleName", e.target.value)
            }
          />
        </div>

        <div>
          <label>Last Name</label>
          <input
            value={form.lastName}
            onChange={(e) =>
              updateField("lastName", e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Date of Birth</label>
          <input
            type="date"
            value={form.dateOfBirth}
            onChange={(e) =>
              updateField("dateOfBirth", e.target.value)
            }
          />
        </div>
      </div>

      {error && (
        <div
          style={{
            marginTop: "20px",
            padding: "12px 14px",
            borderRadius: "8px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
          }}
        >
          {error}
        </div>
      )}

      <div
  style={{
    display: "flex",
    gap: "12px",
    marginTop: "28px",
  }}
>
  <button
    type="button"
    onClick={() =>
      router.push(`/admin/students/${student.id}`)
    }
    disabled={saving}
    style={{
      padding: "10px 18px",
      borderRadius: "8px",
      border: "1px solid #cbd5e1",
      background: "#ffffff",
      color: "#334155",
      fontSize: "13px",
      fontWeight: 700,
      cursor: saving ? "not-allowed" : "pointer",
    }}
  >
    Cancel
  </button>

  <button
    type="submit"
    disabled={saving}
    style={{
      padding: "10px 18px",
      borderRadius: "8px",
      border: "1px solid #0f2747",
      background: "#0f2747",
      color: "#ffffff",
      fontSize: "13px",
      fontWeight: 700,
      cursor: saving ? "not-allowed" : "pointer",
    }}
  >
    {saving ? "Saving..." : "Save Changes"}
  </button>
</div>
    </form>
  );
}