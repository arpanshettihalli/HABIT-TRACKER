import dayjs from 'dayjs'

export default function HeatmapCalendar({ completedDates, color = '#185FA5' }) {
  const completedSet = new Set(completedDates)
  const today = dayjs()
  const startDay = today.subtract(364, 'day')

  // Build 52 weeks × 7 days grid
  const weeks = []
  let cursor = startDay.startOf('week')
  while (cursor.isBefore(today) || cursor.isSame(today, 'day')) {
    const week = []
    for (let d = 0; d < 7; d++) {
      const day = cursor.add(d, 'day')
      week.push({
        date: day.format('YYYY-MM-DD'),
        label: day.format('MMM D'),
        future: day.isAfter(today)
      })
    }
    weeks.push(week)
    cursor = cursor.add(7, 'day')
  }

  const cellSize = 11
  const gap = 3

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', gap: gap }}>
        {weeks.map((week, wi) => (
          <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap }}>
            {week.map((day) => (
              <div
                key={day.date}
                title={`${day.label}${completedSet.has(day.date) ? ' ✓' : ''}`}
                style={{
                  width: cellSize, height: cellSize, borderRadius: 2,
                  background: day.future
                    ? 'transparent'
                    : completedSet.has(day.date)
                      ? color
                      : '#eee',
                  opacity: day.future ? 0 : 1
                }}
              />
            ))}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 11, color: '#aaa' }}>
        <span>Less</span>
        {['#eee', color + '55', color + 'aa', color].map((c, i) => (
          <div key={i} style={{ width: 10, height: 10, borderRadius: 2, background: c }} />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}