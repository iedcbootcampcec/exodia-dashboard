"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, RefreshCw, Search, Users } from "lucide-react";
import { api } from "@/app/lib/client";
import { useDashboard } from "@/app/components/DashboardProvider";
import { ui } from "@/app/components/DashboardUi";
import styles from "./CampusAmbassadorsView.module.css";

type EmailDelivery = {
  emailStatus: "queued" | "sending" | "sent" | "expired" | "review" | null;
  emailDeliveryId: string | null;
  emailSentAt: number | null;
};
type Application = Partial<EmailDelivery> & {
  id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  year: string;
  motivation: string;
  createdAt: number;
  ambassadorCode?: string | null;
  paidReferrals?: number;
};
type Page = {
  applications: Application[];
  nextCursor: string | null;
  paymentMode?: "test" | "live";
};
type LaunchMode = { ambassadorOnly: boolean };
type LaunchModeStatus = LaunchMode & { managementEnabled: boolean };

const submissionDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});
const emailDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const emailLabels = {
  queued: "Queued",
  sending: "Sending",
  sent: "Sent",
  expired: "Send expired",
  review: "Needs review",
};

function studyYear(year: string) {
  if (year === "pg") return "Postgraduate";
  return /^\d+(st|nd|rd|th)$/.test(year) ? `${year} year` : `Year ${year}`;
}

export default function CampusAmbassadorsView() {
  const { preview, mainSite } = useDashboard();
  const [page, setPage] = useState<Page>({
    applications: [],
    nextCursor: null,
  });
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<boolean | null>(null);
  const [managementEnabled, setManagementEnabled] = useState(false);
  const [changing, setChanging] = useState(false);
  const [managementError, setManagementError] = useState("");
  const [managementMessage, setManagementMessage] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const responseDialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AbortController | null>(null);
  const load = useCallback(
    async (cursor?: string) => {
      controller.current?.abort();
      const ctrl = new AbortController();
      controller.current = ctrl;
      setLoading(true);
      setError("");
      if (!cursor) setPage({ applications: [], nextCursor: null });
      try {
        const params = new URLSearchParams({ limit: "50", search: query });
        if (cursor) params.set("cursor", cursor);
        const result = await api<Page>(`/api/campus-ambassadors?${params}`, {
          signal: ctrl.signal,
        });
        if (!ctrl.signal.aborted)
          setPage((current) => ({
            applications: cursor
              ? [
                  ...current.applications,
                  ...result.applications.filter(
                    (row) =>
                      !current.applications.some(
                        (existing) => existing.id === row.id,
                      ),
                  ),
                ]
              : result.applications,
            nextCursor: result.nextCursor,
            paymentMode: result.paymentMode,
          }));
      } catch (cause) {
        if (!ctrl.signal.aborted)
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load applications.",
          );
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    },
    [query],
  );
  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => {
      clearTimeout(timer);
      controller.current?.abort();
    };
  }, [load]);

  useEffect(() => {
    const signal = new AbortController();
    void api<LaunchModeStatus>("/api/launch-mode", { signal: signal.signal })
      .then(({ ambassadorOnly, managementEnabled }) => {
        setMode(ambassadorOnly);
        setManagementEnabled(managementEnabled === true);
      })
      .catch(() => {
        if (!signal.signal.aborted)
          setManagementError(
            "Could not load the website mode. Reload the page to try again.",
          );
      });
    return () => signal.abort();
  }, []);

  async function changeMode(nextMode: boolean) {
    const label = nextMode ? "Ambassador form only" : "Full website";
    if (!window.confirm(`Switch the public website to ${label}?`)) return;
    setChanging(true);
    setManagementError("");
    setManagementMessage("");
    try {
      const { ambassadorOnly } = await api<LaunchMode>("/api/launch-mode", {
        method: "PUT",
        body: JSON.stringify({ ambassadorOnly: nextMode }),
      });
      setMode(ambassadorOnly);
      setManagementMessage(`Website mode set to ${label}.`);
    } catch (cause) {
      setManagementError(
        cause instanceof Error
          ? cause.message
          : "Could not update the website mode.",
      );
    } finally {
      setChanging(false);
    }
  }

  async function deleteApplication(row: Application) {
    if (!window.confirm(`Permanently delete the application for ${row.email}?`))
      return;
    responseDialog.current?.close();
    setChanging(true);
    setManagementError("");
    setManagementMessage("");
    try {
      await api("/api/campus-ambassadors", {
        method: "DELETE",
        body: JSON.stringify({ id: row.id, email: row.email }),
      });
      setManagementMessage(`Deleted the application for ${row.email}.`);
      await load();
    } catch (cause) {
      setManagementError(
        cause instanceof Error
          ? cause.message
          : "Could not delete the application.",
      );
    } finally {
      setChanging(false);
    }
  }

  const canMakeChanges = managementEnabled && !changing;

  async function sendCodeEmail(row: Application) {
    if (resendingEmail || row.emailDeliveryId === undefined) return;
    setResendingEmail(row.id);
    setEmailError(null);
    try {
      const delivery = await api<EmailDelivery>("/api/campus-ambassadors", {
        method: "POST",
        body: JSON.stringify({
          id: row.id,
          emailDeliveryId: row.emailDeliveryId,
        }),
      });
      setPage((current) => ({
        ...current,
        applications: current.applications.map((item) =>
          item.id === row.id ? { ...item, ...delivery } : item,
        ),
      }));
    } catch (cause) {
      setEmailError({
        id: row.id,
        message:
          cause instanceof Error
            ? cause.message
            : "Could not send the code email.",
      });
    } finally {
      setResendingEmail(null);
    }
  }

  return (
    <section
      className={ui.panel}
      aria-label="Campus ambassador applications"
      aria-busy={loading}
    >
      <div
        className={styles.management}
        aria-label="Ambassador management"
        role="region"
      >
        <h2>Website mode</h2>
        <p>
          {mode === null
            ? "Current mode unavailable"
            : mode
              ? "Ambassador form only"
              : "Full website"}
        </p>
        {managementEnabled && (
          <>
            <div className={styles.modeActions}>
              <button
                className={ui.button}
                type="button"
                disabled={!canMakeChanges || mode === null || mode}
                onClick={() => void changeMode(true)}
              >
                Ambassador form only
              </button>
              <button
                className={ui.button}
                type="button"
                disabled={!canMakeChanges || mode === null || !mode}
                onClick={() => void changeMode(false)}
              >
                Full website
              </button>
            </div>
          </>
        )}
        {!preview && mode !== null && !managementEnabled && (
          <p>Website mode changes and application deletion are unavailable.</p>
        )}
        {managementError && (
          <p className={styles.managementError} role="alert">
            {managementError}
          </p>
        )}
        {managementMessage && <p role="status">{managementMessage}</p>}
      </div>
      <div className={styles.toolbar}>
        <form
          className={styles.search}
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (search.trim() === query) void load();
            else setQuery(search.trim());
          }}
        >
          <Search size={16} aria-hidden="true" />
          <input
            aria-label="Search campus ambassador applications"
            placeholder="Name, email, phone, college or code…"
            maxLength={120}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button className={ui.button} type="submit" disabled={loading}>
            Search
          </button>
        </form>
        <button
          className={ui.button}
          type="button"
          disabled={loading}
          onClick={() => void load()}
        >
          <RefreshCw size={14} aria-hidden="true" /> Refresh applications
        </button>
        {!preview && (
          <a
            className={ui.button}
            href={`/api/campus-ambassadors/export?${new URLSearchParams({ search: query })}`}
          >
            <Download size={14} aria-hidden="true" />{" "}
            {query ? "Export matching CSV" : "Export applications CSV"}
          </a>
        )}
        <a
          className={ui.textLink}
          href={`${mainSite.replace(/\/$/, "")}/campus-ambassadors`}
          target="_blank"
          rel="noreferrer"
        >
          Open application form ↗
        </a>
      </div>
      {preview && (
        <p className={styles.note}>
          Preview mode: live applications appear when the dashboard is connected
          to the Worker.
        </p>
      )}
      {error && (
        <div className={styles.error} role="alert">
          {error}{" "}
          <button className={ui.button} onClick={() => void load()}>
            Try again
          </button>
        </div>
      )}
      {!error && !loading && !page.applications.length && (
        <div className={ui.empty}>
          <span>
            <Users size={24} />
          </span>
          <h3>{query ? "No matching applications" : "No applications yet"}</h3>
          <p>
            {query
              ? "Try another name, email, phone number, college or code."
              : "Campus ambassador applications will appear here after students submit the form."}
          </p>
        </div>
      )}
      {!!page.applications.length && (
        <>
          <p className={styles.count} role="status">
            {page.applications.length} application
            {page.applications.length === 1 ? "" : "s"} loaded
            {query ? ` for “${query}”` : ""}
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.srOnly}>
                Campus ambassador application responses, newest first
              </caption>
              <thead>
                <tr>
                  <th scope="col">Applicant</th>
                  <th scope="col">College</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Ambassador code</th>
                  <th scope="col">Code email</th>
                  <th scope="col">Motivation</th>
                </tr>
              </thead>
              <tbody>
                {page.applications.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <button
                        className={styles.applicant}
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={`View application for ${row.name}`}
                        onClick={() => {
                          setSelected(row);
                          responseDialog.current?.showModal();
                        }}
                      >
                        {row.name}
                      </button>
                      <small>
                        {submissionDate.format(row.createdAt * 1000)}
                      </small>
                    </td>
                    <td>
                      {row.college}
                      <small>{studyYear(row.year)}</small>
                    </td>
                    <td>
                      <a href={`mailto:${row.email}`}>{row.email}</a>
                      <a href={`tel:${row.phone}`}>{row.phone}</a>
                    </td>
                    <td>
                      <strong>{row.ambassadorCode ?? "—"}</strong>
                      {row.paidReferrals !== undefined && (
                        <small>
                          {row.paidReferrals} paid
                          {page.paymentMode === "test" ? " test" : ""}{" "}
                          registration{row.paidReferrals === 1 ? "" : "s"}
                        </small>
                      )}
                    </td>
                    <td className={styles.emailDelivery}>
                      <span className={styles.emailStatus} role="status">
                        {resendingEmail === row.id
                          ? "Sending…"
                          : row.emailStatus
                            ? emailLabels[row.emailStatus]
                            : row.emailStatus === null
                              ? "Not sent"
                              : "Unavailable"}
                      </span>
                      {row.emailStatus === "sent" &&
                        row.emailSentAt != null && (
                          <small title="Accepted by the email provider">
                            {emailDate.format(row.emailSentAt * 1000)} IST
                          </small>
                        )}
                      {row.ambassadorCode &&
                        row.emailDeliveryId !== undefined && (
                          <button
                            className={`${ui.button} ${styles.emailButton}`}
                            type="button"
                            aria-label={`${row.emailDeliveryId === null ? "Send" : "Resend"} code email to ${row.name}`}
                            disabled={
                              resendingEmail !== null ||
                              row.emailStatus === "queued" ||
                              row.emailStatus === "sending"
                            }
                            onClick={() => void sendCodeEmail(row)}
                          >
                            {row.emailDeliveryId === null
                              ? "Send code email"
                              : "Resend code email"}
                          </button>
                        )}
                      {emailError?.id === row.id && (
                        <small className={styles.emailError} role="alert">
                          {emailError.message}
                        </small>
                      )}
                    </td>
                    <td>
                      <p className={styles.responsePreview}>{row.motivation}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {loading && (
        <p className={styles.note} role="status">
          Loading applications…
        </p>
      )}
      {page.nextCursor && (
        <div className={styles.pagination}>
          <button
            className={ui.button}
            disabled={loading}
            onClick={() => void load(page.nextCursor!)}
          >
            Load more applications
          </button>
        </div>
      )}
      <dialog
        className={styles.responseDialog}
        ref={responseDialog}
        aria-labelledby="ambassador-response-title"
        onClose={() => setSelected(null)}
      >
        <div className={styles.dialogHeader}>
          <h2 id="ambassador-response-title">
            {selected?.name ?? "Campus ambassador application"}
          </h2>
          <button
            className={ui.button}
            type="button"
            onClick={() => responseDialog.current?.close()}
          >
            Close
          </button>
        </div>
        {selected && (
          <>
            <dl className={styles.details}>
              <div>
                <dt>College</dt>
                <dd>
                  {selected.college} · {studyYear(selected.year)}
                </dd>
              </div>
              <div>
                <dt>Submitted</dt>
                <dd>{submissionDate.format(selected.createdAt * 1000)}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${selected.email}`}>{selected.email}</a>
                </dd>
              </div>
              <div>
                <dt>Mobile / WhatsApp</dt>
                <dd>
                  <a href={`tel:${selected.phone}`}>{selected.phone}</a>
                </dd>
              </div>
            </dl>
            <h3>Why would you like to be a campus ambassador?</h3>
            <p className={styles.fullResponse}>{selected.motivation}</p>
            {managementEnabled && (
              <div className={styles.dialogActions}>
                <button
                  className={`${ui.button} ${styles.deleteButton}`}
                  type="button"
                  disabled={!canMakeChanges}
                  onClick={() => void deleteApplication(selected)}
                >
                  Delete application
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
