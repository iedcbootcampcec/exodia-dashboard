"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ui } from "@/app/components/DashboardUi";
import { api } from "@/app/lib/client";
import styles from "./ApprovedUsers.module.css";

type User = { email: string; role: "admin" | "staff"; approved: number };

export default function ApprovedUsers({
  initialUsers,
}: {
  initialUsers: User[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  return (
    <section
      className={`${ui.panel} ${styles.panel}`}
      aria-label="Approved dashboard users"
    >
      <form
        className={styles.form}
        onSubmit={async (event) => {
          event.preventDefault();
          if (
            busy ||
            (role === "admin" &&
              !window.confirm(
                `Allow ${email.trim()} to manage users and refunds as an admin?`,
              ))
          )
            return;
          setBusy(true);
          setError("");
          setMessage("");
          try {
            const approved = await api<User>("/api/dashboard-users", {
              method: "POST",
              body: JSON.stringify({ email, role }),
            });
            setMessage(
              `${approved.email} can now sign in as ${approved.role}.`,
            );
            setEmail("");
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message
                : "The user could not be approved.",
            );
          } finally {
            setBusy(false);
            router.refresh();
          }
        }}
      >
        <label>
          Email address
          <input
            type="email"
            value={email}
            required
            maxLength={254}
            autoComplete="off"
            disabled={busy}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Role
          <select
            value={role}
            disabled={busy}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button
          type="submit"
          className={`${ui.button} ${ui.primary}`}
          disabled={busy}
        >
          {busy ? "Approving…" : "Approve email"}
        </button>
      </form>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <ul className={styles.users}>
        {initialUsers.map((user) => (
          <li key={user.email}>
            <span>{user.email}</span>
            <span>{user.role === "admin" ? "Admin" : "Staff"}</span>
            <span>{user.approved ? "Approved" : "Approval pending"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
