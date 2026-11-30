/* ==========================================================================
   HARDCODED SONG CONFIGURATION
   ========================================================================== */
   const SONG_CONFIG = {
    youtubeUrl: "https://youtu.be/1tk1pqwrOys",
  
    // First entry is shown on reveal; all entries are accepted as valid guesses
    acceptedTitles: [
      "Patutunguhan",
      "Cup of Joe - Patutunguhan",
      "Patutunguhan - Cup of Joe"
    ],
  
    // Optional: start the audio snippet at a specific second (e.g., 2 to skip the initial film click)
    startOffsetSeconds: 0
  };
  
  /* ==========================================================================
     STATE & DOM REFERENCES
     ========================================================================== */
  let player = null;
  let isPlayerReady = false;
  let isSnippetMode = false;
  let isRevealed = false;
  let pausedAtTime = 0;
  let snippetTimer = null;
  
  const durationInput = document.getElementById("snippet-duration");
  const presetButtons = document.querySelectorAll(".preset-btn");
  const playSnippetBtn = document.getElementById("play-snippet-btn");
  
  const mysteryStage = document.getElementById("mystery-stage");
  const vinylDisc = document.getElementById("vinyl-disc");
  const equalizer = document.getElementById("equalizer");
  const playerStatus = document.getElementById("player-status");
  const progressBar = document.getElementById("snippet-progress-bar");
  const videoWrapper = document.getElementById("video-wrapper");
  
  const guessForm = document.getElementById("guess-form");
  const guessInput = document.getElementById("song-guess-input");
  const guessFeedback = document.getElementById("guess-feedback");
  const revealedBanner = document.getElementById("revealed-banner");
  const revealedTitle = document.getElementById("revealed-title");
  
  const scoreForm = document.getElementById("score-form");
  const playerNameInput = document.getElementById("player-name-input");
  const playerScoreInput = document.getElementById("player-score-input");
  const scoreboardList = document.getElementById("scoreboard-list");
  const emptyScoresMsg = document.getElementById("empty-scores");
  const clearScoresBtn = document.getElementById("clear-scores-btn");
  
  const STORAGE_KEY = "guess_the_song_scoreboard_v1";
  let scores = loadScores();
  
  /* ==========================================================================
     YOUTUBE IFRAME API SETUP
     ========================================================================== */
  function extractYouTubeId(input) {
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  
    try {
      const parsed = new URL(trimmed);
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
  
      const pathMatch = parsed.pathname.match(
        /(?:^\/|\/(?:embed|shorts)\/)([a-zA-Z0-9_-]{11})(?:$|\/)/
      );
      if (pathMatch) return pathMatch[1];
    } catch {
      // Fallback if input is not a full URL
    }
    return null;
  }
  
  window.onYouTubeIframeAPIReady = function () {
    if (window.location.protocol === "file:") {
      playerStatus.textContent =
        "Run via GitHub Pages or a local server (http://localhost) — YouTube blocks file:// playback.";
      return;
    }
  
    const videoId = extractYouTubeId(SONG_CONFIG.youtubeUrl);
  
    if (!videoId) {
      playerStatus.textContent = "Invalid YouTube URL in SONG_CONFIG.";
      return;
    }
  
    player = new YT.Player("yt-player", {
      videoId: videoId,
      playerVars: {
        autoplay: 0,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1
      },
      events: {
        onReady: handlePlayerReady,
        onStateChange: handlePlayerStateChange,
        onError: (event) => {
          if (event.data === 101 || event.data === 150) {
            playerStatus.textContent =
              "This video has embedding disabled by the uploader.";
          } else {
            playerStatus.textContent = `YouTube playback error (${event.data}).`;
          }
        }
      }
    });
  };
  
  (function loadYouTubeAPI() {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  })();
  
  function handlePlayerReady(event) {
    isPlayerReady = true;
    event.target.unMute();
    event.target.setVolume(100);
    playSnippetBtn.disabled = false;
    playSnippetBtn.textContent = "Play Snippet";
    playerStatus.textContent = "Ready — press Play Snippet to listen.";
  }
  
  function handlePlayerStateChange(event) {
    if (event.data === YT.PlayerState.PLAYING) {
      setVisualPlayingState(true);
  
      if (isSnippetMode && !isRevealed) {
        startSnippetMonitor();
      }
    } else if (
      event.data === YT.PlayerState.PAUSED ||
      event.data === YT.PlayerState.ENDED
    ) {
      setVisualPlayingState(false);
      clearInterval(snippetTimer);
    }
  }
  
  /* ==========================================================================
     SNIPPET PLAYBACK & DURATION CONTROL
     ========================================================================== */
  function getSnippetDuration() {
    const raw = parseFloat(durationInput.value);
    if (Number.isNaN(raw) || raw < 1) return 5;
    return Math.min(raw, 60);
  }
  
  function setVisualPlayingState(isPlaying) {
    vinylDisc.classList.toggle("spinning", isPlaying);
    equalizer.classList.toggle("active", isPlaying);
  }
  
  function playSnippet() {
    if (!isPlayerReady || isRevealed) return;
  
    clearInterval(snippetTimer);
    const duration = getSnippetDuration();
    const startAt = SONG_CONFIG.startOffsetSeconds || 0;
  
    isSnippetMode = true;
    progressBar.style.width = "0%";
    playerStatus.textContent = `Playing ${duration}s snippet...`;
    playSnippetBtn.textContent = "Replay Snippet";
  
    // Force unmute and max volume inside direct user click gesture
    player.unMute();
    player.setVolume(100);
    player.seekTo(startAt, true);
    player.playVideo();
  }
  
  function startSnippetMonitor() {
    clearInterval(snippetTimer);
    const duration = getSnippetDuration();
    const startAt = SONG_CONFIG.startOffsetSeconds || 0;
  
    snippetTimer = setInterval(() => {
      if (!player || typeof player.getCurrentTime !== "function") return;
  
      const currentTime = player.getCurrentTime();
      const elapsed = Math.max(0, currentTime - startAt);
      const pct = Math.min(100, (elapsed / duration) * 100);
      progressBar.style.width = `${pct}%`;
  
      if (elapsed >= duration) {
        clearInterval(snippetTimer);
        isSnippetMode = false;
        pausedAtTime = currentTime;
        player.pauseVideo();
        setVisualPlayingState(false);
        progressBar.style.width = "100%";
        playerStatus.textContent = `Snippet paused at ${pausedAtTime.toFixed(1)}s — enter the song title below!`;
      }
    }, 50);
  }
  
  playSnippetBtn.addEventListener("click", playSnippet);
  
  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      presetButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      durationInput.value = btn.dataset.seconds;
    });
  });
  
  durationInput.addEventListener("input", () => {
    const val = durationInput.value;
    presetButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.seconds === val);
    });
  });
  
  /* ==========================================================================
     GUESS VALIDATION & SONG REVEAL
     ========================================================================== */
  function normalizeText(str) {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }
  
  guessForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (isRevealed) return;
  
    const userGuess = normalizeText(guessInput.value);
    if (!userGuess) return;
  
    const isMatch = SONG_CONFIG.acceptedTitles.some(
      (title) => normalizeText(title) === userGuess
    );
  
    if (!isMatch) {
      guessFeedback.textContent = "Incorrect song name — keep listening and try again!";
      guessFeedback.className = "guess-feedback error";
      guessForm.classList.remove("shake");
      void guessForm.offsetWidth;
      guessForm.classList.add("shake");
      return;
    }
  
    revealSong();
  });
  
  function revealSong() {
    isRevealed = true;
    isSnippetMode = false;
    clearInterval(snippetTimer);
  
    mysteryStage.classList.add("hidden");
    videoWrapper.classList.remove("is-hidden");
    videoWrapper.classList.add("is-revealed");
  
    guessForm.classList.add("hidden");
    guessFeedback.textContent = "Spot on! Continuing playback from where it paused...";
    guessFeedback.className = "guess-feedback success";
  
    revealedTitle.textContent = SONG_CONFIG.acceptedTitles[0];
    revealedBanner.classList.remove("hidden");
  
    playSnippetBtn.disabled = true;
    playSnippetBtn.textContent = "Song Revealed";
  
    if (isPlayerReady && player) {
      const resumePoint =
        pausedAtTime > 0 ? pausedAtTime : SONG_CONFIG.startOffsetSeconds || 0;
      player.unMute();
      player.setVolume(100);
      player.seekTo(resumePoint, true);
      player.playVideo();
    }
  }
  
  /* ==========================================================================
     DESCENDING SCOREBOARD TRACKER
     ========================================================================== */
  function loadScores() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }
  
  function saveScores() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  }
  
  function renderScoreboard() {
    scores.sort((a, b) => b.score - a.score);
    scoreboardList.innerHTML = "";
  
    if (scores.length === 0) {
      emptyScoresMsg.classList.remove("hidden");
      return;
    }
  
    emptyScoresMsg.classList.add("hidden");
  
    scores.forEach((entry, index) => {
      const li = document.createElement("li");
      li.className = "score-item";
  
      li.innerHTML = `
        <div class="score-left">
          <span class="rank-pill">${index + 1}</span>
          <span class="player-name"></span>
        </div>
        <div class="score-right">
          <span class="player-points">${entry.score}</span>
          <button type="button" class="mini-btn" data-action="inc" data-delta="1" aria-label="Add 1 point">+1</button>
          <button type="button" class="mini-btn" data-action="dec" data-delta="-1" aria-label="Subtract 1 point">-1</button>
          <button type="button" class="mini-btn delete" data-action="del" aria-label="Remove player">&times;</button>
        </div>
      `;
  
      li.querySelector(".player-name").textContent = entry.name;
  
      li.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          const action = btn.dataset.action;
          if (action === "del") {
            scores.splice(index, 1);
          } else {
            entry.score += parseInt(btn.dataset.delta, 10);
          }
          saveScores();
          renderScoreboard();
        });
      });
  
      scoreboardList.appendChild(li);
    });
  }
  
  scoreForm.addEventListener("submit", (event) => {
    event.preventDefault();
  
    const name = playerNameInput.value.trim();
    const points = parseInt(playerScoreInput.value, 10);
  
    if (!name || Number.isNaN(points)) return;
  
    const existing = scores.find(
      (entry) => entry.name.toLowerCase() === name.toLowerCase()
    );
  
    if (existing) {
      existing.score += points;
    } else {
      scores.push({ name, score: points });
    }
  
    saveScores();
    renderScoreboard();
  
    playerNameInput.value = "";
    playerScoreInput.value = "1";
    playerNameInput.focus();
  });
  
  clearScoresBtn.addEventListener("click", () => {
    scores = [];
    saveScores();
    renderScoreboard();
  });
  
  renderScoreboard();