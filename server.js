const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/respond', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'respond.html'));
});


// Estado en memoria: múltiples sesiones
// sessions = { sessionId: { question, answers: [] } }
const sessions = {};

function generateSessionId() {
  return crypto.randomBytes(3).toString('hex'); // 6 caracteres hex
}

io.on('connection', (socket) => {

  // --- Display (proyector) ---

  // Profesor crea nueva sesión con pregunta
  socket.on('create-session', (question) => {
    const sessionId = generateSessionId();
    sessions[sessionId] = { question, answers: [] };
    socket.join('display-' + sessionId);
    socket.emit('session-created', { sessionId, question });
  });

  // Profesor cambia pregunta en sesión existente (botón NEW)
  socket.on('new-question', ({ sessionId, question }) => {
    if (sessions[sessionId]) {
      sessions[sessionId].question = question;
      sessions[sessionId].answers = [];
      socket.emit('session-updated', { sessionId, question });
      // Notificar a los alumnos conectados a esa sesión
      io.to('respond-' + sessionId).emit('new-question', question);
    }
  });

  // Display se reconecta a sesión existente
  socket.on('rejoin-display', (sessionId) => {
    if (sessions[sessionId]) {
      socket.join('display-' + sessionId);
      socket.emit('session-state', {
        sessionId,
        question: sessions[sessionId].question,
        answers: sessions[sessionId].answers
      });
    } else {
      socket.emit('session-not-found');
    }
  });

  // --- Respond (alumno) ---

  // Alumno se conecta a una sesión
  socket.on('join-session', (sessionId) => {
    if (sessions[sessionId]) {
      socket.join('respond-' + sessionId);
      socket.emit('session-info', {
        question: sessions[sessionId].question
      });
    } else {
      socket.emit('session-not-found');
    }
  });

  // Alumno envía respuesta
  socket.on('submit-answer', ({ sessionId, answer }) => {
    const trimmed = answer.trim();
    if (trimmed && sessions[sessionId]) {
      sessions[sessionId].answers.push(trimmed);
      // Solo enviar al display de esa sesión
      io.to('display-' + sessionId).emit('new-answer', trimmed);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
