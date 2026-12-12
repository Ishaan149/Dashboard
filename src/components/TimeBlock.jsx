import styles from './DayPlanner.module.css'

export default function TimeBlock({ block, categories, isSelected, onResizeStart, onDragStart, pixelsPerMin, startHour }) {
  const top    = (block.startMinutes - startHour * 60) * pixelsPerMin
  const height = Math.max((block.endMinutes - block.startMinutes) * pixelsPerMin, 20)
  const cat    = categories.find(c => c.id === block.category) ?? categories[0]
  const color  = cat?.color ?? 'oklch(0.72 0.085 160)'

  return (
    <div
      className={isSelected ? `${styles.timeBlock} ${styles.timeBlockSelected}` : styles.timeBlock}
      onMouseDown={(e) => { if (e.button !== 0) return; onDragStart(e, block.id) }}
      style={{
        '--cat-color': color,
        position: 'absolute',
        top:    `${top}px`,
        height: `${height}px`,
        left:   '68px',
        right:  '12px',
        padding: '4px 8px',
        cursor: 'grab',
        boxSizing: 'border-box',
        overflow: 'hidden',
        zIndex: isSelected ? 2 : 1,
        userSelect: 'none',
      }}
    >
      <div className={styles.timeBlockStripe} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '3px' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0, paddingTop: '2px', paddingLeft: '5px' }}>
        <span className={styles.timeBlockLabel} style={{
          fontSize: '13.5px',
          fontWeight: 500,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {block.label || cat?.label || 'Untitled'}
        </span>
      </div>

      <div
        onMouseDown={(e) => { if (e.button !== 0) return; e.stopPropagation(); onResizeStart(e, block.id) }}
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '8px',
          cursor: 'ns-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className={styles.timeBlockGrip} style={{ width: 24, height: 2, borderRadius: 1 }} />
      </div>
    </div>
  )
}
