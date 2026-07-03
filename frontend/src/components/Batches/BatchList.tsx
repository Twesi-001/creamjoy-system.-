/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BatchAPI } from '../../api/api';
import './BatchList.css';

interface Batch {
    batch_id: number;
    batch_number: string;
    batch_date: string;
    total_units: number;
    supervisor_name: string | null;
    status: string;
    created_at?: string;
    products?: Array<{
        product_id: number;
        quantity: number;
        flavour_name: string;
        size_name: string;
    }>;
}

interface ApiResponse<T = unknown> {
    data: T;
    message?: string;
    error?: string;
}

// Helper function to format only date (without time) in Uganda time (EAT - UTC+3)
const formatDateOnly = (dateString: string): string => {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        const options: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'Africa/Kampala'
        };
        return date.toLocaleString('en-UG', options);
    } catch {
        return dateString;
    }
};

// Helper function to format full date and time in Uganda time
const formatDateTime = (dateString: string): string => {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        const options: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            timeZone: 'Africa/Kampala'
        };
        return date.toLocaleString('en-UG', options);
    } catch {
        return dateString;
    }
};

const BatchList: React.FC = () => {
    const [batches, setBatches] = useState<Batch[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const navigate = useNavigate();

    const fetchBatches = useCallback(async (): Promise<void> => {
        setLoading(true);
        try {
            const response = await BatchAPI.getAll() as ApiResponse<Batch[]>;
            const data = response.data || [];

            let batchesData: Batch[] = [];
            if (Array.isArray(data)) {
                batchesData = data;
            } else if (data && typeof data === 'object' && 'data' in data && Array.isArray((data as { data: Batch[] }).data)) {
                batchesData = (data as { data: Batch[] }).data;
            } else if (data && typeof data === 'object') {
                const foundKey = Object.keys(data).find(key => Array.isArray((data as Record<string, unknown>)[key]));
                if (foundKey) {
                    batchesData = (data as Record<string, Batch[]>)[foundKey];
                }
            }

            setBatches(batchesData);
        } catch (error) {
            console.error('Error fetching batches:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBatches();
    }, [fetchBatches]);

    const getStatusBadgeClass = (status: string): string => {
        switch (status?.toLowerCase()) {
            case 'completed':
                return 'badge-success';
            case 'in_progress':
                return 'badge-warning';
            case 'pending':
                return 'badge-secondary';
            default:
                return 'badge-secondary';
        }
    };

    const handleNewBatch = (): void => {
        navigate('/batches/new');
    };

    const handleViewBatch = (batchId: number): void => {
        navigate(`/batches/${batchId}`);
    };

    if (loading) {
        return (
            <div className="batch-list">
                <div className="page-header">
                    <div className="header-left">
                        <div className="header-icon">
                            <i className="bi bi-box-seam" aria-hidden="true"></i>
                        </div>
                        <div>
                            <h1>Production Batches</h1>
                            <p className="header-subtitle">Manage and track all production batches</p>
                        </div>
                    </div>
                    <div className="header-actions">
                        <button className="btn-primary" onClick={handleNewBatch}>
                            <i className="bi bi-plus-circle" aria-hidden="true"></i>
                            New Batch
                        </button>
                    </div>
                </div>
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading batches...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="batch-list">
            <div className="page-header">
                <div className="header-left">
                    <div className="header-icon">
                        <i className="bi bi-box-seam" aria-hidden="true"></i>
                    </div>
                    <div>
                        <h1>Production Batches</h1>
                        <p className="header-subtitle">Manage and track all production batches</p>
                    </div>
                </div>
                <div className="header-actions">
                    <span className="batch-count">
                        {batches.length} {batches.length === 1 ? 'batch' : 'batches'}
                    </span>
                    <button className="btn-primary" onClick={handleNewBatch}>
                        <i className="bi bi-plus-circle" aria-hidden="true"></i>
                        New Batch
                    </button>
                </div>
            </div>

            <div className="table-container">
                {batches.length === 0 ? (
                    <div className="empty-state">
                        <i className="bi bi-inbox" aria-hidden="true"></i>
                        <p>No batches found</p>
                        <span className="empty-subtext">Click "New Batch" to create your first production batch</span>
                    </div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th><i className="bi bi-upc-scan" aria-hidden="true"></i> Batch #</th>
                                <th><i className="bi bi-calendar-event" aria-hidden="true"></i> Date</th>
                                <th><i className="bi bi-boxes" aria-hidden="true"></i> Total Units</th>
                                <th><i className="bi bi-person-badge" aria-hidden="true"></i> Supervisor</th>
                                <th><i className="bi bi-info-circle" aria-hidden="true"></i> Status</th>
                                <th className="actions-header">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {batches.map((batch) => (
                                <tr key={batch.batch_id}>
                                    <td><strong>{batch.batch_number}</strong></td>
                                    <td>{formatDateOnly(batch.batch_date)}</td>
                                    <td>{batch.total_units || 0}</td>
                                    <td>{batch.supervisor_name || 'N/A'}</td>
                                    <td>
                                        <span className={`badge ${getStatusBadgeClass(batch.status)}`}>
                                            {batch.status || 'pending'}
                                        </span>
                                    </td>
                                    <td>
                                        <button
                                            className="btn-sm btn-view"
                                            onClick={() => handleViewBatch(batch.batch_id)}
                                            aria-label={`View batch ${batch.batch_number}`}
                                        >
                                            <i className="bi bi-eye" aria-hidden="true"></i>
                                        </button>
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

export default BatchList;