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
import type { VitalityTrendPoint } from "@/lib/tracking/dashboard";

interface VitalityTrendCardProps {
  data: VitalityTrendPoint[];
}

const CATEGORY_COLORS: Record<string, string> = {
  sleep: "hsl(221 83% 53%)",
  mood: "hsl(262 83% 58%)",
  skin: "hsl(330 81% 60%)",
  digestion: "hsl(142 76% 36%)",
  pain: "hsl(25 95% 53%)",
  stress_management: "hsl(47 96% 53%)",
};

const CATEGORY_NAMES: Record<string, string> = {
  sleep: "Sleep",
  mood: "Mood",
  skin: "Skin",
  digestion: "Digestion",
  pain: "Pain",
  stress_management: "Stress Mgmt",
};

function formatShortWeek(weekOf: string): string {
  const date = new Date(weekOf + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function EmptyState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Vitality Trends</CardTitle>
        <CardDescription>Wellness category scores over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-12" role="status">
          <p className="text-sm text-muted-foreground">
            No vitality data yet. Complete weekly assessments to see category
            trends.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function VitalityTrendCard({ data }: VitalityTrendCardProps) {
  if (data.length === 0) {
    return <EmptyState />;
  }

  const chartData = data.map((point) => ({
    week: formatShortWeek(point.week_of),
    sleep: point.sleep ?? 0,
    mood: point.mood ?? 0,
    skin: point.skin ?? 0,
    digestion: point.digestion ?? 0,
    pain: point.pain ?? 0,
    stress_management: point.stress_management ?? 0,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vitality Trends</CardTitle>
        <CardDescription>Wellness category scores over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[350px] w-full" role="img" aria-label="Vitality trend chart">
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
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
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
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {Object.entries(CATEGORY_COLORS).map(([key, color]) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={color}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  name={CATEGORY_NAMES[key]}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        {data.length === 1 && (
          <p className="mt-2 text-xs text-muted-foreground text-center">
            Only one data point. Add more assessments to see trends over time.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
