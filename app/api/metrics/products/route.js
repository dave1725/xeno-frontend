// Products inventory API (protected)
import prisma from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/auth'

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const shop = searchParams.get('shop') || process.env.TENANT_SHOP || ''
    if (!shop) return Response.json({ error: 'Missing tenant shop' }, { status: 400 })

    const tenant = await prisma.tenant.findUnique({ where: { shop } })
    if (!tenant) return Response.json({ error: 'Tenant not found' }, { status: 404 })

    const products = await prisma.product.findMany({
      where: { tenantId: tenant.id },
      select: { id: true, title: true, inventory: true, lowStockThreshold: true },
      orderBy: { title: 'asc' },
    })

    const rows = products.map(p => {
      const inv = typeof p.inventory === 'number' && !Number.isNaN(p.inventory) ? Number(p.inventory) : 0
      const threshold = (typeof p.lowStockThreshold === 'number' && !Number.isNaN(p.lowStockThreshold)) ? p.lowStockThreshold : 10
      return {
        id: p.id,
        title: p.title,
        inventory: inv,
        threshold,
        lowStock: inv < threshold,
        outOfStock: inv <= 0,
      }
    })

    return Response.json({ products: rows })
  } catch (err) {
    console.error('products api error', err)
    return Response.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
