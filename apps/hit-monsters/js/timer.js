import { setTime, getTime } from "./store.js";

const format = (value) => {
  const minutes = Math.floor(value / 60);
  const secs = value % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const convertToSeconds = (time) => {
  const [minutes, seconds] = time.split(":").map(Number);
  return minutes * 60 + seconds;
};

let timerInterval = null;
const nowTime = getTime();
let seconds = nowTime == undefined ? 0 : convertToSeconds(nowTime);

const render = () => {
  if (typeof document === "undefined") {
    return;
  }
  const text = format(seconds);
  document.querySelectorAll(".timer").forEach((element) => {
    element.textContent = text;
  });
};

const updateTimer = () => {
  seconds++;
  setTime(format(seconds));
  render();
};

export const timeTo = (action = "start") => {
  switch (action) {
    case "start":
      clearInterval(timerInterval);
      timerInterval = setInterval(updateTimer, 1000);
      render();
      break;
    case "stop":
      clearInterval(timerInterval);
      timerInterval = null;
      break;
    case "reset":
      clearInterval(timerInterval);
      timerInterval = null;
      seconds = 0;
      setTime(format(0));
      render();
      break;
  }
};
