// ===========================
//  MAP DATA
// ===========================
const maps = [
  { name: "Standoff", file: "standoff.jpeg" },
  { name: "Firing Range", file: "firing_range.jpeg" },
  { name: "Summit", file: "summit.jpeg" },
  { name: "Raid", file: "raid.jpeg" },
  { name: "Crash", file: "crash.jpeg" },
  { name: "Crossfire", file: "crossfire.jpeg" },
  { name: "Nuketown", file: "nuketown.jpeg" },
  { name: "Shoothouse", file: "shoothouse.jpeg" },
  { name: "Tunisia", file: "tunisia.jpeg" },
  { name: "Apocalypse", file: "apocalypse.jpeg" },
  { name: "Hacienda", file: "hacienda.jpeg" },
  { name: "Hackney Yard", file: "hackney_yard.jpeg" },
  { name: "Take Off", file: "take_off.jpeg" },
  { name: "Express", file: "express.jpeg" },
  { name: "Kurohana Metropolis", file: "kurohana.jpeg" },
  { name: "Arsenal", file: "arsenal.jpeg" },
  { name: "Seaside", file: "seaside.jpeg" },
];

// ===========================
//  RENDER CARDS
// ===========================
const grid = document.getElementById("mapsGrid");
const noResults = document.getElementById("noResults");
const searchInput = document.getElementById("searchInput");

function renderCards(list) {
  grid.innerHTML = "";
  if (list.length === 0) {
    noResults.style.display = "block";
    return;
  }
  noResults.style.display = "none";

  list.forEach((map, i) => {
    const card = document.createElement("div");
    card.className = "map-card";
    card.style.animationDelay = `${i * 0.04}s`;
    card.innerHTML = `
      <div class="card-img-wrap">
        <img class="card-img" src="images/${map.file}"
             alt="${map.name}"
             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'" />
        <div class="card-img-placeholder" style="display:none">🗺️</div>
      </div>
      <div class="card-overlay"></div>
      <div class="card-body">
        <div class="card-name">${map.name}</div>
        <span class="card-tag">Ver callouts</span>
      </div>
    `;
    card.addEventListener("click", () => openModal(map));
    grid.appendChild(card);
  });
}

// Search
searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim().toLowerCase();
  renderCards(maps.filter((m) => m.name.toLowerCase().includes(q)));
});

renderCards(maps);

// ===========================
//  MODAL + ZOOM + PAN
// ===========================
const overlay = document.getElementById("modalOverlay");
const modalClose = document.getElementById("modalClose");
const modalTitle = document.getElementById("modalTitle");
const modalImg = document.getElementById("modalImg");
const imgWrap = document.getElementById("modalImgWrap");
const zoomInBtn = document.getElementById("zoomIn");
const zoomOutBtn = document.getElementById("zoomOut");
const zoomReset = document.getElementById("zoomReset");
const zoomLevel = document.getElementById("zoomLevel");

let scale = 1,
  posX = 0,
  posY = 0;
let isDragging = false,
  startX,
  startY;
let lastTouchDist = null;

const MIN_SCALE = 0.5,
  MAX_SCALE = 5;

function clampPos() {
  // Allow free panning when zoomed; clamp to wrap bounds
  const ww = imgWrap.clientWidth;
  const wh = imgWrap.clientHeight;
  const iw = modalImg.naturalWidth * scale;
  const ih = modalImg.naturalHeight * scale;

  const maxX = scale > 1 ? Math.max(0, (iw - ww) / 2) : 0;
  const maxY = scale > 1 ? Math.max(0, (ih - wh) / 2) : 0;

  if (scale <= 1) {
    posX = 0;
    posY = 0;
  } else {
    posX = Math.max(-maxX, Math.min(maxX, posX));
    posY = Math.max(-maxY, Math.min(maxY, posY));
  }
}

function applyTransform(animated = false) {
  clampPos();
  modalImg.style.transition = animated ? "transform .25s ease" : "none";
  // Center image then offset by posX/Y
  const ww = imgWrap.clientWidth;
  const wh = imgWrap.clientHeight;
  const iw = modalImg.naturalWidth;
  const ih = modalImg.naturalHeight;

  // fit-cover style: fill wrap, then apply zoom around center
  const fitScale = Math.min(ww / iw, wh / ih);
  const totalScale = fitScale * scale;
  const cx = (ww - iw * totalScale) / 2 + posX;
  const cy = (wh - ih * totalScale) / 2 + posY;

  modalImg.style.transform = `translate(${cx}px, ${cy}px) scale(${totalScale})`;
  modalImg.style.transformOrigin = "0 0";
  zoomLevel.textContent = Math.round(scale * 100) + "%";
}

function resetZoom(animated = true) {
  scale = 1;
  posX = 0;
  posY = 0;
  applyTransform(animated);
}

function zoom(
  delta,
  cx = imgWrap.clientWidth / 2,
  cy = imgWrap.clientHeight / 2,
) {
  const prev = scale;
  scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale + delta));
  const factor = scale / prev;
  posX = cx + (posX - cx) * factor;
  posY = cy + (posY - cy) * factor;
  applyTransform(false);
}

// Buttons
zoomInBtn.addEventListener("click", () => zoom(0.3));
zoomOutBtn.addEventListener("click", () => zoom(-0.3));
zoomReset.addEventListener("click", () => resetZoom());

// Wheel zoom
imgWrap.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const rect = imgWrap.getBoundingClientRect();
    zoom(
      e.deltaY < 0 ? 0.2 : -0.2,
      e.clientX - rect.left,
      e.clientY - rect.top,
    );
  },
  { passive: false },
);

// Mouse drag
imgWrap.addEventListener("mousedown", (e) => {
  if (scale <= 1) return;
  isDragging = true;
  startX = e.clientX - posX;
  startY = e.clientY - posY;
  imgWrap.classList.add("grabbing");
});
window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  posX = e.clientX - startX;
  posY = e.clientY - startY;
  applyTransform();
});
window.addEventListener("mouseup", () => {
  isDragging = false;
  imgWrap.classList.remove("grabbing");
});

// Touch: drag + pinch zoom
imgWrap.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length === 2) {
      lastTouchDist = getTouchDist(e.touches);
    } else if (e.touches.length === 1 && scale > 1) {
      isDragging = true;
      startX = e.touches[0].clientX - posX;
      startY = e.touches[0].clientY - posY;
    }
  },
  { passive: true },
);

imgWrap.addEventListener(
  "touchmove",
  (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      const dist = getTouchDist(e.touches);
      if (lastTouchDist !== null) {
        const rect = imgWrap.getBoundingClientRect();
        const cx =
          (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
        zoom((dist - lastTouchDist) * 0.008, cx, cy);
      }
      lastTouchDist = dist;
    } else if (e.touches.length === 1 && isDragging) {
      posX = e.touches[0].clientX - startX;
      posY = e.touches[0].clientY - startY;
      applyTransform();
    }
  },
  { passive: false },
);

imgWrap.addEventListener("touchend", (e) => {
  if (e.touches.length < 2) lastTouchDist = null;
  if (e.touches.length === 0) isDragging = false;
});

function getTouchDist(touches) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

// ===========================
//  OPEN / CLOSE MODAL
// ===========================
function openModal(map) {
  modalTitle.textContent = map.name;
  modalImg.src = "";
  resetZoom(false);

  // Wait for natural dimensions
  modalImg.onload = () => {
    applyTransform(false);
  };
  modalImg.src = `images/${map.file}`;

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  overlay.classList.remove("open");
  document.body.style.overflow = "";
  setTimeout(() => {
    modalImg.src = "";
  }, 300);
}

modalClose.addEventListener("click", closeModal);
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// Recalc transform on resize
window.addEventListener("resize", () => {
  if (overlay.classList.contains("open")) applyTransform(false);
});
