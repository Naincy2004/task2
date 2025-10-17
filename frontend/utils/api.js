const API_BASE_URL = 'http://localhost:3000';

class API {
    static async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            ...options,
        };

        if (config.body && typeof config.body === 'object') {
            config.body = JSON.stringify(config.body);
        }

        try {
            const response = await fetch(url, config);
            
            if (!response.ok) {
                let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.detail || errorData.message || errorMessage;
                } catch (e) {
                    // If response is not JSON, use the status text
                }
                throw new Error(errorMessage);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('API Request failed:', {
                url: url,
                method: config.method || 'GET',
                error: error.message,
                stack: error.stack
            });
            throw error;
        }
    }

    // Authentication
    static async register(userData) {
        return this.request('/api/auth/register', {
            method: 'POST',
            body: userData,
        });
    }

    static async login(credentials) {
        return this.request('/api/auth/login', {
            method: 'POST',
            body: credentials,
        });
    }

    static async getCurrentUser() {
        return this.request('/api/auth/me');
    }

    // Game Management
    static async createGame(gameData) {
        return this.request('/api/game/create', {
            method: 'POST',
            body: gameData,
        });
    }

    static async joinGame(gameData) {
        return this.request('/api/game/join', {
            method: 'POST',
            body: gameData,
        });
    }

    static async getActiveGames() {
        return this.request('/api/game/active');
    }

    static async submitScore(scoreData) {
        return this.request('/api/game/score', {
            method: 'POST',
            body: scoreData,
        });
    }

    static async getLeaderboard() {
        return this.request('/api/leaderboard');
    }

    // Audio Processing
    static async processAudio(audioData) {
        return this.request('/api/audio/process', {
            method: 'POST',
            body: audioData,
        });
    }

    static async getAudioInfo(filePath) {
        return this.request(`/api/audio/info/${encodeURIComponent(filePath)}`);
    }

    static async getProcessingJobs() {
        return this.request('/api/audio/jobs');
    }

    static async getProcessingJob(jobId) {
        return this.request(`/api/audio/jobs/${jobId}`);
    }

    static async getSupportedFormats() {
        return this.request('/api/audio/formats');
    }

    // Health Check
    static async healthCheck() {
        return this.request('/health');
    }

    // Test connection
    static async testConnection() {
        try {
            const response = await this.healthCheck();
            console.log('Backend connection successful:', response);
            return true;
        } catch (error) {
            console.error('Backend connection failed:', error.message);
            return false;
        }
    }
}

// Export for global use
window.API = API;
