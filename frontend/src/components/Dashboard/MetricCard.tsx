import React from 'react';
import './MetricCard.css';

interface MetricCardProps {
    title: string;
    value: string | number;
    icon: string;
    color?: 'primary' | 'warning' | 'danger' | 'info' | 'success' | 'secondary';
}

const MetricCard: React.FC<MetricCardProps> = ({
    title,
    value,
    icon,
    color = 'primary'
}) => {
    // Format large numbers
    const formatValue = (val: string | number): string => {
        if (typeof val === 'number') {
            if (val >= 1000000) {
                return (val / 1000000).toFixed(1) + 'M';
            }
            return val.toLocaleString();
        }
        return val;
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