
/* eslint-disable react-hooks/exhaustive-deps */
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

    const formatDate = (date: Date): string => {
        return date.toISOString().split('T')[0];
    };

    const getLast7Days = useCallback((): string[] => {
        const dates: string[] = [];
        for (let i = 6; i >= 0; i -= 1) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            dates.push(formatDate(date));
        }
        return dates;
    }, []);

    const formatDateDisplay = (dateStr: string): string => {
        if (!dateStr) return '';
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('en-UG', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return dateStr;
        }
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

    // Helper to safely convert to number
    const safeToNumber = (value: number | string): number => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
            const parsed = parseFloat(value);
            return isNaN(parsed) ? 0 : parsed;
        }
        return 0;
    };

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

        // ✅ FIX: Get today's date in a consistent format
        const today = new Date();
        
        // Alternative: Get today as a Date object without time
        const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        // ✅ FIX: Count today's batches correctly
        const todayBatches = batches.filter((batch: Batch) => {
            if (!batch.batch_date) return false;
            try {
                // Parse the batch date
                const batchDate = new Date(batch.batch_date);
                // Compare year, month, day
                return batchDate.getFullYear() === todayDate.getFullYear() &&
                       batchDate.getMonth() === todayDate.getMonth() &&
                       batchDate.getDate() === todayDate.getDate();
            } catch {
                return false;
            }
        }).length;

        console.log('📊 Today\'s batches:', todayBatches);
        console.log('📊 Total batches:', batches.length);
        console.log('📊 Sample batch date:', batches[0]?.batch_date);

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

        // ✅ FIX: Prepare chart data with correct date comparison
        const last7Days: string[] = [];
        for (let i = 6; i >= 0; i -= 1) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            last7Days.push(dateStr);
        }

        const dailyBatches: DailyBatch[] = last7Days.map((dateStr: string) => {
            // Parse the date string to compare
            const [year, month, day] = dateStr.split('-').map(Number);
            const compareDate = new Date(year, month - 1, day);
            
            const count = batches.filter((batch: Batch) => {
                if (!batch.batch_date) return false;
                try {
                    const batchDate = new Date(batch.batch_date);
                    return batchDate.getFullYear() === compareDate.getFullYear() &&
                           batchDate.getMonth() === compareDate.getMonth() &&
                           batchDate.getDate() === compareDate.getDate();
                } catch {
                    return false;
                }
            }).length;
            
            return { date: dateStr, count };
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

        // ✅ FIX: Revenue chart with correct date comparison
        const dailyRevenue = last7Days.map((dateStr: string) => {
            const [year, month, day] = dateStr.split('-').map(Number);
            const compareDate = new Date(year, month - 1, day);
            
            const dayOrders = orders.filter((order: Order) => {
                if (!order.order_date) return false;
                try {
                    const orderDate = new Date(order.order_date);
                    return orderDate.getFullYear() === compareDate.getFullYear() &&
                           orderDate.getMonth() === compareDate.getMonth() &&
                           orderDate.getDate() === compareDate.getDate();
                } catch {
                    return false;
                }
            });
            return dayOrders.reduce((sum: number, order: Order) => {
                return sum + safeToNumber(order.total_amount);
            }, 0);
        });

        setRevenueChartData({
            labels: last7Days.map((dateStr: string) => {
                const [year, month, day] = dateStr.split('-').map(Number);
                const date = new Date(year, month - 1, day);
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
}, [getLast7Days]);
    useEffect(() => {
        fetchDashboardData();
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
                                    <td>{formatDateDisplay(batch.batch_date)}</td>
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