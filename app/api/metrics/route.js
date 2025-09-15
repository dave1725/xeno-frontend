// Analytics metrics API (protected)
import prisma from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/auth'

function toISODate(d) {
  return new Date(d).toISOString().slice(0, 10)
}

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (!process.env.DATABASE_URL) {
      return Response.json({ error: 'DATABASE_URL not configured' }, { status: 500 })
    }

  const { searchParams } = new URL(request.url)
    const shop = searchParams.get('shop') || process.env.TENANT_SHOP || ''
    const start = searchParams.get('start')
    const end = searchParams.get('end')
  const debugLowStock = searchParams.get('debugLowStock') === '1'

    if (!shop) return Response.json({ error: 'Missing tenant shop' }, { status: 400 })

    const tenant = await prisma.tenant.findUnique({ where: { shop } })
    if (!tenant) return Response.json({ error: 'Tenant not found' }, { status: 404 })

    const endDate = end ? new Date(end) : new Date()
    const startDate = start ? new Date(start) : new Date(endDate.getTime() - 29 * 24 * 60 * 60 * 1000)
    const endPlusOne = new Date(new Date(endDate).setDate(endDate.getDate() + 1))

    // Previous period window for trend comparisons (same length, immediately before current)
    const msInDay = 24 * 60 * 60 * 1000
    const periodDays = Math.max(1, Math.ceil((endPlusOne.getTime() - startDate.getTime()) / msInDay))
    const prevEnd = new Date(startDate.getTime() - 1) // the day before startDate end
    const prevStart = new Date(prevEnd.getTime() - (periodDays * msInDay) + 1)

    // Pre-flight DB ping (with one retry) to mitigate cold-start connection errors
    try {
      // eslint-disable-next-line no-unused-expressions
      await prisma.$queryRaw`SELECT 1`
    } catch (e) {
      if (e?.code === 'P1001') {
        await new Promise(res => setTimeout(res, 1200))
        await prisma.$queryRaw`SELECT 1`
      }
    }

    const [
      customersAllTime,
      ordersAgg,
      ordersPrevAgg,
      eventsCurr,
      eventsPrev,
      productsTotal,
      productsLite,
      tenantsTotal,
      productTypeBreakdown,
      vendorBreakdown,
      ordersGroupedByCustomer,
  ordersGroupedByCustomerPrev,
      firstOrdersByCustomer,
      ordersByCustomerAllTime,
      cartsCurrDistinct,
      cartsPrevDistinct,
      productsNewInRange,
    ] = await Promise.all([
      // All-time customers for tenant (existing KPI)
      prisma.customer.count({ where: { tenantId: tenant.id } }),
      // Orders and revenue in current window
      prisma.order.aggregate({
        _count: { _all: true },
        _sum: { totalPrice: true },
        where: { tenantId: tenant.id, createdAt: { gte: startDate, lte: endPlusOne } },
      }),
      // Orders and revenue in previous window
      prisma.order.aggregate({
        _count: { _all: true },
        _sum: { totalPrice: true },
        where: { tenantId: tenant.id, createdAt: { gte: prevStart, lte: prevEnd } },
      }),
      // Events in current window (cart_abandoned, checkout_started, cart_updated, checkout_abandoned)
      prisma.event.groupBy({
        by: ['type'],
        where: { tenantId: tenant.id, createdAt: { gte: startDate, lte: endPlusOne }, type: { in: ['cart_abandoned', 'checkout_started', 'cart_updated', 'checkout_abandoned'] } },
        _count: { _all: true },
      }),
      // Events in previous window
      prisma.event.groupBy({
        by: ['type'],
        where: { tenantId: tenant.id, createdAt: { gte: prevStart, lte: prevEnd }, type: { in: ['cart_abandoned', 'checkout_started', 'cart_updated', 'checkout_abandoned'] } },
        _count: { _all: true },
      }),
      // Products total, low-stock, tenants (global), and breakdowns
      prisma.product.count({ where: { tenantId: tenant.id } }),
  prisma.product.findMany({ where: { tenantId: tenant.id }, select: { inventory: true, lowStockThreshold: true } }),
      prisma.tenant.count(),
  prisma.product.groupBy({ by: ['productType'], where: { tenantId: tenant.id }, _count: { _all: true } }),
  prisma.product.groupBy({ by: ['vendor'], where: { tenantId: tenant.id }, _count: { _all: true } }),
      prisma.order.groupBy({
        by: ['customerId'],
        where: { tenantId: tenant.id, createdAt: { gte: startDate, lte: endPlusOne }, customerId: { not: null } },
        _count: { _all: true },
      }),
      prisma.order.groupBy({
        by: ['customerId'],
        where: { tenantId: tenant.id, createdAt: { gte: prevStart, lte: prevEnd }, customerId: { not: null } },
        _count: { _all: true },
      }),
      // First-ever order date per customer (for computing first-time buyers in ranges)
      prisma.order.groupBy({
        by: ['customerId'],
        where: { tenantId: tenant.id, customerId: { not: null } },
        _min: { createdAt: true },
      }),
      // All-time orders per customer (for active/dormant)
      prisma.order.groupBy({
        by: ['customerId'],
        where: { tenantId: tenant.id, customerId: { not: null } },
        _count: { _all: true },
      }),
      // Distinct carts touched in current/previous windows (by cart_updated.shopifyId)
      prisma.event.groupBy({
        by: ['shopifyId'],
        where: { tenantId: tenant.id, createdAt: { gte: startDate, lte: endPlusOne }, type: 'cart_updated', shopifyId: { not: null } },
        _count: { _all: true },
      }),
      prisma.event.groupBy({
        by: ['shopifyId'],
        where: { tenantId: tenant.id, createdAt: { gte: prevStart, lte: prevEnd }, type: 'cart_updated', shopifyId: { not: null } },
        _count: { _all: true },
      }),
      // New products added in the selected window
      prisma.product.count({ where: { tenantId: tenant.id, createdAt: { gte: startDate, lte: endPlusOne } } }),
    ])

    const orders = await prisma.order.findMany({
      select: { createdAt: true, totalPrice: true },
      where: { tenantId: tenant.id, createdAt: { gte: startDate, lte: endPlusOne } },
      orderBy: { createdAt: 'asc' },
    })

    const byDate = new Map()
    const byDOW = Array.from({ length: 7 }, () => ({ count: 0, revenue: 0 }))
    for (const o of orders) {
      const d = toISODate(o.createdAt)
      const prev = byDate.get(d) || { date: d, orders: 0, revenue: 0 }
      prev.orders += 1
      prev.revenue += Number(o.totalPrice || 0)
      byDate.set(d, prev)
      const dow = new Date(o.createdAt).getDay() // 0=Sun..6=Sat
      byDOW[dow].count += 1
      byDOW[dow].revenue += Number(o.totalPrice || 0)
    }
    // Fill missing days in series
    const series = []
    for (let dt = new Date(startDate); dt <= endDate; dt = new Date(dt.getTime() + msInDay)) {
      const key = toISODate(dt)
      const bucket = byDate.get(key) || { date: key, orders: 0, revenue: 0 }
      series.push(bucket)
    }

    const top = await prisma.order.groupBy({
      by: ['customerId'],
      where: { tenantId: tenant.id, createdAt: { gte: startDate, lte: endPlusOne } },
      _sum: { totalPrice: true },
      orderBy: { _sum: { totalPrice: 'desc' } },
      take: 5,
    })
    const customerIds = top.map(t => t.customerId).filter(Boolean)
    const customersMap = new Map()
    if (customerIds.length) {
      const cs = await prisma.customer.findMany({ where: { id: { in: customerIds } }, select: { id: true, name: true, email: true } })
      cs.forEach(c => customersMap.set(c.id, { name: c.name ?? null, email: c.email }))
    }
    const topCustomers = top.map(t => {
      const meta = t.customerId ? customersMap.get(t.customerId) : undefined
      const name = meta?.name || meta?.email || 'Guest'
      return { id: t.customerId || 'guest', name, total: Number(t._sum.totalPrice || 0) }
    })

  const currOrders = ordersAgg._count._all
    const currRevenue = Number(ordersAgg._sum.totalPrice || 0)
    const prevOrders = ordersPrevAgg._count._all
    const prevRevenue = Number(ordersPrevAgg._sum.totalPrice || 0)

    // Utility for safe delta pct
    const deltaPct = (curr, prev) => {
      if (!prev && !curr) return 0
      if (!prev) return 100
      return ((curr - prev) / prev) * 100
    }

    const eventsMapCurr = new Map(eventsCurr.map(e => [e.type, e._count._all]))
    const eventsMapPrev = new Map(eventsPrev.map(e => [e.type, e._count._all]))
  let checkoutStarted = eventsMapCurr.get('checkout_started') || 0
    let cartAbandoned = eventsMapCurr.get('cart_abandoned') || 0
    let checkoutAbandoned = eventsMapCurr.get('checkout_abandoned') || 0
  const cartUpdated = eventsMapCurr.get('cart_updated') || 0
    let checkoutStartedPrev = eventsMapPrev.get('checkout_started') || 0
    let cartAbandonedPrev = eventsMapPrev.get('cart_abandoned') || 0
    let checkoutAbandonedPrev = eventsMapPrev.get('checkout_abandoned') || 0
  const cartUpdatedPrev = eventsMapPrev.get('cart_updated') || 0

    // Fallback: if explicit cart_abandoned events are missing, approximate as checkout_started - orders
    if (!cartAbandoned && checkoutStarted) {
      cartAbandoned = Math.max(0, checkoutStarted - currOrders)
    }
    if (!cartAbandonedPrev && checkoutStartedPrev) {
      cartAbandonedPrev = Math.max(0, checkoutStartedPrev - prevOrders)
    }

  const aov = currOrders ? currRevenue / currOrders : 0
  const orderToCheckoutRate = checkoutStarted ? currOrders / checkoutStarted : 0
  const checkoutAbandonedCount = checkoutAbandoned || cartAbandoned
  const checkoutAbandonmentRate = checkoutStarted ? Math.min(1, Math.max(0, checkoutAbandonedCount / checkoutStarted)) : 0
  const cartsDistinctCurrent = cartsCurrDistinct.length
  const cartsDistinctPrev = cartsPrevDistinct.length
  const cartToCheckoutRate = cartsDistinctCurrent ? Math.min(1, checkoutStarted / cartsDistinctCurrent) : 0
  const cartAbandonmentRate = cartsDistinctCurrent ? Math.max(0, 1 - cartToCheckoutRate) : 0

  // Repeat customers in the selected window: customers with >= 2 orders in range
  const uniqueCustomersOrdered = ordersGroupedByCustomer.length
  const repeatCustomers = ordersGroupedByCustomer.filter(o => o._count._all >= 2).length
  const returningRate = uniqueCustomersOrdered ? repeatCustomers / uniqueCustomersOrdered : 0
  const uniqueCustomersOrderedPrev = ordersGroupedByCustomerPrev.length
  const repeatCustomersPrev = ordersGroupedByCustomerPrev.filter(o => o._count._all >= 2).length
  const returningRatePrev = uniqueCustomersOrderedPrev ? repeatCustomersPrev / uniqueCustomersOrderedPrev : 0

    // Compute low stock stats using per-product thresholds (default 10)
    // - outOfStock: inventory <= 0
    // - lowStock: inventory < (lowStockThreshold ?? 10)  // includes 0
    const lowStockStats = productsLite.reduce((acc, p) => {
      const hasInventory = typeof p.inventory === 'number' && !Number.isNaN(p.inventory)
      if (!hasInventory) return acc
      const inv = Number(p.inventory)
      const threshold = (typeof p.lowStockThreshold === 'number' && !Number.isNaN(p.lowStockThreshold)) ? p.lowStockThreshold : 10
      if (inv <= 0) acc.outOfStock += 1
      if (inv < threshold) acc.lowStock += 1
      return acc
    }, { lowStock: 0, outOfStock: 0 })

    // Inventory diagnostics
    let invNonNull = 0
    let invLTE0 = 0
    let invGT0 = 0
    let invMin = Number.POSITIVE_INFINITY
    let invMax = 0
    for (const p of productsLite) {
      if (typeof p.inventory === 'number' && !Number.isNaN(p.inventory)) {
        invNonNull++
        const inv = Number(p.inventory)
        if (inv <= 0) invLTE0++
        else invGT0++
        if (inv < invMin) invMin = inv
        if (inv > invMax) invMax = inv
      }
    }
    const inventoryDataLikelyMissing = invNonNull > 0 && invGT0 === 0

    const breakdowns = {
      productType: productTypeBreakdown
        .sort((a, b) => (b._count._all - a._count._all))
        .slice(0, 10)
        .map(r => ({ name: r.productType || 'Unknown', count: r._count._all })),
      vendor: vendorBreakdown
        .sort((a, b) => (b._count._all - a._count._all))
        .slice(0, 10)
        .map(r => ({ name: r.vendor || 'Unknown', count: r._count._all })),
    }

    // Active/Dormant customers (lifetime): active = 3+ orders; dormant = <3 orders, includes 0
    const activeCustomers = ordersByCustomerAllTime.filter(o => o._count._all >= 3).length
    const dormantCustomers = Math.max(0, customersAllTime - activeCustomers)

    // New customers = first-time buyers whose first-ever order is within the range
    const newCustomersCurrent = firstOrdersByCustomer.filter(o => {
      const first = o._min.createdAt
      return first >= startDate && first <= endPlusOne
    }).length
    const newCustomersPrevious = firstOrdersByCustomer.filter(o => {
      const first = o._min.createdAt
      return first >= prevStart && first <= prevEnd
    }).length

    // New customers series per day within the range
    const newCustomersMap = new Map()
    for (const o of firstOrdersByCustomer) {
      const first = o._min.createdAt
      if (first >= startDate && first <= endPlusOne) {
        const key = toISODate(first)
        newCustomersMap.set(key, (newCustomersMap.get(key) || 0) + 1)
      }
    }
    const newCustomersSeries = series.map(pt => ({ date: pt.date, count: newCustomersMap.get(pt.date) || 0 }))

    // All-time distinct customers who have ever ordered (excluding guests)
    const customersAllTimeOrdered = firstOrdersByCustomer.length

    const base = {
      totals: {
        customers: newCustomersCurrent,
        customersAllTime,
        customersAllTimeOrdered,
        customersActive: activeCustomers,
        customersDormant: dormantCustomers,
        orders: currOrders,
        revenue: currRevenue,
        products: productsTotal,
  lowStock: lowStockStats.lowStock,
  outOfStock: lowStockStats.outOfStock,
        inventoryDiagnostics: {
          nonNull: invNonNull,
          lteZero: invLTE0,
          gtZero: invGT0,
          min: Number.isFinite(invMin) ? invMin : null,
          max: invMax || null,
          likelyMissing: inventoryDataLikelyMissing,
        },
        tenants: tenantsTotal,
      },
      series,
      insights: {
        ordersByDOW: [
          { name: 'Sun', count: byDOW[0].count, revenue: byDOW[0].revenue },
          { name: 'Mon', count: byDOW[1].count, revenue: byDOW[1].revenue },
          { name: 'Tue', count: byDOW[2].count, revenue: byDOW[2].revenue },
          { name: 'Wed', count: byDOW[3].count, revenue: byDOW[3].revenue },
          { name: 'Thu', count: byDOW[4].count, revenue: byDOW[4].revenue },
          { name: 'Fri', count: byDOW[5].count, revenue: byDOW[5].revenue },
          { name: 'Sat', count: byDOW[6].count, revenue: byDOW[6].revenue },
        ],
        avgOrdersPerPurchasingCustomer: uniqueCustomersOrdered ? currOrders / uniqueCustomersOrdered : 0,
        top5RevenueShare: currRevenue ? (topCustomers.reduce((a, c) => a + c.total, 0) / currRevenue) : 0,
        newProducts: productsNewInRange,
        vendorConcentrationHHI: (() => {
          const total = vendorBreakdown.reduce((a, v) => a + v._count._all, 0) || 1
          return vendorBreakdown.reduce((sum, v) => {
            const p = v._count._all / total
            return sum + p * p
          }, 0)
        })(),
        productTypeConcentrationHHI: (() => {
          const total = productTypeBreakdown.reduce((a, v) => a + v._count._all, 0) || 1
          return productTypeBreakdown.reduce((sum, v) => {
            const p = v._count._all / total
            return sum + p * p
          }, 0)
        })(),
        newCustomersSeries,
      },
      topCustomers,
      range: { start: toISODate(startDate), end: toISODate(endDate) },
      tenant: { id: tenant.id, shop: tenant.shop },
      aov,
      events: {
        checkout_started: checkoutStarted,
        cart_abandoned: cartAbandoned,
        checkout_abandoned: checkoutAbandoned,
        cart_updated: cartUpdated,
        prev: {
          checkout_started: checkoutStartedPrev,
          cart_abandoned: cartAbandonedPrev,
          checkout_abandoned: checkoutAbandonedPrev,
          cart_updated: cartUpdatedPrev,
        },
      },
      conversion: {
        order_to_checkout: orderToCheckoutRate,
        abandonment_rate: checkoutAbandonmentRate, // legacy name for checkout abandonment
        checkout_abandonment_rate: checkoutAbandonmentRate,
        cart_to_checkout: cartToCheckoutRate,
        cart_abandonment_rate: cartAbandonmentRate,
        returning_rate: returningRate,
        returning_rate_prev: returningRatePrev,
        repeat_customers: repeatCustomers,
        unique_customers_ordered: uniqueCustomersOrdered,
      },
      trends: {
        orders: { current: currOrders, previous: prevOrders, deltaPct: deltaPct(currOrders, prevOrders) },
        revenue: { current: currRevenue, previous: prevRevenue, deltaPct: deltaPct(currRevenue, prevRevenue) },
        customersNew: { current: newCustomersCurrent, previous: newCustomersPrevious, deltaPct: deltaPct(newCustomersCurrent, newCustomersPrevious) },
      },
      breakdowns,
    }
    if (debugLowStock) {
      const lowStockSample = productsLite
        .filter(p => typeof p.inventory === 'number' && !Number.isNaN(p.inventory))
        .filter(p => {
          const inv = Number(p.inventory)
          const threshold = (typeof p.lowStockThreshold === 'number' && !Number.isNaN(p.lowStockThreshold)) ? p.lowStockThreshold : 10
          return inv < threshold
        })
        .slice(0, 5)
        .map(p => ({ inventory: Number(p.inventory), threshold: (typeof p.lowStockThreshold === 'number' && !Number.isNaN(p.lowStockThreshold)) ? p.lowStockThreshold : 10 }))
      return Response.json({ ...base, debug: { lowStockSample, sampleSize: lowStockSample.length } })
    }
    return Response.json(base)
  } catch (err) {
    console.error('metrics api error', err)
    return Response.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
