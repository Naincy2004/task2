const { useState, useEffect } = React;

function App() {
    const [user, setUser] = useState({
        id: 'guest-user',
        username: 'Guest User',
        email: 'guest@example.com'
    });
    const [currentView, setCurrentView] = useState('dashboard');
    const [backendConnected, setBackendConnected] = useState(false);

    useEffect(() => {
        // Test backend connection on app start
        const testConnection = async () => {
            console.log('Testing backend connection...');
            const connected = await API.testConnection();
            setBackendConnected(connected);
        };
        
        testConnection();
    }, []);

    const handleLogout = () => {
        // For guest mode, just reset to dashboard
        setCurrentView('dashboard');
    };

    return (
        <div className="app-container">
            <Header 
                user={user} 
                currentView={currentView} 
                onViewChange={setCurrentView}
                onLogout={handleLogout}
                backendConnected={backendConnected}
            />
            <main className="main-content">
                <SongSplitter />
            </main>
        </div>
    );
}

function Header({ user, currentView, onViewChange, onLogout, backendConnected }) {
    return (
        <header className="header">
            <div className="header-content">
                <div className="logo">
                    <i className="fas fa-music"></i>
                    <span>AI Song Splitter</span>
                </div>
                
                <nav>
                    <div style={{color: 'var(--text-secondary)', fontSize: '0.875rem'}}>
                        Separate vocals from instruments with AI
                    </div>
                </nav>
                
                <div className="user-menu">
                    <div style={{display: 'flex', alignItems: 'center', gap: 'var(--space-3)'}}>
                        <div style={{display: 'flex', alignItems: 'center', gap: 'var(--space-2)'}}>
                            <div 
                                style={{
                                    width: '8px', 
                                    height: '8px', 
                                    borderRadius: '50%', 
                                    backgroundColor: backendConnected ? 'var(--secondary)' : 'var(--danger)'
                                }}
                            ></div>
                            <span style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
                                {backendConnected ? 'Connected' : 'Disconnected'}
                            </span>
                        </div>
                        <span>Welcome, {user.username} (Guest Mode)</span>
                        <button className="btn btn-secondary btn-sm" onClick={() => window.location.reload()}>
                            <i className="fas fa-refresh"></i> Refresh
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}
