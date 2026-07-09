import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RawMaterialAPI, SupplierAPI } from '../../api/api';
import './RawMaterialList.css';

interface RawMaterial {
    material_id: number;
    material_name: string;
    unit: string;
    cost_per_unit_ugx: number;
    current_stock: number;
    minimum_stock: number;
    last_restocked: string;
    supplier_id: number;
    supplier_name?: string;
}

interface Supplier {
    supplier_id: number;
    supplier_name: string;
}

interface FormData {
    material_name: string;
    unit: string;
    cost_per_unit_ugx: number;
    current_stock: number;
    minimum_stock: number;
    supplier_id: number;
    last_restocked: string;
}

const RawMaterialList: React.FC = () => {
    const [materials, setMaterials] = useState<RawMaterial[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>('');
    const [successMessage, setSuccessMessage] = useState<string>('');
    const [showForm, setShowForm] = useState<boolean>(false);
    const [editingMaterial, setEditingMaterial] = useState<RawMaterial | null>(null);
    const [formData, setFormData] = useState<FormData>({
        material_name: '',
        unit: '',
        cost_per_unit_ugx: 0,
        current_stock: 0,
        minimum_stock: 0,
        supplier_id: 0,
        last_restocked: new Date().toISOString().split('T')[0]
    });

    const fetchData = useCallback(async (): Promise<void> => {
        setLoading(true);
        setError('');
        try {
            const [materialsRes, suppliersRes] = await Promise.all([
                RawMaterialAPI.getAll(),
                SupplierAPI.getAll()
            ]);
            setMaterials((materialsRes.data || []) as RawMaterial[]);
            setSuppliers((suppliersRes.data || []) as Supplier[]);
        } catch (err: unknown) {
            const errorMessage = err && typeof err === 'object' && 'response' in err 
                ? (err as { response: { data?: { error?: string } } }).response.data?.error 
                : 'Failed to fetch data';
            setError(errorMessage || 'Failed to fetch data');
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        const loadData = async () => {
            if (isMounted) {
                await fetchData();
            }
        };
        loadData();
        return () => {
            isMounted = false;
        };
    }, [fetchData]);

    useEffect(() => {
        if (!successMessage) return;
        const timer = setTimeout(() => setSuccessMessage(''), 5000);
        return () => clearTimeout(timer);
    }, [successMessage]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const value = e.target.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value;
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (editingMaterial) {
                await RawMaterialAPI.update(editingMaterial.material_id, formData);
                setSuccessMessage('Material updated successfully');
            } else {
                await RawMaterialAPI.create(formData);
                setSuccessMessage('Material added successfully');
            }
            setShowForm(false);
            setEditingMaterial(null);
            setFormData({
                material_name: '',
                unit: '',
                cost_per_unit_ugx: 0,
                current_stock: 0,
                minimum_stock: 0,
                supplier_id: 0,
                last_restocked: new Date().toISOString().split('T')[0]
            });
            await fetchData();
        } catch (err: unknown) {
            const errorMessage = err && typeof err === 'object' && 'response' in err 
                ? (err as { response: { data?: { error?: string } } }).response.data?.error 
                : 'Failed to save material';
            setError(errorMessage || 'Failed to save material');
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (material: RawMaterial): void => {
        setEditingMaterial(material);
        setFormData({
            material_name: material.material_name,
            unit: material.unit,
            cost_per_unit_ugx: material.cost_per_unit_ugx,
            current_stock: material.current_stock,
            minimum_stock: material.minimum_stock,
            supplier_id: material.supplier_id || 0,
            last_restocked: material.last_restocked || new Date().toISOString().split('T')[0]
        });
        setShowForm(true);
    };

    const handleDelete = async (id: number): Promise<void> => {
        if (!window.confirm('Are you sure you want to delete this material?')) return;
        try {
            await RawMaterialAPI.delete(id);
            setSuccessMessage('Material deleted successfully');
            await fetchData();
        } catch (err: unknown) {
            const errorMessage = err && typeof err === 'object' && 'response' in err 
                ? (err as { response: { data?: { error?: string } } }).response.data?.error 
                : 'Failed to delete material';
            setError(errorMessage || 'Failed to delete material');
        }
    };

    const handleStockUpdate = async (id: number, action: 'add' | 'subtract'): Promise<void> => {
        const quantity = prompt(`Enter quantity to ${action}:`, '10');
        if (!quantity) return;
        const qty = parseFloat(quantity);
        if (isNaN(qty) || qty <= 0) {
            alert('Please enter a valid quantity');
            return;
        }
        try {
            await RawMaterialAPI.updateStock(id, qty, action);
            setSuccessMessage(`Stock ${action === 'add' ? 'added' : 'removed'} successfully`);
            await fetchData();
        } catch (err: unknown) {
            const errorMessage = err && typeof err === 'object' && 'response' in err 
                ? (err as { response: { data?: { error?: string } } }).response.data?.error 
                : `Failed to ${action} stock`;
            setError(errorMessage || `Failed to ${action} stock`);
        }
    };

    const handleCancel = (): void => {
        setShowForm(false);
        setEditingMaterial(null);
        setFormData({
            material_name: '',
            unit: '',
            cost_per_unit_ugx: 0,
            current_stock: 0,
            minimum_stock: 0,
            supplier_id: 0,
            last_restocked: new Date().toISOString().split('T')[0]
        });
        setError('');
    };

    const getSupplierName = (supplierId: number): string => {
        const supplier = suppliers.find(s => s.supplier_id === supplierId);
        return supplier?.supplier_name || 'N/A';
    };

    const isLowStock = (material: RawMaterial): boolean => {
        return material.current_stock <= material.minimum_stock;
    };

    const summary = useMemo(() => ({
        totalMaterials: materials.length,
        lowStockMaterials: materials.filter((material) => isLowStock(material)).length,
        supplierCount: suppliers.length
    }), [materials, suppliers]);

    return (
        <div className="raw-material-list">
            <div className="page-header">
                <div className="header-left">
                    <div className="header-icon">
                        <i className="bi bi-box-seam" aria-hidden="true"></i>
                    </div>
                    <div className="header-text">
                        <h1>Raw Materials</h1>
                        <p className="header-subtitle">Manage stock inputs, supply levels, and inventory readiness</p>
                    </div>
                </div>
                <div className="header-actions">
                    <div className="header-stats">
                        <span className="stat-pill">
                            <i className="bi bi-boxes" aria-hidden="true"></i>
                            {summary.totalMaterials}
                        </span>
                        <span className="stat-pill stat-pill-warning">
                            <i className="bi bi-exclamation-triangle" aria-hidden="true"></i>
                            {summary.lowStockMaterials} low
                        </span>
                        <span className="stat-pill">
                            <i className="bi bi-building" aria-hidden="true"></i>
                            {summary.supplierCount}
                        </span>
                    </div>
                    <button className="btn-primary" onClick={() => setShowForm(true)}>
                        <i className="bi bi-plus-circle" aria-hidden="true"></i>
                        Add Material
                    </button>
                </div>
            </div>

            {error && (
                <div className="error-message" role="alert">
                    <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
                    <span>{error}</span>
                </div>
            )}

            {successMessage && (
                <div className="success-message">
                    <i className="bi bi-check-circle" aria-hidden="true"></i>
                    <span>{successMessage}</span>
                </div>
            )}

            {showForm && (
                <div className="modal-overlay" onClick={handleCancel}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h2>
                                    <i className={`bi ${editingMaterial ? 'bi-pencil-square' : 'bi-plus-circle'}`} aria-hidden="true"></i>
                                    {editingMaterial ? 'Edit Material' : 'Add New Material'}
                                </h2>
                                <p className="modal-subtext">
                                    {editingMaterial
                                        ? 'Update the raw material details and stock settings.'
                                        : 'Create a raw material record that will appear in the inventory list.'}
                                </p>
                            </div>
                            <button className="modal-close" onClick={handleCancel} aria-label="Close form">
                                <i className="bi bi-x-lg" aria-hidden="true"></i>
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label htmlFor="material_name">
                                    <i className="bi bi-tag" aria-hidden="true"></i> Material Name <span className="required">*</span>
                                </label>
                                <input
                                    id="material_name"
                                    type="text"
                                    name="material_name"
                                    value={formData.material_name}
                                    onChange={handleInputChange}
                                    placeholder="Enter material name"
                                    required
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="unit">
                                        <i className="bi bi-rulers" aria-hidden="true"></i> Unit <span className="required">*</span>
                                    </label>
                                    <input
                                        id="unit"
                                        type="text"
                                        name="unit"
                                        value={formData.unit}
                                        onChange={handleInputChange}
                                        placeholder="kg, L, pieces"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="cost_per_unit_ugx">
                                        <i className="bi bi-cash-coin" aria-hidden="true"></i> Cost per Unit (UGX) <span className="required">*</span>
                                    </label>
                                    <input
                                        id="cost_per_unit_ugx"
                                        type="number"
                                        name="cost_per_unit_ugx"
                                        value={formData.cost_per_unit_ugx}
                                        onChange={handleInputChange}
                                        placeholder="Enter cost"
                                        step="100"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="current_stock">
                                        <i className="bi bi-boxes" aria-hidden="true"></i> Current Stock
                                    </label>
                                    <input
                                        id="current_stock"
                                        type="number"
                                        name="current_stock"
                                        value={formData.current_stock}
                                        onChange={handleInputChange}
                                        placeholder="Enter current stock"
                                        step="0.01"
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="minimum_stock">
                                        <i className="bi bi-exclamation-triangle" aria-hidden="true"></i> Minimum Stock <span className="required">*</span>
                                    </label>
                                    <input
                                        id="minimum_stock"
                                        type="number"
                                        name="minimum_stock"
                                        value={formData.minimum_stock}
                                        onChange={handleInputChange}
                                        placeholder="Enter minimum stock level"
                                        step="0.01"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="supplier_id">
                                        <i className="bi bi-building" aria-hidden="true"></i> Supplier
                                    </label>
                                    <select
                                        id="supplier_id"
                                        name="supplier_id"
                                        value={formData.supplier_id}
                                        onChange={handleInputChange}
                                    >
                                        <option value={0}>Select Supplier</option>
                                        {suppliers.map((s) => (
                                            <option key={s.supplier_id} value={s.supplier_id}>
                                                {s.supplier_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="last_restocked">
                                        <i className="bi bi-calendar-event" aria-hidden="true"></i> Last Restocked
                                    </label>
                                    <input
                                        id="last_restocked"
                                        type="date"
                                        name="last_restocked"
                                        value={formData.last_restocked}
                                        onChange={handleInputChange}
                                    />
                                </div>
                            </div>
                            <div className="form-actions">
                                <button type="button" className="btn-secondary" onClick={handleCancel}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary" disabled={loading}>
                                    {loading ? (
                                        <>
                                            <span className="spinner-small"></span>
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-check-circle" aria-hidden="true"></i>
                                            {editingMaterial ? 'Update Material' : 'Add Material'}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="state-panel state-loading">
                    <div className="spinner"></div>
                    <p>Loading raw materials...</p>
                </div>
            ) : materials.length === 0 ? (
                <div className="state-panel state-empty">
                    <i className="bi bi-inbox" aria-hidden="true"></i>
                    <p>No materials found</p>
                    <span className="empty-subtext">Click "Add Material" to create your first raw material</span>
                </div>
            ) : (
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th><i className="bi bi-tag" aria-hidden="true"></i> Material</th>
                                <th><i className="bi bi-rulers" aria-hidden="true"></i> Unit</th>
                                <th><i className="bi bi-cash-coin" aria-hidden="true"></i> Cost/Unit</th>
                                <th><i className="bi bi-boxes" aria-hidden="true"></i> Stock</th>
                                <th><i className="bi bi-exclamation-triangle" aria-hidden="true"></i> Min Stock</th>
                                <th><i className="bi bi-building" aria-hidden="true"></i> Supplier</th>
                                <th>Status</th>
                                <th className="actions-header">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {materials.map((material) => (
                                <tr key={material.material_id} className={isLowStock(material) ? 'low-stock-row' : ''}>
                                    <td data-label="Material"><strong>{material.material_name}</strong></td>
                                    <td data-label="Unit">{material.unit}</td>
                                    <td data-label="Cost/Unit">UGX {material.cost_per_unit_ugx.toLocaleString()}</td>
                                    <td data-label="Stock">{material.current_stock}</td>
                                    <td data-label="Min Stock">{material.minimum_stock}</td>
                                    <td data-label="Supplier">{material.supplier_id ? getSupplierName(material.supplier_id) : 'N/A'}</td>
                                    <td data-label="Status">
                                        {isLowStock(material) ? (
                                            <span className="badge badge-danger">Low Stock</span>
                                        ) : (
                                            <span className="badge badge-success">In Stock</span>
                                        )}
                                    </td>
                                    <td data-label="Actions">
                                        <div className="action-buttons">
                                            <button 
                                                className="btn-sm btn-add"
                                                onClick={() => handleStockUpdate(material.material_id, 'add')}
                                                title="Add Stock"
                                                aria-label="Add stock"
                                            >
                                                <i className="bi bi-plus-lg" aria-hidden="true"></i>
                                            </button>
                                            <button 
                                                className="btn-sm btn-remove"
                                                onClick={() => handleStockUpdate(material.material_id, 'subtract')}
                                                title="Remove Stock"
                                                aria-label="Remove stock"
                                            >
                                                <i className="bi bi-dash-lg" aria-hidden="true"></i>
                                            </button>
                                            <button 
                                                className="btn-sm btn-edit"
                                                onClick={() => handleEdit(material)}
                                                title="Edit Material"
                                                aria-label="Edit material"
                                            >
                                                <i className="bi bi-pencil-square" aria-hidden="true"></i>
                                            </button>
                                            <button 
                                                className="btn-sm btn-delete"
                                                onClick={() => handleDelete(material.material_id)}
                                                title="Delete Material"
                                                aria-label="Delete material"
                                            >
                                                <i className="bi bi-trash" aria-hidden="true"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default RawMaterialList;