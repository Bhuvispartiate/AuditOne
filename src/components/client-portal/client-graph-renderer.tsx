import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { ClientGraphDataResult } from "@/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ClientGraphRendererProps {
  graphResult: ClientGraphDataResult;
  height?: number;
  className?: string;
  showCardWrapper?: boolean;
}

export function ClientGraphRenderer({
  graphResult,
  height = 280,
  className = "",
  showCardWrapper = true,
}: ClientGraphRendererProps) {
  const { title, chart_type, data, xKey, yKeys, aggregation, totalRecords, summaryValue } =
    graphResult;

  const yKey = yKeys[0] || "value";

  // Custom tooltips
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white px-3 py-2 rounded-xl text-xs shadow-lg border border-slate-800">
          <p className="font-bold text-slate-200">{label || payload[0]?.name || title}</p>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: payload[0]?.color || payload[0]?.payload?.color || "#3B44C4" }}
            />
            <span className="font-extrabold text-white">
              {typeof payload[0]?.value === "number"
                ? payload[0].value.toLocaleString("en-IN")
                : payload[0]?.value}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderChart = () => {
    if (!data || data.length === 0 || (data.length === 1 && data[0].name === "No Data")) {
      return (
        <div className="flex flex-col items-center justify-center h-full min-h-[220px] text-slate-400 text-xs">
          <p className="font-bold">No records found for this metric</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Try selecting a different date range</p>
        </div>
      );
    }

    switch (chart_type) {
      case "Bar Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey={xKey} stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey={yKey} fill="#3B44C4" radius={[6, 6, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color || "#3B44C4"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );

      case "Horizontal Bar Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 10, right: 20, left: 20, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
              <XAxis type="number" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis
                type="category"
                dataKey={xKey}
                stroke="#94A3B8"
                fontSize={11}
                tickLine={false}
                width={80}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey={yKey} fill="#0284C7" radius={[0, 6, 6, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`hcell-${index}`} fill={entry.color || "#0284C7"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );

      case "Line Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey={xKey} stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey={yKey}
                stroke="#3B44C4"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#3B44C4", strokeWidth: 2, stroke: "#FFFFFF" }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case "Area Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B44C4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3B44C4" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey={xKey} stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey={yKey}
                stroke="#3B44C4"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#areaGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        );

      case "Pie Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <PieChart>
              <Tooltip content={<CustomTooltip />} />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                paddingAngle={2}
                label={({ name, percent }: any) =>
                  `${name}: ${(percent * 100).toFixed(0)}%`
                }
              >
                {data.map((entry, index) => (
                  <Cell key={`pie-cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        );

      case "Doughnut Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <PieChart>
              <Tooltip content={<CustomTooltip />} />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {data.map((entry, index) => (
                  <Cell key={`doughnut-cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        );

      case "Stacked Bar Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey={xKey} stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey={yKey} stackId="a" fill="#3B44C4" radius={[4, 4, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`sbar-cell-${index}`} fill={entry.color || "#3B44C4"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );

      case "Stacked Area Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey={xKey} stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey={yKey}
                stackId="1"
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.6}
              />
            </AreaChart>
          </ResponsiveContainer>
        );

      case "Scatter Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <ScatterChart margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="x" name="Index" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis dataKey="y" name="Value" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<CustomTooltip />} />
              <Scatter name={title} data={data} fill="#8B5CF6" />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case "Radar Chart":
        return (
          <ResponsiveContainer width="100%" height={height}>
            <RadarChart cx="50%" cy="50%" outerRadius={80} data={data}>
              <PolarGrid stroke="#E2E8F0" />
              <PolarAngleAxis dataKey="subject" stroke="#64748B" fontSize={10} />
              <PolarRadiusAxis stroke="#94A3B8" fontSize={10} />
              <Radar
                name={title}
                dataKey={title}
                stroke="#3B44C4"
                fill="#3B44C4"
                fillOpacity={0.5}
              />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        );

      default:
        return <div>Unsupported chart type: {chart_type}</div>;
    }
  };

  const chartContent = (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-extrabold text-slate-800">{title}</h4>
          <span className="text-[10px] text-slate-400 font-medium">
            {chart_type} &bull; {aggregation}
          </span>
        </div>
        {summaryValue !== undefined && (
          <Badge
            variant="outline"
            className="text-[11px] font-mono font-bold bg-slate-50 text-slate-700 border-slate-200"
          >
            {typeof summaryValue === "number"
              ? summaryValue.toLocaleString("en-IN")
              : summaryValue}
          </Badge>
        )}
      </div>
      <div className="pt-2">{renderChart()}</div>
    </div>
  );

  if (!showCardWrapper) {
    return <div className={className}>{chartContent}</div>;
  }

  return (
    <Card
      className={`rounded-[22px] border border-slate-200 bg-white p-4 shadow-xs hover:shadow-md transition-shadow ${className}`}
    >
      {chartContent}
    </Card>
  );
}
