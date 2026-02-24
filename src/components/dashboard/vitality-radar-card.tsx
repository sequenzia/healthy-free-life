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
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { VitalityLatest } from "@/lib/tracking/dashboard";

interface VitalityRadarCardProps {
  data: VitalityLatest | null;
}

function EmptyState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Vitality Radar</CardTitle>
        <CardDescription>Latest wellness scores at a glance</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-12" role="status">
          <p className="text-sm text-muted-foreground">
            No vitality data yet. Complete a weekly assessment with vitality
            scores to see your radar.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function VitalityRadarCard({ data }: VitalityRadarCardProps) {
  if (!data) {
    return <EmptyState />;
  }

  const radarData = [
    { category: "Sleep", value: data.sleep ?? 0, fullMark: 10 },
    { category: "Mood", value: data.mood ?? 0, fullMark: 10 },
    { category: "Skin", value: data.skin ?? 0, fullMark: 10 },
    { category: "Digestion", value: data.digestion ?? 0, fullMark: 10 },
    { category: "Pain", value: data.pain ?? 0, fullMark: 10 },
    { category: "Stress Mgmt", value: data.stress_management ?? 0, fullMark: 10 },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vitality Radar</CardTitle>
        <CardDescription>Latest wellness scores at a glance</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full" role="img" aria-label="Vitality radar chart">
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
