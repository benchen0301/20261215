(() => {
  const difficultySelect = document.getElementById('difficulty-select');
  const difficultyMessage = document.getElementById('difficulty-message');
  let connectionNumber = 0;
  let initializationPollId = null;

  const getSubContentId = (extensions) => {
    if (!extensions || typeof extensions !== 'object') return null;
    for (const [key, value] of Object.entries(extensions)) {
      if (/sub.?content.?id/i.test(key) && value !== null && value !== undefined) {
        return String(value);
      }
      if (value && typeof value === 'object') {
        const nestedId = getSubContentId(value);
        if (nestedId) return nestedId;
      }
    }
    return null;
  };

  const getStatement = (event) => {
    if (event && event.data && event.data.statement) return event.data.statement;
    if (event && event.statement) return event.statement;
    return null;
  };

  const connectToH5P = (readyPromise, difficulty) => {
    const currentConnection = ++connectionNumber;
    difficultySelect.disabled = true;
    if (initializationPollId !== null) {
      window.clearInterval(initializationPollId);
      initializationPollId = null;
    }

    readyPromise.then((iframe) => {
      if (currentConnection !== connectionNumber) return;
      if (!iframe) {
        difficultySelect.disabled = false;
        difficultyMessage.textContent = '題目沒有載入成功，請確認數學題庫檔案完整。';
        return;
      }

      const label = difficulty === 'hard' ? '困難' : '簡單';
      difficultyMessage.textContent = '目前是' + label +
        '數學題庫。答對會讓樹長出蘋果，答題結果會顯示在下方。';

      const questionNumbers = new Map();
      let nextQuestionNumber = 1;
      let lastAnswerAt = Date.now();
      let attempts = 0;

      const registerListener = () => {
        try {
          const frameWindow = iframe.contentWindow;
          const h5p = frameWindow && frameWindow.H5P;
          if (!h5p || !Array.isArray(h5p.instances) || h5p.instances.length === 0 ||
              !h5p.externalDispatcher || typeof h5p.externalDispatcher.on !== 'function') {
            return false;
          }

          h5p.externalDispatcher.on('xAPI', (event) => {
            const statement = getStatement(event);
            if (!statement || !statement.verb ||
                statement.verb.id !== 'http://adlnet.gov/expapi/verbs/answered') {
              return;
            }

            const result = statement.result;
            if (!result || typeof result.success !== 'boolean') {
              console.warn('H5P answered 事件沒有提供 result.success，這筆作答不會加入紀錄。');
              return;
            }

            const extensions = statement.context && statement.context.extensions;
            const subContentId = getSubContentId(extensions);
            let questionNumber;
            if (subContentId) {
              if (!questionNumbers.has(subContentId)) {
                questionNumbers.set(subContentId, nextQuestionNumber++);
              }
              questionNumber = questionNumbers.get(subContentId);
            } else {
              questionNumber = nextQuestionNumber++;
            }

            const answeredAt = Date.now();
            const answerInfo = {
              timestamp: answeredAt,
              elapsedSeconds: Math.max(0, Math.round((answeredAt - lastAnswerAt) / 1000))
            };
            lastAnswerAt = answeredAt;

            if (typeof window.onAnswer === 'function') {
              window.onAnswer(questionNumber, result.success, answerInfo);
            } else {
              console.error('p5.js 的 onAnswer 尚未準備好，無法顯示這筆作答。');
            }
          });
          return true;
        } catch (error) {
          console.error('無法連接 H5P iframe 的作答事件。', error);
          return false;
        }
      };

      initializationPollId = window.setInterval(() => {
        if (currentConnection !== connectionNumber) {
          window.clearInterval(initializationPollId);
          initializationPollId = null;
          return;
        }
        attempts += 1;
        if (registerListener()) {
          window.clearInterval(initializationPollId);
          initializationPollId = null;
          difficultySelect.disabled = false;
          return;
        }
        if (attempts >= 600) {
          window.clearInterval(initializationPollId);
          initializationPollId = null;
          difficultySelect.disabled = false;
          difficultyMessage.textContent = 'H5P 題目初始化逾時，作答紀錄功能未能啟動。';
          console.error('等待 H5P 題目初始化逾時，作答紀錄功能未能啟動。');
        }
      }, 200);
    }).catch((error) => {
      if (currentConnection !== connectionNumber) return;
      difficultySelect.disabled = false;
      difficultyMessage.textContent = '數學題庫載入失敗，請確認題庫檔案完整。';
      console.error('H5P 尚未載入，無法開始監聽作答事件。', error);
    });
  };

  difficultySelect.addEventListener('change', () => {
    const difficulty = difficultySelect.value;
    const label = difficulty === 'hard' ? '困難' : '簡單';
    difficultySelect.disabled = true;
    difficultyMessage.textContent = '正在載入' + label + '數學題庫……';
    if (typeof window.resetAnswers === 'function') {
      window.resetAnswers();
    }
    window.h5pReady = window.loadH5P(difficulty);
    connectToH5P(window.h5pReady, difficulty);
  });

  connectToH5P(window.h5pReady, difficultySelect.value);
})();
