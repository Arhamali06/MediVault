import { Icon } from '../../patient/icons/Icon';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  /** What is counted, such as "patients". */
  noun: string;
  onChange: (page: number) => void;
  /** Only previous / next buttons, for narrow columns. */
  compact?: boolean;
}

function pageList(page: number, pages: number): (number | string)[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, index) => index + 1);
  if (page <= 3) return [1, 2, 3, 'gap-end', pages];
  if (page >= pages - 2) return [1, 'gap-start', pages - 2, pages - 1, pages];
  return [1, 'gap-start', page, 'gap-end', pages];
}

export function Pagination({ page, pageSize, total, noun, onChange, compact }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total ? (page - 1) * pageSize + 1 : 0;
  return (
    <div className="d-pager">
      <span>
        Showing {first}-{Math.min(page * pageSize, total)} of {total} {noun}
      </span>
      {pages > 1 && (
        <nav aria-label={`Pages of ${noun}`}>
          <button
            type="button"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => onChange(page - 1)}
          >
            <Icon name="left" />
          </button>
          {!compact &&
            pageList(page, pages).map((item) =>
              typeof item === 'number' ? (
                <button
                  key={item}
                  type="button"
                  className={item === page ? 'on' : undefined}
                  aria-current={item === page ? 'page' : undefined}
                  onClick={() => onChange(item)}
                >
                  {item}
                </button>
              ) : (
                <span key={item}>...</span>
              ),
            )}
          <button
            type="button"
            aria-label="Next page"
            disabled={page === pages}
            onClick={() => onChange(page + 1)}
          >
            <Icon name="chv" />
          </button>
        </nav>
      )}
    </div>
  );
}

/** Rows of one page. A page that no longer exists (after filtering) falls back to the last one. */
export function paginate<T>(items: T[], page: number, pageSize: number) {
  const current = Math.min(page, Math.max(1, Math.ceil(items.length / pageSize)));
  return { current, rows: items.slice((current - 1) * pageSize, current * pageSize) };
}
