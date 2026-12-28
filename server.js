const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.get("/", (req, res) => {
  res.send("SHAHAB CONTROL Server is running!");
});

const rooms = new Map();

wss.on("connection", (ws) => {
  let room = null;

  ws.on("message", (message) => {
    try {
      const data = JSON.parse(message.toString());

      if (data.type === "join") {
        if (typeof data.room !== "string" ||
            !/^[A-Za-z0-9_-]{6,40}$/.test(data.room)) {
          ws.close();
          return;
        }

        room = data.room;

        if (!rooms.has(room)) {
          rooms.set(room, new Set());
        }

        const clients = rooms.get(room);

        if (clients.size >= 2) {
          ws.send(JSON.stringify({ type: "room-full" }));
          ws.close();
          return;
        }

        clients.add(ws);
        ws.send(JSON.stringify({ type: "joined" }));
        return;
      }

      if (!room || !rooms.has(room)) return;

      for (const client of rooms.get(room)) {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(message.toString());
        }
      }
    } catch {
      ws.close();
    }
  });

  ws.on("close", () => {
    if (room && rooms.has(room)) {
      const clients = rooms.get(room);
      clients.delete(ws);

      if (clients.size === 0) {
        rooms.delete(room);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`SHAHAB server running on ${PORT}`);
});
