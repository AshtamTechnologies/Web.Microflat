/**
 * Table primitives — thin, reusable wrappers.
 *
 * Exports:
 *   TableContainer  — horizontally scrollable wrapper
 *   Th              — header cell with hover & dragging resize handle
 *   Td              — data cell with comfortable padding
 */

/**
 * TableContainer — wraps <table> in an overflow-x-auto scroll box with fixed layout support.
 */
export function TableContainer({
  children,
  className = '',
  tableStyle,
  tableClassName = '',
}) {
  const hasCustomLayout =
    tableClassName.includes('table-auto') || tableClassName.includes('table-fixed');

  return (
    <div
      className={[
        'w-full overflow-x-auto rounded-card border border-border bg-bg',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <table
        style={tableStyle}
        className={[
          'w-full text-sm text-left border-collapse',
          !hasCustomLayout ? 'table-fixed' : '',
          tableClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </table>
    </div>
  );
}

/**
 * Th — <th> wrapper.
 *
 * Props:
 *   colSpan, style   — forwarded
 *   isResizing       — boolean, renders active dragging resize bar
 *   resizeHandler    — onMouseDown/onTouchStart handler for column resize
 *   children
 */
export function Th({
  children,
  style,
  isResizing = false,
  resizeHandler,
  className = '',
  ...rest
}) {
  return (
    <th
      className={[
        'relative select-none group/th',
        'px-4 sm:px-5 py-3 sm:py-3.5',
        'text-xs font-semibold uppercase tracking-wider text-text-muted',
        'border-b border-border bg-surface',
        'whitespace-nowrap overflow-hidden',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      {...rest}
    >
      <div className="w-full min-w-0">
        {children}
      </div>

      {/* Hit area drag bar centered over the cell boundary */}
      {resizeHandler && (
        <span
          onMouseDown={resizeHandler}
          onTouchStart={resizeHandler}
          title="Drag to resize column"
          className="absolute right-0 top-0 h-full w-4 -mr-2 cursor-col-resize select-none touch-none z-10 flex items-center justify-center group/resize"
          aria-hidden="true"
        >
          <span
            className={[
              'h-full transition-colors duration-100',
              isResizing
                ? 'w-[3px] bg-primary shadow-xs'
                : 'w-[2px] bg-transparent group-hover/th:bg-border/80 hover:bg-primary',
            ].join(' ')}
          />
        </span>
      )}
    </th>
  );
}

/**
 * Td — <td> wrapper.
 */
export function Td({ children, style, className = '', ...rest }) {
  return (
    <td
      className={[
        'px-4 sm:px-5 py-3 sm:py-3.5',
        'text-sm text-text',
        'align-middle whitespace-nowrap overflow-hidden border-b border-border/70',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      {...rest}
    >
      {children}
    </td>
  );
}
