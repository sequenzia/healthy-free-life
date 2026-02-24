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
import { HecStatusBadge } from "./hec-status-badge";
import { formatWeekLabel } from "./week-utils";

export interface HecHistoryEntry {
  weekOf: string;
  hunger: number | null;
  energy: number | null;
  cravings: number | null;
  totalHec: number | null;
}

interface HecHistoryProps {
  entries: HecHistoryEntry[];
  onSelectWeek: (weekOf: string) => void;
  selectedWeek: string;
}

export function HecHistory({
  entries,
  onSelectWeek,
  selectedWeek,
}: HecHistoryProps) {
  if (entries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              Welcome to HEC tracking! Start by logging your first weekly
              assessment above. Tracking your Hunger, Energy, and Cravings each
              week helps you become a metabolic detective.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Week</TableHead>
                <TableHead className="text-center">H</TableHead>
                <TableHead className="text-center">E</TableHead>
                <TableHead className="text-center">C</TableHead>
                <TableHead className="text-center">Total</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => {
                const total =
                  entry.totalHec ??
                  (entry.hunger ?? 0) +
                    (entry.energy ?? 0) +
                    (entry.cravings ?? 0);
                const isSelected = entry.weekOf === selectedWeek;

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
                      {entry.hunger ?? "--"}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.energy ?? "--"}
                    </TableCell>
                    <TableCell className="text-center">
                      {entry.cravings ?? "--"}
                    </TableCell>
                    <TableCell className="text-center font-bold">
                      {total}
                    </TableCell>
                    <TableCell className="text-center">
                      <HecStatusBadge total={total} />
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
