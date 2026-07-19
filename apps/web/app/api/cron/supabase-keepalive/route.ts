import { timingSafeEqual } from 'node:crypto'
import { prisma } from '@repo/auth/prisma'
import { NextResponse } from 'next/server'
import { captureServerException } from '@/lib/telemetry-server'

/**
 * Compare two strings in constant time to avoid leaking secrets via timing.
 *
 * @param a - First value to compare.
 * @param b - Second value to compare.
 * @returns True when both values are byte-for-byte equal.
 */
function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a)
  const bufferB = Buffer.from(b)
  if (bufferA.length !== bufferB.length) {
    return false
  }
  return timingSafeEqual(bufferA, bufferB)
}

/**
 * Run a harmless database read so Supabase Free projects stay active.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim()
  if (!cronSecret) {
    return NextResponse.json({ error: 'Cron secret is not configured' }, { status: 503 })
  }

  const authorization = request.headers.get('authorization')
  if (!authorization || !safeEqual(authorization, `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await prisma.$queryRaw`SELECT 1 AS alive`

    return NextResponse.json({ success: true })
  } catch (error) {
    captureServerException(error, {
      route: '/api/cron/supabase-keepalive'
    })

    return NextResponse.json({ error: 'Supabase keepalive failed' }, { status: 503 })
  }
}
