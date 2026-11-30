/* ==========================================================================
   HARDCODED MP4 SONG CONFIGURATION
   Put your .mp4 files inside the "videos/" folder in your repository, then
   list their exact relative paths and accepted song names below.
   ========================================================================== */
   const SONGS = [
    {
      file: "videos/Cup of Joe - Patutunguhan (Official Lyric Visualizer).mp4",
      acceptedTitles: [
        "Patutunguhan",
        "Cup of Joe - Patutunguhan",
        "Patutunguhan - Cup of Joe"
      ],
      startOffsetSeconds: 0
    }
  ];
  
  /* ==========================================================================
     STATE & DOM REFERENCES
     ========================================================================== */
  let currentSongIndex = 0;
  let isSnippetMode = false;
  let isRevealed = false;
  let pausedAtTime = 0;
  let snippetTimer = null;
  
  const roundBadge = document.getElementById("round-badge");
  const durationInput = document.getElementById("snippet-duration");
  const presetButtons = document.querySelectorAll(".preset-btn");
  const playSnippetBtn = document.getElementById("play-snippet-btn");
  
  const mysteryStage = document.getElementById("mystery-stage");
  const vinylDisc = document.getElementById("vinyl-disc");
  const equalizer = document.getElementById("equalizer");
  const playerStatus = document.getElementById("player-status");
  const progressBar = document.getElementById("snippet-progress-bar");
  const videoWrapper = document.getElementById("video-wrapper");
  const videoEl = document.getElementById("song-video");
  
  const guessForm = document.getElementById("guess-form");
  const guessInput = document.getElementById("song-guess-input");
  const guessFeedback = document.getElementById("guess-feedback");
  const revealedBanner = document.getElementById("revealed-banner");
  const revealedTitle = document.getElementById("revealed-title");
  const nextSongBtn = document.getElementById("next-song-btn");
  
  const scoreForm = document.getElementById("score-form");
  const playerNameInput = document.getElementById("player-name-input");
  const playerScoreInput = document.getElementById("player-score-input");
  const scoreboardList = document.getElementById("scoreboard-list");
  const emptyScoresMsg = document.getElementById("empty-scores");
  const clearScoresBtn = document.getElementById("clear-scores-btn");
  
  const STORAGE_KEY = "guess_the_song_scoreboard_v1";
  let scores = loadScores();
  
  /* ==========================================================================
     LOCAL MP4 VIDEO LOADING & EVENTS
     ========================================================================== */
  function getCurrentSong() {
    return SONGS[currentSongIndex];
  }
  
  function loadSong(index) {
    currentSongIndex = index;
    const song = getCurrentSong();
  
    clearInterval(snippetTimer);
    isSnippetMode = false;
    isRevealed = false;
    pausedAtTime = 0;
  
    // Reset UI back to hidden mystery mode
    mysteryStage.classList.remove("hidden");
    videoWrapper.classList.add("is-hidden");
    videoWrapper.classList.remove("is-revealed");
    videoEl.controls = false;
    videoEl.pause();
  
    guessForm.classList.remove("hidden");
    guessInput.value = "";
    guessFeedback.textContent = "";
    guessFeedback.className = "guess-feedback";
    revealedBanner.classList.add("hidden");
    nextSongBtn.classList.add("hidden");
  
    progressBar.style.width = "0%";
    setVisualPlayingState(false);
  
    playSnippetBtn.disabled = true;
    playSnippetBtn.textContent = "Loading Track...";
    playerStatus.textContent = "Loading audio file...";
  
    if (SONGS.length > 1) {
      roundBadge.textContent = `Track ${currentSongIndex + 1} of ${SONGS.length}`;
    } else {
      roundBadge.textContent = "Late Night Listening Lounge";
    }
  
    videoEl.src = song.file;
    videoEl.load();
  }
  
  videoEl.addEventListener("loadedmetadata", () => {
    playSnippetBtn.disabled = false;
    playSnippetBtn.textContent = "Play Snippet";
    playerStatus.textContent = "Ready — press Play Snippet to listen.";
  });
  
  videoEl.addEventListener("error", () => {
    const song = getCurrentSong();
    playSnippetBtn.disabled = true;
    playSnippetBtn.textContent = "File Not Found";
    playerStatus.textContent = `Could not load "${song.file}" — verify the file exists in your videos/ folder.`;
  });
  
  videoEl.addEventListener("play", () => {
    setVisualPlayingState(true);
    if (isSnippetMode && !isRevealed) {
      startSnippetMonitor();
    }
  });
  
  videoEl.addEventListener("pause", () => {
    setVisualPlayingState(false);
    clearInterval(snippetTimer);
  });
  
  videoEl.addEventListener("ended", () => {
    setVisualPlayingState(false);
    clearInterval(snippetTimer);
  });
  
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
    if (isRevealed || !videoEl.src) return;
  
    clearInterval(snippetTimer);
    const song = getCurrentSong();
    const duration = getSnippetDuration();
    const startAt = song.startOffsetSeconds || 0;
  
    isSnippetMode = true;
    progressBar.style.width = "0%";
    playerStatus.textContent = `Playing ${duration}s snippet...`;
    playSnippetBtn.textContent = "Replay Snippet";
  
    videoEl.muted = false;
    videoEl.volume = 1;
    videoEl.currentTime = startAt;
    videoEl.play().catch(() => {
      playerStatus.textContent = "Tap Play Snippet again to allow audio playback.";
    });
  }
  
  function startSnippetMonitor() {
    clearInterval(snippetTimer);
    const song = getCurrentSong();
    const duration = getSnippetDuration();
    const startAt = song.startOffsetSeconds || 0;
  
    snippetTimer = setInterval(() => {
      const elapsed = Math.max(0, videoEl.currentTime - startAt);
      const pct = Math.min(100, (elapsed / duration) * 100);
      progressBar.style.width = `${pct}%`;
  
      if (elapsed >= duration || videoEl.ended) {
        clearInterval(snippetTimer);
        isSnippetMode = false;
        pausedAtTime = videoEl.currentTime;
        videoEl.pause();
        setVisualPlayingState(false);
        progressBar.style.width = "100%";
        playerStatus.textContent = `Snippet paused at ${pausedAtTime.toFixed(1)}s — enter the song title below!`;
      }
    }, 30);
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
  
    const song = getCurrentSong();
    const isMatch = song.acceptedTitles.some(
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
    const song = getCurrentSong();
    isRevealed = true;
    isSnippetMode = false;
    clearInterval(snippetTimer);
  
    // Uncover the video and show player controls
    mysteryStage.classList.add("hidden");
    videoWrapper.classList.remove("is-hidden");
    videoWrapper.classList.add("is-revealed");
    videoEl.controls = true;
  
    // Update banners
    guessForm.classList.add("hidden");
    guessFeedback.textContent = "Spot on! Continuing playback from where it paused...";
    guessFeedback.className = "guess-feedback success";
  
    revealedTitle.textContent = song.acceptedTitles[0];
    revealedBanner.classList.remove("hidden");
  
    if (SONGS.length > 1) {
      nextSongBtn.classList.remove("hidden");
    }
  
    playSnippetBtn.disabled = true;
    playSnippetBtn.textContent = "Song Revealed";
  
    // Resume playback seamlessly from where the snippet paused
    const resumePoint =
      pausedAtTime > 0 ? pausedAtTime : song.startOffsetSeconds || 0;
    videoEl.currentTime = resumePoint;
    videoEl.play();
  }
  
  nextSongBtn.addEventListener("click", () => {
    const nextIndex = (currentSongIndex + 1) % SONGS.length;
    loadSong(nextIndex);
  });
  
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
  
  // Initialize scoreboard and load the first track
  renderScoreboard();
  loadSong(0);