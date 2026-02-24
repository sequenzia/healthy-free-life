"use client";

import { Users, Activity, TrendingUp, Utensils } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SummaryMetricCardsProps {
  totalUsers: number;
  activeThisWeek: number;
  averageHec: number;
  averageCompliance: number;
  engagementPercent: number;
}

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
}

function MetricCard({ title, value, subtitle, icon }: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {subtitle && (
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function SummaryMetricCards({
  totalUsers,
  activeThisWeek,
  averageHec,
  averageCompliance,
  engagementPercent,
}: SummaryMetricCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <MetricCard
        title="Total Users"
        value={totalUsers.toString()}
        subtitle="Enrolled in cohort"
        icon={<Users className="size-4" />}
      />
      <MetricCard
        title="Active This Week"
        value={activeThisWeek.toString()}
        subtitle={`${totalUsers > 0 ? Math.round((activeThisWeek / totalUsers) * 100) : 0}% of cohort`}
        icon={<Activity className="size-4" />}
      />
      <MetricCard
        title="Avg HEC Score"
        value={averageHec.toFixed(1)}
        subtitle="This week"
        icon={<TrendingUp className="size-4" />}
      />
      <MetricCard
        title="Meal Compliance"
        value={`${Math.round(averageCompliance * 100)}%`}
        subtitle="Protein + greens"
        icon={<Utensils className="size-4" />}
      />
      <MetricCard
        title="Engagement"
        value={`${Math.round(engagementPercent * 100)}%`}
        subtitle="Tracked this week"
        icon={<Activity className="size-4" />}
      />
    </div>
  );
}
