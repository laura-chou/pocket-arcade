import { clamp } from "./game-state.js";
import { PUBLIC_REST_PRESSURE_THRESHOLD, PUBLIC_REST_INCOME_MULTIPLIER } from "./game-data.js";

export function createRenderer({
  dom,
  state,
  getActiveCompanyIndex,
  getFaceState,
  getBossPressure,
  getPressureWarned,
  setPressureWarned,
  getCompany,
  getCompanyStance,
  getCompanyDrink,
  getPosterNoteIndex,
  getWalletLabel,
  getCoffeeCost,
  getCoffeePressureRelief,
  getCoffeeReliefSeconds,
  getWorkdayProgress,
  getWorkdayClockMinutes,
  getDayModifier,
  getRank,
  getOfficeMultiplier,
  getIncomeMultiplier,
  getIncomePaceMultiplier,
  getFinalIncomeMultiplier,
  getRetireTarget,
  getResignThreshold,
  getProgressRatio,
  isFinalCompany,
  isOvertime,
  isUnpaidLeaveToday,
  isNightTime,
  formatNumber,
  formatWorkdayClock,
  COMPANIES,
  WEEKDAY_NOTES,
  BOSS_WEEKDAY_NOTES,
  CHILL_BOSS_WEEKDAY_NOTES,
  BOSS_PRESSURE_MAX,
  PRESSURE_HIGH_THRESHOLD,
  getPressureIncomeMultiplier,
  getForcedRestRemainingMs,
  setReceiptCopy,
  updateOfficeReadyGlow,
  checkRetirementMilestone,
  renderReport,
  renderOffice,
  renderInternChip,
  showToast,
}) {
  let renderedWindowKey = "";
  let desktopSidebarFrame = 0;
  let renderedPressureValue = -1;

  function renderDayTheme() {
    const day = getDayModifier();
    const overtime = isOvertime();
    const posterSlot = getPosterNoteIndex();
    const finalStanceId = isFinalCompany() ? state.companyStances[COMPANIES.length - 1] || "" : "";
    const key = `${getActiveCompanyIndex()}:${day.id}:${overtime ? "overtime" : "regular"}:${posterSlot}:${finalStanceId}`;
    if (key === renderedWindowKey) return;
    renderedWindowKey = key;
    dom.signSubtitle.textContent = day.signText;
    const notes = isFinalCompany()
      ? finalStanceId === "calm"
        ? CHILL_BOSS_WEEKDAY_NOTES
        : BOSS_WEEKDAY_NOTES
      : WEEKDAY_NOTES;
    dom.posterNote.textContent = notes[posterSlot] || notes[0];
    const chipText = overtime ? "已達標" : day.label;
    const todayText = overtime ? "已達標 · 收入×1.0" : `時段加成 ${chipText}`;
    dom.todayText.textContent = chipText;
    dom.todayChip.title = todayText;
    dom.todayChip.dataset.detail = todayText;
    dom.todayChip.setAttribute("aria-label", todayText);
    dom.todayChip.dataset.tone = overtime ? "done" : day.tone || "normal";
    dom.phone.classList.remove("is-friday", "is-monday");
    renderRank();
  }

  function renderClock() {
    const progress = getWorkdayProgress();
    const minutes = getWorkdayClockMinutes(progress);
    const overtime = isOvertime();
    const clockText = overtime ? "23:00+" : formatWorkdayClock(minutes);
    dom.clockTime.textContent = clockText;
    dom.clockDate.textContent = overtime ? "已達標" : "工作時鐘";
    if (dom.clockZone) dom.clockZone.textContent = overtime ? "目標達成" : "遊戲時間";
    if (dom.startClockTime) {
      dom.startClockTime.textContent = clockText;
      dom.startClockDate.textContent = overtime ? "已達標" : "工作時鐘";
      if (dom.startClockZone) dom.startClockZone.textContent = overtime ? "目標達成" : "遊戲時間";
    }
    const hourValue = minutes / 60;
    const night = isNightTime(Math.floor(hourValue), minutes % 60);
    const afternoon = !night && hourValue >= 13 && hourValue < 17;
    const sunset = !night && hourValue >= 17 && hourValue < 18.5;
    const daypart = hourValue < 11 ? "morning" : hourValue < 17 ? "noon" : "evening";
    dom.phone.dataset.daypart = daypart;
    dom.phone.classList.toggle("is-night", night);
    dom.phone.classList.toggle("is-afternoon", afternoon);
    dom.phone.classList.toggle("is-sunset", sunset);
    document.body.classList.toggle("is-night", night);
    renderDeskCalendar();
    renderDayTheme();
  }

  function renderDeskCalendar(now = new Date()) {
    if (!dom.calendarCountdown || !dom.deskCalendar) return;
    const weekdayIndex = now.getDay();
    const weekdayLabels = ["Lazy Sun.", "Blue Mon.", "Taco Tue.", "Hump Day", "Fri. Eve", "TGIF", "Chill Sat."];
    dom.calendarCountdown.textContent = weekdayLabels[weekdayIndex] || "Lazy Sun.";
    dom.deskCalendar.classList.toggle("is-friday", weekdayIndex === 5);
  }

  function renderDeskProgress() {
    if (!dom.deskFileStack) return;
    const handled = state.lifetime.bossDodged + state.lifetime.bossStared + state.lifetime.bossCaught;
    const level = handled >= 30 ? 3 : handled >= 10 ? 2 : 1;
    dom.deskFileStack.dataset.level = String(level);
  }

  function renderCoffeeBadge() {
    const drink = getCompanyDrink();
    const cost = getCoffeeCost();
    const broke = state.coins < cost;
    dom.coffeeButton.classList.toggle("is-broke", broke);
    dom.coffeeButton.style.setProperty("--drink-tone", drink.tone);
    dom.coffeeLabel.textContent = drink.name;
    dom.coffeeCost.hidden = false;
    dom.coffeeCost.textContent = broke
      ? `還差 $${formatNumber(cost - state.coins)}`
      : `-$${formatNumber(cost)}`;
    dom.coffeeButton.setAttribute(
      "aria-label",
      broke ? `${drink.name}，還差 $${formatNumber(cost - state.coins)}` : `${drink.name}，花費 $${formatNumber(cost)}`,
    );
    if (dom.coffeeIcon) {
      dom.coffeeIcon.innerHTML = `<img src="assets/drinks/${drink.icon}" alt="" loading="eager" decoding="async">`;
    }
    if (dom.deskDrinkImage) {
      dom.deskDrinkImage.src = `assets/drinks/${drink.icon}`;
    }
  }

  function renderCoins() {
    dom.coinCount.textContent = formatNumber(state.coins);
    renderCoffeeBadge();
    renderResign();
    updateOfficeReadyGlow();
    scheduleDesktopSidebar();
  }

  function renderSignMood(value) {
    const mood = value >= 80 ? "low" : value >= 50 ? "mid" : "high";
    const copy = {
      high: ["勉強在職中", "ON DUTY", "勉強在職中，ON DUTY"],
      mid: ["靈魂已離線", "AFK", "靈魂已離線，AFK"],
      low: ["壓力爆表中", "CRITICAL", "壓力爆表中，CRITICAL"],
    }[mood];
    dom.sign.dataset.mood = mood;
    dom.signZh.textContent = copy[0];
    dom.signEn.textContent = copy[1];
    dom.signSubtitle.textContent = getDayModifier().signText;
    dom.sign.setAttribute("aria-label", copy[2]);
  }

  function renderSleepControls() {
    const away = isUnpaidLeaveToday();
    const forcedRest = getForcedRestRemainingMs() > 0;
    const noPressure = getBossPressure() <= 0;
    dom.phone.classList.toggle("is-unpaid-leave", away);
    dom.phone.classList.toggle("is-forced-rest", forcedRest);
    if (dom.forcedRestBanner) {
      dom.forcedRestBanner.hidden = !forcedRest;
      if (forcedRest && dom.forcedRestCountdown) {
        dom.forcedRestCountdown.textContent = `${Math.ceil(getForcedRestRemainingMs() / 1000)}s`;
      }
    }
    dom.coffeeButton.disabled = away || forcedRest || noPressure;
    dom.coffeeButton.setAttribute("aria-disabled", String(dom.coffeeButton.disabled));
    dom.employeeButton.disabled = away;
    dom.employeeButton.setAttribute("aria-disabled", String(away));
  }

  function renderRank() {
    const rank = getRank(state.resignCount);
    const day = getDayModifier();
    const office = getOfficeMultiplier();
    const total = getIncomeMultiplier();
    const dayLabel = day.window ? day.window.label : day.label;
    const pacePart = `・節奏 ×${getIncomePaceMultiplier().toFixed(2)}`;
    const officePart = office > 1 ? `・裝潢 ×${office.toFixed(2)}` : "";
    const finalPart = isFinalCompany() ? `・工作室 ×${getFinalIncomeMultiplier().toFixed(2)}` : "";
    dom.deskRankTitle.textContent = rank.title;
    dom.rankMultiplier.textContent = `x${total.toFixed(2)}`;
    dom.rankChip.title = `${rank.title}：${rank.comment}｜時段收入加成 ×${total.toFixed(2)}（職稱 ×${rank.multiplier.toFixed(2)}${pacePart}・${dayLabel}${officePart}${finalPart}）`;
    dom.rankChip.dataset.detail = dom.rankChip.title;
    dom.rankChip.setAttribute("aria-label", `時段收入加成 ${total.toFixed(2)} 倍，職稱 ${rank.title}，節奏 ${getIncomePaceMultiplier().toFixed(2)} 倍${office > 1 ? `，裝潢 ${office.toFixed(2)} 倍` : ""}${isFinalCompany() ? `，工作室 ${getFinalIncomeMultiplier().toFixed(2)} 倍` : ""}`);
    scheduleDesktopSidebar();
  }

  function fitEventStat(container) {
    const value = container?.querySelector(".stat-card-event .stat-value");
    if (!value) return;
    value.style.fontSize = "";
    value.style.whiteSpace = "nowrap";
    let size = parseFloat(getComputedStyle(value).fontSize) || 21;
    while (value.scrollWidth > value.clientWidth + 0.5 && size > 8) {
      size = Math.max(8, size - 0.5);
      value.style.fontSize = `${size}px`;
    }
    if (value.scrollWidth > value.clientWidth + 0.5) value.style.whiteSpace = "normal";
  }

  function fitDesktopEventStat() {
    fitEventStat(dom.desktopReportStats);
  }

  function fitReportEventStat() {
    if (!dom.reportModal || dom.reportModal.hidden) return;
    fitEventStat(dom.reportStats);
  }

  function renderDesktopSidebar() {
    if (!dom.desktopSidebar) return;
    renderReport();
    dom.desktopReportStats.innerHTML = dom.reportStats.innerHTML;
    dom.desktopReportItems.innerHTML = dom.reportItems.innerHTML;
    dom.desktopReportDayNote.innerHTML = dom.reportDayNote.innerHTML;
    fitDesktopEventStat();
  }

  function scheduleDesktopSidebar() {
    if (!dom.desktopSidebar || desktopSidebarFrame) return;
    desktopSidebarFrame = window.requestAnimationFrame(() => {
      desktopSidebarFrame = 0;
      try {
        renderDesktopSidebar();
      } catch (error) {
        console.error("[barely-working] desktop sidebar", error);
      }
    });
  }

  function invalidate() {
    renderedWindowKey = "";
  }

  function renderCompany() {
    const company = getCompany(getActiveCompanyIndex());
    const boss = isFinalCompany();
    const stance = boss ? getCompanyStance() : null;
    COMPANIES.forEach((item) => dom.phone.classList.toggle(item.className, item.className === company.className));
    dom.whiteboardKicker.textContent = `${company.short} · ${company.name}`;
    dom.whiteboardRank.textContent = stance?.kpi || company.kpi;
    dom.whiteboardMotto.textContent = stance?.motto || company.motto;
    dom.whiteboardMotto.title = stance?.motto || company.motto;
    dom.walletLabel.textContent = getWalletLabel();
    dom.wallet.title = isFinalCompany() ? "營運資金：創業基金＋營業收入－支出" : "精神賠償金";
    const reportLabel = boss ? "營運明細" : "生存明細";
    dom.reportButtonLabel.textContent = reportLabel;
    dom.reportButton.setAttribute("aria-label", reportLabel);
    dom.deskReportButton.setAttribute("aria-label", `查看${reportLabel}`);
    setReceiptCopy();
  }

  function renderResign() {
    const atFinalCompany = isFinalCompany();
    const threshold = atFinalCompany ? getRetireTarget() : getResignThreshold(state.resignCount);
    const diff = Math.max(0, threshold - state.coins);
    const ready = diff <= 0;
    const away = isUnpaidLeaveToday();
    const nextDay = away && atFinalCompany;
    // 達標後仍保留裸辭/公休入口，讓玩家自己選結局路徑，不被 UI 遮蔽。
    const restAvailable = atFinalCompany && getBossPressure() >= PUBLIC_REST_PRESSURE_THRESHOLD && !state.today.publicRest && !away;
    const ragePriority = !atFinalCompany && getBossPressure() >= 80 && !away;
    dom.resignButton.hidden = false;
    dom.resignButton.disabled = !ready || away;
    dom.resignButton.classList.toggle("ready", ready && !away);
    dom.resignButton.classList.toggle("has-deficit", !ready);
    const progress = getProgressRatio(state.coins, threshold);
    const percent = Math.round(progress * 100);
    const progressLabel = `<span class="resign-sub"><strong class="resign-percent">${percent}%</strong> · 還差 ${formatNumber(diff)}</span>`;
    if (atFinalCompany) checkRetirementMilestone(progress);
    const icon = '<span class="resign-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9Z"/></svg></span>';
    if (atFinalCompany) {
      dom.resignButton.innerHTML = ready
        ? `<span class="resign-main">${icon}光榮退休</span>`
        : `<span class="resign-main">${icon}光榮退休</span>${progressLabel}`;
      dom.resignButton.title = ready
        ? `已存到 $${formatNumber(threshold)}，可以退休`
        : `退休進度 ${percent}%，需要 $${formatNumber(threshold)}`;
    } else {
      dom.resignButton.innerHTML = ready
        ? `<span class="resign-main">${icon}光榮離職</span>`
        : `<span class="resign-main">${icon} 提離職</span>${progressLabel}`;
      dom.resignButton.title = ready
        ? `已存到 $${formatNumber(threshold)}，可以光榮離職`
        : `提離職進度 ${percent}%，第 ${state.resignCount + 1} 次離職需要 $${formatNumber(threshold)}`;
    }
    dom.resignButton.setAttribute(
      "aria-label",
      ready
        ? `${atFinalCompany ? "光榮退休" : "光榮離職"}，已存到 $${formatNumber(threshold)}`
        : `${atFinalCompany ? "光榮退休" : "提離職"}進度 ${percent}%，存款 $${formatNumber(state.coins)} / $${formatNumber(threshold)}`,
    );
    dom.rageButton.hidden = !restAvailable && !ragePriority && !nextDay;
    if (nextDay) {
      dom.rageButton.innerHTML = "隔天再來";
      dom.rageButton.title = "重新開始工作日";
    } else if (atFinalCompany) {
      dom.rageButton.innerHTML = "公休";
      dom.rageButton.title = `壓力 ≥${PUBLIC_REST_PRESSURE_THRESHOLD}，可公休一次；今日剩餘收入 -${Math.round((1 - PUBLIC_REST_INCOME_MULTIPLIER) * 100)}%`;
    } else {
      dom.rageButton.innerHTML = `<span class="resign-fire" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M12 3c1.5 4.5-2.5 5.5-2.5 9A2.5 2.5 0 0 0 12 14.5c1.7 0 3-1.3 3-3 0-1.2-.5-2.2-1.2-3.1 3.1 1.1 5.2 4 5.2 7.1A7 7 0 0 1 5 15.5c0-4.8 3.2-7.8 7-12.5Z"/></svg></span>情緒性裸辭`;
      dom.rageButton.title = "職場壓力 ≥80，情緒性裸辭";
    }
  }

  function renderMute() {
    for (const button of [dom.muteButton, dom.startMuteButton]) {
      if (!button) continue;
      button.setAttribute("aria-pressed", String(state.muted));
      button.setAttribute("aria-label", state.muted ? "開啟音效" : "關閉音效");
    }
  }

  function refreshFace() {
    const { isFree, bossFaceUntil, freeWord, bossFaceWord } = getFaceState();
    const bossFace = !isFree && bossFaceUntil > Date.now();
    const capitalist = isFinalCompany();
    dom.employee.classList.toggle("is-low", getBossPressure() >= 80);
    dom.employee.classList.toggle("is-free", isFree);
    dom.employee.classList.remove("is-sleeping", "is-pat");
    dom.employee.classList.toggle("is-capitalist", capitalist);
    dom.employeeButton.disabled = false;
    dom.employee.setAttribute("aria-label", capitalist ? "坐在辦公桌前的厭世老闆" : "坐在辦公桌前的厭世社畜");
    dom.employeeButton.setAttribute("aria-label", capitalist ? "點老闆，說一句自我激勵語錄" : "點社畜，說一句自我激勵語錄");

    if (isFree) {
      dom.faceText.textContent = freeWord || "自由";
    } else if (bossFace) {
      dom.faceText.textContent = bossFaceWord;
    } else {
      dom.faceText.textContent = capitalist ? "資方" : "社畜";
    }
  }

  function renderBossPressure() {
    if (!dom.pressureBar) return;
    const value = Math.round(clamp(getBossPressure(), 0, BOSS_PRESSURE_MAX));
    const highPressure = value >= PRESSURE_HIGH_THRESHOLD;
    const warnPressure = value >= 60 && !highPressure;
    dom.pressureFill.style.width = `${value}%`;
    dom.pressureText.textContent = `${value}%`;
    dom.pressureBar.setAttribute("aria-valuenow", String(value));
    dom.pressureBar.dataset.level = highPressure ? "high" : warnPressure ? "warn" : value >= 50 ? "mid" : "low";
    if (value !== renderedPressureValue) {
      renderedPressureValue = value;
      dom.phone?.style.setProperty("--pressure", String(value / 100));
    }
    const multiplier = getPressureIncomeMultiplier();
    const forcedRestSeconds = Math.ceil(getForcedRestRemainingMs() / 1000);
    const coffeeRelief = getCoffeePressureRelief();
    const coffeeSeconds = getCoffeeReliefSeconds();
    const effect = forcedRestSeconds > 0
      ? `強制公休 ${forcedRestSeconds}s · 收入暫停`
      : `收入 ×${multiplier.toFixed(2)}`;
    const coffeeHint = coffeeRelief > 0 ? `喝咖啡可降 ${coffeeRelief} 點（約 ${coffeeSeconds} 秒）。` : "";
    const title = forcedRestSeconds > 0
      ? `強制公休中，還剩 ${forcedRestSeconds} 秒：金幣收入暫停、壓力已歸零，待處理公文仍可處理。`
      : `職場壓力 ${value}%：壓力自動累積，收入倍率 ×${multiplier.toFixed(2)}（80% 起封頂 ×1.40）；100% 強制公休。${coffeeHint}待處理公文不倒數。`;
    dom.pressureEffect.textContent = effect;
    if (dom.pressureThresholds) dom.pressureThresholds.textContent = `80 收入 ×1.4 · 100 強制公休`;
    if (dom.pressureCoffee) {
      dom.pressureCoffee.textContent = forcedRestSeconds > 0
        ? `公休 ${forcedRestSeconds}s`
        : coffeeRelief > 0 ? `咖啡 -${coffeeRelief} · ${coffeeSeconds}s` : "咖啡已達標";
      dom.pressureCoffee.title = forcedRestSeconds > 0
        ? "強制公休中，壓力已歸零"
        : coffeeRelief > 0 ? `降壓 ${coffeeRelief} 點，約 ${coffeeSeconds} 秒` : "目前不需要咖啡";
    }
    dom.pressureBar.title = title;
    dom.pressureBar.setAttribute("aria-label", title);
    renderSignMood(value);
    renderSleepControls();
    renderResign();
    renderRank();
    refreshFace();
    if (highPressure && value < BOSS_PRESSURE_MAX && !getPressureWarned()) {
      setPressureWarned(true);
      showToast(`壓力 ${PRESSURE_HIGH_THRESHOLD}%：收入 ×1.40，但 100% 會強制公休。`, 3200, 2, { key: "pressure" });
    } else if (!highPressure) {
      setPressureWarned(false);
    }
  }

  function renderAll() {
    renderClock();
    renderCoins();
    renderBossPressure();
    renderRank();
    renderCompany();
    renderMute();
    renderDeskProgress();
    renderSleepControls();
    renderOffice();
    renderInternChip();
    scheduleDesktopSidebar();
  }


  function trapFocus(event, modal) {
    if (!modal) return;
    const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
      (element) => element.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return {
    renderDayTheme,
    renderClock,
    renderDeskCalendar,
    renderDeskProgress,
    renderCoffeeBadge,
    renderCoins,
    renderSignMood,
    renderSleepControls,
    renderRank,
    fitEventStat,
    fitDesktopEventStat,
    fitReportEventStat,
    renderDesktopSidebar,
    scheduleDesktopSidebar,
    renderCompany,
    renderResign,
    renderMute,
    refreshFace,
    renderBossPressure,
    renderAll,
    invalidate,
    trapFocus,
  };
}
