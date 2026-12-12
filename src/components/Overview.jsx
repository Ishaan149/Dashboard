import { useSyncedStorage } from '../hooks/useSyncedStorage'
import { useState, useEffect } from 'react'
import ClockWidget from './ClockWidget'
import { getDailyQuote } from '../data/quotes'
import { DEFAULT_CATEGORIES } from '../data/categories'
import { getDateKey } from '../utils/date'
import { formatMinutes, getScheduleMinutes } from '../utils/time'
import {
  getRecurringOccurrences,
  mergeDailyTasks,
  setOccurrenceCompleted,
} from '../domain/recurringTasks'
import { updatePinnedNote } from '../domain/brainDump'
import styles from './Overview.module.css'

const ICheck = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M4 12.5l5 5 11-12" />
  </svg>
)
const ISun = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity=".12" />
    <path d="M12 2.5v2.4M12 19.1v2.4M4.5 4.5l1.7 1.7M17.8 17.8l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.5 19.5l1.7-1.7M17.8 6.2l1.7-1.7" />
  </svg>
)
const IDrop   = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M12 3.5C12 3.5 5.5 10 5.5 14.5a6.5 6.5 0 0013 0C18.5 10 12 3.5 12 3.5z" />
  </svg>
)
const IBook   = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M4 5.5A2 2 0 016 4h5v15H6a2 2 0 00-2 1.2zM20 5.5A2 2 0 0018 4h-5v15h5a2 2 0 012 1.2z" />
  </svg>
)
const ILotus  = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M12 4c1.8 2 2.6 4 2.6 6.5M12 4c-1.8 2-2.6 4-2.6 6.5M4 11c2 0 4 1 5.4 3M20 11c-2 0-4 1-5.4 3M12 19c-3.5 0-6.4-2.2-8-5 2.8-1 5.4-.5 8 2 2.6-2.5 5.2-3 8-2-1.6 2.8-4.5 5-8 5z" />
  </svg>
)
const ISpark  = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M13 3l-2 7h5l-7 11 2-8H6z" />
  </svg>
)
const IMoon   = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M20 14.5A8 8 0 119.5 4 6.5 6.5 0 0020 14.5z" />
  </svg>
)
const ICase   = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" {...p}>
    <rect x="3" y="7.5" width="18" height="12" rx="2.5" />
    <path d="M8.5 7.5V6a2 2 0 012-2h3a2 2 0 012 2v1.5" />
  </svg>
)

const HABIT_ICONS = [IDrop, IBook, ILotus, ISpark, IMoon, ICase]

function CardHead({ title, separated = true, children }) {
  return (
    <div className={`${styles.cardHead} ${separated ? '' : styles.cardHeadPlain}`}>
      <h2 className={styles.cardTitle}>
        {title}
      </h2>
      {children}
    </div>
  )
}

function weatherCondition(code) {
  if ([0, 1].includes(code)) return 'Clear'
  if ([2, 3].includes(code)) return 'Cloudy'
  if ([45, 48].includes(code)) return 'Fog'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow'
  if ([95, 96, 97, 99].includes(code)) return 'Storm'
  return ''
}

function WeatherQuoteCard({ weather, quote }) {
  const statusText = weather === undefined ? 'Loading…' : 'Unavailable'
  const condition = weather ? weatherCondition(weather.code) : ''

  return (
    <section className={`${styles.card} ${styles.supportWidgets}`}>
      <div className={styles.outlookHeader}>
        <h2 className={styles.cardTitle}>Daily outlook</h2>
        <div className={styles.forecast} aria-label="Weather forecast">
          {weather && condition && (condition === 'Clear'
            ? <ISun className={styles.sunIcon} aria-hidden="true" />
            : <svg className={styles.sunIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .4-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z" /></svg>)}
          <span className={styles.weatherTemp}>{weather ? `${weather.high}°` : '—'}</span>
          <span className={styles.weatherStatus}>{weather ? condition : statusText}</span>
        </div>
      </div>
      <blockquote className={styles.quote}>
        <p className={styles.quoteText}><span className={styles.quoteMark} aria-hidden="true">“</span>{quote.text}”</p>
        <footer className={styles.quoteAuthor}>— {quote.author}</footer>
      </blockquote>
    </section>
  )
}

function BrainDumpCard({ note, onChange }) {
  const content = note?.content ?? ''

  return (
    <div className={`${styles.card} ${styles.brainCard}`}>
      <textarea
        aria-label={note?.title || 'Pinned note'}
        className={styles.brainArea}
        value={content}
        onChange={event => onChange(event.target.value)}
        placeholder="Drop any thought, idea, or reminder here…"
        spellCheck
      />
    </div>
  )
}

function TasksCard({ tasks, onToggle, standalone = false }) {
  const pending = tasks.filter(t => !t.done)
  const shown   = [...pending, ...tasks.filter(t => t.done)].slice(0, 5)

  return (
    <section className={standalone ? styles.card : styles.planningSection}>
      <CardHead title="Tasks"><span className={styles.taskBadge}>{pending.length} pending</span></CardHead>
      {tasks.length === 0 ? (
        <p className={styles.emptyMsg}>All caught up for today</p>
      ) : (
        <div className={styles.taskList}>
          {shown.map(t => (
            <div
              key={t.id}
              className={`${styles.task} ${t.done ? styles.taskDone : ''}`}
              onClick={() => onToggle(t)}
              onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onToggle(t) } }}
              role="button"
              tabIndex={0}
              aria-label={t.done ? `Mark ${t.text} incomplete` : `Mark ${t.text} complete`}
            >
              <span className={styles.check}>
                <ICheck width={12} height={12} />
              </span>
              <span className={styles.taskMain}>
                <span className={styles.taskTitle}>{t.text}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function HabitsCard({ habits, todayDone, onToggle }) {
  const done = habits.filter(h => todayDone.includes(h.id)).length
  const pct  = habits.length ? Math.round((done / habits.length) * 100) : 0

  return (
    <section className={`${styles.card} ${styles.habitsCard}`} aria-label="Today's habits">
      {habits.length === 0 ? (
        <p className={styles.emptyMsg}>No habits set yet</p>
      ) : (
        <>
          <div className={styles.habitRow}>
            {habits.map((h, i) => {
              const Icon = HABIT_ICONS[i % HABIT_ICONS.length]
              const isDone = todayDone.includes(h.id)
              return (
                <button
                  type="button"
                  aria-pressed={isDone}
                  key={h.id}
                  className={`${styles.habit} ${isDone ? styles.habitDone : ''}`}
                  onClick={() => onToggle(h.id)}
                  title={h.name}
                >
                  <Icon className={styles.habitSymbol} aria-hidden="true" />
                  <span className={styles.habitStatus} aria-hidden="true">{isDone && <ICheck width={10} height={10} />}</span>
                  <span className={styles.hname}>{h.name}</span>
                </button>
              )
            })}
          </div>
          <div className={styles.habitFoot}>
            <div className={styles.progressTrack} role="progressbar" aria-label="Habits completed" aria-valuemin={0} aria-valuemax={habits.length} aria-valuenow={done}>
              <div className={styles.progressFill} style={{ width: `${pct}%` }} />
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function ScheduleCard({ blocks, categories, nowMin, standalone = false }) {
  const past    = blocks.filter(b => nowMin >= b.endMinutes)
  const current = blocks.find(b => nowMin >= b.startMinutes && nowMin < b.endMinutes)
  const future  = blocks.filter(b => b.startMinutes > nowMin)
  const shown   = [
    ...past.slice(-2),
    ...(current ? [current] : []),
    ...future.slice(0, 3),
  ]
  const extra = Math.max(0, future.length - 3)

  return (
    <section className={standalone ? styles.card : styles.planningSection}>
      <CardHead title="Today's schedule" />
      {blocks.length === 0 ? (
        <p className={styles.emptyMsg}>No blocks planned yet</p>
      ) : (
        <div className={styles.sched}>
          {shown.map(b => {
            const isNow  = nowMin >= b.startMinutes && nowMin < b.endMinutes
            const isPast = nowMin >= b.endMinutes
            const cat    = categories.find(c => c.id === b.category) ?? categories[0]
            const color  = cat?.color ?? 'oklch(0.72 0.085 160)'
            const title  = b.label || cat?.label || 'Untitled'
            return (
              <div
                key={b.id}
                style={{ '--cat-color': color }}
                className={[
                  styles.block,
                  isNow  ? styles.blockNow  : '',
                  isPast ? styles.blockPast : '',
                ].join(' ')}
              >
                <div className={styles.blockTime}>
                  <b>{formatMinutes(b.startMinutes, { compact: true })}</b>
                  {formatMinutes(b.endMinutes, { compact: true })}
                </div>
                <div className={styles.blockBody}>
                  <span className={styles.blockBar} />
                  <span className={styles.blockTitle}>{title}</span>
                  {!standalone && isNow && <span className={styles.nowPill}>Now</span>}
                </div>
              </div>
            )
          })}
          {extra > 0 && (
            <p className={styles.faint} style={{ paddingTop: 8 }}>+{extra} more blocks</p>
          )}
        </div>
      )}
    </section>
  )
}

export default function Overview({ clock }) {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const update = event => setIsDesktop(event.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const [dailyTasks, setDailyTasks] = useSyncedStorage('todos-daily', {})
  const [recurringSeries]           = useSyncedStorage('todos-recurring', [])
  const [recurringState, setRecurringState] = useSyncedStorage('todos-recurring-state', {})
  const [habits]                    = useSyncedStorage('habits', [])
  const [habitLogs, setHabitLogs]   = useSyncedStorage('habit_logs', {})
  const [blocks]                    = useSyncedStorage('dayplanner-blocks', [])
  const [categories]                = useSyncedStorage('dayplanner-categories', DEFAULT_CATEGORIES)
  const [dpSettings]                = useSyncedStorage('dayplanner-settings', { startHour: 10, endHour: 27 })
  const [pinnedNote, setPinnedNote] = useSyncedStorage('brainDumpPinnedNote', { title: 'Pinned', content: '' })

  const date = new Date()
  const today     = getDateKey(0, date)
  const todayTodos = mergeDailyTasks(
    getRecurringOccurrences(recurringSeries, recurringState, today),
    dailyTasks[today] || [],
  )

  const [weather, setWeather] = useState()
  useEffect(() => {
    const controller = new AbortController()

    async function loadWeather() {
      try {
        const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=33.4255&longitude=-111.9400&daily=temperature_2m_max,weather_code&timezone=America%2FPhoenix&forecast_days=1', {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Weather request failed with ${response.status}`)

        const { daily } = await response.json()
        if (!daily?.temperature_2m_max?.length) {
          throw new Error('Weather response did not include a daily forecast')
        }

        setWeather({
          high: Math.round(daily.temperature_2m_max[0]),
          code: daily.weather_code?.[0],
        })
      } catch (error) {
        if (error.name !== 'AbortError') setWeather(null)
      }
    }

    loadWeather()
    return () => controller.abort()
  }, [])

  const [nowMinutes, setNowMinutes] = useState(() => getScheduleMinutes(dpSettings.endHour))
  useEffect(() => {
    setNowMinutes(getScheduleMinutes(dpSettings.endHour))
    const id = setInterval(() => setNowMinutes(getScheduleMinutes(dpSettings.endHour)), 60_000)
    return () => clearInterval(id)
  }, [dpSettings.endHour])

  const quote       = getDailyQuote()
  const todayDone   = habitLogs[today] || []
  const sortedBlocks = [...blocks].sort((a, b) => a.startMinutes - b.startMinutes)

  function toggleTask(task) {
    if (task.recurring) {
      setRecurringState(previous => setOccurrenceCompleted(previous, task.seriesId, task.dateKey, !task.done))
      return
    }
    setDailyTasks(prev => ({
      ...prev,
      [today]: (prev[today] || []).map(t => t.id === task.id ? { ...t, done: !t.done } : t),
    }))
  }

  function toggleHabit(id) {
    setHabitLogs(prev => {
      const existing = prev[today] || []
      const updated  = existing.includes(id)
        ? existing.filter(i => i !== id)
        : [...existing, id]
      return { ...prev, [today]: updated }
    })
  }

  function updateBrainDump(val) {
    const now = Date.now()
    setPinnedNote(previous => updatePinnedNote(previous, { content: val }, now))
  }

  const dayOfMonth = date.getDate()
  const ordinal = dayOfMonth % 100 >= 11 && dayOfMonth % 100 <= 13
    ? 'th'
    : ({ 1: 'st', 2: 'nd', 3: 'rd' }[dayOfMonth % 10] ?? 'th')
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' })
  const month = date.toLocaleDateString('en-US', { month: 'short' })
  const dateLabel = date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const habitsCard = <HabitsCard habits={habits} todayDone={todayDone} onToggle={toggleHabit} />
  const tasksCard = <TasksCard tasks={todayTodos} onToggle={toggleTask} standalone={isDesktop} />
  const scheduleCard = <ScheduleCard blocks={sortedBlocks} categories={categories} nowMin={nowMinutes} standalone={isDesktop} />

  return (
    <div className={styles.overview}>
      <header className={styles.todayHeader}>
        <div>
          {isDesktop ? <h1><time dateTime={today}>{weekday}, {dayOfMonth}<sup>{ordinal}</sup> {month}</time></h1> : (
            <>
              <h1>Today</h1>
              <time dateTime={today}>{dateLabel}</time>
            </>
          )}
        </div>
      </header>
      {isDesktop ? (
        <div className={styles.desktopWorkspace}>
          <div className={styles.desktopMain}>
            <div className={styles.desktopTop}>
              <WeatherQuoteCard weather={weather} quote={quote} />
              {clock && <ClockWidget clock={clock} isDesktop={isDesktop} />}
            </div>
            <div className={styles.desktopMiddle}>
              {tasksCard}
              <BrainDumpCard note={pinnedNote} onChange={updateBrainDump} />
            </div>
            <section className={`${styles.card} ${styles.digest}`}>
              <CardHead title="Morning digest" />
            </section>
          </div>
          <aside className={styles.desktopSidebar} aria-label="Today schedule and habits">
            <div className={styles.desktopHabits}>{habitsCard}</div>
            {scheduleCard}
          </aside>
        </div>
      ) : (
        <div className={styles.workspaceGrid}>
          <div className={styles.planningPanel}>
            {scheduleCard}
            {tasksCard}
          </div>
          <aside className={styles.toolsColumn} aria-label="Today tools">
            {clock && <ClockWidget clock={clock} isDesktop={isDesktop} />}
            {habitsCard}
          </aside>
          <div className={styles.noteWidget}><BrainDumpCard note={pinnedNote} onChange={updateBrainDump} /></div>
          <WeatherQuoteCard weather={weather} quote={quote} />
        </div>
      )}
    </div>
  )
}
