/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/immutability */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExpenditureAPI, StaffAPI } from '../../api/api';
import './ExpenditureForm.css';

interface Staff {
    staff_id: number;
    name: string;
    role: string;
}

const ExpenditureForm: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [formError, setFormError] = useState('');
    const [formSuccess, setFormSuccess] = useState('');
    const [formData, setFormData] = useState({
        category: '',
        description: '',
        quantity: 0,
        unit: '',
        amount_ugx: 0,
        paid_by: 0,
        expenditure_date: new Date().toISOString().split('T')[0],
        notes: ''
    });

    const categories = [
        'Milk', 'Milk Powder', 'Sugar', 'Starch', 'Bushela', 'Stabilizer',
        'Culture', 'Matapolo', 'Vanilla Essence', 'Bottles 1L', 'Bottles 300ml',
        'Stickers', 'Tencan', 'Transport', 'Uniform Washing', 'Allowance', 'Ice', 'Other'
    ];

    useEffect(() => {
        fetchStaff();
    }, []);

    const fetchStaff = async () => {
        try {
            const response = await StaffAPI.getAll();
            setStaff(response.data || []);
        } catch (error) {
            console.error('Error fetching staff:', error);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value
        });
        // Clear errors on change
        if (formError) setFormError('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setFormError('');
        setFormSuccess('');

        // Validate required fields
        if (!formData.category) {
            setFormError('Please select a category');
            setLoading(false);
            return;
        }
        if (formData.quantity <= 0) {
            setFormError('Quantity must be greater than 0');
            setLoading(false);
            return;
        }
        if (!formData.unit) {
            setFormError('Unit is required');
            setLoading(false);
            return;
        }
        if (formData.amount_ugx <= 0) {
            setFormError('Amount must be greater than 0');
            setLoading(false);
            return;
        }

        try {
            await ExpenditureAPI.create(formData);
            setFormSuccess('Expenditure recorded successfully!');
            // Reset form
            setFormData({
                category: '',
                description: '',
                quantity: 0,
                unit: '',
                amount_ugx: 0,
                paid_by: 0,
                expenditure_date: new Date().toISOString().split('T')[0],
                notes: ''
            });
            // Navigate after delay
            setTimeout(() => navigate('/'), 2000);
        } catch (error: any) {
            setFormError(error.response?.data?.error || 'Error recording expenditure');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        navigate('/');
    };

    return (
        <div className="expenditure-form">
            <div className="page-header">
                <div className="header-left">
                    <div className="header-icon">
                        <i className="bi bi-wallet2" aria-hidden="true"></i>
                    </div>
                    <div className="header-text">
                        <h1>Record Expenditure</h1>
                        <p className="header-subtitle">Log a new expense or purchase for the business</p>
                    </div>
                </div>
                <div className="header-actions">
                    <button className="btn-secondary" onClick={handleCancel}>
                        <i className="bi bi-x-lg" aria-hidden="true"></i>
                        Cancel
                    </button>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="form-container">
                {formError && (
                    <div className="form-alert form-alert-error" role="alert">
                        <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                        <span>{formError}</span>
                    </div>
                )}

                {formSuccess && (
                    <div className="form-alert form-alert-success" role="status">
                        <i className="bi bi-check-circle" aria-hidden="true"></i>
                        <span>{formSuccess}</span>
                    </div>
                )}

                <div className="form-grid">
                    <div className="form-group">
                        <label htmlFor="category">
                            <i className="bi bi-tag" aria-hidden="true"></i>
                            Category <span className="required">*</span>
                        </label>
                        <select
                            id="category"
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            required
                            className={formError && !formData.category ? 'error' : ''}
                        >
                            <option value="">Select Category</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="expenditure_date">
                            <i className="bi bi-calendar-event" aria-hidden="true"></i>
                            Date <span className="required">*</span>
                        </label>
                        <input
                            id="expenditure_date"
                            type="date"
                            name="expenditure_date"
                            value={formData.expenditure_date}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="description">
                            <i className="bi bi-card-text" aria-hidden="true"></i>
                            Description
                        </label>
                        <input
                            id="description"
                            type="text"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="e.g., 3kg milk powder from Kabalagala"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="quantity">
                            <i className="bi bi-boxes" aria-hidden="true"></i>
                            Quantity <span className="required">*</span>
                        </label>
                        <input
                            id="quantity"
                            type="number"
                            name="quantity"
                            value={formData.quantity}
                            onChange={handleChange}
                            placeholder="0"
                            min="0"
                            step="0.01"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="unit">
                            <i className="bi bi-rulers" aria-hidden="true"></i>
                            Unit <span className="required">*</span>
                        </label>
                        <input
                            id="unit"
                            type="text"
                            name="unit"
                            value={formData.unit}
                            onChange={handleChange}
                            placeholder="e.g., kg, litres, dozens"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="amount_ugx">
                            <i className="bi bi-cash-coin" aria-hidden="true"></i>
                            Amount (UGX) <span className="required">*</span>
                        </label>
                        <div className="currency-input">
                            <span className="currency-prefix">UGX</span>
                            <input
                                id="amount_ugx"
                                type="number"
                                name="amount_ugx"
                                value={formData.amount_ugx}
                                onChange={handleChange}
                                placeholder="0"
                                min="0"
                                step="100"
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="paid_by">
                            <i className="bi bi-person-badge" aria-hidden="true"></i>
                            Paid By
                        </label>
                        <select
                            id="paid_by"
                            name="paid_by"
                            value={formData.paid_by}
                            onChange={handleChange}
                        >
                            <option value={0}>Select Staff</option>
                            {staff.map((s) => (
                                <option key={s.staff_id} value={s.staff_id}>
                                    {s.name} ({s.role})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group full-width">
                        <label htmlFor="notes">
                            <i className="bi bi-journal-text" aria-hidden="true"></i>
                            Notes
                        </label>
                        <textarea
                            id="notes"
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            placeholder="Additional notes..."
                            rows={3}
                        />
                    </div>
                </div>

                <button type="submit" className="btn-primary submit-btn" disabled={loading}>
                    {loading ? (
                        <>
                            <span className="spinner-small"></span>
                            Recording...
                        </>
                    ) : (
                        <>
                            <i className="bi bi-check-circle" aria-hidden="true"></i>
                            Record Expenditure
                        </>
                    )}
                </button>
            </form>
        </div>
    );
};

export default ExpenditureForm;