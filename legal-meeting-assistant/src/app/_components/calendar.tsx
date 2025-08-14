"use client";

import Calendar from "react-calendar";
import 'react-calendar/dist/Calendar.css';
import styles from "./calendar.module.css";
import { useState } from "react";

export default function CalendarBox() {
  const [date, setDate] = useState<Date | [Date, Date]>(new Date());

  return (
    <div className="w-full max-w-md mt-4">
      <label className="block mb-2 text-white text-lg" htmlFor="meeting-date">
        Meeting Calendar
      </label>
      <Calendar
        locale="en-US"
        onChange={(value) => {
          if (value) setDate(value as Date | [Date, Date]);
        }}
        value={date}
        className={styles["react-calendar"]}
      />
      <p className="mt-2 text-white">
        Selected date: {Array.isArray(date) ? date[0].toDateString() : date.toDateString()}
      </p>
    </div>
  );
}