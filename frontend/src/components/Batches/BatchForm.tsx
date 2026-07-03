/* eslint-disable react-hooks/set-state-in-effect */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BatchAPI, ProductAPI } from '../../api/api';
import './BatchForm.css';

interface Product {
    product_id: number;
    flavour_name: string;
    size_name: string;
}

interface ProductEntry {
    product_id: number;
    quantity: number;
}

interface BatchFormData {
    batch_number: string;
    batch_date: string;
    expiry_date: string;
    supervisor_id: number;
    notes: string;
    products: ProductEntry[];
}

interface ApiError {
    response?: {
        data?: {
            error?: string;
        };
    };
}

interface BatchProduct {
    product_id: number;
    quantity: number;
    flavour_name: string;
    size_name: string;
}

const SUPERVISORS = [
    { id: 1, name: 'Jack' },
    { id: 2, name: 'Namuyanja' },
    { id: 6, name: 'Alex' },
    { id: 7, name: 'Levi' },
    { id: 13, name: 'System Admin' }
];

const BatchForm: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState<boolean>(false);
    const [products, setProducts] = useState<Product[]>([]);
    const [formError, setFormError] = useState<string>('');
    const [formData, setFormData] = useState<BatchFormData>({
        batch_number: '',
        batch_date: new Date().toISOString().split('T')[0],
        expiry_date: '',
        supervisor_id: 13,
        notes: '',
        products: []
    });

    const fetchProducts = useCallback(async (): Promise<void> => {
        try {
            const response = await ProductAPI.getAll();
            setProducts((response.data || []) as Product[]);
        } catch (error) {
            console.error('Error fetching products:', error);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: name === 'supervisor_id' ? parseInt(value, 10) : value
        }));
    };

    const handleProductChange = (index: number, field: keyof ProductEntry, value: string): void => {
        const updatedProducts = [...formData.products];
        updatedProducts[index] = {
            ...updatedProducts[index],
            [field]: parseInt(value, 10) || 0
        };
        setFormData({
            ...formData,
            products: updatedProducts
        });
    };

    const addProductRow = (): void => {
        setFormData({
            ...formData,
            products: [...formData.products, { product_id: 0, quantity: 0 }]
        });
    };

    const removeProductRow = (index: number): void => {
        const updatedProducts = formData.products.filter((_, i) => i !== index);
        setFormData({
            ...formData,
            products: updatedProducts
        });
    };

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        setFormError('');

        const validProducts = formData.products.filter(p => p.product_id > 0 && p.quantity > 0);
        if (validProducts.length === 0) {
            setFormError('Please add at least one product with a valid quantity before submitting.');
            return;
        }

        // Map to include flavour_name and size_name from the products list
        const productsForAPI: BatchProduct[] = validProducts.map(p => {
            const product = products.find(prod => prod.product_id === p.product_id);
            return {
                product_id: p.product_id,
                quantity: p.quantity,
                flavour_name: product?.flavour_name || '',
                size_name: product?.size_name || ''
            };
        });

        setLoading(true);
        try {
            await BatchAPI.create({
                batch_number: formData.batch_number,
                batch_date: formData.batch_date,
                expiry_date: formData.expiry_date,
                supervisor_id: formData.supervisor_id,
                notes: formData.notes,
                products: productsForAPI
            });

            navigate('/batches');
        } catch (error: unknown) {
            const apiError = error as ApiError;
            setFormError(apiError.response?.data?.error || 'Something went wrong while creating this batch. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = (): void => {
        navigate('/batches');
    };

    return (
        <div className="batch-form">
            <div className="page-header">
                <div className="header-left">
                    <div className="header-icon">
                        <i className="bi bi-box-seam" aria-hidden="true"></i>
                    </div>
                    <div className="header-text">
                        <h1>Record New Batch</h1>
                        <p className="header-subtitle">Log a new production batch and the products it yielded</p>
                    </div>
                </div>
                <div className="header-actions">
                    <button className="btn-secondary" onClick={handleCancel}>
                        <i className="bi bi-x-lg" aria-hidden="true"></i>
                        Cancel
                    </button>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="form-container" noValidate>
                {formError && (
                    <div className="alert alert-error" role="alert" aria-live="polite">
                        <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                        <span>{formError}</span>
                    </div>
                )}

                <div className="form-grid">
                    <div className="form-group">
                        <label htmlFor="batch_number">
                            <i className="bi bi-upc-scan" aria-hidden="true"></i>
                            Batch Number <span className="required">*</span>
                        </label>
                        <input
                            type="text"
                            id="batch_number"
                            name="batch_number"
                            value={formData.batch_number}
                            onChange={handleChange}
                            placeholder="e.g., BATCH-001"
                            required
                            aria-required="true"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="batch_date">
                            <i className="bi bi-calendar-event" aria-hidden="true"></i>
                            Batch Date <span className="required">*</span>
                        </label>
                        <input
                            type="date"
                            id="batch_date"
                            name="batch_date"
                            value={formData.batch_date}
                            onChange={handleChange}
                            required
                            aria-required="true"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="expiry_date">
                            <i className="bi bi-calendar-x" aria-hidden="true"></i>
                            Expiry Date
                        </label>
                        <input
                            type="date"
                            id="expiry_date"
                            name="expiry_date"
                            value={formData.expiry_date}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="supervisor_id">
                            <i className="bi bi-person-badge" aria-hidden="true"></i>
                            Supervisor
                        </label>
                        <select
                            id="supervisor_id"
                            name="supervisor_id"
                            value={formData.supervisor_id}
                            onChange={handleChange}
                        >
                            {SUPERVISORS.map((s) => (
                                <option key={s.id} value={s.id}>{s.name}</option>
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
                            placeholder="Any notes about this batch..."
                            rows={3}
                        />
                    </div>
                </div>

                <div className="products-section">
                    <div className="products-header">
                        <h3>
                            <i className="bi bi-clipboard-data" aria-hidden="true"></i>
                            Products Produced
                            <span className="product-count">{formData.products.length}</span>
                        </h3>
                        <button type="button" className="btn-add-product" onClick={addProductRow}>
                            <i className="bi bi-plus-circle" aria-hidden="true"></i>
                            Add Product
                        </button>
                    </div>

                    {formData.products.length > 0 && (
                        <div className="product-row product-row-labels">
                            <span>Product</span>
                            <span>Quantity</span>
                            <span className="action-label">Action</span>
                        </div>
                    )}

                    {formData.products.map((item, index) => (
                        <div key={index} className="product-row">
                            <select
                                className="product-select"
                                aria-label={`Product for row ${index + 1}`}
                                value={item.product_id}
                                onChange={(e) => handleProductChange(index, 'product_id', e.target.value)}
                            >
                                <option value={0}>Select Product</option>
                                {products.map((p) => (
                                    <option key={p.product_id} value={p.product_id}>
                                        {p.flavour_name} - {p.size_name}
                                    </option>
                                ))}
                            </select>

                            <input
                                type="number"
                                className="quantity-input"
                                aria-label={`Quantity for row ${index + 1}`}
                                value={item.quantity || ''}
                                onChange={(e) => handleProductChange(index, 'quantity', e.target.value)}
                                placeholder="Qty"
                                min="0"
                            />

                            <button
                                type="button"
                                className="btn-remove"
                                onClick={() => removeProductRow(index)}
                                aria-label={`Remove product row ${index + 1}`}
                            >
                                <i className="bi bi-x-lg" aria-hidden="true"></i>
                            </button>
                        </div>
                    ))}

                    {formData.products.length === 0 && (
                        <div className="empty-state">
                            <i className="bi bi-inbox" aria-hidden="true"></i>
                            <p>No products added yet</p>
                            <span className="empty-subtext">Click &quot;Add Product&quot; to record the batch output</span>
                        </div>
                    )}
                </div>

                <button type="submit" className="btn-submit" disabled={loading} aria-busy={loading}>
                    {loading ? (
                        <>
                            <span className="spinner-small"></span>
                            Creating Batch...
                        </>
                    ) : (
                        <>
                            <i className="bi bi-check-circle" aria-hidden="true"></i>
                            Create Batch
                        </>
                    )}
                </button>
            </form>
        </div>
    );
};

export default BatchForm;