import type { Standing } from "@/lib/games/types";

const columns: { label: string; title: string; value: (row: Standing) => string | number }[] = [
  { label: "W", title: "Wins", value: (row) => row.wins },
  { label: "L", title: "Losses", value: (row) => row.losses },
  { label: "Pct", title: "Win percentage", value: (row) => row.winPct.toFixed(3).replace(/^0/, "") },
  { label: "GB", title: "Games behind the conference leader", value: (row) => row.gamesBack ?? "-" },
  { label: "Home", title: "Home record", value: (row) => row.home ?? "-" },
  { label: "Road", title: "Road record", value: (row) => row.road ?? "-" },
  { label: "L10", title: "Last ten games", value: (row) => row.lastTen ?? "-" },
  { label: "Streak", title: "Current streak", value: (row) => row.streak ?? "-" },
];

export function StandingsTable({ title, rows }: { title: string; rows: Standing[] }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-3xl">{title}</h2>
      <div
        className="overflow-x-auto rounded-lg border border-line bg-card"
        tabIndex={0}
        role="region"
        aria-label={`${title} table, scrolls sideways`}
      >
        <table className="w-full text-right tabular-nums">
          <thead className="text-sm text-muted">
            <tr>
              <th scope="col" className="sticky left-0 bg-card px-3 py-2 text-left font-normal">
                Team
              </th>
              {columns.map((column) => (
                <th key={column.label} scope="col" className="px-3 py-2 font-normal">
                  <abbr title={column.title} className="no-underline">
                    {column.label}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.team.id} className="border-t border-line">
                <th
                  scope="row"
                  className="sticky left-0 max-w-44 bg-card px-3 py-2 text-left font-semibold sm:max-w-none"
                >
                  <span className="mr-2 inline-block w-5 text-right font-normal text-muted">{index + 1}</span>
                  <span className="sm:hidden">
                    <abbr title={row.team.name} className="no-underline">
                      {row.team.initials}
                    </abbr>
                  </span>
                  <span className="hidden sm:inline">{row.team.name}</span>
                </th>
                {columns.map((column) => (
                  <td key={column.label} className="px-3 py-2 whitespace-nowrap">
                    {column.value(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
