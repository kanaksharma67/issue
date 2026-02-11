'use client';

import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import mergedData from '../assets/bird_risk_2026_min_max_logic.json';

interface BirdRecord {
  year: string;
  month: string;
  day: string;
  time: string;
  place: string;
  location: string;
  factor: string;
  height: string;
  species: string;
  'no of birds': number;
  wingspan_cm: number;
  wingspan_density_cm: number;
  daywise_probability: number;
  daywise_probability_percent: number;
  time_original: string;
  status: string;
}

interface ChartData {
  label: string;
  density: number;
}

interface MultiMonthChartData {
  date: string;
  density: number;
}

const monthMap: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

const reverseMonthMap: Record<number, string> = {
  1: 'JAN',
  2: 'FEB',
  3: 'MAR',
  4: 'APR',
  5: 'MAY',
  6: 'JUN',
  7: 'JUL',
  8: 'AUG',
  9: 'SEP',
  10: 'OCT',
  11: 'NOV',
  12: 'DEC',
};

export default function Forecasting() {
  const [data, setData] = useState<BirdRecord[]>([]);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [multiChartData, setMultiChartData] = useState<MultiMonthChartData[]>([]);
  const [period, setPeriod] = useState<string>('today');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [useCustomDate, setUseCustomDate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load data from JSON file
  useEffect(() => {
    try {
      setData(Array.isArray(mergedData) ? mergedData : []);
      setLoading(false);
    } catch (err) {
      setError('Failed to load bird data');
      setLoading(false);
      console.error(err);
    }
  }, []);

  // Date utility functions
  const getToday = () => {
    const today = new Date();
    return {
      year: today.getFullYear(),
      month: today.getMonth() + 1,
      day: today.getDate(),
    };
  };

  const formatDateForComparison = (year: string, month: string, day: string): string => {
    const monthNum = monthMap[month] || parseInt(month);
    const yearNum = parseInt(year);
    const dayNum = parseInt(day);
    return `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
  };

  const getDaysInMonth = (year: number, month: number): number => {
    return new Date(year, month, 0).getDate();
  };

  const addDaysToDate = (year: number, month: number, day: number, daysToAdd: number) => {
    const date = new Date(year, month - 1, day);
    date.setDate(date.getDate() + daysToAdd);
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
  };

  const getMonthsInRange = (startYear: number, startMonth: number, monthCount: number) => {
    const months: { year: number; month: number }[] = [];
    let currentYear = startYear;
    let currentMonth = startMonth;

    for (let i = 0; i < monthCount; i++) {
      months.push({ year: currentYear, month: currentMonth });
      currentMonth++;
      if (currentMonth > 12) {
        currentMonth = 1;
        currentYear++;
      }
    }
    return months;
  };

  // Aggregate data based on period selection
  useEffect(() => {
    if (data.length === 0) return;

    const today = getToday();
    let filteredData: BirdRecord[] = [];

    if (useCustomDate && customStartDate && customEndDate) {
      // Custom date range
      const [startYear, startMonth, startDay] = customStartDate.split('-').map(Number);
      const [endYear, endMonth, endDay] = customEndDate.split('-').map(Number);

      filteredData = data.filter((record) => {
        const recordYear = parseInt(record.year);
        const recordMonth = monthMap[record.month];
        const recordDay = parseInt(record.day);
        
        const recordDateStr = `${recordYear}-${String(recordMonth).padStart(2, '0')}-${String(recordDay).padStart(2, '0')}`;
        const startDateStr = `${startYear}-${String(startMonth).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
        const endDateStr = `${endYear}-${String(endMonth).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;
        
        return recordDateStr >= startDateStr && recordDateStr <= endDateStr;
      });
    } else if (period === 'today') {
      // Today's data - group by time slots
      filteredData = data.filter(
        (record) =>
          parseInt(record.year) === today.year &&
          monthMap[record.month] === today.month &&
          parseInt(record.day) === today.day
      );
    } else if (period === '7days') {
      // 7 days from today
      const startDate = formatDateForComparison(
        String(today.year),
        reverseMonthMap[today.month],
        String(today.day)
      );
      
      const endDate = addDaysToDate(today.year, today.month, today.day, 6);
      const endDateStr = formatDateForComparison(
        String(endDate.year),
        reverseMonthMap[endDate.month],
        String(endDate.day)
      );

      filteredData = data.filter((record) => {
        const recordDate = formatDateForComparison(record.year, record.month, record.day);
        return recordDate >= startDate && recordDate <= endDateStr;
      });
    } else if (period === '1month') {
      // 1 month from today
      filteredData = data.filter((record) => {
        const recordYear = parseInt(record.year);
        const recordMonth = monthMap[record.month];

        return recordYear === today.year && recordMonth === today.month;
      });
    } else if (period === '3months') {
      // 3 months from today
      const months = getMonthsInRange(today.year, today.month, 3);
      filteredData = data.filter((record) => {
        const recordYear = parseInt(record.year);
        const recordMonth = monthMap[record.month];

        return months.some((m) => m.year === recordYear && m.month === recordMonth);
      });
    } else if (period === '6months') {
      // 6 months from today
      const months = getMonthsInRange(today.year, today.month, 6);
      filteredData = data.filter((record) => {
        const recordYear = parseInt(record.year);
        const recordMonth = monthMap[record.month];

        return months.some((m) => m.year === recordYear && m.month === recordMonth);
      });
    } else if (period === '1year') {
      // 1 year from today
      const months = getMonthsInRange(today.year, today.month, 12);
      filteredData = data.filter((record) => {
        const recordYear = parseInt(record.year);
        const recordMonth = monthMap[record.month];

        return months.some((m) => m.year === recordYear && m.month === recordMonth);
      });
    }

    // Aggregate data
    if (period === 'today' || (useCustomDate && customStartDate === customEndDate)) {
      // Group by time slots for today or custom single day
      const timeGrouped: Record<string, number> = {};

      filteredData.forEach((record) => {
        const timeSlot = record.time;
        const birdCount = record['no of birds'] || 0;
        timeGrouped[timeSlot] = (timeGrouped[timeSlot] || 0) + birdCount;
      });

      const sorted = Object.entries(timeGrouped)
        .map(([label, density]) => ({ label, density }))
        .sort((a, b) => {
          const timeA = a.label.split('-')[0];
          const timeB = b.label.split('-')[0];
          return parseInt(timeA) - parseInt(timeB);
        });

      setChartData(sorted);
      setMultiChartData([]);
    } else if (period === '7days' || period === '1month') {
      // Group by day for 7 days or 1 month
      const dayGrouped: Record<string, number> = {};

      filteredData.forEach((record) => {
        const year = parseInt(record.year);
        const month = monthMap[record.month];
        const day = parseInt(record.day);
        const birdCount = record['no of birds'] || 0;
        const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        dayGrouped[dateKey] = (dayGrouped[dateKey] || 0) + birdCount;
      });

      const sorted = Object.entries(dayGrouped)
        .map(([date, density]) => ({ date, density }))
        .sort((a, b) => a.date.localeCompare(b.date));

      setChartData([]);
      setMultiChartData(sorted);
    } else if (period === '3months' || period === '6months' || period === '1year') {
      // Group by month for multiple months
      const monthGrouped: Record<string, number> = {};

      filteredData.forEach((record) => {
        const year = parseInt(record.year);
        const month = monthMap[record.month];
        const birdCount = record['no of birds'] || 0;
        const dateKey = `${year}-${String(month).padStart(2, '0')}`;
        monthGrouped[dateKey] = (monthGrouped[dateKey] || 0) + birdCount;
      });

      const sorted = Object.entries(monthGrouped)
        .map(([date, density]) => ({ date, density }))
        .sort((a, b) => a.date.localeCompare(b.date));

      setChartData([]);
      setMultiChartData(sorted);
    }
  }, [data, period, useCustomDate, customStartDate, customEndDate]);

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Loading bird data...</div>;
  }

  if (error) {
    return <div className="flex items-center justify-center h-screen text-red-600">{error}</div>;
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-blue-50 to-green-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">Bird Activity Forecasting</h1>
        <p className="text-gray-600 mb-6">Visualize bird density patterns across time periods</p>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          {/* Period Selection */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Select Time Period</h3>
            <div className="flex flex-wrap gap-3">
              {['today', '7days', '1month', '3months', '6months', '1year'].map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setPeriod(p);
                    setUseCustomDate(false);
                  }}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    !useCustomDate && period === p
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                  }`}
                >
                  {p === 'today' && 'Today (1D)'}
                  {p === '7days' && '7 Days'}
                  {p === '1month' && '1 Month'}
                  {p === '3months' && '3 Months'}
                  {p === '6months' && '6 Months'}
                  {p === '1year' && '1 Year'}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Date Range */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Or Select Custom Date Range</h3>
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => {
                  if (customStartDate && customEndDate) {
                    setUseCustomDate(true);
                  }
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  useCustomDate && customStartDate && customEndDate
                    ? 'bg-green-600 text-white shadow-lg'
                    : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                }`}
                disabled={!customStartDate || !customEndDate}
              >
                Apply
              </button>
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Bird Density Chart
            {useCustomDate && customStartDate && customEndDate
              ? ` (${customStartDate} to ${customEndDate})`
              : ` (${period})`}
          </h2>

          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  tick={{ fontSize: 12 }}
                />
                <YAxis label={{ value: 'Bird Density (Count)', angle: -90, position: 'insideLeft' }} />
                <Tooltip
                  formatter={(value) => [`${value} birds`, 'Density']}
                  labelFormatter={(label) => `Time: ${label}`}
                />
                <Bar dataKey="density" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : multiChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={multiChartData} margin={{ top: 20, right: 30, left: 0, bottom: 80 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  tick={{ fontSize: 12 }}
                />
                <YAxis label={{ value: 'Bird Density (Count)', angle: -90, position: 'insideLeft' }} />
                <Tooltip
                  formatter={(value) => [`${value} birds`, 'Density']}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Bar dataKey="density" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-96 text-gray-500">
              No data available for the selected period
            </div>
          )}
        </div>

        {/* Statistics */}
        {/* {(chartData.length > 0 || multiChartData.length > 0) && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-gray-600 font-semibold mb-2">Total Birds</h3>
              <p className="text-3xl font-bold text-blue-600">
                {(chartData.length > 0
                  ? chartData.reduce((sum, item) => sum + item.density, 0)
                  : multiChartData.reduce((sum, item) => sum + item.density, 0)
                ).toLocaleString()}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-gray-600 font-semibold mb-2">Average Density</h3>
              <p className="text-3xl font-bold text-green-600">
                {Math.round(
                  (chartData.length > 0
                    ? chartData.reduce((sum, item) => sum + item.density, 0) / chartData.length
                    : multiChartData.reduce((sum, item) => sum + item.density, 0) / multiChartData.length) || 0
                )}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-gray-600 font-semibold mb-2">Peak Density</h3>
              <p className="text-3xl font-bold text-orange-600">
                {Math.max(
                  ...(chartData.length > 0
                    ? chartData.map((item) => item.density)
                    : multiChartData.map((item) => item.density)),
                  0
                )}
              </p>
            </div>
          </div>
        )} */}
      </div>
    </div>
  );
}