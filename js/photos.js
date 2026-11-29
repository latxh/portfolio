(function () {
  const PHOTOS = [
    { src: "assets/photos/start-gg.mp4", caption: "Start.gg Rebrand", date: "May 16, 2022", width: 1440, height: 1080 },
    { src: "assets/photos/world-cup.webp", caption: "World Cup", location: "Vancouver", date: "Jul 3, 2026", width: 1125, height: 2000 },
    { src: "assets/photos/montenegro.webp", caption: "Kayaking in Montenegro", location: "Montenegro", date: "Jun 25, 2026", width: 1125, height: 2000 },
    { src: "assets/photos/greece.webp", caption: "Stavros Beach", location: "Greece", date: "Jun 22, 2026", width: 1125, height: 2000 },
    { src: "assets/photos/custom-made-jerseys.webp", caption: "Custom Made Jerseys", location: "Seattle", date: "Feb 26, 2026", width: 1125, height: 2000 },
    { src: "assets/photos/seahawks-super-bowl-run.webp", caption: "Seahawks Super Bowl Run", location: "Seattle", date: "Jan 17, 2026", width: 1125, height: 2000 },
    { src: "assets/photos/matt-and-claudias-wedding.webp", caption: "Matt & Claudia's Wedding", location: "Dominican Republic", date: "Dec 11, 2025", width: 1333, height: 2000 },
    { src: "assets/photos/jays-win-the-al-east.webp", caption: "Jays Win the AL East", location: "Toronto", date: "Sep 26, 2025", width: 1125, height: 2000 },
    { src: "assets/photos/weeknd-seattle.webp", caption: "After Hours Til Dawn", location: "Seattle", date: "Jul 12, 2025", width: 1125, height: 2000 },
    { src: "assets/photos/alderwood-trail.webp", caption: "Alderwood Trail", location: "Home", date: "May 25, 2025", width: 1125, height: 2000 },
    { src: "assets/photos/space-needle.webp", caption: "Space Needle", location: "Seattle", date: "Jul 14, 2024", width: 2000, height: 1500 },
    { src: "assets/photos/jays-world-series-run.webp", caption: "Jays World Series Run", location: "Seattle", date: "Oct 15, 2025", width: 1125, height: 2000 },
    { src: "assets/photos/70-flights-and-counting.webp", caption: "70 Flights & Counting", location: "Everywhere", date: "Jan 1 2026", width: 1179, height: 1572 },
    { src: "assets/photos/xbox-forever.webp", caption: "Xbox Forever", location: "Mississauga", date: "Dec 15 2004", width: 2000, height: 1500 },
    { src: "assets/photos/killy.webp", caption: "Killy", location: "Toronto", date: "Mar 8 2018", width: 899, height: 899 },
    { src: "assets/photos/price-on-my-head.webp", caption: "Price On My Head", location: "Toronto", date: "Feb 26 2019", width: 1080, height: 1314 },
    { src: "assets/photos/ryan-uo.webp", caption: "Ryan UO", location: "New York", date: "Jul 2 2019", width: 1080, height: 1920 },
    { src: "assets/photos/portrait.webp", caption: "Me", location: "Toronto", date: "Oct 16 2017", width: 1500, height: 994 },
  ];

  const VIDEO = /\.(mp4|mov|webm)$/i;

  const afterPageLoad = (fn) => {
    if (document.readyState === "complete") fn();
    else window.addEventListener("load", fn, { once: true });
  };

  // One column on a phone, two at up to ~432px each above it (see photos.css).
  // The phone figure is deliberately two-thirds of the real width: that caps a
  // 3x phone at about 2x, so it takes the 900px grid copy instead of the full
  // 2000px photo — three times the bytes for detail nobody can see at that size.
  const GRID_SIZES = "(max-width: 670px) 67vw, 432px";
  // The first two items are on screen at load in both layouts: they skip lazy
  // loading, which would otherwise hold them back until layout, and the first
  // photo (the largest paint) is fetched ahead of everything else.
  const EAGER = 2;
  const thumbFor = (src) => src.replace(/([^/]+)$/, "thumbs/$1");

  const grid = document.getElementById("photos-grid");
  const lightbox = document.getElementById("lightbox");
  if (!grid || !lightbox) return;

  const lightboxFrame = document.getElementById("lightbox-frame");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxMeta = document.getElementById("lightbox-meta");
  const allowMotion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Date first, location second — either can be absent, and the separator only
  // appears when there are two things to separate.
  const metaLine = (item) => [item.date, item.location].filter(Boolean).join(" · ");

  // One builder for both the grid and the lightbox, so the two can't drift.
  const buildMedia = (item, { full = false, index = Infinity } = {}) => {
    const isVideo = VIDEO.test(item.src);
    const media = document.createElement(isVideo ? "video" : "img");
    const markLoaded = () => media.classList.add("is-loaded");

    if (item.width) media.width = item.width;
    if (item.height) media.height = item.height;

    // src goes on last in both branches. Safari reads muted/autoplay/playsinline
    // when it starts loading and blocks autoplay if they arrive after, and
    // loading="lazy" is likewise ignored once a src is already set.
    if (isVideo) {
      media.loop = true;
      // muted is required for autoplay to be allowed at all
      media.muted = true;
      media.setAttribute("muted", "");
      media.playsInline = true;
      media.setAttribute("playsinline", "");
      media.setAttribute("aria-label", item.caption);
      // The grid tile is at most ~430 CSS px wide, so it plays a 960px copy
      // with a still of its first frame to show while that arrives; the
      // lightbox plays the full one.
      if (!full) {
        media.poster = thumbFor(item.src).replace(VIDEO, "-poster.webp");
        // Reveal as soon as the poster is in, rather than waiting on the video.
        const poster = new Image();
        poster.onload = markLoaded;
        poster.src = media.poster;
      }
      // autoplaying motion should be opt-out — offer controls instead
      if (allowMotion && !full) {
        // The grid copy waits for the page to finish loading, so it doesn't
        // compete with the photos for bandwidth; its poster stands in until then.
        media.preload = "none";
      } else if (allowMotion) {
        media.autoplay = true;
        media.preload = "auto";
      } else {
        media.controls = true;
        media.preload = "metadata";
      }

      // Reveal once the first frame is decodable. loadeddata alone isn't enough:
      // a Safari that declines to play stops at metadata and would never fire it,
      // leaving the video sat at opacity 0.
      media.addEventListener("loadedmetadata", markLoaded);
      media.addEventListener("loadeddata", markLoaded);

      media.src = full ? item.src : thumbFor(item.src);
      if (media.readyState >= 1) markLoaded();

      // autoplay can still be refused (Low Power Mode, per-site settings) — fall
      // back to controls so the photo is playable rather than a frozen frame.
      const start = () => {
        media.preload = "auto";
        const started = media.play();
        if (started) started.catch(() => { media.controls = true; });
      };
      if (allowMotion && full) start();
      else if (allowMotion) afterPageLoad(start);
    } else {
      media.alt = item.caption;
      media.decoding = "async";
      if (!full) {
        if (index < EAGER) {
          if (index === PHOTOS.findIndex((p) => !VIDEO.test(p.src))) media.fetchPriority = "high";
        } else {
          media.loading = "lazy";
        }
        // The grid never shows a photo wider than a column, so it offers the
        // 900px thumb alongside the full copy and lets the browser pick by
        // density; the lightbox always takes the full one. Both are written by
        // tools/optimize-photos.mjs.
        media.srcset = `${thumbFor(item.src)} 900w, ${item.src} ${item.width}w`;
        media.sizes = GRID_SIZES;
      }

      media.addEventListener("load", markLoaded);

      media.src = item.src;
      if (media.complete && media.naturalWidth) markLoaded();
    }

    return media;
  };

  /* Lightbox --------------------------------------------------------------- */

  let lastFocused = null;
  const isOpen = () => !lightbox.hidden;

  const openLightbox = (item, trigger) => {
    lastFocused = trigger;
    lightboxFrame.replaceChildren(buildMedia(item, { full: true }));
    lightboxCaption.textContent = item.caption;
    lightboxMeta.textContent = metaLine(item);
    lightbox.hidden = false;
    document.body.classList.add("is-locked");
    lightbox.focus();
  };

  const closeLightbox = () => {
    if (!isOpen()) return;
    lightbox.hidden = true;
    lightboxFrame.replaceChildren(); // drops the media, stopping any video
    document.body.classList.remove("is-locked");
    if (lastFocused) lastFocused.focus();
  };

  // Anything but the caption closes — leaves the text selectable
  lightbox.addEventListener("click", (e) => {
    if (e.target.closest(".photo-info")) return;
    closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") closeLightbox();
    // nothing inside is focusable, so hold focus rather than letting Tab walk
    // behind the scrim — aria-modal promises as much
    if (e.key === "Tab") {
      e.preventDefault();
      lightbox.focus();
    }
  });

  /* Grid ------------------------------------------------------------------- */

  const buildCard = (item, index) => {
    const fig = document.createElement("figure");
    fig.className = "photo-item";

    // a real button, so Enter/Space and focus come for free
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "photo-open";
    trigger.setAttribute("aria-label", `Open ${item.caption}`);
    trigger.addEventListener("click", () => openLightbox(item, trigger));

    const frame = document.createElement("div");
    frame.className = "photo-frame";
    if (item.width && item.height) frame.style.aspectRatio = `${item.width} / ${item.height}`;
    frame.appendChild(buildMedia(item, { index }));
    trigger.appendChild(frame);
    fig.appendChild(trigger);

    const info = document.createElement("div");
    info.className = "photo-info";
    info.append(
      Object.assign(document.createElement("p"), {
        className: "photo-caption",
        textContent: item.caption,
      }),
      Object.assign(document.createElement("p"), {
        className: "photo-meta",
        textContent: metaLine(item),
      })
    );
    fig.appendChild(info);

    return fig;
  };

  const NARROW = window.matchMedia("(max-width: 670px)");
  const columnCount = () => (NARROW.matches ? 1 : 2);

  // Round-robin, so item 1 is top-left, item 2 top-right, item 3 below item 1 —
  // the feed reads down the page in the order PHOTOS is written. Filling one
  // column at a time would put the whole first half on the left instead.
  const render = () => {
    const count = columnCount();
    const columns = Array.from({ length: count }, () => {
      const column = document.createElement("div");
      column.className = "photos-column";
      return column;
    });

    PHOTOS.forEach((item, i) => columns[i % count].appendChild(buildCard(item, i)));
    grid.replaceChildren(...columns);
  };

  render();
  NARROW.addEventListener("change", render);
})();
