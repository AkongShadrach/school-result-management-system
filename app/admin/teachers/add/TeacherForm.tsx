"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function TeacherForm() {
  const router = useRouter();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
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
      const response = await fetch("/api/admin/teachers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error || "Something went wrong while creating the teacher."
        );
        setSaving(false);
        return;
      }

      router.push("/admin/teachers");
      router.refresh();
    } catch (error) {
      console.error(error);
      setError("Unable to create the teacher.");
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        maxWidth: "760px",
        background: "#ffffff",
        border: "1px solid #dbe3ef",
        borderRadius: "14px",
        padding: "24px",
        boxShadow: "0 8px 24px rgba(15, 39, 71, 0.04)",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "20px",
        }}
      >
        <div style={{ gridColumn: "1 / -1" }}>
          <label
            style={{
              display: "block",
              marginBottom: "7px",
              fontSize: "13px",
              fontWeight: 700,
              color: "#334155",
            }}
          >
            Full Name
          </label>

          <input
            type="text"
            value={form.fullName}
            onChange={(e) =>
              updateField("fullName", e.target.value)
            }
            placeholder="e.g. John Doe"
            required
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "11px 13px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "13px",
              outline: "none",
            }}
          />
        </div>

        <div>
          <label
            style={{
              display: "block",
              marginBottom: "7px",
              fontSize: "13px",
              fontWeight: 700,
              color: "#334155",
            }}
          >
            Email Address
          </label>

          <input
            type="email"
            value={form.email}
            onChange={(e) =>
              updateField("email", e.target.value)
            }
            placeholder="teacher@example.com"
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "11px 13px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "13px",
              outline: "none",
            }}
          />
        </div>

        <div>
          <label
            style={{
              display: "block",
              marginBottom: "7px",
              fontSize: "13px",
              fontWeight: 700,
              color: "#334155",
            }}
          >
            Phone Number
          </label>

          <input
            type="tel"
            value={form.phone}
            onChange={(e) =>
              updateField("phone", e.target.value)
            }
            placeholder="08012345678"
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "11px 13px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "13px",
              outline: "none",
            }}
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
            fontSize: "13px",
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
          onClick={() => router.push("/admin/teachers")}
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
          {saving ? "Saving..." : "Save Teacher"}
        </button>
      </div>
    </form>
  );
}