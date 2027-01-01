import { pick } from "./game-state.js";
import { RECEIPT_COMMENTS, STUDIO_RECEIPT_COMMENTS } from "./game-data.js";

export function createCardExporter({
  state,
  dom,
  getCompany,
  getRank,
  getCompanyDrink,
  getCoffeeSpend,
  getRunCode,
  getReceiptTitle,
  getReceiptButtonLabel,
  getMoneyLabel,
  isFinalCompany,
  getActiveCompanyIndex,
  formatNumber,
  randInt,
  Sound,
  showToast,
}) {
  function getReceiptTargets() {
    return [
      {
        title: dom.receiptTitle,
        image: dom.receiptImage,
        empty: dom.receiptEmpty,
        preview: dom.receiptPreview,
        download: dom.downloadReceipt,
        button: dom.makeReceiptButton,
      },
      {
        title: dom.desktopReceiptTitle,
        image: dom.desktopReceiptImage,
        empty: dom.desktopReceiptEmpty,
        preview: dom.desktopReceiptPreview,
        download: dom.desktopDownloadReceipt,
        button: dom.desktopMakeReceiptButton,
      },
    ].filter((target) => target.image && target.empty && target.download && target.button);
  }

  function setReceiptCopy() {
    const boss = isFinalCompany();
    const emptyHTML = boss
      ? "還沒生成收據。<br>按下面按鈕，把營運成果印出來。"
      : "還沒生成收據。<br>按下面按鈕，把委屈印出來。";
    const alt = boss ? "營業收據" : "精神賠償收據";
    const title = getReceiptTitle();
    const label = getReceiptButtonLabel();
    for (const target of getReceiptTargets()) {
      if (target.title) target.title.textContent = title;
      target.empty.innerHTML = emptyHTML;
      target.image.alt = alt;
      if (target.image.hidden) target.button.textContent = label;
    }
  }

  function resetReceiptState() {
    for (const target of getReceiptTargets()) {
      target.image.hidden = true;
      target.image.removeAttribute("src");
      target.empty.hidden = false;
      target.download.hidden = true;
      target.download.removeAttribute("href");
      target.button.textContent = getReceiptButtonLabel();
      target.preview.classList.remove("has-receipt");
      target.preview.scrollTop = 0;
    }
  }

  async function generateReceipt() {
    const targets = getReceiptTargets();
    const buttons = targets.map((target) => target.button);
    if (!targets.length || buttons.some((button) => button.disabled)) return;
    buttons.forEach((button) => {
      button.disabled = true;
      button.textContent = "列印中……";
    });
    try {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 2160;
      const ctx = canvas.getContext("2d");
      drawReceipt(ctx, canvas);
      const url = canvas.toDataURL("image/jpeg", 0.92);
      const filename = `barely-working-receipt-${getRunCode()}.jpg`;
      for (const target of targets) {
        target.image.src = url;
        target.image.hidden = false;
        target.empty.hidden = true;
        target.download.href = url;
        target.download.download = filename;
        target.download.hidden = false;
        target.preview.classList.add("has-receipt");
        target.preview.scrollTop = 0;
        target.button.textContent = "重新生成收據";
      }
      Sound.tone({ freq: 660, to: 990, type: "triangle", dur: 0.18, vol: 0.08 });
      showToast("收據已生成，可以下載了。", 2200);
      const desktopPreview = targets.find((target) => target.preview.id === "desktopReceiptPreview")?.preview;
      if (desktopPreview && desktopPreview.offsetParent) {
        desktopPreview.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    } catch (error) {
      console.error("[barely-working] receipt export", error);
      buttons.forEach((button) => { button.textContent = getReceiptButtonLabel(); });
      showToast("收據生成失敗，請再試一次。", 2600);
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  }

  function setCanvasFont(ctx, size, weight = 700) {
    ctx.font = `${weight} ${size}px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
  }

  function drawDashedLine(ctx, x1, y1, x2, y2, dash = [10, 8], color = "#94a3b8", width = 2) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
    const chars = [...text];
    const lines = [];
    let line = "";
    for (const char of chars) {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = char;
        if (lines.length >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    lines.forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
    return y + lines.length * lineHeight;
  }

  function drawZigzagPaper(ctx, width, height, tooth = 26) {
    ctx.beginPath();
    ctx.moveTo(0, tooth);
    for (let x = 0; x < width; x += tooth * 2) {
      ctx.lineTo(x + tooth, 0);
      ctx.lineTo(Math.min(width, x + tooth * 2), tooth);
    }
    ctx.lineTo(width, height - tooth);
    for (let x = width; x > 0; x -= tooth * 2) {
      ctx.lineTo(Math.max(0, x - tooth), height);
      ctx.lineTo(Math.max(0, x - tooth * 2), height - tooth);
    }
    ctx.closePath();
  }

  function drawBarcode(ctx, x, y, width, height, seedText) {
    const chars = String(seedText).replace(/\D/g, "") || "20261210";
    ctx.save();
    ctx.fillStyle = "#1f2937";
    let cursor = x;
    for (let i = 0; cursor < x + width; i += 1) {
      const unit = (chars.charCodeAt(i % chars.length) % 4) + 1;
      const barWidth = unit * 3;
      ctx.fillRect(cursor, y, barWidth, height);
      cursor += barWidth + 5;
    }
    ctx.restore();
  }

  function drawReceipt(ctx, canvas) {
    const W = canvas.width;
    const H = canvas.height;
    const margin = 100;
    const rank = getRank(state.resignCount);
    const company = getCompany(getActiveCompanyIndex());
    const serial = `BW-${getRunCode()}-${randInt(1000, 9999)}`;
    const drink = getCompanyDrink();
    const coffeeSpend = getCoffeeSpend();
    const replySent = state.today.replySent || 0;
    const fineSent = state.today.fineSent || 0;
    const net = state.today.earned - coffeeSpend - replySent - fineSent;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.26)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#f8f4e8";
    drawZigzagPaper(ctx, W, H);
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawZigzagPaper(ctx, W, H);
    ctx.clip();
    ctx.fillStyle = "rgba(120, 90, 40, 0.035)";
    for (let y = 30; y < H; y += 5) ctx.fillRect(0, y, W, 1);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 60, 900);
    ctx.fillText(isFinalCompany() ? "營業收據" : "精神賠償收據", W / 2, 155);
    setCanvasFont(ctx, 24, 700);
    ctx.fillStyle = "#64748b";
    ctx.fillText(isFinalCompany() ? "REVENUE RECEIPT" : "MENTAL COMPENSATION RECEIPT", W / 2, 205);

    ctx.save();
    ctx.translate(W - 210, 190);
    ctx.rotate(-0.17);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 6;
    ctx.strokeRect(-92, -38, 184, 76);
    ctx.fillStyle = "#dc2626";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText("已核銷", 0, 11);
    ctx.restore();

    drawDashedLine(ctx, margin, 250, W - margin, 250, [12, 10], "#94a3b8", 3);

    let y = 330;
    const info = [
      ["職稱 / 公司", `${rank.title} · ${company.short}`],
    ];
    for (const [label, value] of info) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      setCanvasFont(ctx, 27, 700);
      ctx.fillText(label, margin, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1f2937";
      setCanvasFont(ctx, 28, 700);
      ctx.fillText(value, W - margin, y);
      y += 50;
    }

    drawDashedLine(ctx, margin, 400, W - margin, 400, [12, 10], "#94a3b8", 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText("明細", margin, 442);

    // 收入兩行＋合計，再列三筆支出；合計減支出＝淨賠償，數字要對得起來。
    const dropEarned = Math.max(0, state.today.earned - state.today.bossEarned);
    const money = (value, sign) => (value > 0 ? `${sign}$${formatNumber(value)}` : "$0");
    const items = [
      { label: "金幣掉落", qty: "", amount: money(dropEarned, "+"), kind: "in" },
      { label: "回信收入", qty: "", amount: money(state.today.bossEarned, "+"), kind: "in" },
      { label: getMoneyLabel(), qty: "", amount: money(state.today.earned, ""), kind: "total" },
      { label: `減：${drink.name}`, qty: `${formatNumber(state.today.coffees)} 杯 × $${drink.cost}`, amount: money(coffeeSpend, "−"), kind: "out" },
      { label: "減：人情支出", qty: `${formatNumber(state.today.replyCount || 0)} 筆`, amount: money(replySent, "−"), kind: "out" },
      { label: "減：賭輸罰金", qty: `${formatNumber(state.today.fineCount || 0)} 次`, amount: money(fineSent, "−"), kind: "out" },
    ];

    const rowTop = 490;
    const rowGap = 55;
    const rule = (ruleY) => {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(margin, ruleY);
      ctx.lineTo(W - margin, ruleY);
      ctx.stroke();
    };
    rule(rowTop - 6);
    rule(rowTop + rowGap * 2 - 8);

    y = rowTop + 22;
    for (const item of items) {
      const zero = item.amount === "$0";
      ctx.textAlign = "left";
      ctx.fillStyle = zero ? "#94a3b8" : item.kind === "out" ? "#9a3412" : "#334155";
      setCanvasFont(ctx, item.kind === "total" ? 28 : 26, item.kind === "total" ? 900 : 700);
      ctx.fillText(item.label, margin, y);
      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      setCanvasFont(ctx, 21, 700);
      ctx.fillText(item.qty, W / 2, y);
      ctx.textAlign = "right";
      ctx.fillStyle = zero ? "#94a3b8" : item.kind === "out" ? "#b45309" : "#1f2937";
      setCanvasFont(ctx, item.kind === "total" ? 30 : 26, 900);
      ctx.fillText(item.amount, W - margin, y);
      y += rowGap;
    }

    drawDashedLine(ctx, margin, 818, W - margin, 818, [12, 10], "#94a3b8", 3);

    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(margin, 840, W - margin * 2, 120, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#78350f";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText(isFinalCompany() ? "淨收入" : "淨賠償", margin + 28, 900);
    ctx.textAlign = "right";
    setCanvasFont(ctx, 40, 900);
    ctx.fillText(`${net < 0 ? "-" : ""}$${formatNumber(Math.abs(net))}`, W - margin - 28, 902);
    ctx.textAlign = "left";
    ctx.fillStyle = "#92400e";
    setCanvasFont(ctx, 20, 700);
    const netSource = isFinalCompany() ? "營業收入" : "精神賠償";
    ctx.fillText(`= ${netSource} − 咖啡 − 人情 − 罰金`, margin + 28, 936);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(margin, 980, W - margin * 2, 250, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText(isFinalCompany() ? "老闆自評" : "老闆評語", margin + 26, 1026);
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 28, 700);
    wrapText(ctx, pick(isFinalCompany() ? STUDIO_RECEIPT_COMMENTS : RECEIPT_COMMENTS), margin + 26, 1078, W - margin * 2 - 52, 44, 3);

    drawBarcode(ctx, margin + 40, 1380, W - margin * 2 - 80, 130, serial);
    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 700);
    ctx.fillText(serial, W / 2, 1552);

    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 28, 900);
    ctx.fillText(isFinalCompany() ? "辛苦了，明天也勉強營業中。" : "辛苦了，明天也勉強在職中。", W / 2, 1740);
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 700);
    ctx.fillText("本收據僅供心靈報帳使用，無法抵稅。", W / 2, 1790);
    setCanvasFont(ctx, 20, 700);
    ctx.fillText("統一編號 94879487", W / 2, 1945);
  }

  function installRoundRectPolyfill() {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    if (CanvasRenderingContext2D.prototype.roundRect) return;
    CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, width, height, radius) {
      const r = Math.min(Math.abs(radius), width / 2, height / 2);
      this.beginPath();
      this.moveTo(x + r, y);
      this.arcTo(x + width, y, x + width, y + height, r);
      this.arcTo(x + width, y + height, x, y + height, r);
      this.arcTo(x, y + height, x, y, r);
      this.arcTo(x, y, x + width, y, r);
      this.closePath();
      return this;
    };
  }

  installRoundRectPolyfill();

  function drawRetireCompanyStamp(ctx, cx, cy, name) {
    const size = 190;
    const half = size / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.04);

    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 7;
    ctx.strokeRect(-half, -half, size, size);
    ctx.lineWidth = 2;
    ctx.strokeRect(-half + 11, -half + 11, size - 22, size - 22);
    ctx.strokeRect(-half + 17, -half + 17, size - 34, size - 34);

    ctx.fillStyle = "#dc2626";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const cleanName = (name || "無名工作室").trim();
    const companyChars = [...cleanName].slice(0, 8);
    const count = companyChars.length;
    const innerHeight = size - 46;
    const maxLineHeight = 25;
    const lineHeight = Math.min(maxLineHeight, innerHeight / Math.max(count, 1));
    const fontSize = Math.min(23, Math.floor(lineHeight * 0.92));

    setCanvasFont(ctx, fontSize, 900);
    companyChars.forEach((char, index) => {
      const y = (index - (count - 1) / 2) * lineHeight;
      ctx.fillText(char, 40, y);
    });

    setCanvasFont(ctx, 32, 900);
    const stampSuffix = ["之", "印"];
    const suffixGap = 48;
    stampSuffix.forEach((char, index) => {
      const y = (index - 0.5) * suffixGap;
      ctx.fillText(char, -40, y);
    });

    ctx.restore();
  }

  function drawCertificate(canvas, data) {
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext("2d");
    const isRetire = data.type === "retire";
    const company = data.companyBefore || getCompany(getActiveCompanyIndex());
    const title = isRetire ? "退休證明" : "離職證明";
    const pressure = Math.max(0, Math.min(100, Math.round(Number(data.pressure) || 0)));
    const subtitle = isRetire
      ? "功成身退 · 本輪工作室營運結束。"
      : pressure <= 30
        ? "無痛資遣，公司配不上我。"
        : pressure <= 70
          ? "業務緊縮・單方面裁撤老闆職務。"
          : "情節重大・即刻解雇不適任老闆。";
    const stampText = isRetire ? "功成身退・核准" : "辭退老闆・核准";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(100, 116, 139, 0.035)";
    for (let y = 20; y < H; y += 6) ctx.fillRect(0, y, W, 1);

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 12;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.strokeRect(82, 82, W - 164, H - 164);

    ctx.textAlign = "center";
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 72, 900);
    ctx.fillText(title, W / 2, 235);

    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 26, 700);
    ctx.fillText(subtitle, W / 2, 300);

    drawDashedLine(ctx, 130, 360, W - 130, 360, [12, 10], "#94a3b8", 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 34, 700);
    ctx.fillText(isRetire ? `茲證明 ${company.name} 老闆` : `茲證明 ${company.name} 老闆，已遭社畜正式辭退`, 150, 460);

    const lines = isRetire
      ? [
          ["職稱", data.rank.title],
          ["退休結局", `${data.endingTitle}（保守 ${data.endingConservative} | 反抗 ${data.endingRebellious}）`],
          ["創業金（前四份工作累積精神賠償）", `NT$ ${formatNumber(data.startingCapital)}`],
          ["工作室淨賺", `NT$ ${formatNumber(data.deposit)}`],
          ["退休總額", `NT$ ${formatNumber(data.amount)}`],
        ]
      : [
          ["職稱", data.rank.title],
          ["累計辭退老闆次數", `${data.resignCount} 次`],
          ["本次捲走精神賠償金", `NT$ ${formatNumber(data.amount)}`],
        ];

    const lineStep = lines.length > 4 ? 64 : 80;
    let y = 540;
    for (const [label, value, subline] of lines) {
      const isRetireTotal = isRetire && label === "退休總額";
      if (isRetireTotal) {
        ctx.fillStyle = "#fffbeb";
        ctx.strokeStyle = "#fcd34d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(130, y - 44, W - 260, 66, 12);
        ctx.fill();
        ctx.stroke();
      }
      ctx.textAlign = "left";
      ctx.fillStyle = isRetireTotal ? "#92400e" : "#64748b";
      setCanvasFont(ctx, isRetireTotal ? 30 : 26, 700);
      ctx.fillText(label, 150, y);
      ctx.textAlign = "right";
      ctx.fillStyle = isRetireTotal ? "#b45309" : "#1e293b";
      setCanvasFont(ctx, isRetireTotal ? 38 : 30, 900);
      ctx.fillText(value, W - 150, y);
      if (subline) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#94a3b8";
        setCanvasFont(ctx, 20, 700);
        ctx.fillText(subline, 150, y + 30);
      }
      if (!isRetireTotal) drawDashedLine(ctx, 150, y + (subline ? 50 : 18), W - 150, y + (subline ? 50 : 18), [4, 7], "#e2e8f0", 2);
      y += subline ? lineStep + 20 : lineStep;
    }

    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(140, 880, W - 280, 300, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText(isRetire ? "退休感言" : "給老闆的考績評語", 172, 936);
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 30, 700);
    wrapText(ctx, data.comment, 172, 988, W - 344, 48, 3);
    if (isRetire && data.memoryLine) {
      ctx.fillStyle = "#b45309";
      setCanvasFont(ctx, 19, 800);
      ctx.fillText("本輪記憶", 172, 1104);
      ctx.fillStyle = "#7c2d12";
      setCanvasFont(ctx, 22, 700);
      wrapText(ctx, data.memoryLine, 172, 1136, W - 344, 28, 2);
    }

    const signEmployeeX = W / 2 - 200;
    const signCompanyX = W / 2 + 200;
    const signLineHalf = 160;

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(signEmployeeX - signLineHalf, 1300);
    ctx.lineTo(signEmployeeX + signLineHalf, 1300);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(signCompanyX - signLineHalf, 1300);
    ctx.lineTo(signCompanyX + signLineHalf, 1300);
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 20, 700);
    ctx.textAlign = "center";
    ctx.fillText(isRetire ? "負責人簽章" : "裁員執行長", signEmployeeX, 1340);
    ctx.fillText(isRetire ? "公司章" : "被資遣方", signCompanyX, 1340);

    ctx.save();
    ctx.translate(signEmployeeX, 1264);
    ctx.rotate(-0.08);
    ctx.fillStyle = "#1d4ed8";
    setCanvasFont(ctx, 44, 700);
    ctx.textAlign = "center";
    ctx.fillText(isRetire ? "資方" : "社畜", 0, 0);
    ctx.restore();

    drawRetireCompanyStamp(ctx, signCompanyX, 1248, company.name);

    ctx.textAlign = "center";
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 4;
    ctx.strokeRect(350, 1530, 500, 74);
    ctx.fillStyle = "#dc2626";
    setCanvasFont(ctx, 30, 900);
    ctx.fillText(stampText, W / 2, 1578);

    drawBarcode(ctx, 220, 1670, W - 440, 100, data.serial);
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 20, 700);
    ctx.fillText(data.serial, W / 2, 1812);

    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 26, 900);
    ctx.fillText(
      isRetire
        ? "恭喜登出，祝您下輩子不用再打卡。"
        : "祝貴司下一位社畜，至少準時下班。",
      W / 2,
      1900,
    );
    ctx.fillStyle = "#94a3b8";
    setCanvasFont(ctx, 18, 700);
    ctx.fillText(
      isRetire
        ? "本證明僅供心靈退休使用，實際歇業登記請洽會計師。"
        : "本證明僅供心靈資遣使用，實際勞健保請洽 HR。",
      W / 2,
      1945,
    );
  }


  return {
    generateReceipt,
    setReceiptCopy,
    resetReceiptState,
    drawCertificate,
  };
}
