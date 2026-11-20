import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { DbState, Repository } from '../data/repository'
import { createLocalRepository } from '../data/localRepository'
import type { User } from '../data/types'
import type { OpResult } from '../lib/rides'

const SESSION_KEY = 'saathi:session:v1'
const EMPTY_DB: DbState = { version: 1, seededAt: '', users: [], trips: [], rides: [], requests: [] }

const readSession = (): string | null => {
  try {
    return window.localStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}
const writeSession = (id: string | null) => {
  try {
    if (id) window.localStorage.setItem(SESSION_KEY, id)
    else window.localStorage.removeItem(SESSION_KEY)
  } catch {
    /* private mode: the session just won't persist */
  }
}

export interface AppContextValue {
  status: 'loading' | 'ready' | 'error'
  error?: string
  reload: () => void
  db: DbState
  /** The signed-in user (or demo persona). */
  user?: User
  now: Date
  signIn: (userId: string) => void
  signOut: () => void
  /** Mocked sign-up: adds the user and signs them in. */
  register: (input: Omit<User, 'id'>) => User
  /** Runs a state change from lib/rides.ts, saves it, and returns its result. */
  apply: <T extends object>(op: (s: DbState, now: Date) => OpResult<T>) => OpResult<T>
  resetDemo: () => Promise<void>
  toast: string | null
  notify: (message: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children, repository }: { children: ReactNode; repository?: Repository }) {
  const repo = useMemo(() => repository ?? createLocalRepository(), [repository])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string>()
  const [db, setDb] = useState<DbState>(EMPTY_DB)
  const dbRef = useRef<DbState>(EMPTY_DB)
  const [sessionId, setSessionId] = useState<string | null>(readSession)
  const [now, setNow] = useState(() => new Date())
  const [toast, setToast] = useState<string | null>(null)

  const load = useCallback(() => {
    setStatus('loading')
    repo
      .load()
      .then((s) => {
        dbRef.current = s
        setDb(s)
        setStatus('ready')
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'Something went wrong')
        setStatus('error')
      })
  }, [repo])

  useEffect(load, [load])

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(id)
  }, [toast])

  const commit = useCallback(
    (next: DbState) => {
      dbRef.current = next
      setDb(next)
      repo.save(next).catch(() => setToast("Couldn't save your changes"))
    },
    [repo],
  )

  const apply = useCallback<AppContextValue['apply']>(
    (op) => {
      const at = new Date()
      const result = op(dbRef.current, at)
      if (result.ok) {
        commit(result.state)
        setNow(at)
      }
      return result
    },
    [commit],
  )

  const signIn = useCallback((userId: string) => {
    writeSession(userId)
    setSessionId(userId)
  }, [])

  const signOut = useCallback(() => {
    writeSession(null)
    setSessionId(null)
  }, [])

  const register = useCallback<AppContextValue['register']>(
    (input) => {
      const base = input.email.split('@')[0]!.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'user'
      let id = base
      for (let n = 2; dbRef.current.users.some((u) => u.id === id); n++) id = `${base}${n}`
      const user: User = { ...input, id }
      commit({ ...dbRef.current, users: [...dbRef.current.users, user] })
      signIn(id)
      return user
    },
    [commit, signIn],
  )

  const resetDemo = useCallback(async () => {
    const fresh = await repo.reset()
    dbRef.current = fresh
    setDb(fresh)
    if (sessionId && !fresh.users.some((u) => u.id === sessionId)) signOut()
  }, [repo, sessionId, signOut])

  const user = db.users.find((u) => u.id === sessionId)

  const value: AppContextValue = {
    status,
    error,
    reload: load,
    db,
    user,
    now,
    signIn,
    signOut,
    register,
    apply,
    resetDemo,
    toast,
    notify: setToast,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}

/** For screens that only render when someone is signed in. */
export function useUser(): User {
  const { user } = useApp()
  if (!user) throw new Error('No signed-in user')
  return user
}
