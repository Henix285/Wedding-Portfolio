(() => {
  "use strict";

  const wedding = window.WEDDING;
  const opening = document.getElementById("opening");
  const loader = document.getElementById("royal-loader");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const translations = wedding.translations.en;
  const countdownDate = new Date(`${wedding.couple.date}T${wedding.couple.weddingTime}:00+05:30`);
  let countdownTimer;
  let toastTimer;
  let curtainsOpened = false;
  let autoScrollFrame = 0;
  let autoScrollLastTime = 0;
  let autoScrollRequested = false;
  let autoScrollStopped = false;
  let previousScrollBehavior = "";
  window.setTimeout(() => loader.classList.add("is-loaded"), reduceMotion ? 300 : 1700);
  const eventImages = {
    lagan: "pic2.png",
    wedding: "media/event-barat.png",
    vidai: "media/event-vidai.png"
  };

  function observeReveals(root = document) {
    const nodes = root.querySelectorAll(".reveal:not([data-observed])");
    if (!("IntersectionObserver" in window) || reduceMotion) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      });
    }, { threshold: 0.12 });
    nodes.forEach((node) => {
      node.dataset.observed = "true";
      observer.observe(node);
    });
  }

  function renderFamilies() {
    const list = document.getElementById("family-grid");
    list.innerHTML = wedding.families.map((family) => {
      const isBride = family.side === "bride";
      return `<article class="family-card reveal">
        <span class="family-medallion" aria-hidden="true">${isBride ? "❀" : "✿"}</span>
        <h3>${isBride ? "Bride's family · वधू पक्ष" : "Groom's family · वर पक्ष"}</h3>
        <p class="family-invite">Together with their loved ones</p>
        <p class="family-names">${family.parents.join(" · ")}</p>
        <div class="family-divider" aria-hidden="true"></div>
        <p class="family-elders">Remembered with love<br>${family.elders.join(" · ")}</p>
        ${family.home ? `<p class="family-home">Family home · ${family.home}</p>` : ""}
      </article>`;
    }).join("");
    observeReveals(list);
  }

  function renderRsvpGroups() {
    const container = document.getElementById("rsvp-name-groups");
    container.innerHTML = wedding.rsvpGroups.map((group) => {
      const visibleNames = group.names.slice(0, 3);
      const additionalNames = group.names.slice(3);
      const renderNames = (names) => names.map((name) => `<li>${name}</li>`).join("");
      return `<section class="rsvp-name-card reveal" aria-labelledby="rsvp-group-${group.id}">
        <h3 id="rsvp-group-${group.id}">${group.title}</h3>
        <ul class="rsvp-name-list">${renderNames(visibleNames)}</ul>
        ${additionalNames.length ? `<details class="rsvp-name-more">
          <summary><span class="rsvp-read-more">Read more</span><span class="rsvp-read-less">Read less</span><span class="rsvp-read-icon" aria-hidden="true">⌄</span></summary>
          <ul class="rsvp-name-list">${renderNames(additionalNames)}</ul>
        </details>` : ""}
      </section>`;
    }).join("");
    observeReveals(container);
  }

  function formatDate(dateString, options = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) {
    return new Intl.DateTimeFormat("en-GB", {
      ...options,
      timeZone: "Asia/Kolkata"
    }).format(new Date(`${dateString}T12:00:00+05:30`));
  }

  function eventTitle(event) {
    return {
      lagan: "The Lagan",
      wedding: "Wedding celebration",
      vidai: "Vidai"
    }[event.id] ?? event.hindiTitle;
  }

  function eventDescription(event) {
    return {
      lagan: "An auspicious beginning to the wedding celebrations.",
      wedding: "Join both families for the wedding celebration.",
      vidai: "A tender farewell as the celebrations draw to a close."
    }[event.id] ?? "";
  }

  function eventTime(event) {
    if (event.allDay) return "Early morning";
    return event.time === "11:00" ? "11:00 AM" : "7:00 PM onwards";
  }

  function renderEvents() {
    const list = document.getElementById("event-list");
    list.innerHTML = wedding.events.map((event, index) => {
      const image = eventImages[event.id] ?? eventImages.wedding;
      const venue = event.venue
        ? `<p class="event-meta">${wedding.couple.venue} · ${wedding.couple.address}</p>`
        : `<p class="event-meta">Venue details to follow</p>`;
      return `<article class="event-card" aria-roledescription="slide" aria-label="Event ${index + 1} of ${wedding.events.length}: ${eventTitle(event)}">
        <div class="event-visual" aria-hidden="true"><img src="${image}" alt="" loading="lazy" decoding="async"></div>
        <div class="event-content">
          <span class="event-number">0${index + 1} · WEDDING JOURNEY</span>
          <p class="event-date"><time datetime="${event.date}">${formatDate(event.date)}</time><span>${eventTime(event)}</span></p>
          <h3><span lang="hi">${event.hindiTitle}</span><small>${eventTitle(event)}</small></h3>
          <p>${eventDescription(event)}</p>
          ${venue}
          <button class="calendar-link" type="button" data-calendar="${event.id}">＋ Add to calendar</button>
        </div>
      </article>`;
    }).join("");
    list.querySelectorAll("[data-calendar]").forEach((button) => {
      button.addEventListener("click", () => downloadCalendar(button.dataset.calendar));
    });
  }

  function setupEventsCarousel() {
    const list = document.getElementById("event-list");
    const dots = document.getElementById("event-dots");
    const previousButton = document.querySelector("[data-event-previous]");
    const nextButton = document.querySelector("[data-event-next]");
    const slideCount = document.getElementById("event-slide-count");
    const cards = [...list.querySelectorAll(".event-card")];
    let activeIndex = 0;
    let scrollFrame = 0;

    dots.innerHTML = cards.map((card, index) =>
      `<button class="event-dot" type="button" data-event-slide="${index}" aria-label="Show ${card.getAttribute("aria-label")}" aria-current="${index === activeIndex}"></button>`
    ).join("");

    function updateActiveCard(index) {
      activeIndex = index;
      cards.forEach((card, cardIndex) => {
        const isActive = cardIndex === activeIndex;
        card.setAttribute("aria-hidden", String(!isActive));
        card.toggleAttribute("inert", !isActive);
      });
      dots.querySelectorAll("[data-event-slide]").forEach((button, index) => {
        button.setAttribute("aria-current", String(index === activeIndex));
      });
      slideCount.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}`;
      previousButton.disabled = activeIndex === 0;
      nextButton.disabled = activeIndex === cards.length - 1;
    }

    function goToCard(index) {
      const targetIndex = Math.max(0, Math.min(cards.length - 1, index));
      const card = cards[targetIndex];
      const listRect = list.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      updateActiveCard(targetIndex);
      list.scrollTo({
        left: list.scrollLeft + cardRect.left - listRect.left - (list.clientWidth - card.clientWidth) / 2,
        behavior: reduceMotion ? "auto" : "smooth"
      });
    }

    function updateFromScroll() {
      const listCenter = list.getBoundingClientRect().left + list.clientWidth / 2;
      let closestIndex = 0;
      let closestDistance = Infinity;
      cards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();
        const distance = Math.abs((rect.left + rect.right) / 2 - listCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      updateActiveCard(closestIndex);
    }

    previousButton.addEventListener("click", () => goToCard(activeIndex - 1));
    nextButton.addEventListener("click", () => goToCard(activeIndex + 1));
    dots.querySelectorAll("[data-event-slide]").forEach((button) => {
      button.addEventListener("click", () => goToCard(Number(button.dataset.eventSlide)));
    });
    list.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        updateFromScroll();
      });
    }, { passive: true });
    list.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" && activeIndex > 0) {
        event.preventDefault();
        goToCard(activeIndex - 1);
      } else if (event.key === "ArrowRight" && activeIndex < cards.length - 1) {
        event.preventDefault();
        goToCard(activeIndex + 1);
      }
    });
    window.addEventListener("resize", updateFromScroll);
    updateActiveCard(activeIndex);
  }

  const portraitImages = [
    { src: "media/couple-rose-portrait.png", alt: "Bride in a pink lehenga beside the groom in a cream sherwani", caption: "A rosy beginning" },
    { src: "media/couple-garland-portrait.png", alt: "The couple in traditional wedding clothes and flower garlands", caption: "Garlands and blessings" }
  ];
  let activePortrait = 0;
  let galleryTimer;

  function showPortrait(index, direction = 0) {
    activePortrait = (index + portraitImages.length) % portraitImages.length;
    const portrait = portraitImages[activePortrait];
    const galleryImage = document.getElementById("gallery-image");
    const galleryPhoto = document.querySelector("[data-gallery-lightbox]");
    if (direction !== 0) {
      galleryPhoto.classList.remove("is-sliding-next", "is-sliding-previous");
      void galleryPhoto.offsetWidth;
      galleryPhoto.classList.add(direction > 0 ? "is-sliding-next" : "is-sliding-previous");
    }
    galleryImage.src = portrait.src;
    galleryImage.alt = portrait.alt;
    document.getElementById("gallery-caption").textContent = portrait.caption;
    document.getElementById("gallery-slide-count").textContent =
      `${String(activePortrait + 1).padStart(2, "0")} / ${String(portraitImages.length).padStart(2, "0")}`;
    document.querySelectorAll("[data-gallery-slide]").forEach((button, index) => {
      button.setAttribute("aria-current", String(index === activePortrait));
    });

    const lightboxImage = document.getElementById("lightbox-image");
    lightboxImage.src = portrait.src;
    lightboxImage.alt = portrait.alt;
    document.getElementById("lightbox-caption").textContent =
      `${String(activePortrait + 1).padStart(2, "0")} · ${portrait.caption}`;
  }

  function setupGalleryCarousel() {
    const gallery = document.getElementById("gallery-carousel");
    const dots = document.getElementById("gallery-dots");
    const playButton = gallery.querySelector("[data-gallery-play]");
    dots.innerHTML = portraitImages.map((portrait, index) =>
      `<button class="gallery-dot" type="button" data-gallery-slide="${index}" aria-label="Show photo ${index + 1}: ${portrait.caption}" aria-current="${index === activePortrait}"></button>`
    ).join("");

    const galleryPhoto = gallery.querySelector("[data-gallery-lightbox]");
    galleryPhoto.addEventListener("animationend", () => {
      galleryPhoto.classList.remove("is-sliding-next", "is-sliding-previous");
    });
    gallery.querySelector("[data-gallery-previous]").addEventListener("click", () => showPortrait(activePortrait - 1, -1));
    gallery.querySelector("[data-gallery-next]").addEventListener("click", () => showPortrait(activePortrait + 1, 1));
    dots.querySelectorAll("[data-gallery-slide]").forEach((button) => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.gallerySlide);
        const direction = index === activePortrait ? 0 : index > activePortrait ? 1 : -1;
        showPortrait(index, direction);
      });
    });

    function updatePlaybackControl() {
      playButton.setAttribute("aria-pressed", String(!galleryPaused));
      playButton.setAttribute("aria-label", galleryPaused ? "Play slideshow" : "Pause slideshow");
      playButton.textContent = galleryPaused ? "▶" : "Ⅱ";
    }

    let galleryPaused = reduceMotion;
    playButton.addEventListener("click", () => {
      galleryPaused = !galleryPaused;
      updatePlaybackControl();
    });
    updatePlaybackControl();
    galleryTimer = window.setInterval(() => {
      const lightbox = document.getElementById("photo-lightbox");
      if (!galleryPaused && document.visibilityState === "visible" && !lightbox.open &&
        !gallery.matches(":hover") && !gallery.contains(document.activeElement)) {
        showPortrait(activePortrait + 1, 1);
      }
    }, 5500);
  }

  function setupLightbox() {
    const lightbox = document.getElementById("photo-lightbox");
    document.querySelector("[data-gallery-lightbox]").addEventListener("click", () => {
      showPortrait(activePortrait);
      lightbox.showModal();
    });
    document.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
    document.querySelector(".lightbox-previous").addEventListener("click", () => showPortrait(activePortrait - 1, -1));
    document.querySelector(".lightbox-next").addEventListener("click", () => showPortrait(activePortrait + 1, 1));
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") showPortrait(activePortrait - 1, -1);
      if (event.key === "ArrowRight") showPortrait(activePortrait + 1, 1);
    });
  }

  function updateCountdown() {
    const difference = countdownDate.getTime() - Date.now();
    const countdown = document.getElementById("countdown");
    const message = document.getElementById("countdown-message");
    if (difference <= 0) {
      countdown.hidden = true;
      message.hidden = false;
      message.textContent = difference > -86400000
        ? "Today is the wedding day! आज शुभ विवाह का दिन है।"
        : "With love, we cherish the memories of our celebration.";
      return;
    }
    countdown.hidden = false;
    message.hidden = true;
    const units = {
      days: Math.floor(difference / 86400000),
      hours: Math.floor((difference % 86400000) / 3600000),
      minutes: Math.floor((difference % 3600000) / 60000),
      seconds: Math.floor((difference % 60000) / 1000)
    };
    Object.entries(units).forEach(([unit, value]) => {
      document.querySelector(`[data-count="${unit}"]`).textContent = String(value).padStart(2, "0");
    });
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3500);
  }

  function addParticles() {
    const container = document.getElementById("opening-particles");
    for (let index = 0; index < 22; index += 1) {
      const petal = document.createElement("span");
      petal.className = index % 4 === 0 ? "opening-sparkle" : "opening-petal";
      petal.setAttribute("aria-hidden", "true");
      petal.style.setProperty("--x", `${(index * 47 + 13) % 100}%`);
      petal.style.setProperty("--delay", `${(index % 9) * -0.75}s`);
      petal.style.setProperty("--duration", `${8 + (index % 6)}s`);
      petal.style.setProperty("--drift", `${(index % 2 ? 1 : -1) * (18 + index % 35)}px`);
      container.appendChild(petal);
    }
  }

  function addGlobalPetals() {
    if (reduceMotion) return;
    const container = document.getElementById("global-petals");
    for (let index = 0; index < 18; index += 1) {
      const petal = document.createElement("span");
      petal.className = "falling-petal";
      petal.style.setProperty("--x", `${(index * 53 + 7) % 100}%`);
      petal.style.setProperty("--delay", `${(index % 12) * -1.6}s`);
      petal.style.setProperty("--duration", `${13 + (index % 7) * 1.4}s`);
      petal.style.setProperty("--drift", `${(index % 2 ? 1 : -1) * (18 + index % 38)}px`);
      petal.style.setProperty("--size", `${7 + (index % 4)}px`);
      container.appendChild(petal);
    }

  }

  function addCountdownFlowers() {
    if (reduceMotion) return;
    const container = document.getElementById("countdown-flower-burst");
    const flowers = ["✿", "❀", "✽", "✾", "❁"];
    for (let index = 0; index < 36; index += 1) {
      const flower = document.createElement("span");
      flower.className = "countdown-flower";
      flower.textContent = flowers[index % flowers.length];
      flower.style.setProperty("--flower-x", `${Math.round(Math.random() * 100 - 50)}vw`);
      flower.style.setProperty("--flower-y", `${Math.round(Math.random() * 90 - 45)}vh`);
      flower.style.setProperty("--flower-size", `${14 + (index % 4) * 4}px`);
      flower.style.setProperty("--flower-delay", `${(index % 8) * 0.025}s`);
      flower.style.setProperty("--flower-rotation", `${Math.round(Math.random() * 540 - 270)}deg`);
      container.appendChild(flower);
    }
  }

  function addPalacePetals() {
    const container = document.getElementById("palace-petals");
    for (let index = 0; index < 14; index += 1) {
      const petal = document.createElement("span");
      petal.className = `palace-petal ${index % 3 === 0 ? "rose" : "marigold"}`;
      petal.setAttribute("aria-hidden", "true");
      petal.style.setProperty("--petal-x", `${(index * 37 + 7) % 100}%`);
      petal.style.setProperty("--petal-delay", `${(index % 10) * -1.15}s`);
      petal.style.setProperty("--petal-duration", `${9 + (index % 7) * 1.1}s`);
      petal.style.setProperty("--petal-drift", `${(index % 2 ? 1 : -1) * (24 + index % 52)}px`);
      petal.style.setProperty("--petal-size", `${5 + (index % 4)}px`);
      container.appendChild(petal);
    }
  }

  function setupMusic() {
    const audio = document.getElementById("wedding-audio");
    const buttons = [...document.querySelectorAll("[data-music-toggle]")];
    audio.volume = 0.58;
    let resumeAfterInactivity = false;

    function updateControls() {
      const isPlaying = !audio.paused && !audio.ended;
      buttons.forEach((button) => {
        button.classList.toggle("is-playing", isPlaying);
        button.setAttribute("aria-pressed", String(isPlaying));
        button.setAttribute("aria-label", isPlaying ? "Turn wedding music off" : "Turn wedding music on");
      });
    }

    function startMusic() {
      audio.play().catch((error) => {
        updateControls();
        if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
          console.error("Unable to play the wedding music.", error);
        }
      });
    }

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        if (audio.paused) startMusic();
        else audio.pause();
      });
    });
    audio.addEventListener("play", updateControls);
    audio.addEventListener("pause", updateControls);
    audio.addEventListener("ended", updateControls);
    audio.addEventListener("error", () => {
      console.error("Unable to load the wedding music.", audio.error);
      updateControls();
    });
    function pauseForInactivity() {
      if (!audio.paused && !audio.ended) {
        resumeAfterInactivity = true;
        audio.pause();
      }
    }
    function resumeAfterActivity() {
      if (resumeAfterInactivity && document.visibilityState === "visible") {
        resumeAfterInactivity = false;
        startMusic();
      }
    }
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") pauseForInactivity();
      else resumeAfterActivity();
    });
    window.addEventListener("blur", pauseForInactivity);
    window.addEventListener("focus", resumeAfterActivity);
    updateControls();
    startMusic();
    return startMusic;
  }

  function escapeCalendar(value) {
    return value.replaceAll("\\", "\\\\").replaceAll(";", "\\;").replaceAll(",", "\\,").replaceAll("\n", "\\n");
  }

  function downloadCalendar(eventId) {
    const event = wedding.events.find((item) => item.id === eventId);
    if (!event) return;
    const start = event.allDay
      ? event.date.replaceAll("-", "")
      : new Date(`${event.date}T${event.time}:00+05:30`).toISOString().replaceAll("-", "").replaceAll(":", "").replace(".000", "");
    const end = event.allDay
      ? new Date(new Date(`${event.date}T12:00:00+05:30`).getTime() + 86400000).toISOString().slice(0, 10).replaceAll("-", "")
      : null;
    const content = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wedding Invitation//Shivani and Shubham//EN",
      "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${event.id}-${event.date}@shivani-shubham`,
      event.allDay ? `DTSTART;VALUE=DATE:${start}\r\nDTEND;VALUE=DATE:${end}` : `DTSTART:${start}`,
      `SUMMARY:${escapeCalendar(`${event.hindiTitle} · ${eventTitle(event)}`)}`,
      `DESCRIPTION:${escapeCalendar(eventDescription(event))}`,
      ...(event.venue ? [`LOCATION:${escapeCalendar(`${wedding.couple.venue}, ${wedding.couple.address}`)}`] : []),
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `shivani-shubham-${event.id}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openCurtains() {
    if (curtainsOpened) return;
    curtainsOpened = true;
    autoScrollRequested = true;
    opening.classList.add("is-entering");
    startWeddingMusic();
    const particles = document.getElementById("opening-particles");
    for (let index = 0; index < 26; index += 1) {
      const petal = document.createElement("span");
      petal.className = "opening-petal opening-burst";
      petal.setAttribute("aria-hidden", "true");
      petal.style.setProperty("--burst-x", `${(index % 2 ? 1 : -1) * (80 + (index * 37) % 380)}px`);
      petal.style.setProperty("--burst-y", `${-220 + (index * 53) % 660}px`);
      petal.style.setProperty("--duration", `${.75 + (index % 5) * .12}s`);
      particles.appendChild(petal);
      window.setTimeout(() => petal.remove(), 1800);
    }
    window.setTimeout(() => {
      opening.classList.add("is-revealed");
      startAutoScroll();
    }, reduceMotion ? 80 : 1050);
  }

  function stopAutoScroll() {
    if (!autoScrollRequested || autoScrollStopped) return;
    if (autoScrollFrame) window.cancelAnimationFrame(autoScrollFrame);
    autoScrollFrame = 0;
    autoScrollStopped = true;
    document.documentElement.style.scrollBehavior = previousScrollBehavior;
  }

  function continueAutoScroll(timestamp) {
    if (!autoScrollLastTime) autoScrollLastTime = timestamp;
    const elapsed = Math.min(timestamp - autoScrollLastTime, 50);
    autoScrollLastTime = timestamp;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const nextScroll = Math.min(maxScroll, window.scrollY + elapsed * 0.025);
    window.scrollTo(0, nextScroll);
    if (nextScroll >= maxScroll) {
      stopAutoScroll();
      return;
    }
    autoScrollFrame = window.requestAnimationFrame(continueAutoScroll);
  }

  function startAutoScroll() {
    if (reduceMotion || autoScrollStopped) return;
    previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    autoScrollLastTime = 0;
    autoScrollFrame = window.requestAnimationFrame(continueAutoScroll);
  }

  ["wheel", "touchstart", "pointerdown", "keydown"].forEach((eventName) => {
    window.addEventListener(eventName, stopAutoScroll, { passive: eventName !== "keydown" });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") stopAutoScroll();
  });

  const startWeddingMusic = setupMusic();
  document.getElementById("curtain-pull").addEventListener("click", openCurtains);
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const value = translations[node.dataset.i18n];
    if (typeof value === "string") node.textContent = value;
  });
  document.querySelector(".skip-link").textContent = "Skip to invitation";
  document.querySelector(".venue-address").textContent = wedding.couple.address;
  document.getElementById("directions-link").href = wedding.couple.mapsUrl;
  const curtainDateTime = new Date(`${wedding.couple.date}T${wedding.couple.weddingTime}:00+05:30`);
  const curtainWeddingDate = document.getElementById("curtain-wedding-date");
  curtainWeddingDate.dateTime = `${wedding.couple.date}T${wedding.couple.weddingTime}:00+05:30`;
  curtainWeddingDate.textContent = `${new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(curtainDateTime).toUpperCase()} · ${new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata"
  }).format(curtainDateTime)} IST`;
  renderRsvpGroups();
  renderFamilies();
  renderEvents();
  setupEventsCarousel();
  setupGalleryCarousel();
  setupLightbox();
  addParticles();
  addGlobalPetals();
  addCountdownFlowers();
  addPalacePetals();
  updateCountdown();
  countdownTimer = window.setInterval(updateCountdown, 1000);

  const menuToggle = document.getElementById("menu-toggle");
  const primaryNav = document.getElementById("primary-nav");
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    primaryNav.classList.toggle("is-open", isOpen);
  });
  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      primaryNav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });

  let scrollFrame = 0;
  function updateScrollMotion() {
    scrollFrame = 0;
    const scrollDistance = Math.max(opening.offsetHeight - window.innerHeight, 1);
    const progress = Math.max(0, Math.min(1, (window.scrollY - opening.offsetTop) / scrollDistance));
    opening.style.setProperty("--open-progress", progress.toFixed(3));
    opening.style.setProperty("--cover-lift", `${-30 * progress}px`);
    opening.style.setProperty("--cover-scale", `${1 - progress * 0.1}`);
    opening.style.setProperty("--cover-opacity", `${1 - progress * 0.3}`);
    opening.style.setProperty("--button-opacity", `${Math.max(0, 1 - progress * 1.7)}`);
    opening.style.setProperty("--button-lift", `${-12 * progress}px`);

    if (!reduceMotion) {
      const heroArt = document.querySelector(".hero-art");
      if (heroArt) heroArt.style.translate = `0 ${Math.min(window.scrollY * 0.12, 72)}px`;
    }
  }
  document.addEventListener("scroll", () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateScrollMotion);
  }, { passive: true });
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const x = (event.clientX / window.innerWidth - .5) * 2;
    const y = (event.clientY / window.innerHeight - .5) * 2;
    opening.style.setProperty("--cursor-x", `${x * 8}px`);
    opening.style.setProperty("--cursor-y", `${y * 8}px`);
  }, { passive: true });
  window.addEventListener("resize", updateScrollMotion);
  updateScrollMotion();
  observeReveals();
  window.addEventListener("pagehide", () => {
    document.getElementById("wedding-audio").pause();
    window.clearInterval(countdownTimer);
    window.clearInterval(galleryTimer);
  }, { once: true });
})();
