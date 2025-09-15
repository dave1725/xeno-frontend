import prisma from '@/lib/prisma'

export async function GET() {
  try {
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
