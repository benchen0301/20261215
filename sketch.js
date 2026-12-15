const answerRecords = [];
const applePositions = [
  { x: 276, y: 180 }, { x: 244, y: 147 }, { x: 205, y: 130 },
  { x: 172, y: 164 }, { x: 220, y: 196 }, { x: 250, y: 218 },
  { x: 325, y: 170 }, { x: 360, y: 137 }, { x: 398, y: 164 },
  { x: 375, y: 205 }, { x: 340, y: 218 }, { x: 298, y: 117 }
];

function setup() {
  const canvas = createCanvas(600, 460);
  canvas.parent('tree-canvas');
  noLoop();
}

function draw() {
  clear();
  noStroke();
  fill(220, 239, 209);
  ellipse(300, 424, 400, 34);

  stroke(116, 75, 43);
  strokeCap(ROUND);
  noFill();
  strokeWeight(30);
  bezier(300, 425, 292, 350, 310, 270, 298, 190);

  strokeWeight(17);
  bezier(300, 310, 265, 270, 230, 225, 195, 160);
  bezier(301, 285, 340, 250, 365, 205, 400, 155);
  bezier(298, 248, 275, 210, 270, 175, 270, 145);
  bezier(302, 230, 326, 190, 333, 160, 330, 125);
  bezier(274, 274, 240, 260, 220, 238, 210, 218);
  bezier(332, 258, 362, 250, 380, 230, 390, 212);

  strokeWeight(8);
  bezier(195, 160, 190, 145, 178, 135, 170, 128);
  bezier(195, 160, 210, 150, 216, 139, 218, 125);
  bezier(400, 155, 390, 142, 390, 128, 394, 116);
  bezier(400, 155, 415, 154, 426, 144, 432, 134);
  bezier(210, 218, 192, 209, 182, 194, 178, 182);
  bezier(390, 212, 408, 202, 418, 189, 420, 176);
  noStroke();

  let appleIndex = 0;
  for (const record of answerRecords) {
    if (!record.correct) continue;
    const position = applePositions[appleIndex % applePositions.length];
    drawApple(position.x, position.y);
    appleIndex += 1;
  }
}

function drawApple(x, y) {
  noStroke();
  fill(203, 45, 50);
  ellipse(x, y, 25, 23);
  fill(238, 85, 78);
  ellipse(x - 5, y - 6, 8, 6);
  stroke(91, 119, 48);
  strokeWeight(3);
  line(x, y - 10, x + 1, y - 16);
  noStroke();
}

function onAnswer(questionNumber, isCorrect, answerInfo) {
  const existingIndex = answerRecords.findIndex(
    (record) => record.questionNumber === questionNumber
  );
  const record = {
    questionNumber,
    correct: isCorrect,
    timestamp: answerInfo && answerInfo.timestamp ? answerInfo.timestamp : Date.now(),
    elapsedSeconds: answerInfo && Number.isFinite(answerInfo.elapsedSeconds)
      ? answerInfo.elapsedSeconds
      : 0
  };

  if (existingIndex >= 0) {
    answerRecords[existingIndex] = record;
  } else {
    answerRecords.push(record);
  }

  answerRecords.sort((a, b) => a.questionNumber - b.questionNumber);
  renderAnswerRecords();
  redraw();
}

function resetAnswers() {
  answerRecords.length = 0;
  renderAnswerRecords();
  redraw();
}

window.resetAnswers = resetAnswers;

function renderAnswerRecords() {
  const list = document.getElementById('answer-list');
  const summary = document.getElementById('answer-summary');
  list.replaceChildren();

  if (answerRecords.length === 0) {
    const row = list.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 3;
    cell.textContent = '目前還沒有作答紀錄。';
    summary.textContent = '完成一題後，這裡會顯示答題結果。';
    return;
  }

  for (const record of answerRecords) {
    const row = list.insertRow();
    row.insertCell().textContent = String(record.questionNumber);

    const resultCell = row.insertCell();
    resultCell.textContent = record.correct ? '答對 🍎' : '答錯';
    resultCell.className = record.correct ? 'result-correct' : 'result-wrong';

    const timeCell = row.insertCell();
    const answeredTime = new Date(record.timestamp).toLocaleTimeString('zh-TW', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    timeCell.textContent = answeredTime + '（約 ' + record.elapsedSeconds + ' 秒）';
  }

  const correctCount = answerRecords.filter((record) => record.correct).length;
  summary.textContent = '已作答 ' + answerRecords.length + ' 題，答對 ' +
    correctCount + ' 題，樹上有 ' + correctCount + ' 顆蘋果。';
}
