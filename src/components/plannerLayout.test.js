import { expect, it } from 'vitest'
import { plannerColumns } from './plannerLayout'

it('shares space only for overlapping blocks and reuses columns at exact boundaries', () => {
  const blocks = [
    { id: 'next', startMinutes: 690, endMinutes: 705 },
    { id: 'first', startMinutes: 600, endMinutes: 615 },
    { id: 'long', startMinutes: 600, endMinutes: 660 },
    { id: 'second', startMinutes: 615, endMinutes: 690 },
  ]
  expect(Object.fromEntries(plannerColumns(blocks))).toEqual({
    first: { column: 0, count: 2 },
    long: { column: 1, count: 2 },
    second: { column: 0, count: 2 },
    next: { column: 0, count: 1 },
  })
  expect(blocks[0].id).toBe('next')
})
