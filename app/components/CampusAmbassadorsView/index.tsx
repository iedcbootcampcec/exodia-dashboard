"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Search, Users } from "lucide-react";
import { api } from "@/app/lib/client";
import { useDashboard } from "@/app/components/DashboardProvider";
import { ui } from "@/app/components/DashboardUi";
import styles from "./CampusAmbassadorsView.module.css";

type Application = {
  id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  year: string;
  motivation: string;
  createdAt: number;
};
type Page = { applications: Application[]; nextCursor: string | null };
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

  return (
    <section
      className={ui.panel}
      aria-label="Campus ambassador applications"
      aria-busy={loading}
    >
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
            placeholder="Name, email, phone or college…"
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
              ? "Try another name, email, phone number or college."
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
                  <th scope="col">Application</th>
                </tr>
              </thead>
              <tbody>
                {page.applications.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <small>
                        {new Intl.DateTimeFormat("en-IN", {
                          dateStyle: "medium",
                          timeZone: "Asia/Kolkata",
                        }).format(new Date(row.createdAt * 1000))}
                      </small>
                    </td>
                    <td>
                      {row.college}
                      <small>
                        {row.year === "pg"
                          ? "Postgraduate"
                          : `Year ${row.year}`}
                      </small>
                    </td>
                    <td>
                      <a href={`mailto:${row.email}`}>{row.email}</a>
                      <a href={`tel:${row.phone}`}>{row.phone}</a>
                    </td>
                    <td>
                      <details>
                        <summary>Read response</summary>
                        <p>{row.motivation}</p>
                      </details>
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
    </section>
  );
}
