import type { GradeKey } from "@/lib/statistics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const GRADE_ROWS: Array<{ key: GradeKey; label: string; barClass: string }> = [
  { key: "again", label: "Again", barClass: "bg-red-500" },
  { key: "hard", label: "Hard", barClass: "bg-orange-400" },
  { key: "good", label: "Good", barClass: "bg-emerald-500" },
  { key: "easy", label: "Easy", barClass: "bg-sky-500" },
];

interface GradeDistributionProps {
  distribution: Record<GradeKey, number>;
}

// Div-based bars scale better in a narrow column than SVG does here.
const GradeDistribution = ({ distribution }: GradeDistributionProps) => {
  const max = Math.max(...GRADE_ROWS.map((row) => distribution[row.key]));

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Grade distribution</CardTitle>
        <p className="text-sm text-muted-foreground">All-time self-grades</p>
      </CardHeader>
      <CardContent className="flex flex-col justify-center gap-3 flex-1">
        {GRADE_ROWS.map((row) => {
          const count = distribution[row.key];
          const width = max === 0 ? 0 : (count / max) * 100;
          return (
            <div key={row.key} className="flex items-center gap-3" aria-label={`${count} cards graded ${row.label.toLowerCase()}`}>
              <span className="w-12 text-sm text-muted-foreground">{row.label}</span>
              <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                <div className={`h-full rounded-full ${row.barClass}`} style={{ width: `${width}%` }} />
              </div>
              <span className="w-8 text-sm font-semibold text-right tabular-nums">{count}</span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default GradeDistribution;
