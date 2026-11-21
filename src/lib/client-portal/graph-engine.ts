// ============================================================================
// CLIENT PORTAL — GRAPH DATA ENGINE & AGGREGATION PIPELINE
// Real-time server-safe data aggregation and transformation for 10 Chart Types
// ============================================================================

import {
  ClientDashboardGraphConfig,
  ClientChartType,
  ClientGraphDataSource,
  ClientGraphAggregation,
  ClientGraphDateFilter,
  ClientGraphDataResult,
  Project,
  Task,
  Invoice,
  Payment,
} from "@/types";

// Field Definition Metadata for UI selection and validation
export interface GraphFieldOption {
  value: string;
  label: string;
  type: "string" | "number" | "date";
  supportsAggregation?: boolean;
}

export const DATA_SOURCE_FIELDS: Record<
  ClientGraphDataSource,
  { xAxes: GraphFieldOption[]; yAxes: GraphFieldOption[] }
> = {
  Projects: {
    xAxes: [
      { value: "status", label: "Project Status", type: "string" },
      { value: "project_name", label: "Project Name", type: "string" },
      { value: "start_date", label: "Start Date (Month)", type: "date" },
      { value: "due_date", label: "Due Date (Month)", type: "date" },
    ],
    yAxes: [
      { value: "count", label: "Total Project Count", type: "number", supportsAggregation: true },
      { value: "progress_percentage", label: "Completion %", type: "number", supportsAggregation: true },
    ],
  },
  Tasks: {
    xAxes: [
      { value: "status", label: "Task Status", type: "string" },
      { value: "priority", label: "Priority Level", type: "string" },
      { value: "project_name", label: "Associated Project", type: "string" },
      { value: "due_date", label: "Due Date (Month)", type: "date" },
      { value: "assigned_employee_name", label: "Assigned Team Member", type: "string" },
    ],
    yAxes: [
      { value: "count", label: "Total Task Count", type: "number", supportsAggregation: true },
      { value: "billing_amount", label: "Billing Value (₹)", type: "number", supportsAggregation: true },
      { value: "billed_amount", label: "Already Billed (₹)", type: "number", supportsAggregation: true },
      { value: "remaining_amount", label: "Unbilled Balance (₹)", type: "number", supportsAggregation: true },
    ],
  },
  Invoices: {
    xAxes: [
      { value: "status", label: "Invoice Status", type: "string" },
      { value: "invoice_date", label: "Invoice Date (Month)", type: "date" },
      { value: "due_date", label: "Due Date (Month)", type: "date" },
      { value: "place_of_supply", label: "Place of Supply", type: "string" },
      { value: "invoice_number", label: "Invoice Number", type: "string" },
    ],
    yAxes: [
      { value: "count", label: "Invoice Count", type: "number", supportsAggregation: true },
      { value: "grand_total", label: "Grand Total (₹)", type: "number", supportsAggregation: true },
      { value: "taxable_amount", label: "Taxable Value (₹)", type: "number", supportsAggregation: true },
      { value: "total_gst", label: "GST Amount (₹)", type: "number", supportsAggregation: true },
      { value: "paid_amount", label: "Amount Paid (₹)", type: "number", supportsAggregation: true },
      { value: "outstanding_balance", label: "Outstanding Dues (₹)", type: "number", supportsAggregation: true },
    ],
  },
  Payments: {
    xAxes: [
      { value: "payment_mode", label: "Payment Method", type: "string" },
      { value: "status", label: "Payment Status", type: "string" },
      { value: "payment_date", label: "Payment Date (Month)", type: "date" },
    ],
    yAxes: [
      { value: "count", label: "Payment Count", type: "number", supportsAggregation: true },
      { value: "amount", label: "Payment Amount (₹)", type: "number", supportsAggregation: true },
    ],
  },
};

export const CHART_TYPES: { type: ClientChartType; description: string; icon: string }[] = [
  { type: "Bar Chart", description: "Vertical columns showing grouped metrics", icon: "BarChart3" },
  { type: "Horizontal Bar Chart", description: "Horizontal bars for long labels and rankings", icon: "AlignLeft" },
  { type: "Line Chart", description: "Trend tracking over time or continuous intervals", icon: "TrendingUp" },
  { type: "Area Chart", description: "Volume trends with filled gradients", icon: "Layers" },
  { type: "Pie Chart", description: "Proportional categorical breakdown", icon: "PieChart" },
  { type: "Doughnut Chart", description: "Modern circular distribution with center space", icon: "CircleDot" },
  { type: "Stacked Bar Chart", description: "Segmented comparison within categories", icon: "BarChart" },
  { type: "Stacked Area Chart", description: "Cumulative trends across grouped segments", icon: "Activity" },
  { type: "Scatter Chart", description: "Correlation distribution points", icon: "ScatterPlot" },
  { type: "Radar Chart", description: "Multi-axis performance and capability comparison", icon: "Radar" },
];

export const DATE_FILTERS: { value: ClientGraphDateFilter; label: string }[] = [
  { value: "ALL", label: "All Time" },
  { value: "THIS_MONTH", label: "This Month" },
  { value: "LAST_MONTH", label: "Last Month" },
  { value: "THIS_QUARTER", label: "This Quarter" },
  { value: "THIS_YEAR", label: "This Year" },
  { value: "LAST_30_DAYS", label: "Last 30 Days" },
  { value: "LAST_90_DAYS", label: "Last 90 Days" },
  { value: "LAST_365_DAYS", label: "Last 365 Days" },
];

export const AGGREGATIONS: { value: ClientGraphAggregation; label: string; formula: string }[] = [
  { value: "COUNT", label: "COUNT", formula: "Total number of items" },
  { value: "SUM", label: "SUM", formula: "Sum of numeric values" },
  { value: "AVG", label: "AVG", formula: "Average value" },
  { value: "MIN", label: "MIN", formula: "Smallest value" },
  { value: "MAX", label: "MAX", formula: "Largest value" },
];

// Color palette specifically designed for professional client portal dashboards
export const PORTAL_PALETTE = [
  "#3B44C4", // Primary Navy / Indigo
  "#10B981", // Emerald Green
  "#0284C7", // Sky Blue
  "#F59E0B", // Amber Gold
  "#8B5CF6", // Violet Purple
  "#EC4899", // Rose Pink
  "#14B8A6", // Teal
  "#F97316", // Coral Orange
  "#6366F1", // Royal Blue
  "#64748B", // Slate Grey
];

/**
 * Filter items by date window
 */
function applyDateFilter<T extends Record<string, any>>(
  items: T[],
  dateField: string,
  filter: ClientGraphDateFilter
): T[] {
  if (filter === "ALL" || !dateField) return items;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let minDate: Date | null = null;
  let maxDate: Date | null = null;

  switch (filter) {
    case "THIS_MONTH":
      minDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case "LAST_MONTH":
      minDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      maxDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
      break;
    case "THIS_QUARTER": {
      const q = Math.floor(now.getMonth() / 3);
      minDate = new Date(now.getFullYear(), q * 3, 1);
      break;
    }
    case "THIS_YEAR":
      minDate = new Date(now.getFullYear(), 0, 1);
      break;
    case "LAST_30_DAYS":
      minDate = new Date(today.getTime() - 30 * 86400000);
      break;
    case "LAST_90_DAYS":
      minDate = new Date(today.getTime() - 90 * 86400000);
      break;
    case "LAST_365_DAYS":
      minDate = new Date(today.getTime() - 365 * 86400000);
      break;
    default:
      return items;
  }

  return items.filter((item) => {
    const rawVal = item[dateField] || item.created_at || item.invoice_date || item.payment_date || item.start_date;
    if (!rawVal) return true;
    const d = new Date(rawVal);
    if (isNaN(d.getTime())) return true;
    if (minDate && d < minDate) return false;
    if (maxDate && d > maxDate) return false;
    return true;
  });
}

/**
 * Normalizes an X-axis label (formats dates nicely as "Jan 2026")
 */
function formatGroupKey(val: any, isDate: boolean): string {
  if (val === undefined || val === null || val === "") return "Unassigned";
  if (isDate) {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    }
  }
  return String(val);
}

/**
 * Execute aggregation on an array of numbers
 */
function aggregateNumbers(nums: number[], agg: ClientGraphAggregation): number {
  if (nums.length === 0) return 0;
  switch (agg) {
    case "COUNT":
      return nums.length;
    case "SUM":
      return Math.round(nums.reduce((sum, n) => sum + n, 0) * 100) / 100;
    case "AVG":
      return Math.round((nums.reduce((sum, n) => sum + n, 0) / nums.length) * 100) / 100;
    case "MIN":
      return Math.min(...nums);
    case "MAX":
      return Math.max(...nums);
    default:
      return nums.length;
  }
}

/**
 * Core Dynamic Graph Data Engine
 * Given a graph configuration and existing PMS records, computes chart-ready dataset.
 */
export function computeGraphData(
  graph: ClientDashboardGraphConfig,
  clientData: {
    clientId: string;
    projects: Project[];
    tasks: Task[];
    invoices: Invoice[];
    payments: Payment[];
  }
): ClientGraphDataResult {
  const { clientId, projects, tasks, invoices, payments } = clientData;
  const {
    chart_type,
    data_source,
    x_axis,
    y_axis,
    aggregation,
    date_filter = "ALL",
    graph_title,
  } = graph;

  // 1. Filter raw data to this client
  let rawItems: any[] = [];
  let defaultDateField = "created_at";

  switch (data_source) {
    case "Projects":
      rawItems = projects.filter((p) => p.client_id === clientId);
      defaultDateField = "start_date";
      break;
    case "Tasks":
      rawItems = tasks.filter((t) => t.client_id === clientId);
      defaultDateField = "due_date";
      break;
    case "Invoices":
      rawItems = invoices.filter((i) => i.client_id === clientId && i.status !== "Cancelled");
      defaultDateField = "invoice_date";
      break;
    case "Payments":
      rawItems = payments.filter((p) => p.client_id === clientId);
      defaultDateField = "payment_date";
      break;
  }

  // 2. Apply Date Filter
  const dateFieldToUse = x_axis.includes("date") ? x_axis : defaultDateField;
  const filteredItems = applyDateFilter(rawItems, dateFieldToUse, date_filter);

  // 3. Group by X-Axis
  const isDateAxis = x_axis.toLowerCase().includes("date");
  const groups = new Map<string, number[]>();

  for (const item of filteredItems) {
    const rawX = item[x_axis];
    const key = formatGroupKey(rawX, isDateAxis);

    let val = 1;
    if (y_axis !== "count") {
      const parsed = Number(item[y_axis]);
      val = !isNaN(parsed) ? parsed : 0;
    }

    const list = groups.get(key) || [];
    list.push(val);
    groups.set(key, list);
  }

  // 4. Transform into Recharts Chart Dataset
  const formattedData: Record<string, any>[] = [];
  let colorIdx = 0;

  for (const [key, values] of groups.entries()) {
    const aggregatedVal = aggregateNumbers(values, aggregation);
    const color = PORTAL_PALETTE[colorIdx % PORTAL_PALETTE.length];
    colorIdx++;

    formattedData.push({
      name: key,
      [x_axis]: key,
      [y_axis]: aggregatedVal,
      value: aggregatedVal,
      count: values.length,
      fill: color,
      color,
      // For Radar
      subject: key,
      [graph_title]: aggregatedVal,
      // For Scatter
      x: formattedData.length + 1,
      y: aggregatedVal,
    });
  }

  // Fallback empty state if no records
  if (formattedData.length === 0) {
    formattedData.push({
      name: "No Data",
      [x_axis]: "No Data",
      [y_axis]: 0,
      value: 0,
      count: 0,
      fill: "#94A3B8",
      color: "#94A3B8",
      subject: "No Data",
      x: 0,
      y: 0,
    });
  }

  const summaryValue =
    aggregation === "COUNT"
      ? filteredItems.length
      : aggregateNumbers(
          filteredItems.map((it) => (y_axis === "count" ? 1 : Number(it[y_axis]) || 0)),
          aggregation
        );

  return {
    title: graph_title,
    chart_type,
    data: formattedData,
    xKey: "name",
    yKeys: [y_axis],
    aggregation,
    totalRecords: filteredItems.length,
    summaryValue,
  };
}

/**
 * Generates the standard 10 default graph slot templates for any client
 */
export function getDefaultGraphSlots(clientId: string): ClientDashboardGraphConfig[] {
  return [
    {
      id: `slot-1-${clientId}`,
      client_id: clientId,
      graph_number: 1,
      graph_title: "Task Status Breakdown",
      chart_type: "Doughnut Chart",
      data_source: "Tasks",
      x_axis: "status",
      y_axis: "count",
      aggregation: "COUNT",
      date_filter: "ALL",
      is_enabled: true,
      display_order: 1,
    },
    {
      id: `slot-2-${clientId}`,
      client_id: clientId,
      graph_number: 2,
      graph_title: "Task Priority Distribution",
      chart_type: "Bar Chart",
      data_source: "Tasks",
      x_axis: "priority",
      y_axis: "count",
      aggregation: "COUNT",
      date_filter: "ALL",
      is_enabled: true,
      display_order: 2,
    },
    {
      id: `slot-3-${clientId}`,
      client_id: clientId,
      graph_number: 3,
      graph_title: "Project Delivery Progress",
      chart_type: "Horizontal Bar Chart",
      data_source: "Projects",
      x_axis: "project_name",
      y_axis: "progress_percentage",
      aggregation: "AVG",
      date_filter: "ALL",
      is_enabled: true,
      display_order: 3,
    },
    {
      id: `slot-4-${clientId}`,
      client_id: clientId,
      graph_number: 4,
      graph_title: "Monthly Invoiced Trends",
      chart_type: "Area Chart",
      data_source: "Invoices",
      x_axis: "invoice_date",
      y_axis: "grand_total",
      aggregation: "SUM",
      date_filter: "THIS_YEAR",
      is_enabled: true,
      display_order: 4,
    },
    {
      id: `slot-5-${clientId}`,
      client_id: clientId,
      graph_number: 5,
      graph_title: "Invoice Status Overview",
      chart_type: "Pie Chart",
      data_source: "Invoices",
      x_axis: "status",
      y_axis: "grand_total",
      aggregation: "SUM",
      date_filter: "ALL",
      is_enabled: true,
      display_order: 5,
    },
    {
      id: `slot-6-${clientId}`,
      client_id: clientId,
      graph_number: 6,
      graph_title: "Payment Receipts History",
      chart_type: "Line Chart",
      data_source: "Payments",
      x_axis: "payment_date",
      y_axis: "amount",
      aggregation: "SUM",
      date_filter: "THIS_YEAR",
      is_enabled: true,
      display_order: 6,
    },
    {
      id: `slot-7-${clientId}`,
      client_id: clientId,
      graph_number: 7,
      graph_title: "Task Workload by Assignee",
      chart_type: "Stacked Bar Chart",
      data_source: "Tasks",
      x_axis: "assigned_employee_name",
      y_axis: "count",
      aggregation: "COUNT",
      date_filter: "ALL",
      is_enabled: false,
      display_order: 7,
    },
    {
      id: `slot-8-${clientId}`,
      client_id: clientId,
      graph_number: 8,
      graph_title: "Project Lifecycle Status",
      chart_type: "Stacked Area Chart",
      data_source: "Projects",
      x_axis: "status",
      y_axis: "count",
      aggregation: "COUNT",
      date_filter: "ALL",
      is_enabled: false,
      display_order: 8,
    },
    {
      id: `slot-9-${clientId}`,
      client_id: clientId,
      graph_number: 9,
      graph_title: "Payment Mode Distribution",
      chart_type: "Bar Chart",
      data_source: "Payments",
      x_axis: "payment_mode",
      y_axis: "amount",
      aggregation: "SUM",
      date_filter: "ALL",
      is_enabled: false,
      display_order: 9,
    },
    {
      id: `slot-10-${clientId}`,
      client_id: clientId,
      graph_number: 10,
      graph_title: "Multi-Service Delivery Radar",
      chart_type: "Radar Chart",
      data_source: "Tasks",
      x_axis: "status",
      y_axis: "count",
      aggregation: "COUNT",
      date_filter: "ALL",
      is_enabled: false,
      display_order: 10,
    },
  ];
}

/**
 * Validates a graph configuration before saving
 */
export function validateGraphConfig(config: Partial<ClientDashboardGraphConfig>): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!config.graph_title || !config.graph_title.trim()) {
    errors.push("Graph title is required.");
  }

  if (!config.chart_type) {
    errors.push("Chart type must be specified.");
  }

  if (!config.data_source) {
    errors.push("Data source must be specified.");
  }

  if (!config.x_axis) {
    errors.push("X-axis field is required.");
  }

  if (!config.y_axis) {
    errors.push("Y-axis field is required.");
  }

  if (config.graph_number === undefined || config.graph_number < 1 || config.graph_number > 10) {
    errors.push("Graph number must be between 1 and 10.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
