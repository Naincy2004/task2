const { useState, useEffect } = React;

function Leaderboard() {
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);
    const [timeFilter, setTimeFilter] = useState('all');

    useEffect(() => {
        loadLeaderboard();
    }, [timeFilter]);

    const loadLeaderboard = async () => {
        try {
            const response = await API.getLeaderboard();
            setLeaderboard(response.leaderboard);
        } catch (error) {
            console.error('Failed to load leaderboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const getRankIcon = (rank) => {
        switch (rank) {
            case 1: return '🥇';
            case 2: return '🥈';
            case 3: return '🥉';
            default: return `#${rank}`;
        }
    };

    const getRankColor = (rank) => {
        switch (rank) {
            case 1: return 'var(--accent)';
            case 2: return 'var(--gray-400)';
            case 3: return '#cd7f32';
            default: return 'var(--primary)';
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
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold mb-2">Leaderboard</h1>
                    <p className="text-secondary">See how you rank against other players</p>
                </div>
                
                <div className="flex gap-2">
                    <select 
                        className="form-input"
                        value={timeFilter}
                        onChange={(e) => setTimeFilter(e.target.value)}
                        style={{width: 'auto'}}
                    >
                        <option value="all">All Time</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="today">Today</option>
                    </select>
                </div>
            </div>

            {/* Top 3 Podium */}
            {leaderboard.length >= 3 && (
                <div className="card mb-6">
                    <div className="card-header">
                        <h2 className="card-title">Top Players</h2>
                        <p className="card-subtitle">The best of the best</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {leaderboard.slice(0, 3).map((player, index) => (
                            <div 
                                key={player.playerId} 
                                className="text-center"
                                style={{
                                    padding: 'var(--space-6)',
                                    background: `linear-gradient(135deg, ${getRankColor(index + 1)}15, ${getRankColor(index + 1)}05)`,
                                    borderRadius: 'var(--radius-lg)',
                                    border: `2px solid ${getRankColor(index + 1)}30`
                                }}
                            >
                                <div style={{fontSize: '3rem', marginBottom: 'var(--space-2)'}}>
                                    {getRankIcon(index + 1)}
                                </div>
                                <h3 style={{fontWeight: '700', marginBottom: 'var(--space-1)'}}>
                                    Player #{player.playerId.slice(0, 8)}
                                </h3>
                                <div style={{fontSize: '1.5rem', fontWeight: '600', color: getRankColor(index + 1), marginBottom: 'var(--space-2)'}}>
                                    {player.score.toLocaleString()} pts
                                </div>
                                <div style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                                    Accuracy: {(player.accuracy * 100).toFixed(1)}%
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Full Leaderboard Table */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Full Rankings</h2>
                    <p className="card-subtitle">Complete leaderboard standings</p>
                </div>
                
                {leaderboard.length > 0 ? (
                    <div style={{overflowX: 'auto'}}>
                        <table className="leaderboard-table">
                            <thead>
                                <tr>
                                    <th>Rank</th>
                                    <th>Player</th>
                                    <th>Score</th>
                                    <th>Accuracy</th>
                                    <th>Last Played</th>
                                    <th>Trend</th>
                                </tr>
                            </thead>
                            <tbody>
                                {leaderboard.map((player, index) => (
                                    <tr key={player.playerId}>
                                        <td>
                                            <span 
                                                className="leaderboard-rank"
                                                style={{color: getRankColor(index + 1)}}
                                            >
                                                {index < 3 ? getRankIcon(index + 1) : `#${index + 1}`}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="flex items-center gap-3">
                                                <div 
                                                    style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        borderRadius: '50%',
                                                        background: `linear-gradient(135deg, ${getRankColor(index + 1)}, ${getRankColor(index + 1)}80)`,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        color: 'white',
                                                        fontSize: '0.75rem',
                                                        fontWeight: '600'
                                                    }}
                                                >
                                                    {player.playerId.slice(0, 2).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div style={{fontWeight: '500'}}>
                                                        Player #{player.playerId.slice(0, 8)}
                                                    </div>
                                                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                                                        ID: {player.playerId.slice(-4)}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{fontWeight: '600', color: 'var(--text-primary)'}}>
                                                {player.score.toLocaleString()}
                                            </div>
                                            <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                                                points
                                            </div>
                                        </td>
                                        <td>
                                            <div className="flex items-center gap-2">
                                                <div 
                                                    style={{
                                                        width: '40px',
                                                        height: '6px',
                                                        background: 'var(--gray-200)',
                                                        borderRadius: '3px',
                                                        overflow: 'hidden'
                                                    }}
                                                >
                                                    <div 
                                                        style={{
                                                            width: `${player.accuracy * 100}%`,
                                                            height: '100%',
                                                            background: player.accuracy > 0.8 ? 'var(--secondary)' : 
                                                                       player.accuracy > 0.6 ? 'var(--accent)' : 'var(--danger)'
                                                        }}
                                                    ></div>
                                                </div>
                                                <span style={{fontSize: '0.875rem', fontWeight: '500'}}>
                                                    {(player.accuracy * 100).toFixed(1)}%
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{fontSize: '0.875rem'}}>
                                                {new Date(player.timestamp).toLocaleDateString()}
                                            </div>
                                            <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                                                {new Date(player.timestamp).toLocaleTimeString()}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="flex items-center gap-1">
                                                {Math.random() > 0.5 ? (
                                                    <>
                                                        <i className="fas fa-arrow-up" style={{color: 'var(--secondary)', fontSize: '0.75rem'}}></i>
                                                        <span style={{fontSize: '0.75rem', color: 'var(--secondary)'}}>
                                                            +{Math.floor(Math.random() * 5) + 1}
                                                        </span>
                                                    </>
                                                ) : Math.random() > 0.3 ? (
                                                    <>
                                                        <i className="fas fa-arrow-down" style={{color: 'var(--danger)', fontSize: '0.75rem'}}></i>
                                                        <span style={{fontSize: '0.75rem', color: 'var(--danger)'}}>
                                                            -{Math.floor(Math.random() * 3) + 1}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="fas fa-minus" style={{color: 'var(--gray-400)', fontSize: '0.75rem'}}></i>
                                                        <span style={{fontSize: '0.75rem', color: 'var(--gray-400)'}}>
                                                            0
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center" style={{padding: 'var(--space-8)'}}>
                        <i className="fas fa-trophy" style={{fontSize: '3rem', color: 'var(--gray-400)', marginBottom: 'var(--space-4)'}}></i>
                        <h3 style={{marginBottom: 'var(--space-2)'}}>No Scores Yet</h3>
                        <p className="text-secondary">Play some games to see the leaderboard!</p>
                    </div>
                )}
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                <div className="card">
                    <div className="text-center">
                        <div style={{color: 'var(--primary)', fontSize: '2rem', marginBottom: 'var(--space-2)'}}>
                            <i className="fas fa-users"></i>
                        </div>
                        <div style={{fontSize: '1.5rem', fontWeight: '700', marginBottom: 'var(--space-1)'}}>
                            {leaderboard.length}
                        </div>
                        <div style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Total Players
                        </div>
                    </div>
                </div>
                
                <div className="card">
                    <div className="text-center">
                        <div style={{color: 'var(--secondary)', fontSize: '2rem', marginBottom: 'var(--space-2)'}}>
                            <i className="fas fa-chart-line"></i>
                        </div>
                        <div style={{fontSize: '1.5rem', fontWeight: '700', marginBottom: 'var(--space-1)'}}>
                            {leaderboard.length > 0 ? Math.max(...leaderboard.map(p => p.score)).toLocaleString() : '0'}
                        </div>
                        <div style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Highest Score
                        </div>
                    </div>
                </div>
                
                <div className="card">
                    <div className="text-center">
                        <div style={{color: 'var(--accent)', fontSize: '2rem', marginBottom: 'var(--space-2)'}}>
                            <i className="fas fa-percentage"></i>
                        </div>
                        <div style={{fontSize: '1.5rem', fontWeight: '700', marginBottom: 'var(--space-1)'}}>
                            {leaderboard.length > 0 ? 
                                (leaderboard.reduce((acc, p) => acc + p.accuracy, 0) / leaderboard.length * 100).toFixed(1) + '%' 
                                : '0%'
                            }
                        </div>
                        <div style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Average Accuracy
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
