// The storm: the question's last words come apart letter by letter and pour into the reel,
// the reel plays, then the letters fly back into the line and it happens again.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Wrap each character of an element's text in a span (words kept together so lines still wrap). */
const split = (el) => {
  const text = el.textContent.trim();
  el.textContent = "";
  const chars = [];
  text.split(" ").forEach((word, wi) => {
    if (wi) { const sp = document.createElement("span"); sp.className = "sp"; el.append(sp); }
    const w = document.createElement("span");
    w.style.whiteSpace = "nowrap";
    for (const c of word) {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = c;
      w.append(s);
      chars.push(s);
    }
    el.append(w);
  });
  return chars;
};

const storm = document.querySelector(".storm");
const loose = storm.querySelector(".loose");
const reel = document.querySelector(".reel");
const video = reel.querySelector("video");
const falling = split(loose);
document.querySelectorAll(".word").forEach(split);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);

const pour = () => {
  const r = reel.getBoundingClientRect();
  return Promise.all(
    falling.map((ch, i) => {
      const c = ch.getBoundingClientRect();
      // Land somewhere inside the upper half of the reel, then vanish into it.
      const dx = r.left + rand(0.2, 0.8) * r.width - (c.left + c.width / 2);
      const dy = r.top + rand(0.15, 0.55) * r.height - (c.top + c.height / 2);
      const spin = rand(-260, 260);
      return ch.animate(
        [
          { transform: "translate(0,0) rotate(0)", opacity: 1, color: "#a3a3ad" },
          { transform: `translate(${dx * 0.35}px, ${dy * 0.15 - 30}px) rotate(${spin * 0.3}deg)`, opacity: 1, color: "#9fb2ff", offset: 0.35 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(0.35)`, opacity: 0, color: "#22c3ff" },
        ],
        { duration: rand(950, 1350), delay: i * 55, easing: "cubic-bezier(.45,0,.75,.6)", fill: "forwards" },
      ).finished;
    }),
  );
};

const reform = () =>
  Promise.all(
    falling.map((ch, i) =>
      ch.animate(
        [
          { transform: `translate(0, -${rand(80, 160)}px) rotate(${rand(-40, 40)}deg)`, opacity: 0 },
          { transform: "translate(0,0) rotate(0)", opacity: 1 },
        ],
        { duration: 600, delay: i * 35, easing: "cubic-bezier(.2,.9,.2,1.25)", fill: "forwards" },
      ).finished,
    ),
  );

const loop = async () => {
  await wait(1400);
  for (;;) {
    storm.classList.add("emptied"); // cursor leaves with the letters
    await pour();
    reel.classList.add("on", "catch");
    video.currentTime = 0;
    video.play().catch(() => {});
    await wait(350);
    reel.classList.remove("catch");
    await wait(7000); // let the reel play a while
    reel.classList.remove("on");
    video.pause();
    await reform();
    storm.classList.remove("emptied");
    await wait(1800);
  }
};

if (reduce) { reel.classList.add("on"); video.loop = true; video.play().catch(() => {}); }
else loop();

// "How" words: on hover, letters scatter slightly, like the storm passing through.
document.querySelectorAll(".how li").forEach((li) => {
  const chs = li.querySelectorAll(".word .ch");
  li.addEventListener("mouseenter", () => chs.forEach((c) => (c.style.transform = `translate(${rand(-6, 6)}px, ${rand(-10, 10)}px) rotate(${rand(-12, 12)}deg)`)));
  li.addEventListener("mouseleave", () => chs.forEach((c) => (c.style.transform = "")));
});

document.querySelector(".copy").addEventListener("click", (e) => {
  navigator.clipboard.writeText(document.querySelector(".term code").textContent);
  e.target.textContent = "Copied";
  setTimeout(() => (e.target.textContent = "Copy"), 1500);
});
