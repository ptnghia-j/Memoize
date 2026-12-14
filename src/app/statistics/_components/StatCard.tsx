import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number;
  Icon: LucideIcon;
}

const StatCard = ({ label, value, Icon }: StatCardProps) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
      <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      <Icon size={24} strokeWidth={2.5} />
    </CardHeader>
    <CardContent>
      <p className="text-3xl font-bold" aria-label={`${value} ${label.toLowerCase()}`}>
        {value}
      </p>
    </CardContent>
  </Card>
);

export default StatCard;
