// PeerJS WebRTC P2P Multiplayer Wrapper (Zero-Backend for GitHub Pages)
window.ShabbatNet = (() => {
  let peer = null;
  let conn = null;
  let role = null; // 'host' | 'guest'
  let onStatusCb = null;
  let onDataCb = null;
  let onConnectedCb = null;

  function setStatus(msg) {
    if (onStatusCb) onStatusCb(msg);
  }

  function makeRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'SHABBAT-';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function init(callbacks) {
    onStatusCb = callbacks.onStatus;
    onDataCb = callbacks.onData;
    onConnectedCb = callbacks.onConnected;
  }

  function disconnect() {
    if (conn) { try { conn.close(); } catch (_) {} conn = null; }
    if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
    role = null;
    setStatus('Offline');
  }

  const PEER_OPTS = {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    }
  };

  function hostRoom(playerName, onCodeReady) {
    disconnect();
    role = 'host';
    const roomCode = makeRoomCode();
    setStatus('Creating room...');
    peer = new Peer(roomCode, PEER_OPTS);

    peer.on('open', (id) => {
      setStatus('Waiting for Martin Hoxter to join...');
      if (onCodeReady) onCodeReady(id);
    });

    peer.on('connection', (c) => {
      conn = c;
      setupConn(playerName);
    });

    peer.on('error', (err) => {
      setStatus('Network error: ' + (err.type || err.message));
    });
  }

  function joinRoom(roomCode, playerName) {
    disconnect();
    role = 'guest';
    setStatus('Connecting to ' + roomCode + '...');
    peer = new Peer(PEER_OPTS);

    peer.on('open', () => {
      conn = peer.connect(roomCode.trim().toUpperCase(), { serialization: 'json' });
      setupConn(playerName);
    });

    peer.on('error', (err) => {
      setStatus('Could not join: ' + (err.type || err.message));
    });
  }

  function setupConn(playerName) {
    conn.on('open', () => {
      setStatus('Connected! (' + role.toUpperCase() + ')');
      send({ type: 'hello', name: playerName });
      if (onConnectedCb) onConnectedCb(role);
    });

    conn.on('data', (data) => {
      if (onDataCb) onDataCb(data);
    });

    conn.on('close', () => {
      setStatus('Opponent disconnected');
    });
  }

  function send(data) {
    if (conn && conn.open) {
      conn.send(data);
    }
  }

  function getRole() { return role; }
  function isConnected() { return Boolean(conn && conn.open); }

  return { init, hostRoom, joinRoom, send, disconnect, getRole, isConnected };
})();
