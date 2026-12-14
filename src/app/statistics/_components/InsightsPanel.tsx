import type { StatsInsight } from "@/lib/statistics";
import { AlertTriangle, Sparkles, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TONE_META: Record<StatsInsight["tone"], { Icon: typeof Sparkles; className: string }> = {
  positive: { Icon: TrendingUp, className: "text-emerald-500" },
  attention: { Icon: AlertTriangle, className: "text-amber-500" },
  neutral: { Icon: Sparkles, className: "text-muted-foreground" },
};

interface InsightsPanelProps {
  insights: StatsInsight[];
}

const InsightsPanel = ({ insights }: InsightsPanelProps) => (
  <Card>
    <CardHeader className="pb-2">
      <CardTitle className="text-base font-semibold">Feedback</CardTitle>
      <p className="text-sm text-muted-foreground">What your numbers suggest</p>
    </CardHeader>
    <CardContent className="flex flex-col gap-3">
      {insights.map((insight) => {
        const { Icon, className } = TONE_META[insight.tone];
        return (
          <div key={insight.text} className="flex items-start gap-2.5">
            <Icon size={18} className={`mt-0.5 shrink-0 ${className}`} />
            <p className="text-sm text-muted-foreground">{insight.text}</p>
          </div>
        );
      })}
    </CardContent>
  </Card>
);

export default InsightsPanel;
