const { useState, useEffect } = React;

function GameManager({ user }) {
    const [activeGames, setActiveGames] = useState([]);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [createLoading, setCreateLoading] = useState(false);
    const [gameSettings, setGameSettings] = useState({
        maxPlayers: 4,
        difficulty: 'medium',
        trackDuration: 180
    });

    useEffect(() => {
        loadActiveGames();
        // Refresh games every 10 seconds
        const interval = setInterval(loadActiveGames, 10000);
        return () => clearInterval(interval);
    }, []);

    const loadActiveGames = async () => {
        try {
            const response = await API.getActiveGames();
            setActiveGames(response.games);
        } catch (error) {
            console.error('Failed to load games:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateGame = async (e) => {
        e.preventDefault();
        setCreateLoading(true);

        try {
            const response = await API.createGame({
                settings: gameSettings
            });
            
            setActiveGames([response.game, ...activeGames]);
            setShowCreateForm(false);
            setGameSettings({
                maxPlayers: 4,
                difficulty: 'medium',
                trackDuration: 180
            });
        } catch (error) {
            console.error('Failed to create game:', error);
            alert('Failed to create game: ' + error.message);
        } finally {
            setCreateLoading(false);
        }
    };

    const handleJoinGame = async (gameId) => {
        try {
            const response = await API.joinGame({
                gameId: gameId,
                username: user.username
            });
            
            // Update the game in the list
            setActiveGames(activeGames.map(game => 
                game.id === gameId ? response.game : game
            ));
            
            alert('Successfully joined the game!');
        } catch (error) {
            console.error('Failed to join game:', error);
            alert('Failed to join game: ' + error.message);
        }
    };

    const handleSettingChange = (e) => {
        const { name, value } = e.target;
        setGameSettings({
            ...gameSettings,
            [name]: name === 'maxPlayers' || name === 'trackDuration' ? parseInt(value) : value
        });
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
                    <h1 className="text-3xl font-bold mb-2">Game Manager</h1>
                    <p className="text-secondary">Create and join multiplayer music games</p>
                </div>
                <button 
                    className="btn btn-primary"
                    onClick={() => setShowCreateForm(!showCreateForm)}
                >
                    <i className="fas fa-plus"></i> Create New Game
                </button>
            </div>

            {/* Create Game Form */}
            {showCreateForm && (
                <div className="card mb-6">
                    <div className="card-header">
                        <h2 className="card-title">Create New Game</h2>
                        <p className="card-subtitle">Set up your multiplayer music game</p>
                    </div>
                    
                    <form onSubmit={handleCreateGame}>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="form-group">
                                <label className="form-label">Max Players</label>
                                <select 
                                    name="maxPlayers"
                                    className="form-input"
                                    value={gameSettings.maxPlayers}
                                    onChange={handleSettingChange}
                                >
                                    <option value={2}>2 Players</option>
                                    <option value={4}>4 Players</option>
                                    <option value={6}>6 Players</option>
                                    <option value={8}>8 Players</option>
                                </select>
                            </div>
                            
                            <div className="form-group">
                                <label className="form-label">Difficulty</label>
                                <select 
                                    name="difficulty"
                                    className="form-input"
                                    value={gameSettings.difficulty}
                                    onChange={handleSettingChange}
                                >
                                    <option value="easy">Easy</option>
                                    <option value="medium">Medium</option>
                                    <option value="hard">Hard</option>
                                    <option value="expert">Expert</option>
                                </select>
                            </div>
                            
                            <div className="form-group">
                                <label className="form-label">Track Duration (seconds)</label>
                                <input 
                                    type="number"
                                    name="trackDuration"
                                    className="form-input"
                                    value={gameSettings.trackDuration}
                                    onChange={handleSettingChange}
                                    min="30"
                                    max="300"
                                />
                            </div>
                        </div>
                        
                        <div className="flex gap-3">
                            <button 
                                type="submit" 
                                className="btn btn-primary"
                                disabled={createLoading}
                            >
                                {createLoading ? (
                                    <>
                                        <span className="loading"></span>
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-gamepad"></i>
                                        Create Game
                                    </>
                                )}
                            </button>
                            <button 
                                type="button" 
                                className="btn btn-secondary"
                                onClick={() => setShowCreateForm(false)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Active Games List */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Active Games</h2>
                    <p className="card-subtitle">Join existing games or wait for players</p>
                </div>
                
                {activeGames.length > 0 ? (
                    <div className="game-list">
                        {activeGames.map((game) => (
                            <div key={game.id} className="game-item">
                                <div className="game-info">
                                    <h3>Game #{game.id.slice(0, 8)}</h3>
                                    <div className="game-meta">
                                        <span className={`game-status status-${game.status}`}>
                                            {game.status}
                                        </span>
                                        <span style={{margin: '0 var(--space-3)'}}>
                                            <i className="fas fa-users"></i> {game.players?.length || 0}/{game.settings?.maxPlayers || 4}
                                        </span>
                                        <span style={{margin: '0 var(--space-3)'}}>
                                            <i className="fas fa-signal"></i> {game.settings?.difficulty || 'medium'}
                                        </span>
                                        <span>
                                            <i className="fas fa-clock"></i> {game.settings?.trackDuration || 180}s
                                        </span>
                                    </div>
                                    <div style={{marginTop: 'var(--space-2)', fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                                        Host: {game.hostId === user.id ? 'You' : 'Other Player'} • 
                                        Created: {new Date(game.createdAt).toLocaleTimeString()}
                                    </div>
                                </div>
                                
                                <div className="flex gap-2">
                                    {game.status === 'waiting' && (
                                        <>
                                            {game.hostId !== user.id && (
                                                <button 
                                                    className="btn btn-success btn-sm"
                                                    onClick={() => handleJoinGame(game.id)}
                                                >
                                                    <i className="fas fa-sign-in-alt"></i> Join
                                                </button>
                                            )}
                                            {game.hostId === user.id && (
                                                <button className="btn btn-primary btn-sm">
                                                    <i className="fas fa-play"></i> Start
                                                </button>
                                            )}
                                        </>
                                    )}
                                    
                                    {game.status === 'playing' && (
                                        <button className="btn btn-secondary btn-sm">
                                            <i className="fas fa-eye"></i> Spectate
                                        </button>
                                    )}
                                    
                                    <button className="btn btn-secondary btn-sm">
                                        <i className="fas fa-info-circle"></i> Details
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center" style={{padding: 'var(--space-8)'}}>
                        <i className="fas fa-gamepad" style={{fontSize: '3rem', color: 'var(--gray-400)', marginBottom: 'var(--space-4)'}}></i>
                        <h3 style={{marginBottom: 'var(--space-2)'}}>No Active Games</h3>
                        <p className="text-secondary mb-4">Be the first to create a game and invite others to play!</p>
                        <button 
                            className="btn btn-primary"
                            onClick={() => setShowCreateForm(true)}
                        >
                            <i className="fas fa-plus"></i> Create Your First Game
                        </button>
                    </div>
                )}
            </div>

            {/* Game Rules */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">How to Play</h2>
                    <p className="card-subtitle">Learn the rules of our music games</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--primary)'}}>
                            <i className="fas fa-music"></i> Music Recognition
                        </h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Listen to audio clips and identify the song, artist, or genre. Points are awarded based on speed and accuracy.
                        </p>
                    </div>
                    
                    <div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--secondary)'}}>
                            <i className="fas fa-headphones"></i> Audio Separation Challenge
                        </h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Identify isolated instruments from AI-separated audio tracks. Test your ear training skills!
                        </p>
                    </div>
                    
                    <div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--accent)'}}>
                            <i className="fas fa-trophy"></i> Scoring System
                        </h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Earn points for correct answers. Bonus points for quick responses and consecutive correct answers.
                        </p>
                    </div>
                    
                    <div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--primary-light)'}}>
                            <i className="fas fa-users"></i> Multiplayer Fun
                        </h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Compete with friends in real-time. See live scores and chat during games.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
