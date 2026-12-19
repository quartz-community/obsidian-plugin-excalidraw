import { isInteractive } from "../../util/interaction";
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.15;

function initExcalidraw() {
  const framePage = document.querySelector<HTMLElement>(".page[data-frame='excalidraw']");
  if (framePage) {
    initSidebar(framePage);
    initPanZoom(framePage);
    return;
  }

  const embeddedPages = document.querySelectorAll<HTMLElement>(".excalidraw-page");
  for (const page of embeddedPages) {
    initPanZoom(page);
  }
}

function initSidebar(page: HTMLElement) {
  const toggle = page.querySelector(".excalidraw-sidebar-toggle");
  if (!toggle) return;

  function handleToggle() {
    page.classList.toggle("excalidraw-sidebar-open");
  }

  toggle.addEventListener("click", handleToggle);

  // SPA navigation can keep the same toggle element (the DOM is morphed, not replaced),
  // so the listener must go too: two listeners toggle twice and the click does nothing.
  window.addCleanup(() => {
    toggle.removeEventListener("click", handleToggle);
    page.classList.remove("excalidraw-sidebar-open");
  });
}

function initPanZoom(page: HTMLElement) {
  const found = page.querySelector<HTMLElement>(".excalidraw-container");
  if (!found) return;
  // non-null in the handlers below (function declarations don't keep the narrowing)
  const container: HTMLElement = found;
  // set up once (each set-up adds listeners); the flag goes with the cleanup on SPA navigation
  if (container.dataset.initialized === "true") return;
  container.dataset.initialized = "true";
  window.addCleanup(function () {
    delete container.dataset.initialized;
  });

  const foundSvg = container.querySelector<SVGSVGElement>("svg");
  if (!foundSvg) return;
  const svg: SVGSVGElement = foundSvg;

  container.style.backgroundColor = "var(--excalidraw-bg, var(--light))";

  var overlaysContainer = page.querySelector(".excalidraw-overlays");

  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let isDragging = false;
  let startX = 0;
  let startY = 0;

  function positionOverlays() {
    if (!overlaysContainer) return;
    var overlays = overlaysContainer.querySelectorAll<HTMLElement>(".excalidraw-overlay");
    if (overlays.length === 0) return;

    var offX = parseFloat(overlaysContainer.getAttribute("data-offset-x") ?? "") || 0;
    var offY = parseFloat(overlaysContainer.getAttribute("data-offset-y") ?? "") || 0;

    var ctm = svg.getScreenCTM();
    var containerRect = container.getBoundingClientRect();
    if (!ctm) return;

    for (const el of overlays) {
      var ex = parseFloat(el.getAttribute("data-x") ?? "") || 0;
      var ey = parseFloat(el.getAttribute("data-y") ?? "") || 0;
      var ew = parseFloat(el.getAttribute("data-w") ?? "") || 0;
      var eh = parseFloat(el.getAttribute("data-h") ?? "") || 0;

      var svgX = ex + offX;
      var svgY = ey + offY;

      var screenLeft = svgX * ctm.a + ctm.e - containerRect.left;
      var screenTop = svgY * ctm.d + ctm.f - containerRect.top;
      var screenWidth = ew * ctm.a;
      var screenHeight = eh * ctm.d;

      el.style.left = screenLeft + "px";
      el.style.top = screenTop + "px";
      el.style.width = screenWidth + "px";
      el.style.height = screenHeight + "px";
      el.style.display = "flex";
    }
  }

  positionOverlays();

  // Overlays follow the drawing when its box changes size: the page's sidebar opens, the window
  // is resized.
  if (typeof ResizeObserver !== "undefined") {
    var resizeObserver = new ResizeObserver(function () {
      positionOverlays();
    });
    resizeObserver.observe(container);
    window.addCleanup(function () {
      resizeObserver.disconnect();
    });
  }

  // `enableInteraction` applies to embeds and popovers; a drawing page can always be panned and
  // zoomed. Without interaction: no pan and zoom, but embeds and links stay where they are
  // drawn and can be clicked.
  var drawing = page.classList.contains("excalidraw-page")
    ? page
    : page.querySelector(".excalidraw-page");
  if (drawing) {
    var embed = drawing.closest(".transclude");
    var interactive = isInteractive({
      embedded: embed !== null || drawing.closest(".popover-inner") !== null,
      alias: embed ? embed.getAttribute("data-embed-alias") : null,
      enableInteraction: drawing.getAttribute("data-enable-interaction") !== "false",
    });
    drawing.setAttribute("data-interactive", String(interactive));
    if (!interactive) return;
  }

  function applyTransform() {
    svg.style.transform = "translate(" + panX + "px, " + panY + "px) scale(" + zoom + ")";
    positionOverlays();
  }

  function handleWheel(e: WheelEvent) {
    e.preventDefault();
    var delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
    zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    applyTransform();
  }

  function handleMouseDown(e: MouseEvent) {
    if (e.button !== 0) return;
    isDragging = true;
    startX = e.clientX - panX;
    startY = e.clientY - panY;
    container.style.cursor = "grabbing";
  }

  function handleMouseMove(e: MouseEvent) {
    if (!isDragging) return;
    panX = e.clientX - startX;
    panY = e.clientY - startY;
    applyTransform();
  }

  function handleMouseUp() {
    isDragging = false;
    container.style.cursor = "grab";
  }

  var zoomInBtn = page.querySelector(".excalidraw-zoom-in");
  var zoomOutBtn = page.querySelector(".excalidraw-zoom-out");
  var resetBtn = page.querySelector(".excalidraw-reset");

  function handleZoomIn() {
    zoom = Math.min(MAX_ZOOM, zoom + ZOOM_STEP);
    applyTransform();
  }

  function handleZoomOut() {
    zoom = Math.max(MIN_ZOOM, zoom - ZOOM_STEP);
    applyTransform();
  }

  function handleReset() {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  if (zoomInBtn) zoomInBtn.addEventListener("click", handleZoomIn);
  if (zoomOutBtn) zoomOutBtn.addEventListener("click", handleZoomOut);
  if (resetBtn) resetBtn.addEventListener("click", handleReset);

  var lastTouchDist = 0;

  function handleTouchStart(e: TouchEvent) {
    if (e.touches.length === 1) {
      isDragging = true;
      startX = e.touches[0]!.clientX - panX;
      startY = e.touches[0]!.clientY - panY;
    } else if (e.touches.length === 2) {
      isDragging = false;
      var dx = e.touches[0]!.clientX - e.touches[1]!.clientX;
      var dy = e.touches[0]!.clientY - e.touches[1]!.clientY;
      lastTouchDist = Math.sqrt(dx * dx + dy * dy);
    }
  }

  function handleTouchMove(e: TouchEvent) {
    e.preventDefault();
    if (e.touches.length === 1 && isDragging) {
      panX = e.touches[0]!.clientX - startX;
      panY = e.touches[0]!.clientY - startY;
      applyTransform();
    } else if (e.touches.length === 2 && lastTouchDist > 0) {
      var dx = e.touches[0]!.clientX - e.touches[1]!.clientX;
      var dy = e.touches[0]!.clientY - e.touches[1]!.clientY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var scale = dist / lastTouchDist;
      zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * scale));
      lastTouchDist = dist;
      applyTransform();
    }
  }

  function handleTouchEnd() {
    isDragging = false;
    lastTouchDist = 0;
  }

  container.addEventListener("wheel", handleWheel, { passive: false });
  container.addEventListener("mousedown", handleMouseDown);
  document.addEventListener("mousemove", handleMouseMove);
  document.addEventListener("mouseup", handleMouseUp);
  container.addEventListener("touchstart", handleTouchStart, { passive: true });
  container.addEventListener("touchmove", handleTouchMove, { passive: false });
  container.addEventListener("touchend", handleTouchEnd);

  window.addCleanup(function () {
    container.removeEventListener("wheel", handleWheel);
    container.removeEventListener("mousedown", handleMouseDown);
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
    container.removeEventListener("touchstart", handleTouchStart);
    container.removeEventListener("touchmove", handleTouchMove);
    container.removeEventListener("touchend", handleTouchEnd);
    if (zoomInBtn) zoomInBtn.removeEventListener("click", handleZoomIn);
    if (zoomOutBtn) zoomOutBtn.removeEventListener("click", handleZoomOut);
    if (resetBtn) resetBtn.removeEventListener("click", handleReset);
  });
}

document.addEventListener("nav", initExcalidraw);
// Quartz 5.6+: a popover preview was added to the page (a drawing page, or a note embedding a
// drawing). Only that preview is set up; earlier Quartz versions never fire the event.
document.addEventListener("popover", function (e) {
  var element = e.detail?.element;
  if (!(element instanceof HTMLElement)) return;
  for (const drawing of element.querySelectorAll<HTMLElement>(".excalidraw-page")) {
    initPanZoom(drawing);
  }
});
