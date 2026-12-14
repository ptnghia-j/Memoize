import type { DayBucket } from "@/lib/statistics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CHART_WIDTH = 448;
const CHART_HEIGHT = 150;
const PLOT_TOP = 16;
const PLOT_BOTTOM = 110;
const BAR_WIDTH = 20;
const BAR_COUNT = 14;
// Derive the gap from the fixed width so the bars always span the chart.
const BAR_GAP = (CHART_WIDTH - BAR_COUNT * BAR_WIDTH) / (BAR_COUNT - 1);
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

interface ReviewsPerDayChartProps {
  buckets: DayBucket[];
  counts: number[];
}

// Server-rendered SVG bars — no client charting dependency.
const ReviewsPerDayChart = ({ buckets, counts }: ReviewsPerDayChartProps) => {
  const max = Math.max(...counts);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Reviews per day</CardTitle>
        <p className="text-sm text-muted-foreground">Last 14 days</p>
      </CardHeader>
      <CardContent>
        {max === 0 ? (
          <p className="text-sm text-muted-foreground py-12 text-center">
            No reviews in the last two weeks yet — your daily counts will appear here.
          </p>
        ) : (
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            className="w-full"
            role="img"
            aria-label={`Reviews per day over the last 14 days, peaking at ${max} on ${buckets[counts.indexOf(max)].label}`}
          >
            {counts.map((count, index) => {
              const x = index * (BAR_WIDTH + BAR_GAP);
              const height = (count / max) * PLOT_HEIGHT;
              const y = PLOT_BOTTOM - height;
              return (
                <g key={buckets[index].start.toISOString()}>
                  <title>{`${buckets[index].label}: ${count} review${count === 1 ? "" : "s"}`}</title>
                  <rect
                    x={x}
                    y={y}
                    width={BAR_WIDTH}
                    height={Math.max(height, count === 0 ? 0 : 2)}
                    rx={3}
                    className="fill-primary"
                  />
                  {count > 0 && (
                    <text x={x + BAR_WIDTH / 2} y={y - 4} textAnchor="middle" className="fill-muted-foreground text-[9px]">
                      {count}
                    </text>
                  )}
                  {index % 2 === 0 && (
                    <text x={x + BAR_WIDTH / 2} y={PLOT_BOTTOM + 16} textAnchor="middle" className="fill-muted-foreground text-[9px]">
                      {buckets[index].label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </CardContent>
    </Card>
  );
};

export default ReviewsPerDayChart;
