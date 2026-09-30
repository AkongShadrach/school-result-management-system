"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type ClassItem = {
  id: number;
  name: string;
  arm: string | null;
};

type AcademicSession = {
  id: number;
  name: string;
};

type Term = {
  id: number;
  name: string;
};

type StudentFormProps = {
  classes: ClassItem[];
  academicSessions: AcademicSession[];
  terms: Term[];
};

export default function StudentForm({
  classes,
  academicSessions,
  terms,
}: StudentFormProps) {
  const router = useRouter();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");

    const formData = new FormData(event.currentTarget);

    const payload = {
      admissionNo: String(formData.get("admissionNo") || ""),
      firstName: String(formData.get("firstName") || ""),
      middleName: String(formData.get("middleName") || ""),
      lastName: String(formData.get("lastName") || ""),
      gender: String(formData.get("gender") || ""),
      dateOfBirth: String(formData.get("dateOfBirth") || ""),
      classId: Number(formData.get("classId")),
      sessionId: Number(formData.get("sessionId")),
      termId: Number(formData.get("termId")),
    };

    try {
      const response = await fetch("/api/admin/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to create student.");
        setSaving(false);
        return;
      }

      router.push("/admin/students");
      router.refresh();
    } catch (error) {
      console.error(error);
      setError("Something went wrong while saving the student.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 16,
        }}
      >
        <div>
          <label>Admission Number</label>
          <input
            name="admissionNo"
            placeholder="e.g. DLCF/2026/001"
            required
          />
        </div>

        <div>
          <label>Gender</label>
          <select name="gender" defaultValue="" required>
            <option value="" disabled>
              Select gender
            </option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label>First Name</label>
          <input
            name="firstName"
            placeholder="First name"
            required
          />
        </div>

        <div>
          <label>Middle Name</label>
          <input
            name="middleName"
            placeholder="Middle name (optional)"
          />
        </div>

        <div>
          <label>Last Name</label>
          <input
            name="lastName"
            placeholder="Last name"
            required
          />
        </div>

        <div>
          <label>Date of Birth</label>
          <input
            type="date"
            name="dateOfBirth"
          />
        </div>

        <div>
          <label>Class</label>
          <select name="classId" defaultValue="" required>
            <option value="" disabled>
              Select class
            </option>

            {classes.map((classItem) => (
              <option
                key={classItem.id}
                value={classItem.id}
              >
                {classItem.name}
                {classItem.arm ? ` ${classItem.arm}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Academic Session</label>
          <select
            name="sessionId"
            defaultValue={
              academicSessions[0]?.id?.toString() || ""
            }
            required
          >
            {academicSessions.map((academicSession) => (
              <option
                key={academicSession.id}
                value={academicSession.id}
              >
                {academicSession.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Term</label>
          <select
            name="termId"
            defaultValue=""
            required
          >
            <option value="" disabled>
              Select term
            </option>

            {terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          className="card"
          style={{
            marginTop: 16,
            padding: 12,
            border: "1px solid #f0b4b4",
          }}
        >
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: 12,
          marginTop: 24,
        }}
      >
        <button
          type="button"
          className="button secondary"
          onClick={() => router.push("/admin/students")}
          disabled={saving}
        >
          Cancel
        </button>

        <button
          className="button"
          type="submit"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Student"}
        </button>
      </div>
    </form>
  );
}