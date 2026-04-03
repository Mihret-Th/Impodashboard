import { useState, useEffect } from "react";
import { Search, Sun, Moon, Archive, Activity, Layers } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

function App() {
  const API = "http://localhost:5000";

  const [darkMode, setDarkMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [archivedTT, setArchivedTT] = useState(0);
  const [activeTT, setActiveTT] = useState(0);
  const [totalTT, setTotalTT] = useState(0);

  const [chartData, setChartData] = useState([]);
  const [priorityData, setPriorityData] = useState([]);
  const [customerCategoryData, setCustomerCategoryData] = useState([]);

  const [granularity, setGranularity] = useState("day");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    const html = document.documentElement;
    darkMode ? html.classList.add("dark") : html.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    const today = new Date();
    const prior = new Date();
    prior.setDate(today.getDate() - 14);

    const format = d => d.toISOString().split("T")[0];

    setDateTo(format(today));
    setDateFrom(format(prior));
  }, []);

  const fetchData = async () => {
    if (!dateFrom || !dateTo) return;

    const params = `from=${dateFrom}&to=${dateTo}`;

    fetch(`${API}/stats/tt-summary?${params}`)
      .then(res => res.json())
      .then(data => {
        setArchivedTT(data.ARCHIVED_TT || 0);
        setActiveTT(data.ACTIVE_TT || 0);
        setTotalTT(data.TOTAL_TT || 0);
      });

    fetch(`${API}/charts/tt-granularity?type=${granularity}&${params}`)
      .then(res => res.json())
      .then(data => {
        const formatted = Array.isArray(data)
          ? data.map(d => {
              let label = d.PERIOD;

              if (granularity === "month") {
                const [year, month] = d.PERIOD.split("-");
                const monthNames = [
                  "Jan","Feb","Mar","Apr","May","Jun",
                  "Jul","Aug","Sep","Oct","Nov","Dec"
                ];
                label = `${monthNames[Number(month) - 1]} ${year}`;
              }

              if (granularity === "week") {
                const [year, weekStr] = d.PERIOD.split("-");
                const week = Number(weekStr);

                const firstDayOfYear = new Date(Number(year), 0, 1);
                const offset =
                  (week - 1) * 7 -
                  firstDayOfYear.getDay() +
                  1;

                const startDate = new Date(firstDayOfYear);
                startDate.setDate(firstDayOfYear.getDate() + offset);

                const endDate = new Date(startDate);
                endDate.setDate(startDate.getDate() + 6);

                const fmt = d =>
                  d.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric"
                  });

                label = `Week ${week} (${fmt(startDate)}–${fmt(endDate)})`;
              }

              return {
                period: label,
                total: Number(d.TOTAL || 0)
              };
            })
          : [];

        setChartData(formatted);
      });

    fetch(`${API}/charts/priority?${params}`)
      .then(res => res.json())
      .then(data => {
        const formatted = Array.isArray(data)
          ? data.map(d => ({
              priority: d.CUSTOMER_LEVEL || "Unknown",
              count: Number(d.COUNT) || 0
            }))
          : [];
        setPriorityData(formatted);
      });

    fetch(`${API}/charts/customer-category?${params}`)
      .then(res => res.json())
      .then(data => {
        const formatted = Array.isArray(data)
          ? data.map(d => ({
              category: d.CUSTOMER_CATEGORY || "Unknown",
              count: Number(d.COUNT) || 0
            }))
          : [];
        setCustomerCategoryData(formatted);
      });
  };

  useEffect(() => { fetchData(); }, [granularity, dateFrom, dateTo]);

  // 🎨 centralized theme
  const axisTick = {
    fill: darkMode ? "#e5e7eb" : "#374151",
  };

  const axisLine = {
    stroke: darkMode ? "#9ca3af" : "#374151",
  };

  const gridStroke = darkMode ? "#374151" : "#e5e7eb";

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0];

      return (
        <div className={`p-3 rounded-lg shadow border ${
          darkMode ? "bg-gray-800 text-white" : "bg-white text-black"
        }`}>
          <p className="text-sm font-semibold">
            {item.payload.period || item.payload.priority || item.payload.category}
          </p>
          <p className="text-lg font-bold">{item.value.toLocaleString()}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-gray-100 dark:bg-gray-950 min-h-screen">

      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 w-full bg-white dark:bg-gray-900 px-8 py-4 border-b flex justify-between items-center">
        <div className="font-bold text-xl text-[#92D050]">
          Customer TT Dashboard
        </div>

        <div className="flex items-center gap-4">
          <div className="relative w-56">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400"/>
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-10 pr-3 py-2 rounded-xl border bg-gray-50 dark:bg-gray-800 text-sm w-full"
            />
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-3 bg-gray-200 dark:bg-gray-700 rounded-xl"
          >
            {darkMode ? <Sun size={20}/> : <Moon size={20}/>}
          </button>
        </div>
      </nav>

      {/* FILTER */}
      <div className="flex gap-3 px-8 py-2 items-center justify-end">
        <input type="date"
          value={dateFrom}
          onChange={e=>setDateFrom(e.target.value)}
          className="px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 text-sm"/>

        <span className="text-sm">to</span>

        <input type="date"
          value={dateTo}
          onChange={e=>setDateTo(e.target.value)}
          className="px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 text-sm"/>

        <select
          value={granularity}
          onChange={e=>setGranularity(e.target.value)}
          className="ml-3 px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 text-sm"
        >
          <option value="day">Daily</option>
          <option value="week">Weekly</option>
          <option value="month">Monthly</option>
          <option value="year">Yearly</option>
        </select>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 px-8 py-2 max-w-6xl mx-auto">
        <Card title="Archived TT" value={archivedTT} color="#92D050" icon={<Archive />} darkMode={darkMode}/>
        <Card title="Active TT" value={activeTT} color="#f97316" icon={<Activity />} darkMode={darkMode}/>
        <Card title="Total TT" value={totalTT} color="#527AF2" icon={<Layers />} darkMode={darkMode}/>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 px-8 py-2 max-w-7xl mx-auto">

        {/* TOTAL */}
        <ChartCard title="Total TT" darkMode={darkMode}>
          <BarChart data={chartData} margin={{ bottom: 30 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3"/>
            <XAxis dataKey="period" angle={-30} textAnchor="end" height={70}
              tick={{ ...axisTick, fontSize: 15 }}
              axisLine={axisLine} tickLine={axisLine}/>
            <YAxis hide/>
            <Tooltip content={CustomTooltip}/>
            <Bar dataKey="total" fill="#92D050" radius={[8,8,0,0]}/>
          </BarChart>
        </ChartCard>

        {/* PRIORITY */}
        <ChartCard title="TT by Customer Level" darkMode={darkMode}>
          <BarChart data={priorityData}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3"/>
            <XAxis dataKey="priority"
              tick={{ ...axisTick, fontSize: 11 }}
              axisLine={axisLine} tickLine={axisLine}/>
            <YAxis hide/>
            <Tooltip content={CustomTooltip}/>
            <Bar dataKey="count" fill="#f59e0b" radius={[8,8,0,0]}/>
          </BarChart>
        </ChartCard>

        {/* CATEGORY */}
        <ChartCard title="Customer Category" darkMode={darkMode}>
          <BarChart data={customerCategoryData}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3"/>
            <XAxis dataKey="category"
              tick={{ ...axisTick, fontSize: 11 }}
              axisLine={axisLine} tickLine={axisLine}/>
            <YAxis hide/>
            <Tooltip content={CustomTooltip}/>
            <Bar dataKey="count" fill="#527AF2" radius={[8,8,0,0]}/>
          </BarChart>
        </ChartCard>

      </div>
    </div>
  );
}

// reusable components
const Card = ({ title, value, color, icon, darkMode }) => (
  <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow flex justify-between items-center">
    <div>
      <p className="text-gray-500 dark:text-gray-400 text-sm">{title}</p>
      <h2 className="text-3xl font-bold" style={{ color }}>
        {value.toLocaleString()}
      </h2>
    </div>
    <div className="p-3 rounded-xl bg-gray-100 dark:bg-gray-700">
      {icon}
    </div>
  </div>
);

const ChartCard = ({ title, children }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
    <h2 className="text-center font-bold text-sm mb-2">{title}</h2>
    <ResponsiveContainer width="100%" height={230}>
      {children}
    </ResponsiveContainer>
  </div>
);

export default App;