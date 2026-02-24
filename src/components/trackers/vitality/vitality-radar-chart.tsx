"use client";

import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { VitalityHistoryEntry } from "./vitality-history";

interface VitalityRadarChartProps {
  entry: VitalityHistoryEntry | undefined;
}

export function VitalityRadarChart({ entry }: VitalityRadarChartProps) {
  if (!entry) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Vitality Radar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-muted-foreground">
              No vitality data for the selected week. Log your scores above to
              see your wellness radar.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const radarData = [
    { category: "Sleep", value: entry.sleep ?? 0, fullMark: 10 },
    { category: "Mood", value: entry.mood ?? 0, fullMark: 10 },
    { category: "Skin", value: entry.skin ?? 0, fullMark: 10 },
    { category: "Digestion", value: entry.digestion ?? 0, fullMark: 10 },
    { category: "Pain", value: entry.pain ?? 0, fullMark: 10 },
    { category: "Stress Mgmt", value: entry.stressManagement ?? 0, fullMark: 10 },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vitality Radar</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid
                stroke="hsl(var(--border))"
                strokeDasharray="3 3"
              />
              <PolarAngleAxis
                dataKey="category"
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 10]}
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickCount={6}
              />
              <Radar
                name="Vitality"
                dataKey="value"
                stroke="hsl(var(--primary))"
                fill="hsl(var(--primary))"
                fillOpacity={0.2}
                strokeWidth={2}
                dot={{ r: 4, fill: "hsl(var(--primary))" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "13px",
                }}
                labelStyle={{ fontWeight: 600, marginBottom: "4px" }}
                formatter={(value: number | undefined) => [value ?? 0, "Score"]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
