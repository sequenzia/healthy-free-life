"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import type { BodyMeasurementResponse } from "@/lib/tracking/body-measurement";
import { formatWeekLabel } from "./week-selector";

interface MeasurementChartsProps {
  measurements: BodyMeasurementResponse[];
}

interface ChartDataPoint {
  weekOf: string;
  label: string;
  weight: number | null;
  totalInches: number | null;
}

export function MeasurementCharts({
  measurements,
}: MeasurementChartsProps) {
  if (measurements.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Progress Charts</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Charts will appear after you have at least 2 weeks of data.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Reverse to chronological order for charts
  const chartData: ChartDataPoint[] = [...measurements]
    .reverse()
    .map((m) => ({
      weekOf: m.week_of,
      label: formatWeekLabel(m.week_of),
      weight: m.weight,
      totalInches: m.total_inches,
    }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Progress Charts</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="weight">
          <TabsList>
            <TabsTrigger value="weight">Weight</TabsTrigger>
            <TabsTrigger value="inches">Total Inches</TabsTrigger>
          </TabsList>
          <TabsContent value="weight" className="pt-4">
            <TrendChart
              data={chartData}
              dataKey="weight"
              color="#2563eb"
              unit=" lbs"
              label="Weight"
            />
          </TabsContent>
          <TabsContent value="inches" className="pt-4">
            <TrendChart
              data={chartData}
              dataKey="totalInches"
              color="#16a34a"
              unit=" in"
              label="Total Inches"
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

interface TrendChartProps {
  data: ChartDataPoint[];
  dataKey: "weight" | "totalInches";
  color: string;
  unit: string;
  label: string;
}

function TrendChart({ data, dataKey, color, unit, label }: TrendChartProps) {
  // Filter to entries that have data for this field
  const filtered = data.filter((d) => d[dataKey] !== null);

  if (filtered.length < 2) {
    return (
      <p className="text-sm text-muted-foreground">
        Not enough {label.toLowerCase()} data to chart (need at least 2 entries).
      </p>
    );
  }

  // Compute domain with padding
  const values = filtered.map((d) => d[dataKey] as number);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = Math.max((max - min) * 0.1, 1);

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={filtered}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[
              Math.floor(min - padding),
              Math.ceil(max + padding),
            ]}
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={50}
          />
          <Tooltip
            formatter={(value: number | undefined) =>
              value !== undefined ? [`${value}${unit}`, label] : ["--", label]
            }
            labelStyle={{ fontWeight: 600 }}
            contentStyle={{
              borderRadius: "8px",
              border: "1px solid #e5e7eb",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2}
            dot={{ fill: color, r: 4 }}
            activeDot={{ r: 6 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
