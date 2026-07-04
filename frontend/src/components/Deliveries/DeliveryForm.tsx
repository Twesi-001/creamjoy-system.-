/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { DeliveryAPI, OrderAPI, StaffAPI } from '../../api/api';
import './DeliveryForm.css';

interface Order {
    order_id: number;
    customer_name: string;
    order_date: string;
    total_amount: number;
    status?: string;
    payment_status?: string;
}

interface Staff {
    staff_id: number;
    name: string;
    role: string;
}

interface FormData {
    order_id: number;
    staff_id: number;
    delivery_date: string;
    delivery_type: string;
    status: string;
    notes: string;
}

interface ApiError {
    response?: {
        data?: {
            error?: string;
        };
    };
}

interface OrderData {
    order_id: number;
    customer_name?: string;
    order_date: string;
    total_amount?: number | string;
    payment_status?: string;
    status?: string;
}

const DeliveryForm: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState<boolean>(false);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [successMessage, setSuccessMessage] = useState<string>('');
    const [orders, setOrders] = useState<Order[]>([]);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [formData, setFormData] = useState<FormData>({
        order_id: 0,
        staff_id: 0,
        delivery_date: new Date().toISOString().split('T')[0],
        delivery_type: 'outgoing',
        status: 'pending',
        notes: ''
    });

    const fetchData = useCallback(async (): Promise<void> => {
        setLoading(true);
        setError('');
        try {
            const [ordersRes, staffRes] = await Promise.all([
                OrderAPI.getAll(),
                StaffAPI.getAll()
            ]);
            
            const ordersData: Order[] = [];
            const ordersResult = ordersRes.data;
            
            if (Array.isArray(ordersResult)) {
                ordersResult.forEach((order: OrderData) => {
                    const orderStatus = order.status || order.payment_status || 'pending';
                    if (orderStatus !== 'delivered' && orderStatus !== 'completed') {
                        ordersData.push({
                            order_id: order.order_id,
                            customer_name: order.customer_name || 'Unknown Customer',
                            order_date: order.order_date,
                            total_amount: typeof order.total_amount === 'number' ? order.total_amount : 0,
                            status: orderStatus
                        });
                    }
                });
            }
            
            setOrders(ordersData);
            setStaff((staffRes.data || []) as Staff[]);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError('Unable to load required data. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>): void => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: name === 'order_id' || name === 'staff_id' ? parseInt(value, 10) || 0 : value
        }));
        if (error) setError('');
    };

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        setSuccessMessage('');

        if (!formData.order_id) {
            setError('Please select an order.');
            setSubmitting(false);
            return;
        }

        if (!formData.delivery_date) {
            setError('Please select a delivery date.');
            setSubmitting(false);
            return;
        }

        try {
            await DeliveryAPI.create({
                order_id: formData.order_id,
                staff_id: formData.staff_id || undefined,
                delivery_date: formData.delivery_date,
                status: formData.status,
                notes: formData.notes
            });

            setSuccessMessage('Delivery created successfully!');
            setTimeout(() => {
                navigate('/deliveries');
            }, 1500);
        } catch (err) {
            const apiError = err as ApiError;
            console.error('Error creating delivery:', err);
            setError(apiError.response?.data?.error || 'Failed to create delivery. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = (): void => {
        navigate('/deliveries');
    };

    const getOrderLabel = (order: Order): string => {
        return `#${order.order_id} - ${order.customer_name} (${order.order_date})`;
    };

    if (loading) {
        return (
            <div className="delivery-form">
                <div className="loading-state">
                    <div className="spinner" />
                    <p>Loading delivery form...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="delivery-form">
            <div className="page-header">
                <div className="header-left">
                    <div className="header-icon">
                        <i className="bi bi-truck" aria-hidden="true" />
                    </div>
                    <div className="header-text">
                        <h1>New Delivery</h1>
                        <p className="header-subtitle">Create a new delivery record for an order</p>
                    </div>
                </div>
                <div className="header-actions">
                    <button className="btn-secondary" onClick={handleCancel}>
                        <i className="bi bi-x-lg" aria-hidden="true" />
                        Cancel
                    </button>
                </div>
            </div>

            {error && (
                <div className="alert alert-error" role="alert">
                    <i className="bi bi-exclamation-circle" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            {successMessage && (
                <div className="alert alert-success" role="status">
                    <i className="bi bi-check-circle" aria-hidden="true" />
                    <span>{successMessage}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="form-container" noValidate>
                <div className="form-grid">
                    <div className="form-group">
                        <label htmlFor="order_id">
                            <i className="bi bi-cart-check" aria-hidden="true" />
                            Order <span className="required">*</span>
                        </label>
                        <select
                            id="order_id"
                            name="order_id"
                            value={formData.order_id}
                            onChange={handleChange}
                            required
                            className={!formData.order_id && error ? 'error' : ''}
                        >
                            <option value={0}>Select an order</option>
                            {orders.length === 0 ? (
                                <option value={0} disabled>No orders available</option>
                            ) : (
                                orders.map((order) => (
                                    <option key={order.order_id} value={order.order_id}>
                                        {getOrderLabel(order)}
                                    </option>
                                ))
                            )}
                        </select>
                        {orders.length === 0 && !loading && (
                            <span className="field-hint">No pending orders available. Create an order first.</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="staff_id">
                            <i className="bi bi-person-badge" aria-hidden="true" />
                            Assigned Staff
                        </label>
                        <select
                            id="staff_id"
                            name="staff_id"
                            value={formData.staff_id}
                            onChange={handleChange}
                        >
                            <option value={0}>Select staff member</option>
                            {staff.map((s) => (
                                <option key={s.staff_id} value={s.staff_id}>
                                    {s.name} ({s.role})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="delivery_date">
                            <i className="bi bi-calendar-event" aria-hidden="true" />
                            Delivery Date <span className="required">*</span>
                        </label>
                        <input
                            id="delivery_date"
                            type="date"
                            name="delivery_date"
                            value={formData.delivery_date}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="delivery_type">
                            <i className="bi bi-arrow-left-right" aria-hidden="true" />
                            Delivery Type
                        </label>
                        <select
                            id="delivery_type"
                            name="delivery_type"
                            value={formData.delivery_type}
                            onChange={handleChange}
                        >
                            <option value="outgoing">Outgoing</option>
                            <option value="incoming">Incoming</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="status">
                            <i className="bi bi-info-circle" aria-hidden="true" />
                            Status
                        </label>
                        <select
                            id="status"
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                        >
                            <option value="pending">Pending</option>
                            <option value="dispatched">Dispatched</option>
                            <option value="delivered">Delivered</option>
                            <option value="received">Received</option>
                            <option value="pending_inspection">Pending Inspection</option>
                            <option value="quality_checked">Quality Checked</option>
                            <option value="stored">Stored</option>
                            <option value="failed">Failed</option>
                            <option value="returned">Returned</option>
                        </select>
                    </div>

                    <div className="form-group full-width">
                        <label htmlFor="notes">
                            <i className="bi bi-journal-text" aria-hidden="true" />
                            Notes
                        </label>
                        <textarea
                            id="notes"
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            placeholder="Additional delivery notes..."
                            rows={3}
                        />
                    </div>
                </div>

                <div className="form-actions">
                    <button type="button" className="btn-secondary" onClick={handleCancel}>
                        Cancel
                    </button>
                    <button type="submit" className="btn-primary" disabled={submitting}>
                        {submitting ? (
                            <>
                                <span className="spinner-small" />
                                Creating...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check-circle" aria-hidden="true" />
                                Create Delivery
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default DeliveryForm;