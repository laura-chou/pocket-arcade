import { pathName, getSkillInfo, redirectToHome, prefersReducedMotion } from "./common.js";
import { timeTo } from "./timer.js";
import { showSkillEffect, activateEnemySkill, isPlayerMoveAgain, isEnemyMoveAgain,
        setIsMoveAgain, isGameOver } from "./start.js";
import { playAudioEffect, toggleSound } from "./audio.js";
import { syncSoundButtons } from "./nav.js";
import { applyIcons } from "../../../shared/js/icons.js";
import { buildDeck, getMatchKey, pickAiPair, rememberTiles, forgetTiles,
        memoryCapacityFor, pointsForMatch, COMBO_CAP } from "./board.js";
import { setChessBoardStore, getChessBoardStore, getPlayerInfo, getEnemyInfo, removeStorage,
        setPlayerScore, setEnemyScore, getActivateSkill, markSkillUsed,
        getAction, setAction, getOpenChess, setOpenChess, insertPlayer,
        setPerspective, getPerspective, getStreak, setStreak,
        getAiMemory, setAiMemory } from "./store.js";

let flipNumbers = [];
let flippedElements = [];
let leavingIntentionally = false;

$(() => {
  applyIcons();
  syncSoundButtons();
  $("#sound").on("click", () => syncSoundButtons(toggleSound()));

  // 返回首頁先確認；對局狀態留在 sessionStorage，首頁按「繼續」可還原
  $("#back").on("click", async () => {
    if (isGameOver()) {
      leavingIntentionally = true;
      window.location.href = pathName;
      return;
    }
    timeTo("stop");
    const result = await Swal.fire({
      title: "返回首頁？",
      html: `<p class="dlg-note">目前對局會保留，回到首頁按「繼續」就能接著打。</p>`,
      showCancelButton: true,
      reverseButtons: true,
      confirmButtonText: "返回",
      cancelButtonText: "繼續"
    });
    if (result.value) {
      leavingIntentionally = true;
      window.location.href = pathName;
    } else {
      timeTo();
    }
  });

  if (!getPlayerInfo() || !getEnemyInfo()) {
    removeStorage();
    window.location.href = `${pathName}html/player.html`;
    return;
  }

  window.addEventListener("beforeunload", (e) => {
    if (!leavingIntentionally && !isGameOver()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  initChessBoard();
  initRoleInfo();

  if (isGameOver()) {
    timeTo("gameOver");
    gameOver();
  } else {
    timeTo();
  }

  $(".chess").on("click", clickChess);

  $("#skill").on("click", async () => {
    if (getActivateSkill().player) {
      return;
    }
    timeTo("stop");
    const playerInfo = getPlayerInfo();
    const skillInfo = await getSkillInfo(playerInfo.id);
    Swal.fire({
      title: "確定要發動技能嗎?",
      html: `<div class="skill-info">
              <p>技能:${skillInfo.skill}</p>
              <p>${skillInfo.desc}</p>
            </div>`,
      showCancelButton: true,
      reverseButtons: true,
      allowOutsideClick: false,
      confirmButtonText: "確定",
      cancelButtonText: "取消"
    }).then( async (result) => {
      if (result.value) { 
        playAudioEffect("player-skill");
        $(".chess").addClass("disabled");
        $("#skill").addClass("activated").attr("aria-disabled", "true");
        closePendingPick();
        showSkillEffect(playerInfo.id);
        markSkillUsed(true);
      }
      timeTo();
    });
  });

  $("#rule").on("click", function () {
    timeTo("stop");
    Swal.fire({
      allowOutsideClick: false,
      html: `<h2 class="dlg-headline">遊戲規則</h2>
            <p class="dlg-line">翻開兩顆相同圖案及顏色，或</p>
            <p class="dlg-line">相同圖案不同顏色的象棋</p>
            <p class="dlg-line">象棋抵銷後可繼續行動</p>
            <div>
              <img class="rule" src="${pathName}images/rule.webp"/>
            </div>`,
      confirmButtonText: "確定"
    }).then(() => {
      timeTo();
    });
  });
});

const TURN_TEXT = ["你的回合", "對手回合"];

const setActivePlayer = (index) => {
  $(".player-card").each(function (position) {
    const active = position === index;
    $(this).toggleClass("is-active", active);
    $(this).find(".turn-tag").text(active ? TURN_TEXT[position] : "");
  });
};

const flashScore = (index, points = 1) => {
  const card = $(".player-card").eq(index);
  card.find(".score").addClass("bump");
  card.append(`<span class="score-float" aria-hidden="true">+${points}</span>`);
  const float = card.find(".score-float").last();
  float.on("animationend", () => float.remove());
  setTimeout(() => card.find(".score").removeClass("bump"), 600);
};

let comboBannerTimer = null;
const showComboBanner = (text) => {
  const banner = $("#combo-banner");
  banner.text(text).prop("hidden", false);
  clearTimeout(comboBannerTimer);
  comboBannerTimer = setTimeout(() => banner.prop("hidden", true), 1300);
};

const spawnMatchParticles = (pair) => {
  if (prefersReducedMotion() || !pair.length) {
    return;
  }
  const board = $(".chess-board");
  const boardRect = board[0].getBoundingClientRect();
  const rect = pair[0].getBoundingClientRect();
  const cx = rect.left + rect.width / 2 - boardRect.left;
  const cy = rect.top + rect.height / 2 - boardRect.top;
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.5;
    const distance = 34 + Math.random() * 42;
    const particle = $('<span class="match-particle" aria-hidden="true"></span>');
    particle.css({
      left: `${cx}px`,
      top: `${cy}px`,
      "--dx": `${Math.cos(angle) * distance}px`,
      "--dy": `${Math.sin(angle) * distance - 18}px`
    });
    board.append(particle);
    setTimeout(() => particle.remove(), 700);
  }
};

// AI 記住雙方翻過的牌（容量依對手成功率），消除後忘掉
const rememberFlipped = (indices, keys) => {
  const enemyInfo = getEnemyInfo();
  const capacity = memoryCapacityFor(enemyInfo?.successRate);
  if (capacity <= 0) {
    return;
  }
  const entries = indices.map((index, i) => ({ index, key: keys[i] }));
  setAiMemory(rememberTiles(getAiMemory(), entries, capacity));
};

const forgetRemoved = (indices) => {
  setAiMemory(forgetTiles(getAiMemory(), indices));
};

const initRoleInfo = () => {
  const playerInfo = getPlayerInfo();
  const enemyInfo = getEnemyInfo();

  $(".picture img").eq(0).attr("src", `${pathName}images/player${playerInfo.id}.webp`);
  $(".picture img").eq(1).attr("src", `${pathName}images/robot${enemyInfo.id}.webp`);

  $(".name span").eq(0).text(playerInfo.name);
  $(".name span").eq(1).text(enemyInfo.name);

  $(".score span").eq(0).text(playerInfo.score);
  $(".score span").eq(1).text(enemyInfo.score);

  const index = getAction() ? 0 : 1;
  setActivePlayer(index);
  if (!getAction()) {
    autoFlip();
  }

  if (getActivateSkill().player) {
    $("#skill").addClass("activated").attr("aria-disabled", "true");
  }
};

const renderTile = (cell, num) => {
  cell.find(".front").css("background-image", `url(../images/chess${num}.webp)`);
  cell.attr("data-image", num).attr("data-chess", getMatchKey(num));
};

const initChessBoard = () => {
  var pageWidth = document.documentElement.clientWidth;
  let grids = [4, 8];
  if (pageWidth < 791) {
    grids = [8, 4];
  }
  // 格子尺寸由 CSS 依實際行列數計算，之後 resize/旋轉都不會裁切
  document.documentElement.style.setProperty("--rows", grids[0]);
  document.documentElement.style.setProperty("--cols", grids[1]);
  const chessBoard = getChessBoardStore();
  let chessBoardIndex = 0;
  let html = "";
  for (let i = 0; i < grids[0]; i++) {
    html += "<tr>";
    for (let j = 0; j < grids[1]; j++) {
      html += "<td>";
      if (chessBoard.length == 0 || chessBoard[chessBoardIndex] > 0) {
        html += `<div class="chess">
                  <div class="front"></div>
                  <div class="back"></div>
                </div>`;
      }
      html += "</td>";
      chessBoardIndex++;
    }
    html += "</tr>";
  }
  $("#board").append(html);

  if (chessBoard.length > 0) {
    for (let i = 0; i < chessBoard.length; i++) {
      const num = chessBoard[i];
      if (num != 0) {
        renderTile($("td").eq(i).find(".chess"), num);
      }
    };

    getPerspective().forEach(index => {
      $(".chess").eq(index).addClass("perspective");
    });

    getOpenChess().forEach(index => {
      clickChess({currentTarget: $(".chess").eq(index)[0]}, { restore: true });
    });
  } else {
    const chessNumber = buildDeck($(".chess").length);

    for (let i = 0; i < chessNumber.length; i++) {
      renderTile($(".chess").eq(i), chessNumber[i]);
    }
  }
  setChessBoardStore();
}

// 只記錄這一回合翻開的兩顆，避免把技能翻開的牌一起算進來
const getFlippedIndices = () => {
  const cells = $(".chess");
  return flippedElements
    .map((ele) => cells.index(ele))
    .filter((index) => index >= 0);
};

// Safari 會把 matched/miss 的 transform 動畫和翻牌 transition 疊在一起，
// 造成第二張牌看起來多翻一次；等翻牌 transition 結束再加結果動畫。
const waitForFlipSettled = (cards, callback) => {
  const last = cards[cards.length - 1];
  if (!last) {
    callback();
    return;
  }
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    last.removeEventListener("transitionend", onTransitionEnd);
    callback();
  };
  const onTransitionEnd = (event) => {
    if (
      event.target === last &&
      (event.propertyName === "transform" || event.propertyName === "-webkit-transform")
    ) {
      finish();
    }
  };
  last.addEventListener("transitionend", onTransitionEnd);
  window.setTimeout(finish, 650);
};

const clickChess = (event, options = {}) => {
  const ele = event.currentTarget;
  // 回合與狀態守衛寫在 handler 裡，不只靠 CSS pointer-events：
  // AI 回合、技能展示中、已翻開、已翻滿兩張都直接忽略（音效也在守衛之後才播）
  if (!getAction() || flipNumbers.length >= 2 || $(ele).hasClass("open") || $(ele).hasClass("disabled")) {
    return;
  }
  if (!options.restore) {
    playAudioEffect("flip");
  }
  flipNumbers.push($(ele).data("chess"));
  flippedElements.push(ele);
  $(ele).addClass("open");
  rememberFlipped(getFlippedIndices().slice(-1), flipNumbers.slice(-1));

  if (flipNumbers.length != 2) {
    return;
  }
  setOpenChess(getFlippedIndices());

  const [a, b] = flipNumbers;
  const isEqual = a === b;
  // 技能會把 .open 灑在整盤上，抵銷只能作用在這一回合翻開的兩顆
  const pair = $(flippedElements);
  const pairIndices = getFlippedIndices();

  if (isEqual) {
    const streak = getStreak();
    streak.player += 1;
    streak.enemy = 0;
    setStreak(streak);
    const points = pointsForMatch(a, streak.player);
    // 連莊時結算加速：fade 1000 → 500ms，連消不再大半時間等動畫
    const fadeMs = streak.player >= 2 ? 500 : 800;

    waitForFlipSettled(flippedElements, () => {
      if (!pair.filter(".open").length) return;
      playAudioEffect("offset", 1 + Math.min(streak.player - 1, 4) * 0.08);
      pair.addClass("matched");
      spawnMatchParticles(pair);
      pair.fadeTo(fadeMs, 0);
      setPlayerScore(points);
      flashScore(0, points);
      if (streak.player >= 2) {
        showComboBanner(`連莊 x${streak.player}`);
      }

      setTimeout(() => {
        pair.remove();
        resetFlipState();
        setChessBoardStore();
        setPerspective();
        forgetRemoved(pairIndices);
        if ($(".chess").length == 0) {
          gameOver();
        } else if (streak.player >= COMBO_CAP) {
          // 連莊上限：強制換手，讓對手有回合、反制技能才觸發得了
          const capped = getStreak();
          capped.player = 0;
          setStreak(capped);
          showComboBanner(`連莊上限 ${COMBO_CAP} 對，換對手行動`);
          autoFlip();
        }
      }, fadeMs);
    });
  } else {
    const streak = getStreak();
    streak.player = 0;
    setStreak(streak);
    waitForFlipSettled(flippedElements, () => {
      if (!pair.filter(".open").length) return;
      playAudioEffect("flip", 0.8);
      pair.addClass("miss");
      setTimeout(() => {
        pair.removeClass("open miss");
        resetFlipState();
        if (isPlayerMoveAgain) {
          setIsMoveAgain(false);
        } else {
          autoFlip();
        }
      }, 800);
    });
  }
}

const resultScoreHtml = (playerInfo, enemyInfo) => `
  <div class="result-score" aria-label="比分 ${playerInfo.score} 比 ${enemyInfo.score}">
    <span class="result-name result-name--player">${playerInfo.name}</span>
    <span class="result-num" data-target="${playerInfo.score}">0</span>
    <span class="result-colon">:</span>
    <span class="result-num result-num--enemy" data-target="${enemyInfo.score}">0</span>
    <span class="result-name result-name--enemy">${enemyInfo.name}</span>
  </div>`;

const animateResultScore = () => {
  document.querySelectorAll(".result-num").forEach((el) => {
    const target = Number(el.dataset.target) || 0;
    if (prefersReducedMotion() || target === 0) {
      el.textContent = target;
      return;
    }
    const startedAt = window.performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / 700);
      el.textContent = Math.round(target * progress);
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      }
    };
    window.requestAnimationFrame(tick);
  });
};

// 送分失敗（離線/伺服器掛掉）不困死：成績已由 store 暫存 localStorage，
// 這裡給重試或先回首頁，首頁也會提示補送。
const submitScoreFlow = async (message) => {
  const response = await insertPlayer(message);
  if (response) {
    if (response?.topFive) {
      playAudioEffect("top-five");
      await Swal.fire({
        html: `<img class="over" src="${pathName}images/brain.webp"/>
                <h2 class="dlg-headline">前五名達成！<br>你的記憶力已經無人能忽視！</h2>`,
        allowOutsideClick: false,
        confirmButtonText: "確定"
      });
    }
    leavingIntentionally = true;
    redirectToHome();
    return;
  }

  const retry = await Swal.fire({
    title: "送分失敗，成績已暫存",
    html: `<p class="dlg-note">目前連不上排行榜伺服器。這局成績已存在這台裝置，
           連上後回首頁就能補送，不會白打。</p>`,
    showCancelButton: true,
    reverseButtons: true,
    allowOutsideClick: false,
    confirmButtonText: "重試送分",
    cancelButtonText: "先回首頁"
  });
  if (retry.value) {
    await submitScoreFlow(message);
  } else {
    leavingIntentionally = true;
    redirectToHome();
  }
};

const gameOver = (async () => {
  timeTo("stop");
  const chess = $(".chess").length;
  const playerInfo = getPlayerInfo();
  const enemyInfo = getEnemyInfo();
  if (chess != 0) {
    return;
  }
  const scoreHtml = resultScoreHtml(playerInfo, enemyInfo);

  if (playerInfo.score == enemyInfo.score) {
    playAudioEffect("draw");
    await Swal.fire({
      allowOutsideClick: false,
      html: `<div>
              <img class="over" src="${pathName}images/versus.webp"/>
            </div>
            <div class="draw">平手</div>
            ${scoreHtml}`,
      confirmButtonText: "確定",
      didOpen: animateResultScore
    });
    leavingIntentionally = true;
    redirectToHome();
  } else if (playerInfo.score < enemyInfo.score) {
    playAudioEffect("failure");
    await Swal.fire({
      allowOutsideClick: false,
      html: `<div>
              <img class="over" src="${pathName}images/game-over.webp"/>
            </div>
            ${scoreHtml}
            <div class="speech-bubble">
              <div>${enemyInfo.message}</div>
              <img src="${pathName}images/robot${enemyInfo.id}.webp"/>
            </div>`,
      confirmButtonText: "確定",
      didOpen: animateResultScore
    });
    leavingIntentionally = true;
    redirectToHome();
  } else {
    playAudioEffect("victory");
    await Swal.fire({
      allowOutsideClick: false,
      html: `<div>
                <img class="over" src="${pathName}images/winner.webp"/>
              </div>
            ${scoreHtml}
            <div class="win-message">
              <div>
                <input id="message-input" class="swal2-input" placeholder="你的勝利留言 (可略過)" type="text" maxlength="20">
              </div>
              <img src="${pathName}images/player${playerInfo.id}.webp"/>
            </div>`,
      confirmButtonText: "確定",
      didOpen: animateResultScore
    });
    await submitScoreFlow($("#message-input").val()?.trim() ?? "");
  }
});

const autoFlip = async () => {
  setActivePlayer(1);
  setAction(false);
  $("img").addClass("disabled");
  $(".chess").addClass("disabled");
  // AI 思考中提示：頭像晃動＋標籤脈衝
  const enemyCard = $(".player-card").eq(1);
  enemyCard.addClass("is-thinking");
  enemyCard.find(".turn-tag").text("思考中…");

  const result = await activateEnemySkill();

  setTimeout(() => {
    enemyCard.removeClass("is-thinking");
    enemyCard.find(".turn-tag").text(TURN_TEXT[1]);
    let randNumber = pickAiIndices();

    randNumber.forEach((randNum, index) => {
      const cell = $(".chess").eq(randNum);
      const number = cell.data("chess");
      flipNumbers.push(number);
      flippedElements.push(cell.get(0));

      setTimeout(() => {
        playAudioEffect("flip");
        cell.addClass("open");
        setOpenChess(getFlippedIndices());
      }, (index + 1) * 500);
    });
    rememberFlipped(getFlippedIndices(), [...flipNumbers]);

    if (result.reBinding) {
      $(".chess").on("click", clickChess);
    }

    setTimeout(() => {
      handleFlipResult();
    }, 1000);
  }, result.delayTime);
};

// 只用還沒翻開的牌，index 要取棋盤上的位置，不是篩選後的位置
const getCandidateTiles = () => {
  const cells = $(".chess");
  return cells.not(".open").map((position, el) => ({
    index: cells.index(el),
    key: $(el).data("chess")
  })).get();
};

const pickAiIndices = () => {
  const enemyInfo = getEnemyInfo();
  const rate = Number(enemyInfo?.successRate) || 0;
  return pickAiPair(getCandidateTiles(), getAiMemory(), rate);
};

const handleFlipResult = () => {
  const [a, b] = flipNumbers;
  const isEqual = a === b;
  const pair = $(flippedElements);
  const pairIndices = getFlippedIndices();

  if (isEqual) {
    const streak = getStreak();
    streak.enemy += 1;
    streak.player = 0;
    setStreak(streak);
    const points = pointsForMatch(a, streak.enemy);
    const fadeMs = streak.enemy >= 2 ? 500 : 800;

    waitForFlipSettled(flippedElements, () => {
      if (!pair.filter(".open").length) return;
      playAudioEffect("offset", 1 + Math.min(streak.enemy - 1, 4) * 0.08);
      pair.addClass("matched");
      spawnMatchParticles(pair);
      pair.fadeTo(fadeMs, 0);
      setEnemyScore(points);
      flashScore(1, points);
      if (streak.enemy >= 2) {
        showComboBanner(`對手連莊 x${streak.enemy}`);
      }

      setTimeout(() => {
        pair.remove();
        resetFlipState();
        setChessBoardStore();
        setPerspective();
        forgetRemoved(pairIndices);

        if ($(".chess").length === 0) {
          gameOver();
        } else if (streak.enemy >= COMBO_CAP) {
          const capped = getStreak();
          capped.enemy = 0;
          setStreak(capped);
          showComboBanner(`連莊上限 ${COMBO_CAP} 對，換你行動`);
          handBackToPlayer();
        } else {
          autoFlip();
        }
      }, fadeMs);
    });
  } else {
    const streak = getStreak();
    streak.enemy = 0;
    setStreak(streak);
    waitForFlipSettled(flippedElements, () => {
      if (!pair.filter(".open").length) return;
      playAudioEffect("flip", 0.8);
      pair.addClass("miss");

      if (isEnemyMoveAgain) {
        setIsMoveAgain(false, false);

        setTimeout(() => {
          pair.removeClass("open miss");
          resetFlipState();
          autoFlip();
        }, 800);
      } else {
        setTimeout(() => {
          pair.removeClass("open miss");
          resetFlipState();
          handBackToPlayer();
        }, 800);
      }
    });
  }
}

const handBackToPlayer = () => {
  setActivePlayer(0);
  setAction(true);
  $("img").removeClass("disabled");
  $(".chess").removeClass("disabled");
};

const resetFlipState = () => {
  flipNumbers.length = 0;
  flippedElements.length = 0;
  setOpenChess();
}

const closePendingPick = () => {
  $(flippedElements).removeClass("open miss");
  resetFlipState();
}
