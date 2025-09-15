"use client"
// Global navigation bar. Renders sign-in or sign-out based on session.
import Link from 'next/link'
import { signIn, signOut } from 'next-auth/react'

export default function NavBarClient({ user }) {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-gray-200">
      <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-100 text-indigo-700 text-xs font-bold">XA</span>
          <span>Xeno Analytics</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-sm text-gray-700 hover:text-gray-900">Dashboard</Link>
          {user ? (
            <div className="flex items-center gap-3">
              <Avatar user={user} />
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="px-3 py-1.5 rounded text-sm bg-gray-900 text-white hover:opacity-90"
              >Logout</button>
            </div>
          ) : (
            <button
              onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
              className="px-3 py-1.5 rounded text-sm bg-gray-900 text-white hover:opacity-90"
            >Sign in</button>
          )}
        </div>
      </div>
    </header>
  )
}

function Avatar({ user }) {
  const name = user?.name || user?.email || 'User'
  const initials = name.split(' ').map(p => p[0]).slice(0,2).join('').toUpperCase()
  return (
    <div className="flex items-center gap-2">
      {user?.image ? (
        <img src={user.image} alt={name} className="h-7 w-7 rounded-full object-cover" />
      ) : (
        <span className="h-7 w-7 rounded-full bg-gray-100 text-gray-700 grid place-items-center text-xs font-semibold">{initials}</span>
      )}
      <span className="hidden sm:inline text-sm text-gray-700 max-w-[12rem] truncate">{name}</span>
    </div>
  )
}
