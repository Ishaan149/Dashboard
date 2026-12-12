import { formatMinutes } from '../utils/time'
import styles from './DayPlanner.module.css'

export default function TimeBlock({ block, position, categories, isSelected, onResizeStart, onDragStart, pixelsPerMin, startHour }) {
  const top = (block.startMinutes - startHour * 60) * pixelsPerMin
  const duration = block.endMinutes - block.startMinutes
  const cat = categories.find(c => c.id === block.category) ?? categories[0]
  const color = cat?.color ?? 'oklch(0.72 0.085 160)'
  const label = block.label || cat?.label || 'Untitled'

  const range = `${formatMinutes(block.startMinutes)} – ${formatMinutes(block.endMinutes)}`

  return (
    <div
      className={isSelected ? `${styles.timeBlock} ${styles.timeBlockSelected}` : styles.timeBlock}
      data-short={duration <= 15}
      data-overlap={position.count > 1}
      onMouseDown={(e) => { if (e.button !== 0) return; onDragStart(e, block.id) }}
      style={{
        '--cat-color': color,
        '--column': position.column,
        '--columns': position.count,
        top,
        height: duration * pixelsPerMin,
      }}
    >
      <div className={styles.timeBlockStripe} />
      <div className={styles.timeBlockContent}>
        <span className={styles.timeBlockLabel}>{label}</span>
        <span className={styles.timeBlockRange}>{range}</span>
      </div>
      <div
        className={styles.resizeHandle}
        onMouseDown={(e) => { if (e.button !== 0) return; e.stopPropagation(); onResizeStart(e, block.id) }}
      >
        <div className={styles.timeBlockGrip} />
      </div>
    </div>
  )
}
