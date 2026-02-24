"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ScenarioDistribution {
  scenario1: number;
  scenario2: number;
  scenario3: number;
  scenario4: number;
}

interface ScenarioDistributionChartProps {
  distribution: ScenarioDistribution;
}

const SCENARIO_COLORS = [
  "hsl(142.1 76.2% 36.3%)", // green - Scenario 1
  "hsl(221.2 83.2% 53.3%)", // blue - Scenario 2
  "hsl(47.9 95.8% 53.1%)",  // yellow - Scenario 3
  "hsl(0 84.2% 60.2%)",     // red - Scenario 4
];

const SCENARIO_LABELS = [
  "Scenario 1",
  "Scenario 2",
  "Scenario 3",
  "Scenario 4",
];

export function ScenarioDistributionChart({
  distribution,
}: ScenarioDistributionChartProps) {
  const chartData = [
    { name: "S1", fullName: "Scenario 1", count: distribution.scenario1 },
    { name: "S2", fullName: "Scenario 2", count: distribution.scenario2 },
    { name: "S3", fullName: "Scenario 3", count: distribution.scenario3 },
    { name: "S4", fullName: "Scenario 4", count: distribution.scenario4 },
  ];

  const total =
    distribution.scenario1 +
    distribution.scenario2 +
    distribution.scenario3 +
    distribution.scenario4;

  const allEmpty = total === 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Scenario Distribution</CardTitle>
        <CardDescription>
          Users by current metabolic scenario
        </CardDescription>
      </CardHeader>
      <CardContent>
        {allEmpty ? (
          <div className="flex items-center justify-center py-12" role="status">
            <p className="text-sm text-muted-foreground">
              No scenario data available. Users need to complete assessments.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className="h-[260px] w-full"
              role="img"
              aria-label="Scenario distribution bar chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                    className="text-muted-foreground"
                  />
                  <YAxis
                    allowDecimals={false}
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
                    formatter={(value: number | undefined) => {
                      const v = value ?? 0;
                      return [`${v} user${v !== 1 ? "s" : ""}`, ""];
                    }}
                    labelFormatter={() => ""}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {chartData.map((_entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={SCENARIO_COLORS[index]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
              {SCENARIO_LABELS.map((label, i) => (
                <div key={label} className="flex items-center gap-1.5">
                  <div
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: SCENARIO_COLORS[i] }}
                  />
                  <span className="text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
