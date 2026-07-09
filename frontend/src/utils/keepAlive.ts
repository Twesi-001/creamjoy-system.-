
const BACKEND_URL = import.meta.env.VITE_API_URL || 'https://creamjoy-system.onrender.com';

let pingInterval: number | null = null;

export const startKeepAlive = () => {
    // Clear any existing interval
    if (pingInterval) {
        clearInterval(pingInterval);
        pingInterval = null;
    }

    // Ping immediately
    pingBackend();

    // Then ping every 5 minutes (300,000 ms)
    pingInterval = window.setInterval(pingBackend, 5 * 60 * 1000);
    
    console.log('🔄 Keep-alive ping started (every 5 minutes)');
};

export const stopKeepAlive = () => {
    if (pingInterval) {
        clearInterval(pingInterval);
        pingInterval = null;
        console.log('🔄 Keep-alive ping stopped');
    }
};

const pingBackend = async () => {
    try {
        // Use the health endpoint (doesn't require authentication)
        const response = await fetch(`${BACKEND_URL}/health`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            // Add a timeout so it doesn't hang
            signal: AbortSignal.timeout(5000),
        });
        
        if (response.ok) {
            console.log(`✅ Keep-alive ping successful at ${new Date().toLocaleTimeString()}`);
        } else {
            console.warn(`⚠️ Keep-alive ping returned status: ${response.status}`);
        }
    } catch (error) {
        // Don't log errors too aggressively
        if (error instanceof Error && error.name !== 'TimeoutError') {
            console.debug('📡 Keep-alive ping failed (server may be sleeping):', error.message);
        }
    }
};