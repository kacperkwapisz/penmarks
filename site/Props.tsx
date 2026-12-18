import type { PropRow } from '@/snippets';

export function Props({ title, rows }: { title: string; rows: PropRow[] }) {
  return (
    <div className="props">
      <h3>{title}</h3>
      <dl>
        {rows.map((row) => (
          <div key={row.name} className="prop">
            <dt>{row.name}</dt>
            <dd>{row.description}</dd>
            {row.fallback && <dd className="prop-default">{row.fallback}</dd>}
          </div>
        ))}
      </dl>
    </div>
  );
}
