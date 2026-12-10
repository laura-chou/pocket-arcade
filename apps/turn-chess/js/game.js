import { pathName, getSkillInfo, redirectToHome, serverError, enableKeyboardClick } from "./common.js";
import { timeTo } from "./timer.js";
import { showSkillEffect, activateEnemySkill, isPlayerMoveAgain, isEnemyMoveAgain,
        setIsMoveAgain, isGameOver } from "./start.js";
import { isSoundEnabled, playAudioEffect, toggleSound } from "./audio.js";
import { buildDeck, getMatchKey, pickMatchedPair, pickRandomPair } from "./board.js";
import { setChessBoardStore, getChessBoardStore, getPlayerInfo, getEnemyInfo, removeStorage,
        setPlayerScore, setEnemyScore, getActivateSkill, markSkillUsed,
        getAction, setAction, getOpenChess, setOpenChess, insertPlayer,
        setPerspective, getPerspective, getEnemySuccessRate } from "./store.js";

let flipNumbers = [];
let flippedElements = [];

$(() => {
  enableKeyboardClick("#skill, #rule");

  const syncSoundButton = (enabled) => {
    $("#sound")
      .attr("aria-pressed", String(enabled))
      .attr("aria-label", enabled ? "關閉音效" : "開啟音效");
  };
  syncSoundButton(isSoundEnabled());
  $("#sound").on("click", () => syncSoundButton(toggleSound()));

  if (!getPlayerInfo() || !getEnemyInfo()) {
    removeStorage();
    window.location.href = `${pathName}html/player.html`;
    return;
  }

  window.addEventListener("beforeunload", (e) => {
    if (!isGameOver()) {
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

const flashScore = (index) => {
  const card = $(".player-card").eq(index);
  card.find(".score").addClass("bump");
  card.append('<span class="score-float" aria-hidden="true">+1</span>');
  const float = card.find(".score-float").last();
  float.on("animationend", () => float.remove());
  setTimeout(() => card.find(".score").removeClass("bump"), 600);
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
      clickChess({currentTarget: $(".chess").eq(index)[0]});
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

const clickChess = (event) => {
  playAudioEffect("flip");
  const ele = event.currentTarget;
  if (flipNumbers.length < 2 && !$(ele).hasClass("open")) {
    flipNumbers.push($(ele).data("chess"));
    flippedElements.push(ele);
    $(ele).addClass("open");
    if (flipNumbers.length == 2 && getAction()) {
      setOpenChess(getFlippedIndices());

      const [a, b] = flipNumbers;
      const isEqual = a === b;
      // 技能會把 .open 灑在整盤上，抵銷只能作用在這一回合翻開的兩顆
      const pair = $(flippedElements);

      if (isEqual) {
        waitForFlipSettled(flippedElements, () => {
          if (!pair.filter(".open").length) return;
          playAudioEffect("offset");
          pair.addClass("matched");
          pair.fadeTo(1000, 0);
          setPlayerScore();
          flashScore(0);

          setTimeout(() => {
            pair.remove();
            resetFlipState();
            setChessBoardStore();
            setPerspective();
            if ($(".chess").length == 0) {
              gameOver();
            }
          }, 1000);
        });
      } else {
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
          }, 1000);
        });
      }
    }
  }
}

const gameOver = (async () => {
  timeTo("stop");
  const chess = $(".chess").length;
  const playerInfo = getPlayerInfo();
  const enemyInfo = getEnemyInfo();
  if (chess == 0) {
    if (playerInfo.score == enemyInfo.score) {
      playAudioEffect("draw");
      await Swal.fire({
        allowOutsideClick: false,
        html: `<div>
                <img class="over" src="${pathName}images/versus.webp"/>
              </div>
              <div class="draw">平手</div>`,
        confirmButtonText: "確定"
      }).then(() => {
        redirectToHome();
      });
    } else if (playerInfo.score < enemyInfo.score) {
      playAudioEffect("failure");
      await Swal.fire({
        allowOutsideClick: false,
        html: `<div>
                <img class="over" src="${pathName}images/game-over.webp"/>
              </div>
              <div class="speech-bubble">
                <div>${enemyInfo.message}</div>
                <img src="${pathName}images/robot${enemyInfo.id}.webp"/>
              </div>`,
        confirmButtonText: "確定"
      }).then(() => {
        redirectToHome();
      });
    } else {
      playAudioEffect("victory");
      await Swal.fire({
        allowOutsideClick: false,
        html: `<div>
                  <img class="over" src="${pathName}images/winner.webp"/>
                </div>
              <div class="win-message">
                <div>
                  <input id="message-input" class="swal2-input" placeholder="你的勝利留言 (可略過)" type="text" maxlength="20">
                </div>
                <img src="${pathName}images/player${playerInfo.id}.webp"/>
              </div>`,
        confirmButtonText: "確定",
        showLoaderOnConfirm: true,
        preConfirm: async () => {
          const message = $("#message-input").val().trim();
          const response = await insertPlayer(message);
          if (response) {
            if (response?.topFive) {
              playAudioEffect("top-five");
              Swal.fire({
                html: `<img class="over" src="${pathName}images/brain.webp"/>
                        <h2 class="dlg-headline">前五名達成！<br>你的記憶力已經無人能忽視！</h2>`,
                allowOutsideClick: false,
                confirmButtonText: "確定"
              }).then(() => {
                redirectToHome();
              });
            } else {
              redirectToHome();
            }
          } else {
            serverError();
          }
        },
      });
    }
  }
});

const autoFlip = async () => {
  setActivePlayer(1);
  setAction(false);
  $("img").addClass("disabled");
  $(".chess").addClass("disabled");

  const result = await activateEnemySkill();

  setTimeout(() => {
    let randNumber = getMatchedIndicesByRate() || getRandomIndices();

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

const getMatchedIndicesByRate = () => pickMatchedPair(getCandidateTiles(), getEnemySuccessRate());

const getRandomIndices = () => pickRandomPair(getCandidateTiles());

const handleFlipResult = () => {
  const [a, b] = flipNumbers;
  const isEqual = a === b;
  const pair = $(flippedElements);

  if (isEqual) {
    waitForFlipSettled(flippedElements, () => {
      if (!pair.filter(".open").length) return;
      playAudioEffect("offset");
      pair.addClass("matched");
      pair.fadeTo(1000, 0);
      setEnemyScore();
      flashScore(1);

      setTimeout(() => {
        pair.remove();
        resetFlipState();
        setChessBoardStore();
        setPerspective();

        if ($(".chess").length === 0) {
          gameOver();
        } else {
          autoFlip();
        }
      }, 1000);
    });
  } else {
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
        }, 1000);
      } else {
        setTimeout(() => {
          pair.removeClass("open miss");
          resetFlipState();
          setActivePlayer(0);
          setAction(true);
          $("img").removeClass("disabled");
          $(".chess").removeClass("disabled");
        }, 1000);
      }
    });
  }
}

const resetFlipState = () => {
  flipNumbers.length = 0;
  flippedElements.length = 0;
  setOpenChess();
}

const closePendingPick = () => {
  $(flippedElements).removeClass("open miss");
  resetFlipState();
}
