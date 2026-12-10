"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
} from "react";
import { api } from "@/app/lib/client";
import {
  forEventDay,
  isEventDay,
  type EventDay,
  type Snapshot,
} from "@/app/lib/domain";
import styles from "./DashboardProvider.module.css";
type State = {
  identity: { email: string; role: "admin" | "staff" };
  data: Snapshot | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  preview: boolean;
  mainSite: string;
  search: string;
  setSearch: (value: string) => void;
  eventDay: EventDay;
  setEventDay: (day: EventDay) => void;
  checkInPending: boolean;
  setCheckInPending: (pending: boolean) => void;
};
const Context = createContext<State | null>(null);
export function useDashboard() {
  const value = useContext(Context);
  if (!value) throw new Error("Dashboard provider missing.");
  return value;
}
export default function DashboardProvider({
  children,
  preview,
  mainSite,
  identity,
}: {
  children: React.ReactNode;
  preview: boolean;
  mainSite: string;
  identity: State["identity"];
}) {
  const [rawData, setData] = useState<Snapshot | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [eventDay, setDay] = useState<EventDay>(1);
  const [checkInPending, setCheckInPending] = useState(false);
  const data = useMemo(
    () =>
      rawData
        ? {
            ...rawData,
            eventDay,
            registrations: rawData.registrations.map((row) =>
              forEventDay(row, eventDay),
            ),
          }
        : null,
    [rawData, eventDay],
  );
  const controller = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setLoading(true);
    setError("");
    try {
      const next = await api<Snapshot>("/api/snapshot", {
        signal: ctrl.signal,
      });
      if (!ctrl.signal.aborted) setData(next);
    } catch (cause) {
      if (!ctrl.signal.aborted) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to load registrations.",
        );
      }
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const initial = setTimeout(() => {
      try {
        const saved = Number(sessionStorage.getItem("exodia-attendance-day"));
        if (isEventDay(saved)) setDay(saved);
      } catch {
        /* Gate selection works when browser storage is unavailable. */
      }
      void refresh();
    }, 0);
    return () => {
      clearTimeout(initial);
      controller.current?.abort();
    };
  }, [refresh]);
  return (
    <Context.Provider
      value={{
        identity,
        data,
        loading,
        error,
        refresh,
        preview,
        mainSite,
        search,
        setSearch,
        eventDay,
        setEventDay: (day) => {
          if (checkInPending) return;
          setDay(day);
          try {
            sessionStorage.setItem("exodia-attendance-day", String(day));
          } catch {
            /* Browser storage is optional. */
          }
        },
        checkInPending,
        setCheckInPending,
      }}
    >
      {error && (
        <div className={styles.error} role="alert">
          <span>
            {data ? "Refresh failed. Showing the last loaded data. " : ""}
            {error}
          </span>
          <button onClick={() => void refresh()}>Try again</button>
        </div>
      )}
      {children}
    </Context.Provider>
  );
}
