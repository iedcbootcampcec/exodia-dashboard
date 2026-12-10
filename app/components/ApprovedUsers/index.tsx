"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useDashboard } from "@/app/components/DashboardProvider";
import { ui } from "@/app/components/DashboardUi";
import { api } from "@/app/lib/client";
import styles from "./ApprovedUsers.module.css";

type User = {
  email: string;
  role: "admin" | "staff";
  approved: number;
  bootstrap?: boolean;
  revocationPending?: number;
};

const roleNames = { admin: "Admin", staff: "Staff" };

export default function ApprovedUsers({
  initialUsers,
}: {
  initialUsers: User[];
}) {
  const router = useRouter();
  const { identity } = useDashboard();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [action, setAction] = useState<"POST" | "PATCH" | "DELETE" | null>(
    null,
  );
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const busy = action !== null || refreshing;

  async function update(
    method: NonNullable<typeof action>,
    target: string,
    nextRole?: string,
  ) {
    if (busy) return;
    setAction(method);
    setError("");
    setMessage("");
    try {
      const result = await api<User | { email: string; removed: true }>(
        "/api/dashboard-users",
        {
          method,
          body: JSON.stringify({ email: target, role: nextRole }),
        },
      );
      if ("removed" in result)
        setMessage(`Removed access for ${result.email}.`);
      else
        setMessage(`${result.email} can sign in as ${roleNames[result.role]}.`);
      if (method === "POST") setEmail("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The access change could not be saved.",
      );
    } finally {
      setAction(null);
      startTransition(() => router.refresh());
    }
  }

  return (
    <section
      className={`${ui.panel} ${styles.panel}`}
      aria-label="Approved dashboard users"
      aria-busy={busy}
    >
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (
            busy ||
            (role === "admin" &&
              !window.confirm(
                `Allow ${email.trim()} to manage users and refunds as an admin?`,
              ))
          )
            return;
          void update("POST", email, role);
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
          {action === "POST" ? "Approving…" : "Approve email"}
        </button>
      </form>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <ul className={styles.users}>
        {initialUsers.map((user) => {
          const canManage = !user.bootstrap && user.email !== identity.email;
          return (
            <li key={user.email}>
              <div className={styles.userInfo}>
                <span>{user.email}</span>
                <small>
                  {roleNames[user.role]} ·{" "}
                  {user.bootstrap
                    ? "Initial admin"
                    : user.revocationPending
                      ? "Blocked · Cloudflare removal pending"
                      : user.approved
                        ? "Approved"
                        : "Approval pending"}
                </small>
              </div>
              {canManage && (
                <div className={styles.actions}>
                  {!!user.approved && (
                    <form
                      className={styles.actions}
                      onSubmit={(event) => {
                        event.preventDefault();
                        const nextRole = new FormData(event.currentTarget).get(
                          "role",
                        );
                        if (
                          busy ||
                          typeof nextRole !== "string" ||
                          nextRole === user.role
                        )
                          return;
                        if (
                          nextRole === "admin" &&
                          !window.confirm(
                            `Allow ${user.email} to manage users and refunds as an admin?`,
                          )
                        )
                          return;
                        void update("PATCH", user.email, nextRole);
                      }}
                    >
                      <select
                        name="role"
                        key={user.role}
                        defaultValue={user.role}
                        aria-label={`Role for ${user.email}`}
                        disabled={busy}
                      >
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button
                        type="submit"
                        className={ui.button}
                        disabled={busy}
                      >
                        Save role
                      </button>
                    </form>
                  )}
                  <button
                    type="button"
                    className={`${ui.button} ${styles.error}`}
                    disabled={busy}
                    onClick={() => {
                      if (
                        user.revocationPending ||
                        window.confirm(
                          `Remove dashboard access for ${user.email}?`,
                        )
                      )
                        void update("DELETE", user.email);
                    }}
                  >
                    {user.revocationPending ? "Retry removal" : "Remove access"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
