const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 3001 });
console.log('Signaling server running on ws://localhost:3001');

const rooms = new Map(); // roomName -> Set of ws

wss.on('connection', (ws) => {
  ws.room = null;

  ws.on('message', (msg) => {
    let data;
    try { data = JSON.parse(msg); } catch { return; }

    // join room
    if (data.type === 'join' && data.room) {
      const roomName = data.room;
      ws.room = roomName;

      if (!rooms.has(roomName)) rooms.set(roomName, new Set());
      const room = rooms.get(roomName);

      // send existing peers to new client
      const existingIds = Array.from(room).map(c => c.id).filter(id => id !== ws.id);
      ws.send(JSON.stringify({ type: 'peers', peers: existingIds }));

      // assign unique id to ws
      ws.id = generateId();

      // notify existing peers about the new client
      room.forEach(client => {
        client.send(JSON.stringify({ type: 'new-peer', id: ws.id }));
      });

      // add ws to room
      room.add(ws);
    }

    // signaling
    else if (data.type === 'signal' && data.target && data.data) {
      const room = rooms.get(ws.room);
      if (!room) return;
      room.forEach(client => {
        if (client.id === data.target) {
          client.send(JSON.stringify({ type: 'signal', from: ws.id, data: data.data }));
        }
      });
    }
  });

  ws.on('close', () => {
    if (ws.room) {
      const room = rooms.get(ws.room);
      if (room) {
        room.delete(ws);
        // notify peers
        room.forEach(client => {
          client.send(JSON.stringify({ type: 'peer-left', id: ws.id }));
        });
        if (room.size === 0) rooms.delete(ws.room);
      }
    }
  });
});

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}
