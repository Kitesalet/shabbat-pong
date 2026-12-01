// Secure WebSocket (MQTT over WSS) Multiplayer Wrapper — Works in ALL browsers (even with WebRTC disabled)
window.ShabbatNet = (() => {
  const BROKER_URL = 'wss://broker.emqx.io:8084/mqtt';
  let client = null;
  let role = null; // 'host' | 'guest'
  let roomCode = null;
  let connected = false;
  let myName = 'Player';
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
    if (client) {
      try { client.end(true); } catch (_) {}
      client = null;
    }
    role = null;
    roomCode = null;
    connected = false;
    setStatus('Offline');
  }

  function pubTopic() {
    return role === 'host'
      ? `shabbat-pong/${roomCode}/to-guest`
      : `shabbat-pong/${roomCode}/to-host`;
  }

  function subTopic() {
    return role === 'host'
      ? `shabbat-pong/${roomCode}/to-host`
      : `shabbat-pong/${roomCode}/to-guest`;
  }

  function connectBroker(onReady) {
    if (typeof mqtt === 'undefined') {
      setStatus('Network library failed to load');
      return;
    }
    client = mqtt.connect(BROKER_URL, {
      clientId: 'shabbat_' + Math.random().toString(16).slice(2, 10),
      clean: true,
      reconnectPeriod: 2000
    });

    client.on('connect', () => {
      client.subscribe(subTopic(), (err) => {
        if (err) {
          setStatus('Subscribe error: ' + err.message);
          return;
        }
        onReady();
      });
    });

    client.on('message', (_topic, payload) => {
      try {
        const data = JSON.parse(payload.toString());
        if (data.type === 'hello' && !connected) {
          connected = true;
          setStatus('Connected! (' + role.toUpperCase() + ')');
          if (role === 'host') {
            send({ type: 'hello', name: myName });
          }
          if (onConnectedCb) onConnectedCb(role);
        }
        if (onDataCb) onDataCb(data);
      } catch (_) {}
    });

    client.on('error', (err) => {
      setStatus('Network error: ' + (err.message || 'Connection failed'));
    });
  }

  function hostRoom(playerName, onCodeReady) {
    disconnect();
    role = 'host';
    myName = playerName;
    roomCode = makeRoomCode();
    setStatus('Creating room...');

    connectBroker(() => {
      setStatus('Waiting for Martin Hoxter to join...');
      if (onCodeReady) onCodeReady(roomCode);
    });
  }

  function joinRoom(code, playerName) {
    disconnect();
    role = 'guest';
    myName = playerName;
    roomCode = code.trim().toUpperCase();
    setStatus('Connecting to ' + roomCode + '...');

    connectBroker(() => {
      setStatus('Joining ' + roomCode + '...');
      send({ type: 'hello', name: myName });
    });
  }

  function send(data, reliable = false) {
    if (client && client.connected && roomCode) {
      client.publish(pubTopic(), JSON.stringify(data), { qos: reliable ? 1 : 0 });
    }
  }

  function getRole() { return role; }
  function isConnected() { return Boolean(client && client.connected && connected); }

  return { init, hostRoom, joinRoom, send, disconnect, getRole, isConnected };
})();
