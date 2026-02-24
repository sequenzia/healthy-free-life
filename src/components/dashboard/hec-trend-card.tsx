"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { HecTrendPoint } from "@/lib/tracking/dashboard";

interface HecTrendCardProps {
  data: HecTrendPoint[];
}

function formatShortWeek(weekOf: string): string {
  const date = new Date(weekOf + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function EmptyState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>HEC Trend</CardTitle>
        <CardDescription>Hunger, Energy, and Cravings over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-12" role="status">
          <p className="text-sm text-muted-foreground">
            No HEC data yet. Complete a weekly assessment to see your trend.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function HecTrendCard({ data }: HecTrendCardProps) {
  if (data.length === 0) {
    return <EmptyState />;
  }

  const chartData = data.map((point) => ({
    week: formatShortWeek(point.week_of),
    total: point.total_hec ?? 0,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>HEC Trend</CardTitle>
        <CardDescription>Hunger, Energy, and Cravings over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full" role="img" aria-label="HEC trend line chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="week"
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
              />
              <YAxis
                domain={[0, 30]}
                ticks={[0, 5, 10, 15, 20, 25, 30]}
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "13px",
                }}
                labelStyle={{ fontWeight: 600, marginBottom: "4px" }}
              />
              <ReferenceLine
                y={15}
                stroke="hsl(var(--destructive))"
                strokeDasharray="6 4"
                label={{
                  value: "15 - Good",
                  position: "insideTopRight",
                  fontSize: 11,
                  fill: "hsl(var(--destructive))",
                }}
              />
              <ReferenceLine
                y={20}
                stroke="hsl(142.1 76.2% 36.3%)"
                strokeDasharray="6 4"
                label={{
                  value: "20 - Great",
                  position: "insideTopRight",
                  fontSize: 11,
                  fill: "hsl(142.1 76.2% 36.3%)",
                }}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="hsl(var(--primary))"
                strokeWidth={2.5}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                name="Total HEC"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {data.length === 1 && (
          <p className="mt-2 text-xs text-muted-foreground text-center">
            Only one data point. Add more assessments to see your trend over time.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
