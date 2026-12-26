import { useState, type ReactNode } from 'react';
import { ROWS_PER_PAGE } from '../../../context/adminPersistence';
import { useAdmin } from '../../../context/AdminStore';
import { EmptyState } from '../../doctor/ui/Bits';
import { Pagination, paginate } from '../../doctor/ui/Pagination';
import { Dropdown } from '../../patient/ui/Dropdown';

export interface Column<T> {
  label: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  /** What is counted, such as "users". */
  noun: string;
  columns: Column<T>[];
  rows: T[];
  /** Buttons at the end of a row. */
  actions: (row: T) => ReactNode;
  empty: string;
  onClearFilters?: () => void;
  selection?: { ids: string[]; onChange: (ids: string[]) => void; nameOf: (row: T) => string };
}

/**
 * Table with pages. Give it a `key` made of the filters, so it starts at page 1 when they change.
 */
export function DataTable<T extends { id: string }>(props: DataTableProps<T>) {
  const { columns, selection, noun } = props;
  const { preferences, setPreference } = useAdmin();
  const [page, setPage] = useState(1);
  const pageSize = preferences.rowsPerPage;
  const { current, rows } = paginate(props.rows, page, pageSize);
  const ids = selection?.ids ?? [];
  const allOnPage = rows.length > 0 && rows.every((row) => ids.includes(row.id));
  const toggle = (rowIds: string[], on: boolean) =>
    selection?.onChange(
      on ? [...new Set([...ids, ...rowIds])] : ids.filter((id) => !rowIds.includes(id)),
    );

  return (
    <div className="card d-table-card a-table-card">
      <div className="d-table-wrap">
        <table className="d-table a-table">
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={column.label}>
                  {index === 0 && selection ? (
                    <label className="a-check">
                      <input
                        type="checkbox"
                        aria-label={`Select all ${noun} on this page`}
                        checked={allOnPage}
                        onChange={(event) =>
                          toggle(
                            rows.map((row) => row.id),
                            event.target.checked,
                          )
                        }
                      />
                      {column.label}
                    </label>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={ids.includes(row.id) ? 'on' : undefined}>
                {columns.map((column, index) => (
                  <td key={column.label} data-label={index ? column.label : undefined}>
                    {index === 0 && selection ? (
                      <div className="a-check">
                        <input
                          type="checkbox"
                          aria-label={`Select ${selection.nameOf(row)}`}
                          checked={ids.includes(row.id)}
                          onChange={(event) => toggle([row.id], event.target.checked)}
                        />
                        {column.render(row)}
                      </div>
                    ) : (
                      column.render(row)
                    )}
                  </td>
                ))}
                <td>
                  <div className="d-cell-actions">{props.actions(row)}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <EmptyState text={props.empty}>
          {props.onClearFilters && (
            <button type="button" className="va" onClick={props.onClearFilters}>
              Clear filters
            </button>
          )}
        </EmptyState>
      )}
      <div className="a-table-foot">
        <div className="a-rows">
          Rows per page
          <Dropdown
            ariaLabel="Rows per page"
            value={String(pageSize)}
            options={ROWS_PER_PAGE.map((size) => ({ label: String(size), value: String(size) }))}
            onChange={(value) => {
              setPreference('rowsPerPage', Number(value));
              setPage(1);
            }}
          />
        </div>
        <Pagination
          page={current}
          pageSize={pageSize}
          total={props.rows.length}
          noun={noun}
          onChange={setPage}
        />
      </div>
    </div>
  );
}
