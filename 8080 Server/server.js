// This is a standalone WebSocket signaling server.
// It does NOT run Next.js.

const { WebSocketServer } = require('ws');
const http = require('http');

// 1. Create a simple HTTP server
const server = http.createServer();
const port = 8080;

// 2. Attach the WebSocket server to it
const wss = new WebSocketServer({ server });

let broadcaster = null;
const viewers = new Map();

console.log(`[Signaling] Server starting on port ${port}...`);

wss.on('connection', (ws, req) => {
  // Use a simple counter or a more robust method for unique IDs in a real app
  const wsId = Math.random().toString(36).substr(2, 9);
  console.log(`[Signaling] Client connected: ${wsId}`);

  // Heartbeat mechanism to keep connections alive and clean up dead ones
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });
  
  ws.on('error', (err) => console.error(`[Signaling] Error on client ${wsId}:`, err));

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const senderId = wsId;
      console.log(`[Signaling] Message from ${senderId}:`, data.type);

      switch (data.type) {
        case 'broadcaster':
          broadcaster = { ws, id: senderId };
          console.log(`[Signaling] Broadcaster registered: ${senderId}.`);
          viewers.forEach((viewer, viewerId) => {
            broadcaster.ws.send(JSON.stringify({ type: 'viewer-request', viewerId }));
          });
          break;

        case 'viewer':
          viewers.set(senderId, { ws });
          if (broadcaster) {
            console.log(`[Signaling] Viewer ${senderId} connected. Requesting offer from broadcaster.`);
            broadcaster.ws.send(JSON.stringify({ type: 'viewer-request', viewerId: senderId }));
          } else {
            console.log(`[Signaling] Viewer ${senderId} is waiting for a broadcaster.`);
          }
          break;

        case 'offer':
          const targetViewer = viewers.get(data.viewerId);
          if (targetViewer) {
            targetViewer.ws.send(JSON.stringify({ type: 'offer', sdp: data.sdp, broadcasterId: broadcaster.id }));
          }
          break;

        case 'answer':
          if (broadcaster) {
            broadcaster.ws.send(JSON.stringify({ type: 'answer', sdp: data.sdp, viewerId: senderId }));
          }
          break;

        case 'candidate':
          const targetId = data.targetId;
          const targetWs = (broadcaster && broadcaster.id === targetId) ? broadcaster.ws : viewers.get(targetId)?.ws;
          if (targetWs) {
            targetWs.send(JSON.stringify({ type: 'candidate', candidate: data.candidate, sourceId: senderId }));
          }
          break;
      }
    } catch (e) {
      console.error(`[Signaling] Failed to process message from ${wsId}:`, e);
    }
  });

  ws.on('close', () => {
    console.log(`[Signaling] Client disconnected: ${wsId}`);
    if (broadcaster && broadcaster.id === wsId) {
      broadcaster = null;
      viewers.forEach(v => v.ws.close(1000, "Stream Ended"));
      viewers.clear();
    } else if (viewers.has(wsId)) {
      viewers.delete(wsId);
      if (broadcaster) {
        broadcaster.ws.send(JSON.stringify({ type: 'viewer-left', viewerId: wsId }));
      }
    }
  });
});

// Heartbeat interval
const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

wss.on('close', () => clearInterval(interval));

server.listen(port, () => {
  console.log(`[Signaling] Server is listening on port ${port}`);
});
