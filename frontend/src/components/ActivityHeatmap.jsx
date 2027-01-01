import React, { useMemo, useState } from 'react';
import { Flame, Info } from 'lucide-react';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toDateKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function computeLevel(count) {
  if (!count || count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

function buildMonthBlocks(days = []) {
  const byDate = new Map();
  days.forEach((d) => {
    if (d?.date) byDate.set(d.date, d);
  });

  // Determine the latest date in data (fallback to today UTC)
  let endDate = new Date();
  if (days.length > 0) {
    const sortedDates = days
      .map((d) => d.date)
      .filter(Boolean)
      .sort();
    const last = sortedDates[sortedDates.length - 1];
    if (last) {
      const [y, m, d] = last.split('-').map(Number);
      endDate = new Date(Date.UTC(y, m - 1, d));
    }
  }

  const endYear = endDate.getUTCFullYear();
  const endMonth = endDate.getUTCMonth();

  // Build 12 month blocks ending on endMonth/endYear
  const months = [];
  for (let offset = 11; offset >= 0; offset -= 1) {
    const firstOfMonth = new Date(Date.UTC(endYear, endMonth - offset, 1));
    const year = firstOfMonth.getUTCFullYear();
    const month = firstOfMonth.getUTCMonth();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const startWeekday = firstOfMonth.getUTCDay(); // 0=Sun..6=Sat

    // Build week columns for this month
    const weeks = [];
    let currentWeek = new Array(startWeekday).fill(null);

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
      const dateObj = new Date(Date.UTC(year, month, dayNum));
      const key = toDateKey(dateObj);
      const isFuture = dateObj.getTime() > endDate.getTime();
      const entry = byDate.get(key);
      const count = entry?.count || 0;
      const level = entry?.level !== undefined ? entry.level : computeLevel(count);

      currentWeek.push(
        isFuture
          ? null
          : {
              date: key,
              count,
              level,
              easy: entry?.easy,
              medium: entry?.medium,
              hard: entry?.hard,
            }
      );

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }

    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weeks.push(currentWeek);
    }

    months.push({
      key: `${year}-${month}`,
      label: MONTH_SHORT[month],
      weeks,
    });
  }

  return months;
}

function computeStats(days = []) {
  let totalSubmissions = 0;
  let totalActiveDays = 0;
  let maxStreak = 0;
  let running = 0;

  const sorted = [...days]
    .filter((d) => d?.date)
    .sort((a, b) => a.date.localeCompare(b.date));

  let prevTime = null;
  for (const d of sorted) {
    const count = Number(d.count) || 0;
    totalSubmissions += count;
    if (count > 0) {
      totalActiveDays += 1;
      const [y, m, day] = d.date.split('-').map(Number);
      const curTime = Date.UTC(y, m - 1, day);
      if (prevTime !== null && Math.round((curTime - prevTime) / 86400000) === 1) {
        running += 1;
      } else {
        running = 1;
      }
      prevTime = curTime;
      if (running > maxStreak) maxStreak = running;
    } else {
      running = 0;
      prevTime = null;
    }
  }

  return { totalSubmissions, totalActiveDays, maxStreak };
}

export const ActivityHeatmap = ({ days, streakDays, isLive = false }) => {
  const [hovered, setHovered] = useState(null);
  const scrollRef = React.useRef(null);

  const months = useMemo(() => buildMonthBlocks(days), [days]);

  // Auto-scroll horizontally to the most recent month on mobile/narrow containers (F16)
  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [months.length]);
  const stats = useMemo(() => computeStats(days), [days]);
  const flatDates = useMemo(() => {
    const list = [];
    months.forEach((m) =>
      m.weeks.forEach((w) =>
        w.forEach((d) => {
          if (d?.date) list.push(d.date);
        })
      )
    );
    return list;
  }, [months]);
  const [focusedDate, setFocusedDate] = useState(null);
  const activeTabDate = focusedDate && flatDates.includes(focusedDate)
    ? focusedDate
    : flatDates[flatDates.length - 1] || null;

  const moveHeatFocus = (currentDate, delta) => {
    const idx = flatDates.indexOf(currentDate);
    if (idx === -1) return;
    const nextDate = flatDates[Math.max(0, Math.min(flatDates.length - 1, idx + delta))];
    if (!nextDate) return;
    setFocusedDate(nextDate);
    window.requestAnimationFrame(() => {
      document.querySelector(`.lc-heatmap-cell[data-date="${nextDate}"]`)?.focus();
    });
  };

  return (
    <div className="analytics-panel lc-heatmap-panel">
      <div className="lc-heatmap-header">
        <div className="lc-heatmap-summary">
          <div className="lc-heatmap-headline">
            <span className="lc-heatmap-total">{stats.totalSubmissions}</span>
            <span className="lc-heatmap-title">problems solved in the past year</span>
            <span
              className="lc-heatmap-info"
              title={`Counted from your ${isLive ? 'synced' : 'preview'} daily solves across the last 12 months.`}
              aria-label="Heatmap info"
            >
              <Info size={14} />
            </span>
          </div>
          <div className="lc-heatmap-meta">
            <span>
              Total active days: <strong>{stats.totalActiveDays}</strong>
            </span>
            <span>
              Max streak: <strong>{Math.max(stats.maxStreak, streakDays || 0)}</strong>
            </span>
          </div>
        </div>

        <span className="streak-chip">
          <Flame size={14} strokeWidth={2} />
          {streakDays}-Day {isLive ? 'Streak' : 'Sample Streak'}
        </span>
      </div>

      <div className="lc-heatmap-scroll" ref={scrollRef}>
        <div
          className="lc-heatmap-months"
          role="region"
          aria-label="Monthly submission activity heatmap for the past year"
        >
          {months.map((month) => (
            <div className="lc-heatmap-month" key={month.key}>
              <div className="lc-heatmap-weeks">
                {month.weeks.map((week, wIdx) => (
                  <div className="lc-heatmap-week" key={wIdx}>
                    {week.map((day, dIdx) =>
                      day ? (
                        <button
                          key={day.date}
                          type="button"
                          className="lc-heatmap-cell"
                          data-level={day.level}
                          data-date={day.date}
                          tabIndex={day.date === activeTabDate ? 0 : -1}
                          aria-label={`${formatReadableDate(day.date)}: ${day.count} problem${day.count === 1 ? '' : 's'} solved`}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowRight') { e.preventDefault(); moveHeatFocus(day.date, 7); }
                            else if (e.key === 'ArrowLeft') { e.preventDefault(); moveHeatFocus(day.date, -7); }
                            else if (e.key === 'ArrowDown') { e.preventDefault(); moveHeatFocus(day.date, 1); }
                            else if (e.key === 'ArrowUp') { e.preventDefault(); moveHeatFocus(day.date, -1); }
                          }}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHovered({ day, x: rect.left + rect.width / 2, y: rect.top - 8 });
                          }}
                          onMouseMove={(e) => {
                            setHovered((prev) =>
                              prev ? { ...prev, x: e.clientX + 14, y: e.clientY - 12 } : null
                            );
                          }}
                          onMouseLeave={() => setHovered(null)}
                          onFocus={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHovered({ day, x: rect.left + 12, y: rect.top - 10 });
                          }}
                          onBlur={() => setHovered(null)}
                        />
                      ) : (
                        <span key={`empty-${wIdx}-${dIdx}`} className="lc-heatmap-empty" aria-hidden="true" />
                      )
                    )}
                  </div>
                ))}
              </div>
              <span className="lc-heatmap-month-label">{month.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="heatmap-legend">
        <span>Select any square for daily breakdown</span>
        <div className="heatmap-legend-scale">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className="lc-heatmap-legend-box" data-level={lvl} />
          ))}
          <span>More</span>
        </div>
      </div>

      {hovered && (
        <div
          className="heatmap-tooltip"
          style={{
            left: Math.min(window.innerWidth - 196, Math.max(12, hovered.x)),
            top: hovered.y < 90 ? hovered.y + 24 : Math.max(12, hovered.y - 74),
          }}
        >
          <div style={{ color: 'var(--text-secondary)', marginBottom: 3 }}>
            <strong style={{ color: 'var(--text-primary)' }}>
              {hovered.day.count} {hovered.day.count === 1 ? 'problem' : 'problems'} solved
            </strong>{' '}
            on {formatReadableDate(hovered.day.date)}
          </div>
          {hovered.day.easy !== undefined && (
            <div className="mono" style={{ display: 'flex', gap: 8, fontSize: 'var(--text-xs)', marginTop: 4 }}>
              <span style={{ color: 'var(--diff-easy)' }}>E:{hovered.day.easy}</span>
              <span style={{ color: 'var(--diff-medium)' }}>M:{hovered.day.medium}</span>
              <span style={{ color: 'var(--diff-hard)' }}>H:{hovered.day.hard}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
