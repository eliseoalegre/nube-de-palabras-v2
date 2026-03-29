const socket = io();

const questionText = document.getElementById('question-text');
const respondForm = document.getElementById('respond-form');
const answerInput = document.getElementById('answer-input');
const btnSend = document.getElementById('btn-send');
const feedback = document.getElementById('feedback');
const errorMessage = document.getElementById('error-message');

// Obtener sessionId de la URL
const params = new URLSearchParams(window.location.search);
const sessionId = params.get('session');

if (!sessionId) {
  questionText.textContent = 'No se especificó una sesión.';
  errorMessage.classList.remove('hidden');
} else {
  // Unirse a la sesión
  socket.emit('join-session', sessionId);
}

function showQuestion(question) {
  questionText.textContent = question;
  respondForm.classList.remove('hidden');
  errorMessage.classList.add('hidden');
  answerInput.focus();
}

function sendAnswer() {
  const answer = answerInput.value.trim();
  if (answer && sessionId) {
    socket.emit('submit-answer', { sessionId, answer });
    answerInput.value = '';
    answerInput.focus();

    feedback.classList.remove('hidden');
    feedback.textContent = 'Enviado!';
    setTimeout(() => {
      feedback.classList.add('hidden');
    }, 1500);
  }
}

btnSend.addEventListener('click', sendAnswer);

answerInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    sendAnswer();
  }
});

socket.on('session-info', ({ question }) => {
  showQuestion(question);
});

socket.on('new-question', (question) => {
  showQuestion(question);
});

socket.on('session-not-found', () => {
  questionText.textContent = 'Sesión no encontrada.';
  respondForm.classList.add('hidden');
  errorMessage.classList.remove('hidden');
});
