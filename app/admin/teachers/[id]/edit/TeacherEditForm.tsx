"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type TeacherEditFormProps = {
  teacher: {
    id: number;
    fullName: string;
    email: string;
    phone: string;
  };
};

export default function TeacherEditForm({
  teacher,
}: TeacherEditFormProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState(teacher.fullName);
  const [email, setEmail] = useState(teacher.email);
  const [phone, setPhone] = useState(teacher.phone);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSaving(true);

    try {
      const response = await fetch(
        `/api/admin/teachers/${teacher.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullName,
            email,
            phone,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to update teacher.");
        setSaving(false);
        return;
      }

      router.push(`/admin/teachers/${teacher.id}`);
      router.refresh();
    } catch (error) {
      console.error(error);
      setError("Unable to update teacher.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div
          style={{
            marginBottom: 20,
            padding: "12px 14px",
            borderRadius: 8,
            background: "#fff1f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            fontSize: 14,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 18,
        }}
      >
        <div style={{ gridColumn: "1 / -1" }}>
          <label
            style={{
              display: "block",
              marginBottom: 7,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Full Name
          </label>

          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            style={{
              width: "100%",
              padding: "11px 12px",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              fontSize: 14,
            }}
          />
        </div>

        <div>
          <label
            style={{
              display: "block",
              marginBottom: 7,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Email Address
          </label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              width: "100%",
              padding: "11px 12px",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              fontSize: 14,
            }}
          />
        </div>

        <div>
          <label
            style={{
              display: "block",
              marginBottom: 7,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Phone Number
          </label>

          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{
              width: "100%",
              padding: "11px 12px",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              fontSize: 14,
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 10,
          marginTop: 24,
        }}
      >
        <button
          type="button"
          onClick={() =>
            router.push(`/admin/teachers/${teacher.id}`)
          }
          disabled={saving}
          style={{
            padding: "10px 16px",
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            color: "#17324d",
            fontSize: 13,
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
            borderRadius: 8,
            border: "none",
            background: "#102a4c",
            color: "#ffffff",
            fontSize: 13,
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