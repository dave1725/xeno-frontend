// Global footer shown on all pages
export default function Footer() {
  return (
    <footer className="border-t border-gray-200 mt-12">
      <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-gray-600 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>© {new Date().getFullYear()} Xeno Analytics by Dave Meshak</div>
        <div className="flex items-center gap-4">
          <a className="hover:text-gray-900" href="#features">Features</a>
          <a className="hover:text-gray-900" href="/dashboard">Dashboard</a>
          <a className="hover:text-gray-900" href="https://nextjs.org" target="_blank" rel="noreferrer">Built with Next.js</a>
        </div>
      </div>
    </footer>
  )
}
