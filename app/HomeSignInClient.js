"use client"
import { signIn } from 'next-auth/react'

export default function HomeSignInClient() {
  return (
    <main className="min-h-[60vh] grid place-items-center bg-white">
      <div className="w-full max-w-md p-6 card text-center">
        <h1 className="text-2xl font-semibold mb-4">Sign in</h1>
        <p className="text-sm text-gray-600 mb-6">Use your Google account to continue</p>
        <button
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-black text-white hover:opacity-90 transition"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
            <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12 s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C33.531,6.053,28.971,4,24,4C12.955,4,4,12.955,4,24 s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
            <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,16.108,18.961,13,24,13c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657 C33.531,6.053,28.971,4,24,4C16.318,4,9.676,8.338,6.306,14.691z"/>
            <path fill="#4CAF50" d="M24,44c5.171,0,9.86-1.977,13.409-5.2l-6.191-5.238C29.211,35.091,26.715,36,24,36 c-5.202,0-9.616-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
            <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.793,2.237-2.231,4.166-3.994,5.562 c0.001-0.001,0.002-0.001,0.003-0.002l6.191,5.238C36.992,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
          </svg>
          Continue with Google
        </button>
      </div>
    </main>
  )
}
