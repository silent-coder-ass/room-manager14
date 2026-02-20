import React, { useMemo } from 'react';
import { useRoom } from '../context/RoomContext';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title, PointElement, LineElement, Filler } from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, TrendingDown, PieChart as PieChartIcon, BarChart3 } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title, PointElement, LineElement, Filler);

export default function AnalyticsView() {
    const navigate = useNavigate();
    const onBack = () => navigate(-1);
    const { transactions, totalExpense, loading, settings } = useRoom();

    const analyticsData = useMemo(() => {
        if (!transactions.length) return null;

        const categoryStats = {};

        // --- Line Graph Data Preparation ---
        // 1. Sort transactions by date ascending
        const sortedTxs = [...transactions].sort((a, b) => {
            const dateA = new Date(a.date || a.createdAt);
            const dateB = new Date(b.date || b.createdAt);
            return dateA - dateB;
        });

        // 2. Calculate Cumulative Totals
        let cumulativeAdded = 0;
        let cumulativeExpense = 0;
        const timeSeriesData = [];

        sortedTxs.forEach(tx => {
            const dateObj = new Date(tx.date || tx.createdAt);
            // Format Date: "DD MMM" (e.g., "12 Feb")
            const dateLabel = dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

            if (tx.type === 'ADD_MONEY') {
                cumulativeAdded += Number(tx.amount);
            } else if (tx.type === 'EXPENSE') {
                cumulativeExpense += Number(tx.amount);

                // Category Logic matching previous
                const cat = tx.category || 'Uncategorized';
                categoryStats[cat] = (categoryStats[cat] || 0) + Number(tx.amount);
            }

            // Push point for this transaction's end state
            // Check if last point has same date label to avoid overcrowding
            const lastPoint = timeSeriesData[timeSeriesData.length - 1];
            if (lastPoint && lastPoint.date === dateLabel) {
                lastPoint.added = cumulativeAdded;
                lastPoint.expense = cumulativeExpense;
            } else {
                timeSeriesData.push({
                    date: dateLabel,
                    added: cumulativeAdded,
                    expense: cumulativeExpense
                });
            }
        });

        return { categoryStats, timeSeriesData };
    }, [transactions]);

    // Calculate summary stats
    const totalCollected = analyticsData?.timeSeriesData?.length > 0
        ? analyticsData.timeSeriesData[analyticsData.timeSeriesData.length - 1]?.added || 0
        : 0;

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-slate-500 font-medium">Loading analytics...</p>
                </div>
            </div>
        );
    }

    // Chart Data Preparation
    const categoryLabels = Object.keys(analyticsData?.categoryStats || {});
    const categoryValues = Object.values(analyticsData?.categoryStats || {});

    const doughnutData = {
        labels: categoryLabels,
        datasets: [
            {
                data: categoryValues,
                backgroundColor: [
                    'rgba(16, 185, 129, 0.9)',
                    'rgba(59, 130, 246, 0.9)',
                    'rgba(245, 158, 11, 0.9)',
                    'rgba(239, 68, 68, 0.9)',
                    'rgba(139, 92, 246, 0.9)',
                    'rgba(236, 72, 153, 0.9)',
                    'rgba(107, 114, 128, 0.9)',
                    'rgba(20, 184, 166, 0.9)',
                    'rgba(249, 115, 22, 0.9)',
                    'rgba(99, 102, 241, 0.9)'
                ],
                borderWidth: 0,
                hoverOffset: 8,
            },
        ],
    };

    // Line Graph Data
    const lineData = {
        labels: analyticsData?.timeSeriesData.map(d => d.date) || [],
        datasets: [
            {
                label: 'Total Collected',
                data: analyticsData?.timeSeriesData.map(d => d.added) || [],
                borderColor: 'rgb(16, 185, 129)',
                backgroundColor: (context) => {
                    const ctx = context.chart.ctx;
                    const gradient = ctx.createLinearGradient(0, 0, 0, 250);
                    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
                    gradient.addColorStop(1, 'rgba(16, 185, 129, 0.01)');
                    return gradient;
                },
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#fff',
                pointBorderColor: 'rgb(16, 185, 129)',
                pointBorderWidth: 2,
            },
            {
                label: 'Total Expenses',
                data: analyticsData?.timeSeriesData.map(d => d.expense) || [],
                borderColor: 'rgb(239, 68, 68)',
                backgroundColor: (context) => {
                    const ctx = context.chart.ctx;
                    const gradient = ctx.createLinearGradient(0, 0, 0, 250);
                    gradient.addColorStop(0, 'rgba(239, 68, 68, 0.3)');
                    gradient.addColorStop(1, 'rgba(239, 68, 68, 0.01)');
                    return gradient;
                },
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#fff',
                pointBorderColor: 'rgb(239, 68, 68)',
                pointBorderWidth: 2,
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                titleColor: '#fff',
                bodyColor: '#e2e8f0',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                borderWidth: 1,
                padding: 12,
                cornerRadius: 8,
                displayColors: true,
                boxPadding: 6,
                titleFont: { size: 13, weight: '600' },
                bodyFont: { size: 12 },
                callbacks: {
                    label: (context) => ` ₹${context.parsed.toLocaleString()}`
                }
            }
        },
    };

    const lineOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',
            intersect: false,
        },
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                titleColor: '#fff',
                bodyColor: '#e2e8f0',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                borderWidth: 1,
                padding: 12,
                cornerRadius: 8,
                displayColors: true,
                boxPadding: 6,
                titleFont: { size: 13, weight: '600' },
                bodyFont: { size: 12 },
                callbacks: {
                    label: (context) => ` ${context.dataset.label}: ₹${context.parsed.y.toLocaleString()}`
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                border: { display: false },
                ticks: {
                    color: '#94a3b8',
                    font: { size: 11, weight: '500' },
                    maxRotation: 0,
                    autoSkip: true,
                    maxTicksLimit: 6
                }
            },
            y: {
                grid: {
                    color: 'rgba(148, 163, 184, 0.1)',
                    drawBorder: false
                },
                border: { display: false },
                ticks: {
                    color: '#94a3b8',
                    font: { size: 11, weight: '500' },
                    callback: (val) => `₹${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}`
                },
                beginAtZero: true
            }
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 pb-24">
            {/* Modern Header */}
            <nav className="sticky top-0 z-30 bg-white/70 backdrop-blur-xl border-b border-slate-200/50">
                <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-all duration-200 bg-slate-100 hover:bg-slate-200 active:scale-95 active:bg-slate-300 px-4 py-2 rounded-xl text-sm font-medium hover:shadow-md touch-manipulation select-none"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </button>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight">Analytics</h2>
                    <div className="w-20"></div>
                </div>
            </nav>

            <div className="max-w-3xl mx-auto p-4 space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-5 rounded-2xl shadow-lg shadow-emerald-500/20 text-white active:scale-[0.98] transition-transform duration-150 touch-manipulation select-none cursor-pointer">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="w-5 h-5 opacity-80" />
                            <span className="text-emerald-100 text-sm font-medium">Total Collected</span>
                        </div>
                        <p className="text-2xl font-bold tracking-tight">₹{totalCollected.toLocaleString()}</p>
                    </div>
                    <div className="bg-gradient-to-br from-rose-500 to-rose-600 p-5 rounded-2xl shadow-lg shadow-rose-500/20 text-white active:scale-[0.98] transition-transform duration-150 touch-manipulation select-none cursor-pointer">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingDown className="w-5 h-5 opacity-80" />
                            <span className="text-rose-100 text-sm font-medium">Total Expenses</span>
                        </div>
                        <p className="text-2xl font-bold tracking-tight">₹{totalExpense.toLocaleString()}</p>
                    </div>
                </div>

                {/* Comparison Graph */}
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden active:scale-[0.99] transition-transform duration-150 touch-manipulation">
                    <div className="p-6 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                                <BarChart3 className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-slate-900 font-semibold">Collection vs Expense</h3>
                                <p className="text-slate-500 text-sm">Cumulative overview</p>
                            </div>
                        </div>
                    </div>
                    <div className="p-6">
                        {/* Custom Legend */}
                        <div className="flex justify-end gap-6 mb-4">
                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                                <span className="text-sm text-slate-600 font-medium">Collected</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                                <span className="text-sm text-slate-600 font-medium">Expenses</span>
                            </div>
                        </div>
                        <div className="h-72">
                            <Line data={lineData} options={lineOptions} />
                        </div>
                    </div>
                </div>

                {/* Category Breakdown */}
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden active:scale-[0.99] transition-transform duration-150 touch-manipulation">
                    <div className="p-6 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/30">
                                <PieChartIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-slate-900 font-semibold">Category Breakdown</h3>
                                <p className="text-slate-500 text-sm">Expense distribution</p>
                            </div>
                        </div>
                    </div>
                    <div className="p-6">
                        {totalExpense > 0 ? (
                            <div className="flex flex-col lg:flex-row items-center gap-8">
                                <div className="w-48 h-48 flex-shrink-0">
                                    <Doughnut data={doughnutData} options={chartOptions} />
                                </div>
                                <div className="flex-1 w-full space-y-3">
                                    {categoryLabels.slice(0, 5).map((cat, i) => (
                                        <div
                                            key={cat}
                                            className="flex items-center justify-between p-3 bg-slate-50 rounded-xl active:bg-slate-200 active:scale-[0.98] transition-all duration-150 touch-manipulation select-none"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span
                                                    className="w-3 h-3 rounded-full shadow-sm ring-2 ring-white"
                                                    style={{ backgroundColor: doughnutData.datasets[0].backgroundColor[i] }}
                                                ></span>
                                                <span className="text-slate-700 font-medium text-sm">{cat}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-slate-900 font-bold text-sm">₹{categoryValues[i].toLocaleString()}</span>
                                                <span className="text-slate-400 text-xs ml-2">
                                                    ({((categoryValues[i] / totalExpense) * 100).toFixed(1)}%)
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                    {categoryLabels.length > 5 && (
                                        <p className="text-slate-400 text-xs text-center pt-2">
                                            +{categoryLabels.length - 5} more categories
                                        </p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <PieChartIcon className="w-8 h-8 text-slate-300" />
                                </div>
                                <p className="text-slate-400 font-medium">No expenses recorded yet</p>
                                <p className="text-slate-300 text-sm mt-1">Start adding expenses to see breakdown</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Detailed Stats List */}
                {categoryLabels.length > 0 && (
                    <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden active:scale-[0.99] transition-transform duration-150 touch-manipulation">
                        <div className="p-6 border-b border-slate-100">
                            <h3 className="text-slate-900 font-semibold">Detailed Breakdown</h3>
                            <p className="text-slate-500 text-sm">All categories with amounts</p>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {categoryLabels.map((cat, i) => (
                                <div
                                    key={cat}
                                    className="flex items-center justify-between p-4 hover:bg-slate-50 active:bg-slate-100 active:scale-[0.99] transition-all duration-150 touch-manipulation select-none"
                                >
                                    <div className="flex items-center gap-3">
                                        <span
                                            className="w-4 h-4 rounded-full shadow-sm ring-2 ring-white"
                                            style={{ backgroundColor: doughnutData.datasets[0].backgroundColor[i] }}
                                        ></span>
                                        <span className="text-slate-700 font-medium">{cat}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${(categoryValues[i] / totalExpense) * 100}%`,
                                                    backgroundColor: doughnutData.datasets[0].backgroundColor[i]
                                                }}
                                            ></div>
                                        </div>
                                        <div className="text-right min-w-[100px]">
                                            <span className="text-slate-900 font-bold">₹{categoryValues[i].toLocaleString()}</span>
                                            <span className="text-slate-400 text-xs block">
                                                {((categoryValues[i] / totalExpense) * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
