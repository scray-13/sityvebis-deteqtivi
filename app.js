const gameGrid = document.querySelector("#game-grid");
const quizShell = document.querySelector("#quiz-shell");
const questionView = document.querySelector("#question-view");
const resultView = document.querySelector("#result-view");
const quizKicker = document.querySelector("#quiz-kicker");
const questionCategory = document.querySelector("#question-category");
const questionCount = document.querySelector("#question-count");
const quizTitle = document.querySelector("#quiz-title");
const answerList = document.querySelector("#answer-list");
const feedback = document.querySelector("#feedback");
const nextButton = document.querySelector("#next-question");
const progressTrack = document.querySelector("#progress-track");
const progressFill = document.querySelector("#progress-fill");
const resultTitle = document.querySelector("#result-title");
const resultScore = document.querySelector("#result-score");
const resultCopy = document.querySelector("#result-copy");
const resultBest = document.querySelector("#result-best");
const mistakeReview = document.querySelector("#mistake-review");
const reviewIntro = document.querySelector("#review-intro");
const reviewList = document.querySelector("#review-list");

let activeGame = null;
let questionIndex = 0;
let score = 0;
let hasAnswered = false;
let roundQuestions = [];
let answerHistory = [];

const letters = ["ა", "ბ", "გ", "დ"];

function renderGameCards() {
  const bankTotal = games
    .filter((game) => game.id !== "mixed")
    .reduce((total, game) => total + game.questions.length, 0);
  document.querySelector("#question-bank-total").textContent = String(bankTotal);

  gameGrid.innerHTML = games.map((game) => {
    const bankSize = game.questions.length;
    const bestScore = readBestScore(game.id);
    const bankText = game.id === "mixed" ? "მთელი ბანკიდან" : `${bankSize} კითხვიდან`;
    const recordText = bestScore === null ? "პირადი რეკორდი: ჯერ არ გაქვს" : `პირადი რეკორდი: ${bestScore}/10`;
    return `
      <button class="game-card game-card-accent" type="button" data-game="${game.id}">
        <span class="game-number">${game.number}</span>
        <span class="game-icon" aria-hidden="true">${game.icon}</span>
        <span class="game-card-title">${game.title}</span>
        <span class="game-card-description">${game.description}</span>
        <span class="game-card-foot">${bankText} · ტურში 10 შემთხვევითი კითხვა</span>
        <span class="game-card-record" data-best-score="${game.id}">${recordText}</span>
        <span class="game-card-arrow" aria-hidden="true">↗</span>
      </button>
    `;
  }).join("");

  gameGrid.querySelectorAll("[data-game]").forEach((button) => {
    button.addEventListener("click", () => startGame(button.dataset.game));
  });
}

function startGame(id) {
  activeGame = games.find((game) => game.id === id);
  if (!activeGame) return;
  roundQuestions = shuffleItems(activeGame.questions).slice(0, 10).map(shuffleAnswers);
  answerHistory = [];
  questionIndex = 0;
  score = 0;
  quizShell.hidden = false;
  questionView.hidden = false;
  resultView.hidden = true;
  mistakeReview.hidden = true;
  renderQuestion();
  quizShell.scrollIntoView({ behavior: "smooth", block: "start" });
}

function shuffleItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[otherIndex]] = [shuffled[otherIndex], shuffled[index]];
  }
  return shuffled;
}

function shuffleAnswers(question) {
  const choices = question.choices.map((text, index) => ({
    text,
    isCorrect: index === question.answer
  }));
  const shuffledChoices = shuffleItems(choices);
  return {
    ...question,
    choices: shuffledChoices.map((choice) => choice.text),
    answer: shuffledChoices.findIndex((choice) => choice.isCorrect)
  };
}

function readBestScore(gameId) {
  try {
    const saved = window.localStorage.getItem(`word-detective-best:${gameId}`);
    if (saved === null) return null;
    const value = Number(saved);
    return Number.isInteger(value) && value >= 0 && value <= 10 ? value : null;
  } catch {
    return null;
  }
}

function saveBestScore(gameId, currentScore) {
  const savedScore = readBestScore(gameId);
  const bestScore = savedScore === null ? currentScore : Math.max(savedScore, currentScore);
  try {
    window.localStorage.setItem(`word-detective-best:${gameId}`, String(bestScore));
    return bestScore;
  } catch {
    return null;
  }
}

function renderQuestion() {
  const question = roundQuestions[questionIndex];
  hasAnswered = false;
  quizKicker.textContent = activeGame.number;
  questionCategory.textContent = activeGame.category;
  questionCount.textContent = `კითხვა ${questionIndex + 1} / ${roundQuestions.length}`;
  quizTitle.textContent = question.prompt;
  feedback.hidden = true;
  feedback.className = "feedback";
  nextButton.hidden = true;

  const progress = (questionIndex / roundQuestions.length) * 100;
  progressFill.style.width = `${progress}%`;
  progressTrack.setAttribute("aria-valuenow", String(Math.round(progress)));

  answerList.innerHTML = question.choices.map((choice, index) => `
    <button class="answer-option" type="button" data-answer="${index}">
      <span class="option-letter" aria-hidden="true">${letters[index]}</span>
      <span class="option-text">${choice}</span>
    </button>
  `).join("");

  answerList.querySelectorAll("[data-answer]").forEach((button) => {
    button.addEventListener("click", () => chooseAnswer(Number(button.dataset.answer)));
  });
  quizTitle.focus();
}

function chooseAnswer(selectedIndex) {
  if (hasAnswered) return;
  hasAnswered = true;
  const question = roundQuestions[questionIndex];
  const isCorrect = selectedIndex === question.answer;
  if (isCorrect) score += 1;
  answerHistory.push({ question, selectedIndex, isCorrect });

  answerList.querySelectorAll("[data-answer]").forEach((button) => {
    const index = Number(button.dataset.answer);
    button.disabled = true;
    if (index === question.answer) button.classList.add("is-correct");
    if (index === selectedIndex && !isCorrect) button.classList.add("is-wrong");
  });

  feedback.hidden = false;
  feedback.classList.toggle("is-wrong", !isCorrect);
  const source = question.source;
  feedback.innerHTML = `
    <p class="feedback-heading">${isCorrect ? "სწორია — კარგი მიგნებაა!" : "კარგი ცდა — სწორი პასუხი მონიშნულია."}</p>
    <p>${question.explanation}</p>
    <a href="${source.url}" target="_blank" rel="noopener noreferrer">წყარო: ${source.label} ↗</a>
  `;
  feedback.querySelector(".feedback-heading").setAttribute("tabindex", "-1");
  feedback.querySelector(".feedback-heading").focus();
  nextButton.hidden = false;
  nextButton.textContent = questionIndex === roundQuestions.length - 1 ? "შედეგის ნახვა" : "შემდეგი კითხვა";
  nextButton.append(" ");
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = questionIndex === roundQuestions.length - 1 ? "↗" : "→";
  nextButton.append(arrow);
}

function nextQuestion() {
  if (questionIndex < roundQuestions.length - 1) {
    questionIndex += 1;
    renderQuestion();
    return;
  }
  showResult();
}

function showResult() {
  questionView.hidden = true;
  resultView.hidden = false;
  const total = roundQuestions.length;
  const ratio = score / total;
  const mistakes = answerHistory.filter((answer) => !answer.isCorrect);
  resultTitle.textContent = ratio === 1 ? "საქმე იდეალურად გახსენი." : ratio >= .5 ? "კარგი გამოძიებაა." : "კიდევ ერთი ცდა და მზად ხარ.";
  resultScore.textContent = `${score} / ${total} სწორი პასუხი`;
  resultCopy.textContent = mistakes.length === 0
    ? "ყოჩაღ! ყველა პასუხი სწორია — წყაროებიც არ დაგავიწყდეს."
    : `არასწორი პასუხები ქვემოთაა თავმოყრილი: ${mistakes.length}.`;

  mistakeReview.hidden = false;
  reviewIntro.textContent = mistakes.length === 0
    ? "შეცდომა არ გაქვს. შემდეგ ტურში სხვა კითხვებს მიიღებ."
    : "შენი პასუხი, სწორი ვარიანტი და განმარტება ერთად ნახე.";
  reviewList.innerHTML = mistakes.map(({ question, selectedIndex }, index) => `
    <article class="review-item">
      <p class="review-number">შეცდომა ${index + 1}</p>
      <h5>${question.prompt}</h5>
      <p><span>შენი პასუხი:</span> ${question.choices[selectedIndex]}</p>
      <p><span>სწორი პასუხი:</span> ${question.choices[question.answer]}</p>
      <p class="review-explanation">${question.explanation}</p>
      <a href="${question.source.url}" target="_blank" rel="noopener noreferrer">წყარო: ${question.source.label} ↗</a>
    </article>
  `).join("");

  const bestScore = saveBestScore(activeGame.id, score);
  resultBest.textContent = bestScore === null
    ? "ამ ბრაუზერში პირადი რეკორდის შენახვა ვერ მოხერხდა."
    : `პირადი რეკორდი: ${bestScore}/${total}`;
  const cardRecord = gameGrid.querySelector(`[data-best-score="${activeGame.id}"]`);
  if (cardRecord && bestScore !== null) cardRecord.textContent = `პირადი რეკორდი: ${bestScore}/10`;

  progressFill.style.width = "100%";
  progressTrack.setAttribute("aria-valuenow", "100");
  resultTitle.focus();
  quizShell.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeGame() {
  quizShell.hidden = true;
  document.querySelector("#games").scrollIntoView({ behavior: "smooth", block: "start" });
  gameGrid.querySelector("[data-game]")?.focus({ preventScroll: true });
}

async function shareResult() {
  const text = `სიტყვების დეტექტივში ${score}/${roundQuestions.length} სწორი პასუხი ავიღე!`;
  if (navigator.share) {
    try {
      await navigator.share({ title: "სიტყვების დეტექტივი", text, url: window.location.href.split("#")[0] });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    const button = document.querySelector("#share-result");
    button.innerHTML = "შედეგი დაკოპირდა <span aria-hidden=\"true\">✓</span>";
    window.setTimeout(() => {
      button.innerHTML = "შედეგის გაზიარება <span aria-hidden=\"true\">↗</span>";
    }, 2200);
  } catch {
    window.prompt("დააკოპირე შენი შედეგი:", text);
  }
}

document.querySelector("#next-question").addEventListener("click", nextQuestion);
document.querySelector("#back-to-games").addEventListener("click", closeGame);
document.querySelector("#result-back").addEventListener("click", closeGame);
document.querySelector("#replay-game").addEventListener("click", () => startGame(activeGame.id));
document.querySelector("#share-result").addEventListener("click", shareResult);

renderGameCards();

