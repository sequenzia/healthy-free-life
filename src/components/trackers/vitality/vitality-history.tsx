"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { VitalityStatusBadge } from "./vitality-status-badge";
import { formatWeekLabel } from "@/components/trackers/hec/week-utils";

export interface VitalityHistoryEntry {
  weekOf: string;
  sleep: number | null;
  mood: number | null;
  skin: number | null;
  digestion: number | null;
  pain: number | null;
  stressManagement: number | null;
  totalVitality: number | null;
}

interface VitalityHistoryProps {
  entries: VitalityHistoryEntry[];
  onSelectWeek: (weekOf: string) => void;
  selectedWeek: string;
}

export function VitalityHistory({
  entries,
  onSelectWeek,
  selectedWeek,
}: VitalityHistoryProps) {
  if (entries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Vitality History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              Start by logging your first vitality assessment above. Tracking
              Sleep, Mood, Skin, Digestion, Pain, and Stress Management helps
              you monitor your overall wellness.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vitality History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Week</TableHead>
                <TableHead className="text-center">Sleep</TableHead>
                <TableHead className="text-center">Mood</TableHead>
                <TableHead className="text-center">Skin</TableHead>
                <TableHead className="text-center">Dig.</TableHead>
                <TableHead className="text-center">Pain</TableHead>
                <TableHead className="text-center">Stress</TableHead>
                <TableHead className="text-center">Total</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => {
                const total =
                  entry.totalVitality ??
                  (entry.sleep ?? 0) +
                    (entry.mood ?? 0) +
                    (entry.skin ?? 0) +
                    (entry.digestion ?? 0) +
                    (entry.pain ?? 0) +
                    (entry.stressManagement ?? 0);
                const isSelected = entry.weekOf === selectedWeek;
                const hasAnyData = [
                  entry.sleep,
                  entry.mood,
                  entry.skin,
                  entry.digestion,
                  entry.pain,
                  entry.stressManagement,
                ].some((v) => v !== null);

                if (!hasAnyData) return null;

                return (
                  <TableRow
                    key={entry.weekOf}
                    className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                      isSelected ? "bg-muted" : ""
                    }`}
                    onClick={() => onSelectWeek(entry.weekOf)}
                  >
                    <TableCell className="font-medium">
                      {formatWeekLabel(entry.weekOf)}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.sleep ?? "--"}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.mood ?? "--"}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.skin ?? "--"}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.digestion ?? "--"}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.pain ?? "--"}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.stressManagement ?? "--"}
                    </TableCell>
                    <TableCell className="text-center font-bold">
                      {total}
                    </TableCell>
                    <TableCell className="text-center">
                      <VitalityStatusBadge total={total} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
