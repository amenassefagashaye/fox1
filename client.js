// WebSocket client for both player and admin
class BingoClient {
    constructor() {
        this.ws = null;
        this.playerId = null;
        this.gameState = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
    }

    connect() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.hostname}:8080/ws`;
        
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
            console.log('Connected to game server');
            this.reconnectAttempts = 0;
            this.updateConnectionStatus(true);
            
            // Generate player ID if not exists
            if (!this.playerId) {
                this.playerId = 'player_' + Math.random().toString(36).substr(2, 9);
                localStorage.setItem('bingo_player_id', this.playerId);
            } else {
                this.playerId = localStorage.getItem('bingo_player_id') || this.playerId;
            }
            
            // Send player info
            this.send({
                type: 'player_connect',
                playerId: this.playerId,
                playerName: localStorage.getItem('player_name') || 'Guest'
            });
        };
        
        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleMessage(data);
        };
        
        this.ws.onclose = () => {
            console.log('Disconnected from game server');
            this.updateConnectionStatus(false);
            this.attemptReconnect();
        };
        
        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }
    
    send(data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
            return true;
        }
        return false;
    }
    
    handleMessage(data) {
        switch(data.type) {
            case 'game_state':
                this.gameState = data.state;
                this.updateGameDisplay(data.state);
                break;
                
            case 'number_called':
                this.handleNumberCalled(data.number);
                break;
                
            case 'player_joined':
                this.handlePlayerJoined(data.player);
                break;
                
            case 'player_left':
                this.handlePlayerLeft(data.playerId);
                break;
                
            case 'winner_declared':
                this.handleWinnerDeclared(data.winner);
                break;
                
            case 'game_started':
                this.handleGameStarted();
                break;
                
            case 'game_ended':
                this.handleGameEnded();
                break;
                
            case 'error':
                this.handleError(data.message);
                break;
        }
    }
    
    updateConnectionStatus(connected) {
        const statusEl = document.getElementById('connectionStatus');
        if (statusEl) {
            const dot = statusEl.querySelector('.status-dot');
            const text = statusEl.querySelector('.status-text');
            
            if (connected) {
                dot.classList.add('connected');
                text.textContent = 'ተገናኝቷል';
                text.style.color = '#28a745';
            } else {
                dot.classList.remove('connected');
                text.textContent = 'አልተገናኘም';
                text.style.color = '#dc3545';
            }
        }
    }
    
    attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
            
            console.log(`Reconnecting in ${delay}ms...`);
            setTimeout(() => this.connect(), delay);
        }
    }
    
    // Placeholder methods - to be implemented in player.js
    updateGameDisplay(state) {}
    handleNumberCalled(number) {}
    handlePlayerJoined(player) {}
    handlePlayerLeft(playerId) {}
    handleWinnerDeclared(winner) {}
    handleGameStarted() {}
    handleGameEnded() {}
    handleError(message) {}
}

// Initialize client
const bingoClient = new BingoClient();

// Export for use in other files
if (typeof module !== 'undefined') {
    module.exports = { bingoClient };
}