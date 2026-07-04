import React, { useState } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import './Layout.css';

interface LayoutProps {
    children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
    const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

    const toggleSidebar = (): void => {
        setSidebarOpen((prev) => !prev);
    };

    const closeSidebar = (): void => {
        setSidebarOpen(false);
    };

    return (
        <div className="layout">
            <Header onMenuToggle={toggleSidebar} isSidebarOpen={sidebarOpen} />
            <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />
            <main className={`main-content ${sidebarOpen ? 'sidebar-open' : ''}`}>
                {children}
            </main>
        </div>
    );
};

export default Layout;