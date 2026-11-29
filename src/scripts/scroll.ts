// Scroll effects:
// 1. Each section's sticky bar fills its two marks with the section's color
//    once the section's top passes the "reading line" (60% down the screen),
//    and empties them again when you scroll back above it.
// 2. The nav item for the section you're in slides open to show its name,
//    with a soft background gliding to it.

const bars = [...document.querySelectorAll<HTMLElement>("[data-bar]")];
const sections = [...document.querySelectorAll<HTMLElement>("main [data-nav]")];
const pill = document.querySelector<HTMLElement>(".pill");
const indicator = pill?.querySelector<HTMLElement>(".indicator");
const links = [...document.querySelectorAll<HTMLElement>(".pill a")];
let active: string | undefined = links.find((a) => a.classList.contains("is-active"))?.dataset.nav ?? "";
let labelWidths: number[] = [];

// Work out where everything will end up, then set the label widths and the
// indicator together, so both animate on the same curve and stay in sync
// (nothing is measured mid-animation, which is what made it jumpy).
function layoutNav(animate = true) {
  if (!pill || !indicator) return;
  if (!labelWidths.length) labelWidths = links.map((a) => a.querySelector<HTMLElement>(".label")!.scrollWidth);
  if (!animate) pill.style.setProperty("--dur", "0s");
  const GAP = 8;
  const pad = parseFloat(getComputedStyle(pill).paddingLeft) || 0;
  let x = pad;
  let found = false;
  links.forEach((a, i) => {
    const on = a.dataset.nav === active;
    const label = a.querySelector<HTMLElement>(".label")!;
    label.style.width = on ? `${labelWidths[i]}px` : "0px";
    label.style.marginLeft = on ? `${GAP}px` : "0px";
    const cs = getComputedStyle(a);
    const mark = a.querySelector<HTMLElement>(".mark")!.offsetWidth;
    const w = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + mark + (on ? GAP + labelWidths[i] : 0);
    if (on) {
      indicator.style.transform = `translateX(${x}px)`;
      indicator.style.width = `${w}px`;
      found = true;
    }
    x += w;
  });
  pill.classList.toggle("has-active", found);
  if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => pill.style.removeProperty("--dur")));
}

const dockLabel = document.querySelector<HTMLElement>("[data-dock-label]");
const dockMark = document.querySelector<HTMLElement>("[data-dock-mark]");
const sheetLinks = [...document.querySelectorAll<HTMLElement>("[data-nav-m]")];

function setNav(id: string) {
  if (id === active) return;
  active = id;
  for (const a of links) a.classList.toggle("is-active", a.dataset.nav === id);
  for (const a of sheetLinks) a.classList.toggle("is-active", a.dataset.navM === id);
  // phone dock: name + colour of the section you're in
  const cur = links.find((a) => a.dataset.nav === id);
  if (dockLabel) dockLabel.textContent = cur?.dataset.tip ?? "Sections";
  dockMark?.style.setProperty("--c", cur ? cur.style.getPropertyValue("--c") : "transparent");
  // the active chip's glass rim picks up the section colour
  if (cur) indicator?.style.setProperty("--glass-tint", cur.style.getPropertyValue("--c"));
  layoutNav();
}

function update() {
  const line = innerHeight * 0.6;
  for (const b of bars) {
    const section = b.parentElement ?? b; // the bar is sticky, so measure its section
    b.classList.toggle("on", section.getBoundingClientRect().top < line);
  }

  // on the homepage: last section whose top has passed the line ("" while on the intro)
  if (sections.length > 1) {
    let current = "";
    for (const s of sections) if (s.getBoundingClientRect().top < line) current = s.dataset.nav!;
    setNav(current);
  }
}

// 3. Every image, video and placeholder fades in from a blur as it scrolls
//    into view. Added from script, so without JavaScript everything just shows.
const reveal = matchMedia("(prefers-reduced-motion: reduce)").matches
  ? null
  : new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-visible");
          reveal?.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
if (reveal) {
  document
    .querySelectorAll<HTMLElement>(".media .fig, .shot, .portrait, .masonry img")
    .forEach((el) => {
      el.classList.add("reveal");
      reveal.observe(el);
    });
}

let raf = 0;
const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", () => { layoutNav(false); schedule(); });
document.fonts?.ready.then(() => { labelWidths = []; layoutNav(false); });
layoutNav(false);
update();
