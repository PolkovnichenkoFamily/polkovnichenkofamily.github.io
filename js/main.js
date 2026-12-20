(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  root.classList.add("js");

  /* -----------------------------------------------------------------------
     Scroll reveal
     ----------------------------------------------------------------------- */

  const revealItems = Array.from(document.querySelectorAll(".reveal"));

  if ("IntersectionObserver" in window && revealItems.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -7% 0px",
      },
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  /* -----------------------------------------------------------------------
     Timeline progress
     ----------------------------------------------------------------------- */

  const program = document.querySelector("#program");
  const timelineProgress = document.querySelector("#timelineProgress");

  if (program && timelineProgress) {
    let timelineFrame = 0;

    const updateTimelineProgress = () => {
      timelineFrame = 0;
      const bounds = program.getBoundingClientRect();
      const total = bounds.height;
      const passed = Math.min(
        Math.max(window.innerHeight * 0.68 - bounds.top, 0),
        total,
      );
      timelineProgress.style.height = `${total > 0 ? (passed / total) * 100 : 0}%`;
    };

    const requestTimelineUpdate = () => {
      if (timelineFrame) return;
      timelineFrame = window.requestAnimationFrame(updateTimelineProgress);
    };

    window.addEventListener("scroll", requestTimelineUpdate, { passive: true });
    window.addEventListener("resize", requestTimelineUpdate);
    requestTimelineUpdate();
  }

  /* -----------------------------------------------------------------------
     Hero video
     ----------------------------------------------------------------------- */

  const video = document.querySelector("#heroVideo");
  const videoToggle = document.querySelector("#videoToggle");

  if (video && videoToggle) {
    const syncVideoButton = () => {
      const paused = video.paused;
      videoToggle.classList.toggle("is-paused", paused);
      videoToggle.setAttribute(
        "aria-label",
        paused ? "Воспроизвести видео" : "Поставить видео на паузу",
      );
    };

    const playVideo = () => {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => syncVideoButton());
      }
    };

    video.addEventListener("play", syncVideoButton);
    video.addEventListener("pause", syncVideoButton);
    video.addEventListener("loadedmetadata", syncVideoButton);

    videoToggle.addEventListener("click", () => {
      if (video.paused) {
        playVideo();
      } else {
        video.pause();
      }
    });

    if (!reduceMotion.matches) {
      playVideo();
    }

    const handleReducedMotionChange = (event) => {
      if (event.matches && !video.paused) video.pause();
    };

    if (typeof reduceMotion.addEventListener === "function") {
      reduceMotion.addEventListener("change", handleReducedMotionChange);
    }

    syncVideoButton();
  }

  /* -----------------------------------------------------------------------
     Background music
     ----------------------------------------------------------------------- */

  const audio = document.querySelector("#music");
  const musicToggle = document.querySelector("#musicToggle");

  if (audio && musicToggle) {
    const targetVolume = 0.55;
    let musicWanted = false;
    let volumeFrame = 0;

    audio.volume = targetVolume;

    const syncMusicButton = () => {
      const playing = !audio.paused;
      musicToggle.setAttribute("aria-pressed", playing ? "true" : "false");
      musicToggle.setAttribute(
        "aria-label",
        playing ? "Выключить музыку" : "Включить музыку",
      );
    };

    const fadeTo = (volume, duration = 850) => {
      window.cancelAnimationFrame(volumeFrame);
      const startValue = audio.volume;
      const startTime = performance.now();

      const tick = (now) => {
        const progress = Math.min(1, Math.max(0, (now - startTime) / duration));
        audio.volume = startValue + (volume - startValue) * progress;
        if (progress < 1) {
          volumeFrame = window.requestAnimationFrame(tick);
        }
      };

      volumeFrame = window.requestAnimationFrame(tick);
    };

    musicToggle.addEventListener("click", async () => {
      if (audio.paused) {
        musicWanted = true;
        audio.volume = 0;
        try {
          await audio.play();
          fadeTo(targetVolume);
        } catch (error) {
          musicWanted = false;
          audio.volume = targetVolume;
          musicToggle.setAttribute("title", "Не удалось включить музыку");
        }
      } else {
        musicWanted = false;
        window.cancelAnimationFrame(volumeFrame);
        audio.pause();
      }

      syncMusicButton();
    });

    audio.addEventListener("play", syncMusicButton);
    audio.addEventListener("pause", syncMusicButton);
    audio.addEventListener("error", () => {
      musicToggle.setAttribute("title", "Музыка временно недоступна");
    });

    syncMusicButton();
  }

  /* -----------------------------------------------------------------------
     Countdown
     ----------------------------------------------------------------------- */

  const countdown = document.querySelector("#countdown");
  const countdownDone = document.querySelector("#countdownDone");
  const weddingDate = new Date(
    document.body.dataset.weddingDate || "2027-06-26T15:30:00+03:00",
  );

  if (countdown && countdownDone && !Number.isNaN(weddingDate.getTime())) {
    const values = {
      days: document.querySelector("#countDays"),
      hours: document.querySelector("#countHours"),
      minutes: document.querySelector("#countMinutes"),
      seconds: document.querySelector("#countSeconds"),
    };
    const units = {
      days: document.querySelector("#countDaysUnit"),
      hours: document.querySelector("#countHoursUnit"),
      minutes: document.querySelector("#countMinutesUnit"),
      seconds: document.querySelector("#countSecondsUnit"),
    };

    const plural = (number, forms) => {
      const n = Math.abs(number) % 100;
      const n1 = n % 10;

      if (n > 10 && n < 20) return forms[2];
      if (n1 > 1 && n1 < 5) return forms[1];
      if (n1 === 1) return forms[0];
      return forms[2];
    };

    const setUnit = (key, number, forms) => {
      if (units[key]) units[key].textContent = plural(number, forms);
    };

    const updateCountdown = () => {
      const difference = weddingDate.getTime() - Date.now();

      if (difference <= 0) {
        countdown.hidden = true;
        countdownDone.hidden = false;
        return;
      }

      const day = 86400000;
      const hour = 3600000;
      const minute = 60000;
      const totalDays = Math.floor(difference / day);
      const totalHours = Math.floor((difference % day) / hour);
      const totalMinutes = Math.floor((difference % hour) / minute);
      const totalSeconds = Math.floor((difference % minute) / 1000);

      values.days.textContent = String(totalDays);
      values.hours.textContent = String(totalHours).padStart(2, "0");
      values.minutes.textContent = String(totalMinutes).padStart(2, "0");
      values.seconds.textContent = String(totalSeconds).padStart(2, "0");

      setUnit("days", totalDays, ["день", "дня", "дней"]);
      setUnit("hours", totalHours, ["час", "часа", "часов"]);
      setUnit("minutes", totalMinutes, ["минута", "минуты", "минут"]);
      setUnit("seconds", totalSeconds, ["секунда", "секунды", "секунд"]);
    };

    updateCountdown();
    window.setInterval(updateCountdown, 1000);
  }

})();
