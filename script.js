const heroVideo = document.querySelector("#hero-video");
const panels = Array.from(document.querySelectorAll(".story-panel"));
const blackout = document.querySelector("#hero-blackout");
const kicker = document.querySelector("#hero-kicker");
const scrollIndicator = document.querySelector(".scroll-indicator");
const stage = document.querySelector(".scroll-stage");
const finalTitle = document.querySelector("#final-title");

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

let videoDuration = 6.041667;
let currentProgress = 0;
let targetProgress = 0;
let rafId = 0;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const mapRange = (value, start, end) => {
  if (value <= start) return 0;
  if (value >= end) return 1;
  return (value - start) / (end - start);
};

const smoothstep = (value) => value * value * (3 - 2 * value);

const setPanelState = (progress) => {
  panels.forEach((panel) => {
    const start = Number(panel.dataset.start);
    const end = Number(panel.dataset.end);
    const fadeIn = smoothstep(mapRange(progress, start, start + 0.04));
    const fadeOut = 1 - smoothstep(mapRange(progress, end - 0.05, end));
    const visibility = clamp(Math.min(fadeIn, fadeOut), 0, 1);
    panel.classList.toggle("is-visible", visibility > 0.06);
    panel.style.opacity = visibility.toFixed(3);
  });

  const finalStart = 0.82;
  const blackoutProgress = smoothstep(mapRange(progress, 0.78, 0.94));
  blackout.style.opacity = blackoutProgress.toFixed(3);

  const finalVisibility = smoothstep(mapRange(progress, finalStart, 0.98));
  finalTitle.classList.toggle("is-visible", finalVisibility > 0.08);
  finalTitle.style.opacity = finalVisibility.toFixed(3);

  kicker.style.opacity = String(1 - smoothstep(mapRange(progress, 0.72, 0.86)));

  if (scrollIndicator) {
    const indicatorOpacity = 1 - smoothstep(mapRange(progress, 0.06, 0.18));
    scrollIndicator.style.opacity = indicatorOpacity.toFixed(3);
  }
};

const setVideoTime = (progress) => {
  if (!heroVideo || !Number.isFinite(videoDuration) || videoDuration <= 0) {
    return;
  }

  const playableDuration = Math.max(videoDuration - 0.05, 0);
  const nextTime = clamp(progress, 0, 1) * playableDuration;
  const drift = Math.abs(heroVideo.currentTime - nextTime);

  if (drift > 0.033) {
    heroVideo.currentTime = nextTime;
  }
};

const updateScene = () => {
  currentProgress += (targetProgress - currentProgress) * 0.12;

  if (Math.abs(targetProgress - currentProgress) < 0.0005) {
    currentProgress = targetProgress;
  }

  setVideoTime(currentProgress);
  setPanelState(currentProgress);

  if (currentProgress !== targetProgress) {
    rafId = window.requestAnimationFrame(updateScene);
  } else {
    rafId = 0;
  }
};

const queueUpdate = () => {
  if (!rafId) {
    rafId = window.requestAnimationFrame(updateScene);
  }
};

const syncScrollProgress = () => {
  if (!stage) return;

  const rect = stage.getBoundingClientRect();
  const totalScrollable = Math.max(rect.height - window.innerHeight, 1);
  const traveled = clamp(-rect.top, 0, totalScrollable);
  targetProgress = clamp(traveled / totalScrollable, 0, 1);
  queueUpdate();
};

const initVideo = () => {
  if (!heroVideo) return;

  heroVideo.pause();
  heroVideo.muted = true;
  heroVideo.playsInline = true;

  const ready = () => {
    videoDuration = heroVideo.duration || videoDuration;
    setVideoTime(0);
    syncScrollProgress();
  };

  if (heroVideo.readyState >= 1) {
    ready();
  } else {
    heroVideo.addEventListener("loadedmetadata", ready, { once: true });
  }
};

if (!prefersReducedMotion) {
  initVideo();
  window.addEventListener("scroll", syncScrollProgress, { passive: true });
  window.addEventListener("resize", syncScrollProgress);
  window.addEventListener("load", syncScrollProgress);
} else {
  panels.forEach((panel) => {
    panel.classList.add("is-visible");
    panel.style.opacity = "";
  });
  finalTitle.classList.add("is-visible");
  finalTitle.style.opacity = "";
  blackout.style.opacity = "0.7";
  kicker.style.opacity = "1";
}
