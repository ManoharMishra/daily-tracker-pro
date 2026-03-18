"use client";

import { useTranslation } from "react-i18next";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card } from "@components/ui/Card";

type DataPoint = {
  name: string;
  submissions: number;
  blockers: number;
};

type ProductivityChartProps = {
  data: DataPoint[];
  isLoading?: boolean;
};

export function ProductivityChart({ data, isLoading }: ProductivityChartProps) {
  const { t } = useTranslation();
  if (isLoading) {
    return (
      <Card className="h-64 animate-pulse">
        <div className="h-full w-full" />
      </Card>
    );
  }

  if (!data.length) {
    return (
      <Card className="flex h-64 items-center justify-center text-muted">
        {t("employee.analytics.chartNoData")}
      </Card>
    );
  }

  return (
    <Card className="h-64 w-full p-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="name" stroke="var(--muted)" fontSize={12} />
          <YAxis stroke="var(--muted)" fontSize={12} />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
            }}
            labelStyle={{ color: "var(--text)" }}
          />
          <Legend />
          <Bar
            dataKey="submissions"
            fill="#0ea5e9"
            name={t("employee.analytics.chartSubmissions")}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="blockers"
            fill="#f59e0b"
            name={t("employee.analytics.chartBlockers")}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
