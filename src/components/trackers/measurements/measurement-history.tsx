"use client";

import { ArrowDownIcon, ArrowUpIcon, MinusIcon, PencilIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { BodyMeasurementResponse } from "@/lib/tracking/body-measurement";
import { formatWeekLabel } from "./week-selector";

interface MeasurementHistoryProps {
  measurements: BodyMeasurementResponse[];
  onEditWeek: (weekOf: string) => void;
}

export function MeasurementHistory({
  measurements,
  onEditWeek,
}: MeasurementHistoryProps) {
  if (measurements.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No measurements recorded yet. Use the form above to log your first
            entry.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
      </CardHeader>
      <CardContent className="px-0 sm:px-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Week</TableHead>
              <TableHead className="text-right">Weight</TableHead>
              <TableHead className="text-right">Total In.</TableHead>
              <TableHead className="text-right">Change</TableHead>
              <TableHead className="w-[50px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {measurements.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="text-xs sm:text-sm">
                  {formatWeekLabel(m.week_of)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {m.weight != null ? m.weight.toFixed(1) : "--"}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {m.total_inches != null ? m.total_inches.toFixed(1) : "--"}
                </TableCell>
                <TableCell className="text-right">
                  <ChangeIndicator change={m.change_from_previous} />
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onEditWeek(m.week_of)}
                    aria-label={`Edit week of ${m.week_of}`}
                  >
                    <PencilIcon className="size-3" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function ChangeIndicator({
  change,
}: {
  change: BodyMeasurementResponse["change_from_previous"];
}) {
  if (!change) return <span className="text-muted-foreground">--</span>;

  const { weight, total_inches, direction } = change;

  if (direction === "maintaining") {
    return (
      <Badge variant="secondary" className="gap-1">
        <MinusIcon className="size-3" />
        <span>Same</span>
      </Badge>
    );
  }

  if (direction === "losing") {
    return (
      <Badge
        variant="default"
        className="gap-1 bg-green-600 hover:bg-green-700"
      >
        <ArrowDownIcon className="size-3" />
        <span>
          {formatChangeText(weight, total_inches)}
        </span>
      </Badge>
    );
  }

  if (direction === "gaining") {
    return (
      <Badge
        variant="default"
        className="gap-1 bg-orange-500 hover:bg-orange-600"
      >
        <ArrowUpIcon className="size-3" />
        <span>
          {formatChangeText(weight, total_inches)}
        </span>
      </Badge>
    );
  }

  return <span className="text-muted-foreground">--</span>;
}

function formatChangeText(
  weight: number | null,
  totalInches: number | null,
): string {
  const parts: string[] = [];
  if (weight !== null) {
    parts.push(`${weight > 0 ? "+" : ""}${weight.toFixed(1)} lbs`);
  }
  if (totalInches !== null) {
    parts.push(`${totalInches > 0 ? "+" : ""}${totalInches.toFixed(1)} in`);
  }
  return parts.join(", ");
}
