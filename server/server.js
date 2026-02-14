const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const rooms = {};

function generateQuestion(level = "easy") {
  let num1 = Math.floor(Math.random() * 10) + 1;
  let num2 = Math.floor(Math.random() * 10) + 1;

  if (level === "medium") return { question: `${num1} × ${num2}`, answer: num1 * num2 };
  if (level === "hard") return { question: `${num1}²`, answer: num1 * num1 };

  return { question: `${num1} + ${num2}`, answer: num1 + num2 };
}

io.on("connection", (socket) => {

  socket.on("joinRoom", ({ roomId, role }) => {

    socket.join(roomId);

    if (!rooms[roomId]) {
      rooms[roomId] = {
        rope: 0,
        level: "easy",
        question: generateQuestion(),
        teacher: null
      };
    }

    if (role === "teacher") {
      rooms[roomId].teacher = socket.id;
    }

    io.to(roomId).emit("updateGame", rooms[roomId]);
  });

  socket.on("submitAnswer", ({ roomId, team, answer }) => {
    const room = rooms[roomId];
    if (!room) return;

    if (parseInt(answer) === room.question.answer) {
      if (team === "A") room.rope++;
      if (team === "B") room.rope--;

      room.question = generateQuestion(room.level);
    }

    if (room.rope >= 5 || room.rope <= -5) {
      room.rope = 0; // reset after win
    }

    io.to(roomId).emit("updateGame", room);
  });

  socket.on("changeLevel", ({ roomId, level }) => {
    const room = rooms[roomId];
    if (!room) return;

    room.level = level;
    room.question = generateQuestion(level);

    io.to(roomId).emit("updateGame", room);
  });

});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});
