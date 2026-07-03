import React from 'react';
import './MetricCard.css';

interface MetricCardProps {
    title: string;
    value: string | number;
    icon: string;
    color?: 'primary' | 'warning' | 'danger' | 'info' | 'success' | 'secondary';
    isCurrency?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({
    title,
    value,
    icon,
    color = 'primary',
    isCurrency = false
}) => {
    const formatValue = (val: string | number): string => {
        // If it's already a string, return as-is (for safety)
        if (typeof val === 'string') {
            return val;
        }
        
        // Format number with commas
        let formatted: string;
        if (val >= 1000000) {
            formatted = (val / 1000000).toFixed(1) + 'M';
        } else {
            formatted = val.toLocaleString();
        }
        
        // Add currency prefix if needed
        return isCurrency ? `UGX ${formatted}` : formatted;
    };

    return (
        <div className={`metric-card metric-${color}`}>
            <div className="metric-icon">
                <i className={icon} aria-hidden="true"></i>
            </div>
            <div className="metric-content">
                <span className="metric-value">{formatValue(value)}</span>
                <span className="metric-title">{title}</span>
            </div>
        </div>
    );
};

export default MetricCard;