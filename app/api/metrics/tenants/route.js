// Tenants list API (protected)
import prisma from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (!process.env.DATABASE_URL) {
      return Response.json({ error: 'DATABASE_URL not configured' }, { status: 500 })
    }
    const tenants = await prisma.tenant.findMany({ select: { id: true, name: true, shop: true }, orderBy: { createdAt: 'asc' } })
    return Response.json({ tenants })
  } catch (err) {
    console.error('tenants api error', err)
    return Response.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
