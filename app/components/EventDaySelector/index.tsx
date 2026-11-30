"use client";
import { useDashboard } from "@/app/components/DashboardProvider";
import { eventDays } from "@/app/lib/domain";
import styles from "./EventDaySelector.module.css";

export default function EventDaySelector() {
  const { eventDay, setEventDay, checkInPending } = useDashboard();
  return (
    <fieldset className={styles.selector} disabled={checkInPending}>
      <legend>Attendance day</legend>
      {eventDays.map((day) => (
        <label key={day}>
          <input
            type="radio"
            name="attendance-day"
            value={day}
            checked={eventDay === day}
            onChange={() => setEventDay(day)}
          />
          <span>Day {day}</span>
        </label>
      ))}
    </fieldset>
  );
}
