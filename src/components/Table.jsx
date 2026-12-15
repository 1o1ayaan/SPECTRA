import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table'
import { ChevronLeft, ChevronRight, ArrowDown, ArrowUp, Columns3 } from 'lucide-react'
import { Btn, Menu, Empty, Select } from './ui'
import { useMemory } from '../services/workspace'
import { useState, useEffect } from 'react'
export default function Table({
  rows,
  cols,
  open,
  bulk,
  id = 'table',
  custom = false,
  limit = 12,
  compact = false,
}) {
  const [sorting, onSortingChange] = useMemory(id + 'sort', []),
    [pagination, onPaginationChange] = useMemory(id + 'page', { pageIndex: 0, pageSize: limit }),
    [columnVisibility, onColumnVisibilityChange] = useMemory(id + 'cols', {}),
    [rowSelection, onRowSelectionChange] = useState({})
  const columns = cols.map(([header, key, cell]) => ({
    id: header || 'actions',
    header,
    accessorFn: typeof key === 'function' ? key : (r) => r[key],
    cell: (info) => (cell ? cell(info.row.original) : info.getValue()),
    enableSorting: !!key,
  }))
  if (bulk)
    columns.unshift({
      id: 'select',
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Select page"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.getIsSelected()}
          aria-label={'Select ' + row.id}
          onChange={row.getToggleSelectedHandler()}
        />
      ),
    })
  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (r) => r.id,
    state: { sorting, pagination, columnVisibility, rowSelection },
    onSortingChange,
    onPaginationChange,
    onColumnVisibilityChange,
    onRowSelectionChange,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  })
  let selected = table.getSelectedRowModel().rows.map((r) => r.original),
    pages = table.getPageCount()
  useEffect(() => {
    if (pagination.pageIndex >= Math.max(1, pages)) table.firstPage()
  }, [pages, pagination.pageIndex])
  return (
    <div className="tablewrap">
      {(custom || selected.length > 0) && (
        <div className="bar tabletools">
          <div className="row">
            {!selected.length && <span>{rows.length} records</span>}
            {selected.length > 0 && (
              <>
                {selected.length} selected {bulk(selected, () => onRowSelectionChange({}))}
                <Btn onClick={() => onRowSelectionChange({})}>Clear</Btn>
              </>
            )}
          </div>
          {custom && (
            <Menu
              items={table
                .getAllLeafColumns()
                .slice(bulk ? 2 : 1)
                .filter((c) => !['Assessment ID', 'Time'].includes(c.id))
                .map((c) => [(c.getIsVisible() ? 'Hide ' : 'Show ') + c.id, () => c.toggleVisibility()])}
            >
              <button className="btn">
                <Columns3 />
                Columns
              </button>
            </Menu>
          )}
        </div>
      )}
      <div className="tablebox">
        <table>
          <thead>
            <tr>
              {table.getHeaderGroups()[0].headers.map((h) => (
                <th key={h.id} data-col={h.column.id}>
                  {h.column.getCanSort() ? (
                    <button onClick={h.column.getToggleSortingHandler()}>
                      {h.id}
                      {h.column.getIsSorted() === 'desc' ? (
                        <ArrowDown />
                      ) : h.column.getIsSorted() ? (
                        <ArrowUp />
                      ) : null}
                    </button>
                  ) : (
                    flexRender(h.column.columnDef.header, h.getContext())
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                data-click={!!open}
                tabIndex={open ? 0 : undefined}
                onKeyDown={(e) =>
                  e.target === e.currentTarget && e.key === 'Enter' && open?.(row.original)
                }
                onClick={(e) =>
                  e.currentTarget.contains(e.target) &&
                  !e.target.closest('button,a,input,select,label') &&
                  open?.(row.original)
                }
              >
                {row.getVisibleCells().map((c) => (
                  <td key={c.id} data-col={c.column.id}>
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length ? (
        <Empty />
      ) : !table.getRowModel().rows.length ? (
        <Btn onClick={() => table.firstPage()}>Return to first page</Btn>
      ) : null}
      {!compact && (
        <div className="bar pager">
          <span>{rows.length} records</span>
          <div className="row">
            <Select
              label="Page size"
              value={pagination.pageSize}
              onChange={(v) => table.setPageSize(+v)}
              options={[12, 25, 50, 100].map((n) => [n, n + ' / page'])}
            />
            <Btn
              icon={ChevronLeft}
              label="Previous page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            />
            {pagination.pageIndex + 1} / {pages || 1}
            <Btn
              icon={ChevronRight}
              label="Next page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            />
          </div>
        </div>
      )}
    </div>
  )
}
