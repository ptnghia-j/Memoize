"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatisticsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// Route-level error boundary: any failure (offline, 5xx) offers a retry, and a
// way back to the dashboard.
const StatisticsError = ({ error, reset }: StatisticsErrorProps) => (
  <div className="max-w-7xl mx-auto">
    <h2 className="text-3xl font-bold tracking-tighter">Statistics</h2>
    <Card className="mt-4">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Something went wrong loading your statistics.</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">
          This is usually a connection or server issue. Try again, or head back to your dashboard.
        </p>
        <div className="flex gap-2">
          <Button onClick={reset}>Try again</Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
        {error.digest && <p className="text-xs text-muted-foreground">Error reference: {error.digest}</p>}
      </CardContent>
    </Card>
  </div>
);

export default StatisticsError;
