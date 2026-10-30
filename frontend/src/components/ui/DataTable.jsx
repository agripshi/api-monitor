import { cx } from '../../lib/cx.js'
import styles from './DataTable.module.css'

/**
 * Generic semantic table driven by a `columns` configuration.
 * Each column: { key, header, render?(row), align?: 'start' | 'end', isRowHeader? }.
 * `getRowKey` must return a stable id (never the array index).
 */
export function DataTable({ caption, columns, rows, getRowKey, emptyState, captionHidden = true }) {
  if (rows.length === 0 && emptyState) return emptyState

  return (
    // tabIndex makes the scroll container reachable by keyboard on narrow screens.
    <div className={styles.wrapper} tabIndex={0} role="region" aria-label={caption}>
      <table className={styles.table}>
        <caption className={captionHidden ? 'visually-hidden' : styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={cx(column.align === 'end' && styles.end)}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => {
                const content = column.render ? column.render(row) : row[column.key]
                const className = cx(column.align === 'end' && styles.end)
                return column.isRowHeader ? (
                  <th key={column.key} scope="row" className={className}>
                    {content}
                  </th>
                ) : (
                  <td key={column.key} className={className}>
                    {content}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
