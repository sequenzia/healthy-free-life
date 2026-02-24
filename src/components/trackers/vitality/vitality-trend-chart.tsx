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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { VitalityHistoryEntry } from "./vitality-history";

interface VitalityTrendChartProps {
  entries: VitalityHistoryEntry[];
}

const CATEGORY_COLORS: Record<string, string> = {
  sleep: "hsl(221 83% 53%)",
  mood: "hsl(262 83% 58%)",
  skin: "hsl(330 81% 60%)",
  digestion: "hsl(142 76% 36%)",
  pain: "hsl(25 95% 53%)",
  stressManagement: "hsl(47 96% 53%)",
};

const CATEGORY_NAMES: Record<string, string> = {
  sleep: "Sleep",
  mood: "Mood",
  skin: "Skin",
  digestion: "Digestion",
  pain: "Pain",
  stressManagement: "Stress Mgmt",
};

function formatShortWeek(weekOf: string): string {
  const date = new Date(weekOf + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function VitalityTrendChart({ entries }: VitalityTrendChartProps) {
  if (entries.length === 0) {
    return null;
  }

  const chartData = [...entries]
    .reverse()
    .map((entry) => ({
      week: formatShortWeek(entry.weekOf),
      sleep: entry.sleep ?? 0,
      mood: entry.mood ?? 0,
      skin: entry.skin ?? 0,
      digestion: entry.digestion ?? 0,
      pain: entry.pain ?? 0,
      stressManagement: entry.stressManagement ?? 0,
    }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Category Trends</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[350px] w-full">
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
              <Legend
                wrapperStyle={{ fontSize: "12px" }}
              />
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
      </CardContent>
    </Card>
  );
}
