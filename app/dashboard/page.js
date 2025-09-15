import DashboardClient from './DashboardClient'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/auth'
import { redirect } from 'next/navigation'

export default async function Page() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/')
  return <DashboardClient />
}
