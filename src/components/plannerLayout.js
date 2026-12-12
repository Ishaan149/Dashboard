// Blocks that overlap share a row of columns. Reuse a column as soon as it ends.
export function plannerColumns(blocks) {
  const sorted = [...blocks].sort((a, b) => a.startMinutes - b.startMinutes)
  const positions = new Map()
  let groupStart = 0
  while (groupStart < sorted.length) {
    const ends = []
    let groupEnd = sorted[groupStart].endMinutes
    let i = groupStart
    do {
      const block = sorted[i++]
      const free = ends.findIndex(end => end <= block.startMinutes)
      const column = free === -1 ? ends.length : free
      ends[column] = block.endMinutes
      groupEnd = Math.max(groupEnd, block.endMinutes)
      positions.set(block.id, { column })
    } while (i < sorted.length && sorted[i].startMinutes < groupEnd)

    for (; groupStart < i; groupStart++) {
      positions.get(sorted[groupStart].id).count = ends.length
    }
  }
  return positions
}
