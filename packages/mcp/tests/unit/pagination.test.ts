import { decodeCursor, encodeCursor, paginate } from '../../src/utils/pagination'

describe('pagination', () => {
  describe('encodeCursor / decodeCursor', () => {
    it('round-trips cursor data', () => {
      const cursor = encodeCursor({ offset: 40 })
      expect(decodeCursor(cursor)).toEqual({ offset: 40 })
    })

    it('preserves optional fields', () => {
      const cursor = encodeCursor({ offset: 10, version: 'v2' })
      expect(decodeCursor(cursor)).toEqual({ offset: 10, version: 'v2' })
    })

    it('produces a base64 string', () => {
      const cursor = encodeCursor({ offset: 0 })
      expect(cursor).toBe(Buffer.from('{"offset":0}').toString('base64'))
    })

    it('returns null for non-base64 garbage that does not parse as JSON', () => {
      expect(decodeCursor('!!!not-valid!!!')).toBeNull()
    })

    it('returns null when decoded JSON lacks an offset key', () => {
      const cursor = Buffer.from(JSON.stringify({ version: 'v1' })).toString('base64')
      expect(decodeCursor(cursor)).toBeNull()
    })

    it('returns null when offset is not a number', () => {
      const cursor = Buffer.from(JSON.stringify({ offset: 'ten' })).toString('base64')
      expect(decodeCursor(cursor)).toBeNull()
    })

    it('returns null when decoded value is not an object', () => {
      const cursor = Buffer.from(JSON.stringify(42)).toString('base64')
      expect(decodeCursor(cursor)).toBeNull()
    })

    it('returns null for null decoded value', () => {
      const cursor = Buffer.from(JSON.stringify(null)).toString('base64')
      expect(decodeCursor(cursor)).toBeNull()
    })
  })

  describe('paginate', () => {
    const items = Array.from({ length: 50 }, (_, i) => i)

    it('returns the first page with default limit and a next cursor', () => {
      const result = paginate(items)
      expect(result.items).toHaveLength(20)
      expect(result.items[0]).toBe(0)
      expect(result.totalCount).toBe(50)
      expect(result.nextCursor).toBeDefined()
    })

    it('follows the next cursor to the subsequent page', () => {
      const first = paginate(items, { limit: 20 })
      const second = paginate(items, { limit: 20, cursor: first.nextCursor })
      expect(second.items[0]).toBe(20)
      expect(second.items).toHaveLength(20)
    })

    it('omits nextCursor on the final page', () => {
      const last = paginate(items, { limit: 20, cursor: encodeCursor({ offset: 40 }) })
      expect(last.items).toHaveLength(10)
      expect(last.nextCursor).toBeUndefined()
    })

    it('caps the limit at maxLimit', () => {
      const result = paginate(items, { limit: 1000, maxLimit: 25 })
      expect(result.items).toHaveLength(25)
    })

    it('enforces a minimum limit of 1', () => {
      const result = paginate(items, { limit: 0 })
      expect(result.items).toHaveLength(1)
    })

    it('treats a negative limit as 1', () => {
      const result = paginate(items, { limit: -5 })
      expect(result.items).toHaveLength(1)
    })

    it('ignores an invalid cursor and starts from the beginning', () => {
      const result = paginate(items, { limit: 5, cursor: 'not-a-real-cursor' })
      expect(result.items[0]).toBe(0)
      expect(result.items).toHaveLength(5)
    })

    it('handles an empty list', () => {
      const result = paginate([], { limit: 10 })
      expect(result.items).toEqual([])
      expect(result.totalCount).toBe(0)
      expect(result.nextCursor).toBeUndefined()
    })
  })
})
