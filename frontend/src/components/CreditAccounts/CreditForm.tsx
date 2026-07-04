/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditAPI, CustomerAPI, CustomerData } from '../../api/api';
import './CreditForm.css';

interface Customer {
    customer_id: number;
    name: string;
    location?: string;
}

interface FormData {
    customer_id: number;
    amount_ugx: number;
    status: string;
    notes: string;
    amount_paid_ugx: number;
}

interface ApiError {
    response?: {
        data?: {
            error?: string;
        };
    };
}

const CreditForm: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState<boolean>(false);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [successMessage, setSuccessMessage] = useState<string>('');
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [formData, setFormData] = useState<FormData>({
        customer_id: 0,
        amount_ugx: 0,
        status: 'pending',
        notes: '',
        amount_paid_ugx: 0
    });

    const fetchCustomers = useCallback(async (): Promise<void> => {
        setLoading(true);
        setError('');
        try {
            const response = await CustomerAPI.getAll();
            // Map CustomerData to Customer to handle null values
            const mappedCustomers: Customer[] = (response.data || []).map((customer: CustomerData) => ({
                customer_id: customer.customer_id,
                name: customer.name,
                location: customer.location || undefined // Convert null to undefined
            }));
            setCustomers(mappedCustomers);
        } catch (err) {
            console.error('Error fetching customers:', err);
            setError('Unable to load customers. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>): void => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: name === 'customer_id' || name === 'amount_ugx' || name === 'amount_paid_ugx' 
                ? parseFloat(value) || 0 
                : value
        }));
        if (error) setError('');
    };

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        setSuccessMessage('');

        if (!formData.customer_id) {
            setError('Please select a customer.');
            setSubmitting(false);
            return;
        }

        if (formData.amount_ugx <= 0) {
            setError('Please enter a valid amount greater than 0.');
            setSubmitting(false);
            return;
        }

        // ADD DEBUG LOG
        console.log('📤 Submitting credit data:', {
            customer_id: formData.customer_id,
            amount_ugx: formData.amount_ugx,
            status: formData.status,
            notes: formData.notes,
            amount_paid_ugx: formData.amount_paid_ugx
        });

        try {
            const response = await CreditAPI.create({
                customer_id: formData.customer_id,
                amount_ugx: formData.amount_ugx,
                status: formData.status,
                notes: formData.notes,
                amount_paid_ugx: formData.amount_paid_ugx
            });

            // ADD DEBUG LOG
            console.log('✅ Server response:', response);

            setSuccessMessage('Credit account created successfully!');
            setTimeout(() => {
                navigate('/credit');
            }, 1500);
        } catch (err) {
            const apiError = err as ApiError;
            console.error('❌ Error creating credit account:', err);
            setError(apiError.response?.data?.error || 'Failed to create credit account. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = (): void => {
        navigate('/credit');
    };

    if (loading) {
        return (
            <div className="credit-form">
                <div className="loading-state">
                    <div className="spinner" />
                    <p>Loading credit form...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="credit-form">
            <div className="page-header">
                <div className="header-left">
                    <div className="header-icon">
                        <i className="bi bi-wallet2" aria-hidden="true" />
                    </div>
                    <div className="header-text">
                        <h1>New Credit Account</h1>
                        <p className="header-subtitle">Create a new credit account for a customer</p>
                    </div>
                </div>
                <div className="header-actions">
                    <button 
                        type="button" 
                        className="btn-secondary" 
                        onClick={handleCancel}
                    >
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
                        <label htmlFor="customer_id">
                            <i className="bi bi-person" aria-hidden="true" />
                            Customer <span className="required">*</span>
                        </label>
                        <select
                            id="customer_id"
                            name="customer_id"
                            value={formData.customer_id}
                            onChange={handleChange}
                            required
                            className={!formData.customer_id && error ? 'error' : ''}
                        >
                            <option value={0}>Select a customer</option>
                            {customers.length === 0 ? (
                                <option value={0} disabled>No customers available</option>
                            ) : (
                                customers.map((customer) => (
                                    <option key={customer.customer_id} value={customer.customer_id}>
                                        {customer.name} {customer.location ? `(${customer.location})` : ''}
                                    </option>
                                ))
                            )}
                        </select>
                        {customers.length === 0 && !loading && (
                            <span className="field-hint">No customers available. Create a customer first.</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="amount_ugx">
                            <i className="bi bi-cash-coin" aria-hidden="true" />
                            Amount (UGX) <span className="required">*</span>
                        </label>
                        <input
                            id="amount_ugx"
                            type="number"
                            name="amount_ugx"
                            value={formData.amount_ugx || ''}
                            onChange={handleChange}
                            placeholder="Enter amount"
                            required
                            min="1"
                            step="100"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="amount_paid_ugx">
                            <i className="bi bi-check-circle" aria-hidden="true" />
                            Amount Paid (UGX)
                        </label>
                        <input
                            id="amount_paid_ugx"
                            type="number"
                            name="amount_paid_ugx"
                            value={formData.amount_paid_ugx || ''}
                            onChange={handleChange}
                            placeholder="Amount already paid"
                            min="0"
                            step="100"
                        />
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
                            <option value="partial">Partial</option>
                            <option value="overdue">Overdue</option>
                            <option value="paid">Paid</option>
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
                            placeholder="Additional notes about this credit account..."
                            rows={3}
                        />
                    </div>
                </div>

                <div className="form-actions">
                    <button 
                        type="button" 
                        className="btn-secondary" 
                        onClick={handleCancel}
                    >
                        Cancel
                    </button>
                    <button 
                        type="submit" 
                        className="btn-primary" 
                        disabled={submitting}
                    >
                        {submitting ? (
                            <>
                                <span className="spinner-small" />
                                Creating...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check-circle" aria-hidden="true" />
                                Create Credit Account
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreditForm;