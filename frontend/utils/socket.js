class SocketManager {
    constructor() {
        this.socket = null;
        this.connected = false;
        this.listeners = new Map();
    }

    connect(url = 'http://localhost:3000') {
        if (this.socket && this.connected) {
            return this.socket;
        }

        try {
            this.socket = io(url, {
                transports: ['websocket', 'polling'],
                timeout: 20000,
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000
            });

            this.setupEventHandlers();
            return this.socket;
        } catch (error) {
            console.error('Failed to connect to socket server:', error);
            return null;
        }
    }

    setupEventHandlers() {
        if (!this.socket) return;

        this.socket.on('connect', () => {
            console.log('Connected to socket server');
            this.connected = true;
            this.emit('connection-status', { connected: true });
        });

        this.socket.on('disconnect', (reason) => {
            console.log('Disconnected from socket server:', reason);
            this.connected = false;
            this.emit('connection-status', { connected: false, reason });
        });

        this.socket.on('connect_error', (error) => {
            console.error('Socket connection error:', error);
            this.connected = false;
            this.emit('connection-error', { error: error.message });
        });

        this.socket.on('reconnect', (attemptNumber) => {
            console.log('Reconnected to socket server after', attemptNumber, 'attempts');
            this.connected = true;
            this.emit('reconnected', { attempts: attemptNumber });
        });

        // Game-specific events
        this.socket.on('joined-game', (data) => {
            console.log('Joined game:', data);
            this.emit('game-joined', data);
        });

        this.socket.on('score-update', (data) => {
            console.log('Score update:', data);
            this.emit('score-updated', data);
        });

        this.socket.on('game-action', (data) => {
            console.log('Game action:', data);
            this.emit('game-action', data);
        });

        this.socket.on('error', (data) => {
            console.error('Socket error:', data);
            this.emit('socket-error', data);
        });
    }

    // Join a game room
    joinGame(gameId, userId) {
        if (!this.socket || !this.connected) {
            console.warn('Socket not connected');
            return false;
        }

        this.socket.emit('join_game', {
            gameId: gameId,
            userId: userId
        });

        return true;
    }

    // Send score update
    updateScore(gameId, playerId, score, accuracy) {
        if (!this.socket || !this.connected) {
            console.warn('Socket not connected');
            return false;
        }

        this.socket.emit('score_update', {
            gameId: gameId,
            playerId: playerId,
            score: score,
            accuracy: accuracy
        });

        return true;
    }

    // Send game action
    sendGameAction(gameId, action, payload) {
        if (!this.socket || !this.connected) {
            console.warn('Socket not connected');
            return false;
        }

        this.socket.emit('game_action', {
            gameId: gameId,
            action: action,
            payload: payload
        });

        return true;
    }

    // Event listener management
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    off(event, callback) {
        if (!this.listeners.has(event)) return;
        
        const callbacks = this.listeners.get(event);
        const index = callbacks.indexOf(callback);
        if (index > -1) {
            callbacks.splice(index, 1);
        }
    }

    emit(event, data) {
        if (!this.listeners.has(event)) return;
        
        const callbacks = this.listeners.get(event);
        callbacks.forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error('Error in socket event callback:', error);
            }
        });
    }

    // Disconnect from socket
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.connected = false;
            this.listeners.clear();
        }
    }

    // Get connection status
    isConnected() {
        return this.connected && this.socket && this.socket.connected;
    }

    // Get socket ID
    getSocketId() {
        return this.socket ? this.socket.id : null;
    }
}

// Create global socket manager instance
const socketManager = new SocketManager();

// Export for global use
window.SocketManager = SocketManager;
window.socketManager = socketManager;
