/* eslint-disable no-empty-pattern */

/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect, useCallback } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
    Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import {
    BatchAPI,
    OrderAPI,
    DeliveryAPI,
    CreditAPI,
    CustomerAPI,
    ProductAPI,
    RawMaterialAPI
} from '../../api/api';
import MetricCard from './MetricCard';
import './Dashboard.css';

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
    Filler
);

// ============ TYPE DEFINITIONS ============

interface Batch {
    batch_id: number;
    batch_number: string;
    batch_date: string;
    total_units: number;
    status: string;
    created_at?: string;
}

interface Order {
    order_id: number;
    order_number?: string;
    order_date: string;
    status: string;
    customer_id: number;
    total_amount: number | string;
}

interface Delivery {
    delivery_id: number;
    delivery_date: string;
    status: string;
    order_id: number;
}

interface CreditSummary {
    total_outstanding: number | string;
}

interface CustomerData {
    customer_id: number;
    name: string;
    location?: string | null;
    phone?: string | null;
    customer_type?: string;
    notes?: string;
    created_at?: string;
}

interface Product {
    product_id: number;
    product_name: string;
    price: number;
}

interface RawMaterial {
    material_id: number;
    material_name: string;
    unit: string;
    cost_per_unit_ugx: number;
    current_stock: number;
    minimum_stock: number;
    low_stock?: boolean;
}

interface MetricData {
    todayBatches: number;
    pendingDeliveries: number;
    lowStock: number;
    creditOutstanding: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    totalRevenue: number;
}

interface ChartData {
    labels: string[];
    datasets: {
        label: string;
        data: number[];
        backgroundColor: string;
        borderColor?: string;
        fill?: boolean;
        tension?: number;
        borderRadius?: number;
    }[];
}

interface DailyBatch {
    date: string;
    count: number;
}

const Dashboard: React.FC = () => {
    const [metrics, setMetrics] = useState<MetricData>({
        todayBatches: 0,
        pendingDeliveries: 0,
        lowStock: 0,
        creditOutstanding: 0,
        totalOrders: 0,
        totalCustomers: 0,
        totalProducts: 0,
        totalRevenue: 0
    });
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>('');
    const [recentBatches, setRecentBatches] = useState<Batch[]>([]);
    const [lowStockItems, setLowStockItems] = useState<RawMaterial[]>([]);
    const [chartData, setChartData] = useState<ChartData | null>(null);
    const [revenueChartData, setRevenueChartData] = useState<ChartData | null>(null);
    const [] = useState<number>(0);

    // Helper to parse date string like "03 Jul 2026" to Date object
    const parseBatchDate = (dateStr: string): Date | null => {
        if (!dateStr) return null;
        try {
            const parts = dateStr.split(' ');
            if (parts.length === 3) {
                const day = parseInt(parts[0]);
                const monthStr = parts[1];
                const year = parseInt(parts[2]);
                
                const monthMap: Record<string, number> = {
                    'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
                    'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
                };
                const month = monthMap[monthStr];
                if (month !== undefined && !isNaN(day) && !isNaN(year)) {
                    return new Date(year, month, day);
                }
            }
            const date = new Date(dateStr);
            if (!isNaN(date.getTime())) {
                return date;
            }
            return null;
        } catch {
            return null;
        }
    };

    const isSameDay = (date1: Date, date2: Date): boolean => {
        return date1.getFullYear() === date2.getFullYear() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getDate() === date2.getDate();
    };

    const safeToNumber = (value: number | string): number => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
            const parsed = parseFloat(value);
            return isNaN(parsed) ? 0 : parsed;
        }
        return 0;
    };

    const getStatusBadgeClass = useCallback((status: string): string => {
        const statusMap: Record<string, string> = {
            completed: 'badge-success',
            pending: 'badge-warning',
            in_progress: 'badge-info',
            cancelled: 'badge-danger',
            delivered: 'badge-success',
            failed: 'badge-danger'
        };
        return statusMap[status?.toLowerCase()] || 'badge-secondary';
    }, []);

    const fetchDashboardData = useCallback(async (): Promise<void> => {
        setLoading(true);
        setError('');
        try {
            const [
                batchesRes,
                ordersRes,
                deliveriesRes,
                creditRes,
                customersRes,
                productsRes,
                rawMaterialsRes
            ] = await Promise.all([
                BatchAPI.getAll(),
                OrderAPI.getAll(),
                DeliveryAPI.getAll(),
                CreditAPI.getSummary(),
                CustomerAPI.getAll(),
                ProductAPI.getAll(),
                RawMaterialAPI.getAll()
            ]);

            const batches = (batchesRes?.data || []) as Batch[];
            const orders = (ordersRes?.data || []) as unknown as Order[];
            const deliveries = (deliveriesRes?.data || []) as unknown as Delivery[];
            const credit = (creditRes?.data || { total_outstanding: 0 }) as CreditSummary;
            const customers = (customersRes?.data || []) as CustomerData[];
            const products = (productsRes?.data || []) as unknown as Product[];
            const rawMaterials = (rawMaterialsRes?.data || []) as RawMaterial[];

            const today = new Date();
            const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

            const todayBatches = batches.filter((batch: Batch) => {
                if (!batch.batch_date) return false;
                const batchDate = parseBatchDate(batch.batch_date);
                if (!batchDate) return false;
                return isSameDay(batchDate, todayDate);
            }).length;

            const pendingDeliveries = deliveries.filter(
                (delivery: Delivery) => delivery.status === 'pending'
            ).length;

            const lowStockItemsList = rawMaterials.filter(
                (item: RawMaterial) => item.current_stock <= item.minimum_stock
            );
            const lowStock = lowStockItemsList.length;

            const totalOrders = orders.length;
            const totalCustomers = customers.length;
            const totalProducts = products.length;
            
            const totalRevenue = orders.reduce((sum: number, order: Order) => {
                return sum + safeToNumber(order.total_amount);
            }, 0);

            const creditOutstanding = safeToNumber(credit.total_outstanding);

            setMetrics({
                todayBatches,
                pendingDeliveries,
                lowStock,
                creditOutstanding,
                totalOrders,
                totalCustomers,
                totalProducts,
                totalRevenue
            });

            setRecentBatches(batches.slice(0, 10));
            setLowStockItems(lowStockItemsList);

            // Prepare chart data - Last 7 days
            const last7Days: Date[] = [];
            for (let i = 6; i >= 0; i -= 1) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                last7Days.push(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
            }

            const dailyBatches: DailyBatch[] = last7Days.map((date: Date) => {
                const count = batches.filter((batch: Batch) => {
                    if (!batch.batch_date) return false;
                    const batchDate = parseBatchDate(batch.batch_date);
                    if (!batchDate) return false;
                    return isSameDay(batchDate, date);
                }).length;
                
                return { 
                    date: date.toISOString().split('T')[0], 
                    count 
                };
            });

            setChartData({
                labels: dailyBatches.map((d: DailyBatch) => {
                    const [year, month, day] = d.date.split('-').map(Number);
                    const date = new Date(year, month - 1, day);
                    return date.toLocaleDateString('en-UG', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                    });
                }),
                datasets: [
                    {
                        label: 'Batches Produced',
                        data: dailyBatches.map((d: DailyBatch) => d.count),
                        backgroundColor: '#1D9E75',
                        borderRadius: 4
                    }
                ]
            });

            const dailyRevenue = last7Days.map((date: Date) => {
                const dayOrders = orders.filter((order: Order) => {
                    if (!order.order_date) return false;
                    try {
                        const orderDate = new Date(order.order_date);
                        const orderDay = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate());
                        return isSameDay(orderDay, date);
                    } catch {
                        return false;
                    }
                });
                return dayOrders.reduce((sum: number, order: Order) => {
                    return sum + safeToNumber(order.total_amount);
                }, 0);
            });

            setRevenueChartData({
                labels: last7Days.map((date: Date) => {
                    return date.toLocaleDateString('en-UG', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                    });
                }),
                datasets: [
                    {
                        label: 'Revenue (UGX)',
                        data: dailyRevenue,
                        backgroundColor: 'rgba(29, 158, 117, 0.2)',
                        borderColor: '#1D9E75',
                        fill: true,
                        tension: 0.4
                    }
                ]
            });
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            setError('Unable to load dashboard data right now. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    // ✅ Fetch data on mount
    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    // ✅ Option 4: Auto-refresh when page gets focus
    useEffect(() => {
        const handleFocus = () => {
            console.log('🔄 Dashboard refreshed on focus');
            fetchDashboardData();
        };
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, [fetchDashboardData]);

    // ✅ Optional: Refresh every 30 seconds (optional)
    useEffect(() => {
        const interval = setInterval(() => {
            fetchDashboardData();
        }, 30000); // Refresh every 30 seconds
        
        return () => clearInterval(interval);
    }, [fetchDashboardData]);

    const handleRetry = (): void => {
        fetchDashboardData();
    };

    if (loading && !metrics.todayBatches) {
        return (
            <div className="dashboard">
                <div className="loading-state">
                    <div className="spinner" />
                    <p>Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <h1>Dashboard</h1>
                <p className="dashboard-welcome">Welcome to the CreamJoy Management System</p>
            </div>

            {error && (
                <div className="error-message">
                    <i className="bi bi-exclamation-circle" />
                    <span>{error}</span>
                    <button
                        type="button"
                        className="btn-retry"
                        onClick={handleRetry}
                    >
                        <i className="bi bi-arrow-repeat" />
                        Retry
                    </button>
                </div>
            )}

            <div className="metrics-grid">
                <MetricCard
                    title="Today's Batches"
                    value={metrics.todayBatches}
                    icon="bi bi-box-seam"
                    color="primary"
                />
                <MetricCard
                    title="Pending Deliveries"
                    value={metrics.pendingDeliveries}
                    icon="bi bi-truck"
                    color="warning"
                />
                <MetricCard
                    title="Low Stock Alerts"
                    value={metrics.lowStock}
                    icon="bi bi-exclamation-triangle"
                    color="danger"
                />
                <MetricCard
                    title="Total Revenue"
                    value={metrics.totalRevenue}
                    icon="bi bi-cash-stack"
                    color="success"
                    isCurrency={true}
                />
                <MetricCard
                    title="Credit Outstanding"
                    value={metrics.creditOutstanding}
                    icon="bi bi-wallet2"
                    color="info"
                    isCurrency={true}
                />
            </div>

            <div className="dashboard-content">
                <div className="chart-section">
                    <h3>Production Activity (Last 7 Days)</h3>
                    {loading ? (
                        <p>Loading chart data...</p>
                    ) : chartData ? (
                        <Bar
                            data={chartData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: true,
                                plugins: {
                                    legend: {
                                        display: false
                                    }
                                },
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        ticks: {
                                            stepSize: 1
                                        }
                                    }
                                }
                            }}
                        />
                    ) : (
                        <p>No chart data available</p>
                    )}
                </div>

                <div className="chart-section">
                    <h3>Revenue Trend (Last 7 Days)</h3>
                    {loading ? (
                        <p>Loading chart data...</p>
                    ) : revenueChartData ? (
                        <Line
                            data={revenueChartData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: true,
                                plugins: {
                                    legend: {
                                        display: false
                                    }
                                },
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        ticks: {
                                            callback: (value: number | string) => `UGX ${Number(value).toLocaleString()}`
                                        }
                                    }
                                }
                            }}
                        />
                    ) : (
                        <p>No revenue data available</p>
                    )}
                </div>
            </div>

            <div className="low-stock-section">
                <div className="section-header">
                    <h3>
                        <i className="bi bi-exclamation-triangle" />
                        Low Stock Items
                    </h3>
                    <span className="low-stock-count">{lowStockItems.length} items</span>
                </div>
                {lowStockItems.length === 0 ? (
                    <div className="low-stock-empty">
                        <i className="bi bi-check-circle" />
                        <p>All items are well stocked</p>
                    </div>
                ) : (
                    <table className="low-stock-table">
                        <thead>
                            <tr>
                                <th>Material</th>
                                <th>Unit</th>
                                <th>Current Stock</th>
                                <th>Min Stock</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lowStockItems.map((item) => (
                                <tr key={item.material_id}>
                                    <td><strong>{item.material_name}</strong></td>
                                    <td>{item.unit}</td>
                                    <td className="stock-critical">{item.current_stock}</td>
                                    <td>{item.minimum_stock}</td>
                                    <td>
                                        <span className="badge badge-danger">Critical</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div className="recent-section">
                <h3>Recent Batches</h3>
                {loading ? (
                    <p>Loading...</p>
                ) : recentBatches.length === 0 ? (
                    <p className="empty-state">No recent batches found</p>
                ) : (
                    <table className="recent-table">
                        <thead>
                            <tr>
                                <th><i className="bi bi-upc-scan" /> Batch #</th>
                                <th><i className="bi bi-calendar-event" /> Date</th>
                                <th><i className="bi bi-boxes" /> Total Units</th>
                                <th><i className="bi bi-info-circle" /> Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentBatches.map((batch: Batch) => (
                                <tr key={batch.batch_id}>
                                    <td>{batch.batch_number}</td>
                                    <td>{batch.batch_date}</td>
                                    <td>{batch.total_units || 0}</td>
                                    <td>
                                        <span className={`badge ${getStatusBadgeClass(batch.status)}`}>
                                            {batch.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default Dashboard;