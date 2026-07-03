import React from 'react';
import './MetricCard.css';

interface MetricCardProps {
    title: string;
    value: string | number;
    /** A Bootstrap Icon class name, e.g. "bi bi-factory" */
    icon: string;
    /** Optional icon to display where the title normally appears */
    titleIcon?: string;
    color?: 'primary' | 'warning' | 'danger' | 'info' | 'success' | 'secondary';
    /** Optional subtitle or additional info */
    subtitle?: string;
    /** Optional trend indicator (up/down) */
    trend?: 'up' | 'down' | 'neutral';
    /** Optional trend value */
    trendValue?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
    title,
    value,
    icon,
    titleIcon,
    color = 'primary',
    subtitle,
    trend,
    trendValue
}) => {
    // Ensure value is properly formatted if it's a number
    const displayValue = typeof value === 'number' 
        ? value.toLocaleString() 
        : value;

    return (
        <div className={`metric-card metric-${color}`}>
            <div className="metric-icon-wrapper">
                <div className="metric-icon">
                    <i className={icon} aria-hidden="true"></i>
                </div>
            </div>
            <div className="metric-content">
                <div className="metric-value-wrapper">
                    <span className="metric-value">{displayValue}</span>
                    {trend && (
                        <span className={`metric-trend metric-trend-${trend}`}>
                            <i className={`bi bi-arrow-${trend === 'up' ? 'up' : trend === 'down' ? 'down' : 'right'}`} />
                            {trendValue}
                        </span>
                    )}
                </div>
                <span className="metric-title">
                    {titleIcon && <i className={`metric-title-icon ${titleIcon}`} aria-hidden="true"></i>}
                    <span className="metric-title-text">{title}</span>
                </span>
                {subtitle && <span className="metric-subtitle">{subtitle}</span>}
            </div>
        </div>
    );
};

export default MetricCard;