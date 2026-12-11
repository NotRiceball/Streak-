import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Activity, BarChart3, CalendarDays, Check, CheckCircle2, CircleHelp, Clock3,
  Flame, Home, ListTodo, MoreHorizontal, Pause, Play, Plus, Settings, Sparkles,
  Target, Timer, TrendingUp, X, Zap, Download, Trash2, RotateCcw,
} from 'lucide-react'

type Task = { id: number; title: string; done: boolean; date: string }
type Session = { id: number; date: string; seconds: number }
type SavedTimer = { elapsedMs: number; startedAt: number | null }

const todayKey = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const read = <T,>(key: string, fallback: T): T => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback } catch { return fallback }
}
const formatTime = (seconds: number) => [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map(v => String(v).padStart(2, '0')).join(':')
const formatHours = (seconds: number) => `${(seconds / 3600).toFixed(1)}h`
const displayDate = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
const defaultTasks = (): Task[] => [
  { id: 1, title: 'Review today’s priorities', done: true, date: todayKey() },
  { id: 2, title: 'Complete focused study session', done: false, date: todayKey() },
  { id: 3, title: 'Revise notes and key concepts', done: false, date: todayKey() },
]

export default function App() {
  const [targetHours, setTargetHours] = useState<number>(() => read('streak-target', 4))
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = read<Array<Task & { date?: string }>>('streak-tasks', defaultTasks())
    return saved.map(task => ({ ...task, date: task.date || todayKey() }))
  })
  const [sessions, setSessions] = useState<Session[]>(() => {
    const saved = read<Array<Partial<Session> & Pick<Session, 'date' | 'seconds'>>>('streak-sessions', [])
    return saved.map((session, index) => ({ ...session, id: session.id ?? index + 1 }))
  })
  const [timer, setTimer] = useState<SavedTimer>(() => read('streak-timer', { elapsedMs: 0, startedAt: null }))
  const [now, setNow] = useState(Date.now())
  const [activeNav, setActiveNav] = useState('Overview')
  const [newTask, setNewTask] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [targetDraft, setTargetDraft] = useState(String(targetHours))
  const [notice, setNotice] = useState('')

  const today = todayKey()
  const todayTasks = tasks.filter(task => task.date === today)
  const todaySeconds = sessions.filter(session => session.date === today).reduce((sum, session) => sum + session.seconds, 0)
  const completed = todayTasks.filter(task => task.done).length
  const elapsedSeconds = Math.floor((timer.elapsedMs + (timer.startedAt === null ? 0 : now - timer.startedAt)) / 1000)
  const progress = targetHours > 0 ? Math.min(100, Math.round((todaySeconds / (targetHours * 3600)) * 100)) : 0

  useEffect(() => {
    if (timer.startedAt === null) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [timer.startedAt])
  useEffect(() => { localStorage.setItem('streak-target', JSON.stringify(targetHours)) }, [targetHours])
  useEffect(() => { localStorage.setItem('streak-tasks', JSON.stringify(tasks)) }, [tasks])
  useEffect(() => { localStorage.setItem('streak-sessions', JSON.stringify(sessions)) }, [sessions])
  useEffect(() => { localStorage.setItem('streak-timer', JSON.stringify(timer)) }, [timer])
  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(id)
  }, [notice])

  const startPauseTimer = () => {
    if (timer.startedAt === null) setTimer(prev => ({ ...prev, startedAt: Date.now() }))
    else setTimer({ elapsedMs: timer.elapsedMs + Date.now() - timer.startedAt, startedAt: null })
    setNow(Date.now())
  }
  const resetTimer = () => {
    if (elapsedSeconds > 0 && !window.confirm('Discard this focus session?')) return
    setTimer({ elapsedMs: 0, startedAt: null })
  }
  const finishSession = () => {
    if (elapsedSeconds < 1) return
    setSessions(prev => [...prev, { id: Date.now(), date: todayKey(), seconds: elapsedSeconds }])
    setTimer({ elapsedMs: 0, startedAt: null })
    setNotice('Focus session saved to today’s history.')
  }
  const addTask = () => {
    const title = newTask.trim()
    if (!title) return
    setTasks(prev => [...prev, { id: Date.now(), title, done: false, date: todayKey() }])
    setNewTask('')
    setShowAdd(false)
  }
  const toggleTask = (id: number) => setTasks(prev => prev.map(task => task.id === id ? { ...task, done: !task.done } : task))
  const removeTask = (id: number) => setTasks(prev => prev.filter(task => task.id !== id))
  const saveTarget = () => {
    const value = Math.max(1, Math.min(24, Number(targetDraft) || 4))
    setTargetHours(value)
    setTargetDraft(String(value))
    setNotice('Daily target updated.')
  }
  const exportData = () => {
    const payload = { app: 'Streak', exportedAt: new Date().toISOString(), targetHours, tasks, sessions }
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `streak-backup-${todayKey()}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    setNotice('Your backup has been downloaded.')
  }
  const clearData = () => {
    if (!window.confirm('Clear your tasks, focus history, and target from this device? This cannot be undone.')) return
    setTasks([]); setSessions([]); setTimer({ elapsedMs: 0, startedAt: null }); setTargetHours(4); setTargetDraft('4')
    setNotice('Your local data has been cleared.')
  }
  const navItems = [
    { label: 'Overview', icon: Home }, { label: 'Focus timer', icon: Timer },
    { label: 'Tasks', icon: ListTodo }, { label: 'Analytics', icon: BarChart3 },
  ]

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={19}/></div><span>streak<span className="brand-dot">.</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{navItems.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${activeNav === label ? 'active' : ''}`} onClick={() => setActiveNav(label)}><Icon size={17}/><span>{label}</span>{label === 'Tasks' && <span className="nav-count">{todayTasks.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="streak-card"><div className="streak-icon"><Flame size={17}/></div><div><strong>Build your streak</strong><span>One focused day at a time.</span></div></div>
        <button className={`nav-item muted ${activeNav === 'Settings' ? 'active' : ''}`} onClick={() => setActiveNav('Settings')}><Settings size={17}/><span>Settings</span></button>
        <div className="profile"><div className="avatar">S</div><div className="profile-text"><strong>My workspace</strong><span>Saved on this device</span></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{activeNav}</strong></div><div className="top-actions"><span className="today-label"><CalendarDays size={15}/> {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span><button className="icon-button" title="About Streak" onClick={() => setNotice('Streak keeps your tasks and focus history in this browser on this device.')}><CircleHelp size={18}/></button></div></header>
      <div className="content">
        {activeNav === 'Overview' && <Overview targetHours={targetHours} todaySeconds={todaySeconds} progress={progress} completed={completed} todayTasks={todayTasks} onGo={setActiveNav} onToggle={toggleTask} onRemove={removeTask} onAdd={() => setShowAdd(true)}/>}
        {activeNav === 'Focus timer' && <FocusPage elapsedSeconds={elapsedSeconds} running={timer.startedAt !== null} todaySeconds={todaySeconds} onToggle={startPauseTimer} onFinish={finishSession} onReset={resetTimer}/>}
        {activeNav === 'Tasks' && <TasksPage tasks={todayTasks} completed={completed} onAdd={() => setShowAdd(true)} onToggle={toggleTask} onRemove={removeTask}/>}
        {activeNav === 'Analytics' && <AnalyticsPage sessions={sessions} targetHours={targetHours}/>}
        {activeNav === 'Settings' && <SettingsPage targetDraft={targetDraft} setTargetDraft={setTargetDraft} saveTarget={saveTarget} exportData={exportData} clearData={clearData}/>}
        <footer>STREAK<span>.</span> <small>BUILD CONSISTENCY. IMPROVE EVERY DAY.</small><span className="version">VERSION 1.0.0</span></footer>
      </div>
    </main>
    {showAdd && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setShowAdd(false)}><form className="modal" onSubmit={event => { event.preventDefault(); addTask() }}><div className="modal-head"><h3>Add a task</h3><button type="button" className="icon-button" onClick={() => setShowAdd(false)} aria-label="Close"><X size={18}/></button></div><input autoFocus value={newTask} onChange={event => setNewTask(event.target.value)} placeholder="What do you need to do?"/><button className="primary-button modal-submit" type="submit">Add task</button></form></div>}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>
}

function PageTitle({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <section className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div></section>
}

function Overview(props: {
  targetHours: number; todaySeconds: number; progress: number; completed: number; todayTasks: Task[];
  onGo: (page: string) => void; onToggle: (id: number) => void; onRemove: (id: number) => void; onAdd: () => void;
}) {
  const { targetHours, todaySeconds, progress, completed, todayTasks, onGo, onToggle, onRemove, onAdd } = props
  return <>
    <section className="welcome-row"><div><div className="eyebrow">YOUR PERSONAL PRODUCTIVITY SPACE</div><h1>Make today <span>count.</span></h1><p>A little progress every day adds up to big results.</p></div><button className="target-button" onClick={() => onGo('Settings')}><Target size={16}/> Daily target <strong>{targetHours}h</strong></button></section>
    <section className="stats-grid">
      <StatCard label="FOCUS TIME TODAY" value={formatHours(todaySeconds)} detail={`${formatTime(todaySeconds)} saved`} icon={<Clock3 size={17}/>} highlight/>
      <StatCard label="DAILY TARGET" value={`${targetHours}h`} detail={todaySeconds >= targetHours * 3600 ? 'Target achieved' : `${formatHours(Math.max(0, targetHours * 3600 - todaySeconds))} remaining`} icon={<Target size={17}/>}/>
      <StatCard label="TASKS COMPLETED" value={`${completed}/${todayTasks.length}`} detail="Keep moving forward" icon={<CheckCircle2 size={17}/>}/>
    </section>
    <section className="middle-grid">
      <div className="panel timer-panel"><div className="panel-heading"><div><div className="eyebrow">STAY IN THE ZONE</div><h2>Focus timer</h2></div><button className="text-action" onClick={() => onGo('Focus timer')}>Open timer <span>→</span></button></div><div className="overview-timer"><Clock3 size={19}/><span>Ready for your next session?</span></div><button className="primary-button center-button" onClick={() => onGo('Focus timer')}><Play size={16} fill="currentColor"/> Start focusing</button><div className="timer-note"><Zap size={14}/> The timer continues if you refresh or close this page.</div></div>
      <div className="panel progress-panel"><div className="panel-heading"><div><div className="eyebrow">DAILY CONSISTENCY</div><h2>Today’s progress</h2></div><TrendingUp size={18} className="dim-icon"/></div><div className="progress-wrap"><div className="progress-ring" style={{ background: `conic-gradient(#f4f4f4 ${progress * 3.6}deg, #303030 0deg)` }}><div className="progress-inner"><strong>{progress}%</strong><span>completed</span></div></div></div><div className="progress-details"><div><span className="legend-dot"/> Focus completed <strong>{formatHours(todaySeconds)}</strong></div><div><span className="legend-dot dim"/> Remaining <strong>{formatHours(Math.max(0, targetHours * 3600 - todaySeconds))}</strong></div></div><div className="motivation"><Sparkles size={15}/><span>{progress >= 100 ? 'You reached your daily target. Great work.' : 'Stay consistent. Every minute counts.'}</span></div></div>
    </section>
    <section className="bottom-grid">
      <div className="panel tasks-panel"><div className="panel-heading"><div><div className="eyebrow">PLAN YOUR DAY</div><h2>Today’s tasks <span className="heading-count">{completed}/{todayTasks.length}</span></h2></div><button className="small-action" onClick={onAdd}><Plus size={15}/> Add task</button></div><TaskList tasks={todayTasks.slice(0, 5)} onToggle={onToggle} onRemove={onRemove}/><button className="text-action view-all" onClick={() => onGo('Tasks')}>View all tasks <span>→</span></button></div>
      <div className="panel coach-panel"><div className="panel-heading"><div><div className="eyebrow">A FUTURE STREAK FEATURE</div><h2>Streak AI <span className="beta-tag">COMING SOON</span></h2></div><div className="ai-orb"><Sparkles size={17}/></div></div><div className="coach-message"><div className="coach-avatar"><Sparkles size={15}/></div><p>The AI coach isn’t included in this first release. Streak’s timer, tasks, and analytics are ready to use without an API key.</p></div><div className="ai-foot"><span className="ai-status-dot"/> Version 1.0 works locally in your browser.</div></div>
    </section>
  </>
}

function StatCard({ label, value, detail, icon, highlight = false }: { label: string; value: string; detail: string; icon: ReactNode; highlight?: boolean }) {
  return <div className={`stat-card ${highlight ? 'main-stat' : ''}`}><div className="stat-top"><span>{label}</span><div className="stat-icon">{icon}</div></div><div className="stat-number">{value}</div><div className="stat-foot"><span>{detail}</span></div></div>
}

function TaskList({ tasks, onToggle, onRemove }: { tasks: Task[]; onToggle: (id: number) => void; onRemove: (id: number) => void }) {
  if (!tasks.length) return <div className="empty-state">No tasks yet. Add one to plan your day.</div>
  return <div className="task-list">{tasks.map(task => <div className={`task-row ${task.done ? 'task-done' : ''}`} key={task.id}><button className={`task-check ${task.done ? 'checked' : ''}`} onClick={() => onToggle(task.id)} aria-label={task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}>{task.done && <Check size={13}/>}</button><span>{task.title}</span><button className="task-remove" title="Remove task" aria-label={`Remove ${task.title}`} onClick={() => onRemove(task.id)}><X size={15}/></button></div>)}</div>
}

function FocusPage({ elapsedSeconds, running, todaySeconds, onToggle, onFinish, onReset }: { elapsedSeconds: number; running: boolean; todaySeconds: number; onToggle: () => void; onFinish: () => void; onReset: () => void }) {
  return <><PageTitle eyebrow="STAY IN THE ZONE" title="Focus timer" description="Give one task your full attention. Your session is saved if you refresh or close this page."/><div className="panel focus-page-card"><div className="focus-status"><span className={`live-pill ${running ? 'is-running' : ''}`}><i/>{running ? 'SESSION LIVE' : 'READY WHEN YOU ARE'}</span></div><div className="timer-display">{formatTime(elapsedSeconds)}</div><div className="timer-caption">HOURS <span>:</span> MINUTES <span>:</span> SECONDS</div><div className="timer-controls"><button className="primary-button" onClick={onToggle}>{running ? <><Pause size={17} fill="currentColor"/> Pause session</> : <><Play size={17} fill="currentColor"/> {elapsedSeconds ? 'Resume session' : 'Start focusing'}</>}</button><button className="secondary-button" onClick={onFinish} disabled={elapsedSeconds === 0}><Check size={16}/> Finish</button><button className="secondary-button" onClick={onReset} disabled={elapsedSeconds === 0}><RotateCcw size={15}/> Reset</button></div><div className="focus-today"><Clock3 size={16}/> <span>Today’s saved focus</span><strong>{formatHours(todaySeconds)}</strong></div><div className="timer-note"><Zap size={14}/> Time is calculated from the clock, so it remains accurate after a restart.</div></div></>
}

function TasksPage({ tasks, completed, onAdd, onToggle, onRemove }: { tasks: Task[]; completed: number; onAdd: () => void; onToggle: (id: number) => void; onRemove: (id: number) => void }) {
  return <><PageTitle eyebrow="PLAN YOUR DAY" title="Today’s tasks" description={`${completed} of ${tasks.length} tasks complete. Small steps build momentum.`}/><div className="panel tasks-page-card"><div className="panel-heading"><div><h2>{displayDate(todayKey())} <span className="heading-count">{completed}/{tasks.length}</span></h2></div><button className="small-action" onClick={onAdd}><Plus size={15}/> Add task</button></div><TaskList tasks={tasks} onToggle={onToggle} onRemove={onRemove}/></div></>
}

function AnalyticsPage({ sessions, targetHours }: { sessions: Session[]; targetHours: number }) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index))
    const key = todayKey(date)
    return { key, label: date.toLocaleDateString(undefined, { weekday: 'short' }), seconds: sessions.filter(session => session.date === key).reduce((sum, session) => sum + session.seconds, 0) }
  }), [sessions])
  const total = days.reduce((sum, day) => sum + day.seconds, 0)
  const best = days.reduce((max, day) => Math.max(max, day.seconds), 0)
  const activeDays = days.filter(day => day.seconds > 0).length
  return <><PageTitle eyebrow="YOUR PROGRESS" title="Analytics" description="A simple look at the focus time you’ve recorded over the past week."/><section className="stats-grid analytics-stats"><StatCard label="FOCUS THIS WEEK" value={formatHours(total)} detail="Across the last 7 days" icon={<Clock3 size={17}/>} highlight/><StatCard label="ACTIVE DAYS" value={`${activeDays}/7`} detail="Days with a saved session" icon={<CalendarDays size={17}/>}/><StatCard label="BEST DAY" value={formatHours(best)} detail="Your weekly high" icon={<TrendingUp size={17}/>}/></section><div className="panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">DAILY FOCUS</div><h2>Last 7 days</h2></div><span className="chart-goal">Daily goal: {targetHours}h</span></div><div className="week-chart">{days.map(day => { const percent = best ? Math.max(4, day.seconds / best * 100) : 4; return <div className="chart-column" key={day.key}><span className="chart-value">{day.seconds ? formatHours(day.seconds) : '—'}</span><div className="bar-track"><div className="bar-fill" style={{ height: `${percent}%` }}/></div><span className="chart-day">{day.label}</span></div> })}</div></div><div className="panel history-panel"><div className="panel-heading"><div><div className="eyebrow">SESSION LOG</div><h2>Recent focus sessions</h2></div></div>{sessions.length ? <div className="history-list">{[...sessions].reverse().slice(0, 12).map(session => <div className="history-row" key={session.id}><span className="history-icon"><Clock3 size={15}/></span><span>{displayDate(session.date)}</span><strong>{formatTime(session.seconds)}</strong></div>)}</div> : <div className="empty-state">Your saved focus sessions will appear here.</div>}</div></>
}

function SettingsPage({ targetDraft, setTargetDraft, saveTarget, exportData, clearData }: { targetDraft: string; setTargetDraft: (value: string) => void; saveTarget: () => void; exportData: () => void; clearData: () => void }) {
  return <><PageTitle eyebrow="MAKE STREAK YOURS" title="Settings" description="Your information is stored in this browser on this device."/><div className="settings-stack"><section className="panel settings-card"><div className="settings-copy"><div className="settings-icon"><Target size={17}/></div><div><h2>Daily focus target</h2><p>Choose how many hours you want to focus each day.</p></div></div><div className="settings-control"><input aria-label="Daily focus target in hours" type="number" min="1" max="24" value={targetDraft} onChange={event => setTargetDraft(event.target.value)}/><span>hours</span><button className="primary-button" onClick={saveTarget}>Save target</button></div></section><section className="panel settings-card"><div className="settings-copy"><div className="settings-icon"><Download size={17}/></div><div><h2>Back up your data</h2><p>Download your target, tasks, and saved focus sessions as a JSON file.</p></div></div><button className="secondary-button" onClick={exportData}>Download backup</button></section><section className="panel settings-card danger-card"><div className="settings-copy"><div className="settings-icon"><Trash2 size={17}/></div><div><h2>Clear local data</h2><p>Remove your saved tasks, sessions, and target from this browser.</p></div></div><button className="danger-button" onClick={clearData}>Clear data</button></section><div className="privacy-note"><CircleHelp size={16}/><span>Streak currently has no account or cloud sync. Clearing browser storage also removes app data.</span></div></div></>
}
