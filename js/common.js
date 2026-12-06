import { removeStorage } from "./store.js";

export { escapeHtml, moneyFormat, randNumber, randNumberWithMin } from "./utils.js";

const getPathName = () => {
  const path = window.location.pathname;
  const htmlIndex = path.indexOf("/html/");
  if (htmlIndex !== -1) {
    return path.slice(0, htmlIndex + 1);
  }
  return path.slice(0, path.lastIndexOf("/") + 1);
};

export const pathName = getPathName()

export const audioEffect = (src) => {
  const audio = new Audio();
  audio.src = `${getPathName()}music/${src}.mp3`;
  audio.play();
};

export const setParticles = (effect) => {
  particlesJS.load("particles-js", `${getPathName()}assets/${effect}-particles.json`);
};

export const accordionEffect = (element) => {
  element.classList.toggle("active");
  let state = "up";
  const angleElement = element.querySelector("i.fa-solid");
  const panel = element.nextElementSibling;
  if (panel.style.maxHeight) {
    panel.style.maxHeight = null;
  } else {
    panel.style.maxHeight = panel.scrollHeight + "px";
    state = "down";
  } 
  $(angleElement).attr("class", `fa-solid fa-angle-${state}`);
};

export const redirectToHome = (isRedirect = true) => {
  removeStorage();
  if (isRedirect) {
    window.location.href = pathName;
  }
};

export const serverError = async (isRedirect) => {
  await Swal.fire({
    icon: "error",
    title: "伺服器錯誤",
    html: `<h3>請稍後再試</h3>`,
    timer: 3000,
    showConfirmButton: false,
    allowOutsideClick: false,
    willClose: () => {
      redirectToHome(isRedirect)
    }
  });
};
