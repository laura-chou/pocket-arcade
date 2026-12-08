import { removeStorage } from "./store.js";

const getPathName = () => {
  const path = String(window.location.pathname || "/");
  const htmlIndex = path.lastIndexOf("/html/");
  if (htmlIndex !== -1) {
    return path.slice(0, htmlIndex + 1);
  }
  const lastSlash = path.lastIndexOf("/");
  return lastSlash >= 0 ? path.slice(0, lastSlash + 1) : "/";
};

export const pathName = typeof window !== "undefined" ? getPathName() : "/";

const readJsonFile = async (url) => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Network response was not ok");
    }
    const data = await response.json();
    return data;
  } catch (error) {
    throw error;
  }
};

const randNumber = (max) => {
  const min = 1
  const random = Math.random() * (max - min) + min;
  return Math.round(random);
};

let enemyList = null;
let skillList = null;

const loadEnemyList = async () => {
  if (enemyList === null) {
    enemyList = await readJsonFile(`${pathName}json/enemyInfo.json`);
  }
  return enemyList;
};

const loadSkillList = async () => {
  if (skillList === null) {
    skillList = await readJsonFile(`${pathName}json/skillInfo.json`);
  }
  return skillList;
};

export const getRandEnemy = async () => {
  const list = await loadEnemyList();
  return randNumber(list.length);
};

export const getEnemyData = async (id) => {
  const list = await loadEnemyList();
  return list.find(info => info.id === parseInt(id));
};

export const getSkillInfo = async (id) => {
  const list = await loadSkillList();
  return list.find(info => info.id === id) ?? { id: id, skill: "", desc: "" };
};

export const accordionEffect = (element) => {
  if (!element) {
    return;
  }

  const panel = element.nextElementSibling;
  if (!panel) {
    return;
  }

  const expanded = !panel.style.maxHeight;
  element.classList.toggle("active", expanded);
  element.setAttribute("aria-expanded", String(expanded));
  panel.style.maxHeight = expanded ? `${panel.scrollHeight}px` : null;

  const angleElement = element.querySelector("i.fa-solid");
  if (angleElement) {
    angleElement.setAttribute("class", `fa-solid fa-angle-${expanded ? "down" : "up"}`);
  }
};

export const prefersReducedMotion = () => {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

export const enableKeyboardClick = (selector) => {
  $(selector).on("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      $(event.currentTarget).trigger("click");
    }
  });
};

export const isNullOrEmpty = (value) => {
  if (value == null) {
    return true;
  }
  return value.trim().length === 0;
};

export const convertToBool = (value) => {
  if (!value) {
    return false;
  }
  return value.toLowerCase() === "true" || value === "1";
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
    html: `<h3 style="margin:0;">請稍後再試</h3>`,
    timer: 3000,
    showConfirmButton: false,
    allowOutsideClick: false,
    willClose: () => {
      redirectToHome(isRedirect)
    }
  });
};

const popoverOptions = {
  placement: "auto",
  fallbackPlacements: ["right", "left", "bottom", "top"],
  popperConfig: {
    modifiers: [{ name: "preventOverflow", options: { boundary: "viewport", padding: 8 } }]
  }
};

export const activePopover = () => {
  const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
  popoverTriggerList.forEach(function (popoverTriggerEl) {
    new bootstrap.Popover(popoverTriggerEl, popoverOptions);
  });
};

export const hidePopover = () => {
  const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
  popoverTriggerList.forEach(function (popoverTriggerEl) {
    const instance = bootstrap.Popover.getInstance(popoverTriggerEl);
    if (instance) {
      instance.dispose();
    }
  });
};