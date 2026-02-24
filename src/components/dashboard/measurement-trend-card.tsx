"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MeasurementTrendPoint } from "@/lib/tracking/dashboard";

interface MeasurementTrendCardProps {
  data: MeasurementTrendPoint[];
}

function formatShortWeek(weekOf: string): string {
  const date = new Date(weekOf + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function EmptyState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Body Measurements</CardTitle>
        <CardDescription>Weight and total inches over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-12" role="status">
          <p className="text-sm text-muted-foreground">
            No measurement data yet. Log your body measurements to see trends.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function MeasurementTrendCard({ data }: MeasurementTrendCardProps) {
  if (data.length === 0) {
    return <EmptyState />;
  }

  const chartData = data.map((point) => ({
    week: formatShortWeek(point.week_of),
    weight: point.weight,
    totalInches: point.total_inches,
  }));

  // Compute domains with padding for both axes
  const weights = data.map((d) => d.weight).filter((w): w is number => w !== null);
  const inches = data.map((d) => d.total_inches).filter((i): i is number => i !== null);

  const weightMin = weights.length > 0 ? Math.min(...weights) : 0;
  const weightMax = weights.length > 0 ? Math.max(...weights) : 100;
  const weightPadding = Math.max((weightMax - weightMin) * 0.1, 2);

  const inchesMin = inches.length > 0 ? Math.min(...inches) : 0;
  const inchesMax = inches.length > 0 ? Math.max(...inches) : 100;
  const inchesPadding = Math.max((inchesMax - inchesMin) * 0.1, 2);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Body Measurements</CardTitle>
        <CardDescription>Weight and total inches over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full" role="img" aria-label="Body measurements dual axis chart">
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
                yAxisId="weight"
                orientation="left"
                domain={[
                  Math.floor(weightMin - weightPadding),
                  Math.ceil(weightMax + weightPadding),
                ]}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={50}
                label={{
                  value: "lbs",
                  angle: -90,
                  position: "insideLeft",
                  fontSize: 11,
                  fill: "hsl(221 83% 53%)",
                }}
              />
              <YAxis
                yAxisId="inches"
                orientation="right"
                domain={[
                  Math.floor(inchesMin - inchesPadding),
                  Math.ceil(inchesMax + inchesPadding),
                ]}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={50}
                label={{
                  value: "in",
                  angle: 90,
                  position: "insideRight",
                  fontSize: 11,
                  fill: "hsl(142 76% 36%)",
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "13px",
                }}
                labelStyle={{ fontWeight: 600, marginBottom: "4px" }}
                formatter={(value: number | undefined, name: string | undefined) => {
                  const displayName = name ?? "";
                  if (value === undefined || value === null) return ["--", displayName];
                  const unit = displayName === "Weight" ? " lbs" : " in";
                  return [`${value}${unit}`, displayName];
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line
                yAxisId="weight"
                type="monotone"
                dataKey="weight"
                stroke="hsl(221 83% 53%)"
                strokeWidth={2}
                dot={{ r: 4, fill: "hsl(221 83% 53%)" }}
                activeDot={{ r: 6 }}
                name="Weight"
                connectNulls
              />
              <Line
                yAxisId="inches"
                type="monotone"
                dataKey="totalInches"
                stroke="hsl(142 76% 36%)"
                strokeWidth={2}
                dot={{ r: 4, fill: "hsl(142 76% 36%)" }}
                activeDot={{ r: 6 }}
                name="Total Inches"
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {data.length === 1 && (
          <p className="mt-2 text-xs text-muted-foreground text-center">
            Only one data point. Add more measurements to see trends.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
