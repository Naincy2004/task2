const { useState, useEffect } = React;

function Dashboard({ user }) {
    const [stats, setStats] = useState({
        totalGames: 0,
        activeGames: 0,
        processedAudio: 0,
        userRank: 0
    });
    const [recentGames, setRecentGames] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            console.log('Loading dashboard data...');
            
            // Load games data
            let gamesResponse = { games: [] };
            try {
                gamesResponse = await API.getActiveGames();
                console.log('Games loaded:', gamesResponse);
            } catch (error) {
                console.warn('Failed to load games:', error.message);
            }

            // Load leaderboard data
            let leaderboardResponse = { leaderboard: [] };
            try {
                leaderboardResponse = await API.getLeaderboard();
                console.log('Leaderboard loaded:', leaderboardResponse);
            } catch (error) {
                console.warn('Failed to load leaderboard:', error.message);
            }

            setStats({
                totalGames: 12, // Mock data - you can implement actual stats
                activeGames: gamesResponse.games ? gamesResponse.games.length : 0,
                processedAudio: 5, // Mock data
                userRank: leaderboardResponse.leaderboard && leaderboardResponse.leaderboard.length > 0 
                    ? leaderboardResponse.leaderboard.findIndex(entry => entry.playerId === user.id) + 1 || 'N/A'
                    : 'N/A'
            });

            setRecentGames(gamesResponse.games ? gamesResponse.games.slice(0, 5) : []);
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
            // Set default values on error
            setStats({
                totalGames: 0,
                activeGames: 0,
                processedAudio: 0,
                userRank: 'N/A'
            });
            setRecentGames([]);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center" style={{minHeight: '400px'}}>
                <div className="loading" style={{width: '40px', height: '40px'}}></div>
            </div>
        );
    }

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2">Welcome back, {user.username}!</h1>
                <p className="text-secondary">Here's what's happening with your music games.</p>
            </div>

            {/* Stats Grid */}
            <div className="dashboard-grid">
                <div className="stat-card">
                    <div className="stat-value">{stats.totalGames}</div>
                    <div className="stat-label">
                        <i className="fas fa-gamepad"></i> Total Games Played
                    </div>
                </div>
                
                <div className="stat-card" style={{background: 'linear-gradient(135deg, var(--secondary) 0%, #059669 100%)'}}>
                    <div className="stat-value">{stats.activeGames}</div>
                    <div className="stat-label">
                        <i className="fas fa-play"></i> Active Games
                    </div>
                </div>
                
                <div className="stat-card" style={{background: 'linear-gradient(135deg, var(--accent) 0%, #d97706 100%)'}}>
                    <div className="stat-value">{stats.processedAudio}</div>
                    <div className="stat-label">
                        <i className="fas fa-waveform-lines"></i> Audio Files Processed
                    </div>
                </div>
                
                <div className="stat-card" style={{background: 'linear-gradient(135deg, var(--primary-light) 0%, #7c3aed 100%)'}}>
                    <div className="stat-value">{stats.userRank}</div>
                    <div className="stat-label">
                        <i className="fas fa-trophy"></i> Current Rank
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Quick Actions</h2>
                    <p className="card-subtitle">Jump into your favorite activities</p>
                </div>
                
                <div className="flex gap-4 flex-wrap">
                    <button className="btn btn-primary">
                        <i className="fas fa-plus"></i> Create New Game
                    </button>
                    <button className="btn btn-secondary">
                        <i className="fas fa-upload"></i> Process Audio
                    </button>
                    <button className="btn btn-secondary">
                        <i className="fas fa-chart-line"></i> View Stats
                    </button>
                    <button className="btn btn-secondary">
                        <i className="fas fa-users"></i> Find Players
                    </button>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Recent Games</h2>
                    <p className="card-subtitle">Your latest gaming activity</p>
                </div>
                
                {recentGames.length > 0 ? (
                    <div className="game-list">
                        {recentGames.map((game, index) => (
                            <div key={game.id || index} className="game-item">
                                <div className="game-info">
                                    <h3>Game #{game.id ? game.id.slice(0, 8) : index + 1}</h3>
                                    <div className="game-meta">
                                        <span className={`game-status status-${game.status}`}>
                                            {game.status}
                                        </span>
                                        <span style={{marginLeft: 'var(--space-3)'}}>
                                            {game.players ? game.players.length : 0}/{game.settings?.maxPlayers || 4} players
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button className="btn btn-sm btn-primary">
                                        <i className="fas fa-eye"></i> View
                                    </button>
                                    {game.status === 'waiting' && (
                                        <button className="btn btn-sm btn-success">
                                            <i className="fas fa-play"></i> Join
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center" style={{padding: 'var(--space-8)'}}>
                        <i className="fas fa-gamepad" style={{fontSize: '3rem', color: 'var(--gray-400)', marginBottom: 'var(--space-4)'}}></i>
                        <p className="text-secondary">No recent games found. Create your first game to get started!</p>
                        <button className="btn btn-primary mt-4">
                            <i className="fas fa-plus"></i> Create Game
                        </button>
                    </div>
                )}
            </div>

            {/* Tips & News */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Tips & Updates</h2>
                    <p className="card-subtitle">Stay up to date with the latest features</p>
                </div>
                
                <div className="space-y-4">
                    <div className="flex items-start gap-4" style={{padding: 'var(--space-4)', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)'}}>
                        <div style={{color: 'var(--primary)', fontSize: '1.5rem'}}>
                            <i className="fas fa-lightbulb"></i>
                        </div>
                        <div>
                            <h4 style={{fontWeight: '600', marginBottom: 'var(--space-1)'}}>Pro Tip</h4>
                            <p style={{color: 'var(--text-secondary)', fontSize: '0.875rem'}}>
                                Use high-quality audio files for better source separation results. WAV and FLAC formats work best!
                            </p>
                        </div>
                    </div>
                    
                    <div className="flex items-start gap-4" style={{padding: 'var(--space-4)', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)'}}>
                        <div style={{color: 'var(--secondary)', fontSize: '1.5rem'}}>
                            <i className="fas fa-star"></i>
                        </div>
                        <div>
                            <h4 style={{fontWeight: '600', marginBottom: 'var(--space-1)'}}>New Feature</h4>
                            <p style={{color: 'var(--text-secondary)', fontSize: '0.875rem'}}>
                                Real-time multiplayer games are now available! Challenge your friends to music recognition battles.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
