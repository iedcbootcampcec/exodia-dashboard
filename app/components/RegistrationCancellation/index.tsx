"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ui } from "@/app/components/DashboardUi";
import { api } from "@/app/lib/client";
import { money, type Registration } from "@/app/lib/domain";
import { useDashboard } from "@/app/components/DashboardProvider";
import styles from "./RegistrationCancellation.module.css";

type Cancellation = {
  state: "requesting" | "pending" | "processed" | "failed" | "review";
  refundId: string | null;
  amount: number;
  reason: string;
};
type Result = { cancellation: Cancellation | null };
const stateLabels = {
  requesting: "Awaiting refund confirmation",
  pending: "Refund pending",
  processed: "Refund processed",
  failed: "Refund failed",
  review: "Needs review",
};

export default function RegistrationCancellation({
  row,
}: {
  row: Registration;
}) {
  const { preview, refresh } = useDashboard();
  const router = useRouter();
  const [result, setResult] = useState<Result | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endpoint = `/api/registrations/${row.id}/cancellation`;

  useEffect(() => {
    if (preview) return;
    const controller = new AbortController();
    void api<Result>(endpoint, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
    })
      .then(setResult)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load refund status.",
          );
      });
    return () => controller.abort();
  }, [endpoint, preview]);

  async function send(action: "cancel" | "refresh" | "retry") {
    if (busy) return;
    if (
      action !== "refresh" &&
      !window.confirm(
        `${action === "cancel" ? "Cancel this registration and request" : "Retry the request for"} a ${money(row.amount)} ${row.paymentMode === "test" ? "test " : ""}refund for ${row.reference}?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const next = await api<Result>(endpoint, {
        method: "POST",
        body: JSON.stringify({ action, reason }),
      });
      setResult(next);
      if (next.cancellation?.state === "processed") await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The refund request could not be confirmed.",
      );
      try {
        setResult(await api<Result>(endpoint));
      } catch {
        /* Keep the previous status visible. */
      }
    } finally {
      setBusy(false);
    }
  }

  async function removeUnpaid() {
    if (
      busy ||
      !window.confirm(
        `Remove unpaid registration ${row.reference} from the dashboard?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api(endpoint, { method: "DELETE" });
      router.replace("/registrations");
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not remove this registration.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (preview) return null;
  const cancellation = result?.cancellation;
  const eligible =
    (row.status === "confirmed" || row.status === "paid_exception") &&
    row.paymentId &&
    Object.values(row.checkIns).every((date) => date === null);
  const unpaid =
    (row.status === "pending_payment" || row.status === "expired") &&
    !row.paymentId;
  if (!eligible && !unpaid && !cancellation && result) return null;

  return (
    <section
      className={`${ui.panel} ${styles.panel}`}
      aria-label="Cancellation and refund"
      aria-busy={busy}
    >
      <h2>Cancellation and refund</h2>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {!result && !error && <p>Loading refund status…</p>}
      {unpaid && (
        <>
          <p>Remove this unpaid checkout and release any seat it is holding.</p>
          <button
            type="button"
            className={`${ui.button} ${styles.danger}`}
            disabled={busy}
            onClick={() => void removeUnpaid()}
          >
            Remove unpaid registration
          </button>
        </>
      )}
      {cancellation ? (
        <>
          <p role="status">
            {stateLabels[cancellation.state]} · {money(cancellation.amount)}
            {row.paymentMode === "test" ? " · Test payment" : ""}
          </p>
          <p>
            {cancellation.reason}
            {cancellation.refundId ? ` · ${cancellation.refundId}` : ""}
          </p>
          <div className={styles.actions}>
            {(cancellation.state === "pending" ||
              cancellation.state === "requesting") && (
              <button
                type="button"
                className={ui.button}
                disabled={busy}
                onClick={() => void send("refresh")}
              >
                Refresh refund status
              </button>
            )}
            {cancellation.state === "requesting" && (
              <button
                type="button"
                className={ui.button}
                disabled={busy}
                onClick={() => void send("retry")}
              >
                Retry existing request
              </button>
            )}
          </div>
        </>
      ) : (
        result &&
        eligible && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send("cancel");
            }}
          >
            <p>
              The ticket will be blocked at check-in while Razorpay processes
              the {money(row.amount)}{" "}
              {row.paymentMode === "test" ? "test " : ""}refund.
            </p>
            <label>
              Reason for cancellation
              <textarea
                required
                maxLength={300}
                value={reason}
                disabled={busy}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <button
              type="submit"
              className={`${ui.button} ${styles.danger}`}
              disabled={busy || !reason.trim()}
            >
              Cancel and refund
            </button>
          </form>
        )
      )}
    </section>
  );
}
