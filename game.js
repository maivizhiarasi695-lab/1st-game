(() => {
      "use strict";

      const WIDTH = 960;
      const HEIGHT = 600;
      const GROUND_Y = 505;
      const RENDER_CACHE_SCALE = Math.min(window.devicePixelRatio || 1, 2);
      const FIXED_TIMESTEP = 1 / 60;
      const MAX_FRAME_DELTA = 0.25;
      const MAX_VISUAL_PARTICLES = 192;
      const SEQUENCE_BELL_TARGET_FACTOR = 0.4;
      const PARTICLE_COLOR = Object.freeze({
        DUST: 0,
        LIME: 1,
        GATE: 2,
        C4: 3,
        D4: 4,
        E4: 5,
        G4: 6,
        A4: 7,
        F4: 8,
        B4: 9,
        C5: 10
      });
      const PARTICLE_PALETTE = [
        "rgba(255, 222, 164, 0.72)",
        "rgba(207, 235, 192, 0.82)",
        "rgba(145, 255, 232, 0.9)",
        "rgba(143, 227, 210, 0.9)",
        "rgba(240, 208, 125, 0.9)",
        "rgba(243, 164, 125, 0.9)",
        "rgba(169, 197, 239, 0.9)",
        "rgba(212, 169, 232, 0.9)",
        "rgba(239, 148, 105, 0.9)",
        "rgba(164, 223, 148, 0.9)",
        "rgba(252, 218, 133, 0.9)"
      ];
      const PLASTER_GLOW_COLORS = Object.freeze({
        wet: "121, 220, 224",
        setting: "240, 202, 112",
        dry: "131, 223, 184"
      });
      const PLASTER_BAR_COLORS = Object.freeze({
        wet: "#79dce0",
        setting: "#f0ca70",
        dry: "#83dfb8"
      });
      const STAGE_PROGRESS_KEY = "thr-harmonic-dome.progress.v1";
      const CHORD_LIBRARY = {
        cMajor: { name: "C Major", notes: ["C4", "E4", "G4"] },
        aMinor: { name: "A Minor", notes: ["C4", "E4", "A4"] },
        dSuspended: { name: "D Suspended", notes: ["D4", "G4", "A4"] },
        openFifth: { name: "Open Fifth", notes: ["C4", "G4"] },
        dFifth: { name: "D-A Fifth", notes: ["D4", "A4"] },
        eGPair: { name: "E-G Pair", notes: ["E4", "G4"] },
        gAPair: { name: "G-A Pair", notes: ["G4", "A4"] },
        cDE: { name: "C-D-E Triad", notes: ["C4", "D4", "E4"] },
        cDA: { name: "C-D-A Triad", notes: ["C4", "D4", "A4"] },
        cGA: { name: "C-G-A Triad", notes: ["C4", "G4", "A4"] },
        dEGA: { name: "D-E-G-A Tetrad", notes: ["D4", "E4", "G4", "A4"] },
        cDEA: { name: "C-D-E-A Tetrad", notes: ["C4", "D4", "E4", "A4"] },
        cEGA: { name: "C-E-G-A Tetrad", notes: ["C4", "E4", "G4", "A4"] },
        cDGA: { name: "C-D-G-A Tetrad", notes: ["C4", "D4", "G4", "A4"] },
        fullCarillon: { name: "Full Carillon", notes: ["C4", "D4", "E4", "G4", "A4"] },
        cEGB: { name: "C-E-G-B Sequence", notes: ["C4", "E4", "G4", "B4"], sequence: true },
        dEPair: { name: "D-E Pair", notes: ["D4", "E4"] },
        cDPair: { name: "C-D Pair", notes: ["C4", "D4"] },
        cDEG: { name: "C-D-E-G Tetrad", notes: ["C4", "D4", "E4", "G4"] },
        cAPair: { name: "C-A Pair", notes: ["C4", "A4"] },
        dGPair: { name: "D-G Pair", notes: ["D4", "G4"] }
      };
      const COURSE_LAYOUTS = [
        [[520, 439, 130], [370, 359, 120], [570, 279, 120], [370, 199, 120], [535, 119, 125]],
        [[510, 439, 136], [382, 363, 116], [558, 283, 126], [376, 203, 118], [528, 123, 130]],
        [[526, 435, 122], [360, 355, 128], [578, 275, 112], [386, 195, 112], [520, 115, 136]],
        [[506, 443, 140], [378, 363, 120], [566, 275, 126], [362, 203, 132], [542, 119, 120]],
        [[524, 439, 126], [366, 355, 126], [574, 283, 116], [382, 195, 118], [526, 115, 134]],
        [[522, 437, 142], [340, 359, 136], [500, 279, 138], [352, 199, 136], [500, 119, 148]]
      ];
      const BELL_CONNECTIONS = [
        { from: "bell-c4", to: "bell-d4" },
        { from: "bell-d4", to: "bell-e4" },
        { from: "bell-e4", to: "bell-f4" },
        { from: "bell-f4", to: "bell-g4" },
        { from: "bell-g4", to: "bell-a4" },
        { from: "bell-a4", to: "bell-b4" },
        { from: "bell-b4", to: "bell-c5" },
        { from: "bell-c4", to: "bell-e4" },
        { from: "bell-e4", to: "bell-g4" },
        { from: "bell-g4", to: "bell-b4" },
        { from: "bell-d4", to: "bell-f4" },
        { from: "bell-f4", to: "bell-a4" },
        { from: "bell-a4", to: "bell-c5" }
      ];
      const STAGE_DEFINITIONS = [
        { id: 1, title: "First Resonance", description: "Play C-E-G-B in order, then activate a cured mosaic to open the gate.", puzzles: ["cEGB"], layout: 0, tiles: [304, 736], tileWarning: 2, tileRecovery: 3, chordSeconds: 45, plasterScale: 0.9, plasterRequired: 1, connectionCount: 7, platformScale: 1, platformSpread: 1 },
        { id: 2, title: "Blueflower Echo", description: "A second interval, three unstable stones, and one cured mosaic.", puzzles: ["dFifth"], layout: 1, tiles: [272, 400, 800], tileWarning: 2, tileRecovery: 3, chordSeconds: 42, plasterScale: 0.95, plasterRequired: 1, connectionCount: 4, platformScale: 0.99, platformSpread: 1 },
        { id: 3, title: "The Shattered Scaffolding", description: "Activate all eight mosaics, cure the required plaster seal, and sound the E-G harmony to open the final gate.", puzzles: ["eGPair"], layout: 5, tiles: [96, 160, 272, 360, 520, 608, 736, 810], tileWarning: 2, tileRecovery: 2.9, chordSeconds: 40, plasterScale: 1.05, plasterRequired: 1, mosaicsRequired: 8, completionBonus: 1000, connectionCount: 5, platformScale: 0.98, platformSpread: 1 },
        { id: 4, title: "First Triad", description: "A first three-note chord over four hazards; cure one panel to open the gate.", puzzles: ["cMajor"], layout: 3, tiles: [128, 304, 736, 800], tileWarning: 1.9, tileRecovery: 2.9, chordSeconds: 38, plasterScale: 1.1, plasterRequired: 1, connectionCount: 5, platformScale: 0.97, platformSpread: 0.98 },
        { id: 5, title: "Minor Chord Trial", description: "Resolve a minor triad and cure two mosaics across four unstable stones.", puzzles: ["aMinor"], layout: 4, tiles: [128, 272, 400, 800], tileWarning: 1.85, tileRecovery: 2.8, chordSeconds: 37, plasterScale: 1.15, plasterRequired: 2, connectionCount: 6, platformScale: 0.96, platformSpread: 0.97 },
        { id: 6, title: "Twin Tones", description: "Two triads, five floor hazards, and two plaster seals.", puzzles: ["dSuspended", "cMajor"], layout: 0, tiles: [128, 272, 400, 736, 800], tileWarning: 1.8, tileRecovery: 2.8, chordSeconds: 36, plasterScale: 1.2, plasterRequired: 2, connectionCount: 6, platformScale: 0.95, platformSpread: 0.96 },
        { id: 7, title: "Three-Step Rise", description: "Two changing triads with five hazards and two panels to cure.", puzzles: ["cDE", "cMajor"], layout: 1, tiles: [128, 304, 400, 736, 800], tileWarning: 1.75, tileRecovery: 2.7, chordSeconds: 35, plasterScale: 1.25, plasterRequired: 2, connectionCount: 7, platformScale: 0.94, platformSpread: 0.95 },
        { id: 8, title: "Carillon Cross", description: "Two linked triads, five floor hazards, and two required mosaics.", puzzles: ["cDA", "aMinor"], layout: 2, tiles: [128, 272, 400, 736, 800], tileWarning: 1.7, tileRecovery: 2.7, chordSeconds: 34, plasterScale: 1.3, plasterRequired: 2, connectionCount: 7, platformScale: 0.93, platformSpread: 0.94 },
        { id: 9, title: "Pilgrim's Turn", description: "Two contrasting triads and eight linked carillon bells.", puzzles: ["cGA", "dSuspended"], layout: 3, tiles: [128, 272, 400, 736, 832], tileWarning: 1.65, tileRecovery: 2.6, chordSeconds: 33, plasterScale: 1.35, plasterRequired: 2, connectionCount: 8, platformScale: 0.92, platformSpread: 0.93 },
        { id: 10, title: "Golden Gate", description: "A four-note harmony and a major triad across five hazards; cure two panels.", puzzles: ["dEGA", "cMajor"], layout: 4, tiles: [128, 272, 400, 736, 832], tileWarning: 1.6, tileRecovery: 2.6, chordSeconds: 32, plasterScale: 1.4, plasterRequired: 2, connectionCount: 8, platformScale: 0.91, platformSpread: 0.92 },
        { id: 11, title: "Four-Bell Flight", description: "A four-note harmony, a triad, five hazards, and two plaster seals.", puzzles: ["cDEA", "aMinor"], layout: 0, tiles: [128, 272, 400, 560, 800], tileWarning: 1.55, tileRecovery: 2.5, chordSeconds: 31, plasterScale: 1.45, plasterRequired: 2, connectionCount: 9, platformScale: 0.9, platformSpread: 0.91 },
        { id: 12, title: "Lime Trial", description: "Three harmonies with four- and three-note voicings plus two mosaics.", puzzles: ["cEGA", "dSuspended", "cDE"], layout: 1, tiles: [128, 272, 400, 560, 800], tileWarning: 1.5, tileRecovery: 2.5, chordSeconds: 30, plasterScale: 1.5, plasterRequired: 2, connectionCount: 9, platformScale: 0.89, platformSpread: 0.9 },
        { id: 13, title: "Dome Resonance", description: "Three changing harmonies, six unstable stones, and two cured mosaics.", puzzles: ["cDGA", "cDEA", "cMajor"], layout: 2, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.48, tileRecovery: 2.45, chordSeconds: 29, plasterScale: 1.5, plasterRequired: 2, connectionCount: 10, platformScale: 0.88, platformSpread: 0.89 },
        { id: 14, title: "Tetrad Passage", description: "Three four-note harmonies across six hazards; cure all three panels.", puzzles: ["dEGA", "cDEA", "cEGA"], layout: 3, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.46, tileRecovery: 2.4, chordSeconds: 28, plasterScale: 1.55, plasterRequired: 3, connectionCount: 10, platformScale: 0.87, platformSpread: 0.88 },
        { id: 15, title: "Full Bell Chorus", description: "A five-note chord, two tetrads, six hazards, and three required mosaics.", puzzles: ["fullCarillon", "cEGA", "cDGA"], layout: 4, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.44, tileRecovery: 2.35, chordSeconds: 27, plasterScale: 1.6, plasterRequired: 3, connectionCount: 10, platformScale: 0.86, platformSpread: 0.87 },
        { id: 16, title: "Crossbeam Tetrads", description: "Three four-note chords on the narrow course; cure all three mosaics.", puzzles: ["cDEA", "dEGA", "cEGA"], layout: 0, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.42, tileRecovery: 2.3, chordSeconds: 26, plasterScale: 1.6, plasterRequired: 3, connectionCount: 10, platformScale: 0.85, platformSpread: 0.86 },
        { id: 17, title: "Rising Tetrads", description: "Three four-note changes, six unstable stones, and all plaster seals.", puzzles: ["cDEG", "cDEA", "dEGA"], layout: 1, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.4, tileRecovery: 2.25, chordSeconds: 25, plasterScale: 1.65, plasterRequired: 3, connectionCount: 10, platformScale: 0.84, platformSpread: 0.85 },
        { id: 18, title: "Difficult Drying", description: "A full carillon followed by two tetrads on narrow, unstable scaffolds.", puzzles: ["fullCarillon", "cDGA", "cDEG"], layout: 2, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.38, tileRecovery: 2.2, chordSeconds: 24, plasterScale: 1.7, plasterRequired: 3, connectionCount: 10, platformScale: 0.83, platformSpread: 0.84 },
        { id: 19, title: "Last Harmonies", description: "Four complex chord changes, six hazards, and three plaster seals.", puzzles: ["cDGA", "cDEA", "dEGA", "fullCarillon"], layout: 3, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.36, tileRecovery: 2.15, chordSeconds: 23, plasterScale: 1.75, plasterRequired: 3, connectionCount: 10, platformScale: 0.82, platformSpread: 0.83 },
        { id: 20, title: "Master's Carillon", description: "Four final harmonies, six unstable stones, the narrow course, and all three mosaics.", puzzles: ["fullCarillon", "cDEG", "cEGA", "cDGA"], layout: 4, tiles: [128, 272, 400, 560, 736, 832], tileWarning: 1.35, tileRecovery: 2.1, chordSeconds: 22, plasterScale: 1.8, plasterRequired: 3, connectionCount: 10, platformScale: 0.81, platformSpread: 0.82 }
      ];
      const canvas = document.getElementById("game-canvas");
      const context = canvas.getContext("2d");
      const architectureCache = document.createElement("canvas");
      architectureCache.width = WIDTH * RENDER_CACHE_SCALE;
      architectureCache.height = HEIGHT * RENDER_CACHE_SCALE;
      const architectureCacheContext = architectureCache.getContext("2d");
      architectureCacheContext.setTransform(RENDER_CACHE_SCALE, 0, 0, RENDER_CACHE_SCALE, 0, 0);
      const courseCache = document.createElement("canvas");
      courseCache.width = WIDTH * RENDER_CACHE_SCALE;
      courseCache.height = HEIGHT * RENDER_CACHE_SCALE;
      const courseCacheContext = courseCache.getContext("2d");
      courseCacheContext.setTransform(RENDER_CACHE_SCALE, 0, 0, RENDER_CACHE_SCALE, 0, 0);
      const playerStatus = document.getElementById("player-state");
      const chordStatus = document.getElementById("chord-status");
      const plasterStatus = document.getElementById("plaster-status");
      const debugToggle = document.getElementById("debug-toggle");
      const muteButton = document.getElementById("audio-mute");
      const volumeControl = document.getElementById("audio-volume");
      const audioStatus = document.getElementById("audio-status");
      const menuAudioMute = document.getElementById("menu-audio-mute");
      const menuVolumeControl = document.getElementById("menu-audio-volume");
      const menuAudioStatus = document.getElementById("menu-audio-status");
      const hudScore = document.getElementById("hud-score");
      const hudElapsed = document.getElementById("hud-elapsed");
      const hudProgressCount = document.getElementById("hud-progress-count");
      const hudPuzzleTitle = document.getElementById("hud-puzzle-title");
      const hudTarget = document.getElementById("hud-target");
      const hudPips = Array.from(document.querySelectorAll(".hud-pip"));
      const hudTimer = document.getElementById("hud-timer");
      const hudTimerFill = document.getElementById("hud-timer-fill");
      const hudNoteChips = Array.from(document.querySelectorAll(".hud-note-chip"));
      const hudGate = document.getElementById("hud-gate");
      const hudMosaicCount = document.getElementById("hud-mosaic-count");
      const hudPlasterItems = Array.from(document.querySelectorAll(".hud-plaster-item")).map((element) => ({
        element,
        mosaicId: element.dataset.mosaicId,
        value: element.querySelector(".hud-plaster-value"),
        fill: element.querySelector(".hud-plaster-fill")
      }));
      const hudPlayerPosition = document.getElementById("hud-player-position");
      const hudMessage = document.getElementById("hud-message");
      const gameHint = document.getElementById("game-hint");
      const headerNote = document.querySelector(".header-note");
      const stageToggle = document.getElementById("stage-selector-toggle");
      const stageOverlay = document.getElementById("stage-overlay");
      const stageClose = document.getElementById("stage-selector-close");
      const stageGrid = document.getElementById("stage-grid");
      const stageSummary = document.getElementById("stage-summary");
      const stageCurrentNumber = document.getElementById("stage-current-number");
      const stageCurrentTitle = document.getElementById("stage-current-title");
      const stageCurrentDescription = document.getElementById("stage-current-description");
      const stageSaveStatus = document.getElementById("stage-save-status");
      const pauseToggle = document.getElementById("pause-toggle");
      const menuOverlay = document.getElementById("menu-overlay");
      const menuDialog = document.getElementById("menu-dialog");
      const menuScreens = {
        main: document.getElementById("main-menu-screen"),
        pause: document.getElementById("pause-menu-screen"),
        instructions: document.getElementById("instructions-screen"),
        sound: document.getElementById("sound-screen")
      };
      const menuScreenTitles = {
        main: "menu-title",
        pause: "pause-title",
        instructions: "instructions-title",
        sound: "sound-title"
      };
      const menuButtons = {
        start: document.getElementById("menu-start"),
        continue: document.getElementById("menu-continue"),
        instructions: document.getElementById("menu-instructions"),
        sound: document.getElementById("menu-sound"),
        resume: document.getElementById("menu-resume"),
        restart: document.getElementById("menu-restart"),
        main: document.getElementById("menu-main"),
        pauseInstructions: document.getElementById("pause-instructions"),
        pauseSound: document.getElementById("pause-sound"),
        instructionsBack: document.getElementById("instructions-back"),
        soundBack: document.getElementById("sound-back")
      };
      const menuProgressStatus = document.getElementById("menu-progress-status");
      let menuCloseTimeout = null;
      let audioContext = null;
      let masterGain = null;

      const state = {
        lastFrame: 0,
        accumulator: 0,
        elapsed: 0,
        score: 0,
        mode: "menu",
        session: {
          active: false
        },
        menu: {
          screen: "main",
          returnScreen: "main",
          returnMode: "menu"
        },
        effects: {
          particles: Array.from({ length: MAX_VISUAL_PARTICLES }, () => ({
            x: 0,
            y: 0,
            velocityX: 0,
            velocityY: 0,
            life: 0,
            maxLife: 1,
            size: 1,
            color: PARTICLE_COLOR.DUST,
            gravity: 0,
            drag: 0
          })),
          count: 0
        },
        debugCollisions: false,
        stage: {
          number: 1,
          definition: STAGE_DEFINITIONS[0],
          scoreAtEntry: 0,
          completionPending: false,
          completionNotice: "",
          selectorOpen: false
        },
        progress: {
          unlockedStages: [1],
          completedStages: [],
          storageAvailable: true,
          notice: ""
        },
        audio: {
          muted: false,
          volume: Number(volumeControl.value),
          stepTimer: 0
        },
        input: {
          left: false,
          right: false,
          jumpQueued: false,
          interactQueued: false
        },
        player: {
          x: 480,
          y: GROUND_Y,
          spawnX: 480,
          spawnY: GROUND_Y,
          width: 32,
          height: 56,
          velocityY: 0,
          speed: 250,
          jumpStrength: 510,
          grounded: true,
          facing: 1,
          animationState: "idle",
          animationTime: 0
        },
        mosaics: [
          { id: "solar-rosette", x: 296, y: 352, width: 48, height: 72, pattern: "sunburst", radius: 112, activated: false, pulse: 0, prerequisiteId: "lily-diamond", plasterSurface: true, plaster: { stage: "wet", timer: 0, settingDuration: 8, progress: 0, transition: 0 } },
          { id: "blue-flower", x: 416, y: 352, width: 48, height: 72, pattern: "rosette", radius: 112, activated: false, pulse: 0, prerequisiteId: "fourfold-blossom", plasterSurface: true, plaster: { stage: "wet", timer: 0, settingDuration: 12, progress: 0, transition: 0 } },
          { id: "pilgrim-chevron", x: 536, y: 352, width: 48, height: 72, pattern: "chevron", radius: 112, activated: false, pulse: 0, prerequisiteId: "pilgrims-maze", plasterSurface: true, plaster: { stage: "wet", timer: 0, settingDuration: 16, progress: 0, transition: 0 } },
          { id: "lily-diamond", x: 96, y: 352, width: 48, height: 72, pattern: "diamond-grid", radius: 112, activated: false, pulse: 0, plasterSurface: false, plaster: { stage: "dry", timer: 0, settingDuration: 0, progress: 1, transition: 0 } },
          { id: "fourfold-blossom", x: 160, y: 352, width: 48, height: 72, pattern: "quatrefoil", radius: 112, activated: false, pulse: 0, plasterSurface: false, plaster: { stage: "dry", timer: 0, settingDuration: 0, progress: 1, transition: 0 } },
          { id: "pilgrims-maze", x: 96, y: 252, width: 48, height: 72, pattern: "labyrinth", radius: 112, activated: false, pulse: 0, plasterSurface: false, plaster: { stage: "dry", timer: 0, settingDuration: 0, progress: 1, transition: 0 } },
          { id: "eightfold-star", x: 160, y: 252, width: 48, height: 72, pattern: "eight-point-star", radius: 112, activated: false, pulse: 0, plasterSurface: false, plaster: { stage: "dry", timer: 0, settingDuration: 0, progress: 1, transition: 0 } },
          { id: "woven-crown", x: 240, y: 252, width: 48, height: 72, pattern: "interlace", radius: 112, activated: false, pulse: 0, plasterSurface: false, plaster: { stage: "dry", timer: 0, settingDuration: 0, progress: 1, transition: 0 } }
        ],
        plaster: {
          status: "Lime plaster is wet. Interact with a panel to begin curing."
        },
        carillon: {
          activeNotes: [],
          sequenceNotes: [],
          puzzles: [
            { name: "C-E-G-B Sequence", notes: ["C4", "E4", "G4", "B4"], sequence: true },
            { name: "D Suspended", notes: ["D4", "G4", "A4"] },
            { name: "A Minor", notes: ["A4", "C4", "E4"] }
          ],
          puzzleIndex: 0,
          puzzleDuration: 30,
          puzzleTimer: 30,
          feedback: "ready",
          feedbackTimer: 0,
          bells: [
            { id: "bell-c4", note: "C4", frequency: 261.63, x: 300, y: 304, scale: 0.72, radius: 112, accent: "#8fe3d2", particleColor: PARTICLE_COLOR.C4, activated: false, pulse: 0, vibration: 0 },
            { id: "bell-d4", note: "D4", frequency: 293.66, x: 355, y: 286, scale: 0.72, radius: 112, accent: "#f0d07d", particleColor: PARTICLE_COLOR.D4, activated: false, pulse: 0, vibration: 0 },
            { id: "bell-e4", note: "E4", frequency: 329.63, x: 410, y: 270, scale: 0.72, radius: 112, accent: "#f3a47d", particleColor: PARTICLE_COLOR.E4, activated: false, pulse: 0, vibration: 0 },
            { id: "bell-f4", note: "F4", frequency: 349.23, x: 465, y: 260, scale: 0.72, radius: 112, accent: "#ef9469", particleColor: PARTICLE_COLOR.F4, activated: false, pulse: 0, vibration: 0 },
            { id: "bell-g4", note: "G4", frequency: 392, x: 520, y: 270, scale: 0.72, radius: 112, accent: "#a9c5ef", particleColor: PARTICLE_COLOR.G4, activated: false, pulse: 0, vibration: 0 },
            { id: "bell-a4", note: "A4", frequency: 440, x: 575, y: 286, scale: 0.72, radius: 112, accent: "#d4a9e8", particleColor: PARTICLE_COLOR.A4, activated: false, pulse: 0, vibration: 0 },
            { id: "bell-b4", note: "B4", frequency: 493.88, x: 630, y: 304, scale: 0.72, radius: 112, accent: "#a4df94", particleColor: PARTICLE_COLOR.B4, activated: false, pulse: 0, vibration: 0 },
            { id: "bell-c5", note: "C5", frequency: 523.25, x: 685, y: 286, scale: 0.72, radius: 112, accent: "#fcda85", particleColor: PARTICLE_COLOR.C5, activated: false, pulse: 0, vibration: 0 }
          ],
          connections: BELL_CONNECTIONS.slice(0, 7)
        },
        gate: {
          unlocked: false,
          opening: false,
          openProgress: 0,
          pulse: 0,
          waves: [],
          collider: { id: "resonance-gate", type: "gate", x: 740, y: 378, width: 41, height: 127 }
        },
        environment: {
          groundY: GROUND_Y,
          particles: [],
          solids: [],
          coursePlatforms: [],
          unstableTiles: [],
          interactives: [
            { id: "reliquary", type: "interactive", x: 304, y: 461, width: 32, height: 44, activated: false, overlapping: false, pulse: 0 }
          ]
        }
      };
      const BASE_PLASTER_DURATIONS = state.mosaics.map((mosaic) => ({
        setting: mosaic.plaster.settingDuration
      }));

      function createEnvironment() {
        let seed = 907;
        const random = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };

        state.environment.particles = Array.from({ length: 46 }, () => ({
          x: 100 + random() * 760,
          y: 145 + random() * 350,
          phase: random() * Math.PI * 2,
          speed: 0.5 + random() * 1.2
        }));

        const definition = state.stage.definition;
        const platformIds = ["lower-west", "lower-east", "middle-west", "middle-east", "upper-west"];
        const coursePlatforms = COURSE_LAYOUTS[definition.layout].map(([x, y, width], index) => {
          const platformWidth = Math.max(96, width * definition.platformScale);
          const centerX = WIDTH / 2 + (x + width / 2 - WIDTH / 2) * definition.platformSpread;
          return {
            id: platformIds[index],
            x: centerX - platformWidth / 2,
            y,
            width: platformWidth,
            height: 12
          };
        });
        state.environment.coursePlatforms = coursePlatforms;

        const unstableTiles = state.stage.definition.tiles.map((x, index) => ({
          id: `unstable-floor-${index + 1}`,
          type: "platform",
          x,
          y: GROUND_Y,
          width: 64,
          height: 12,
          state: "ready",
          timer: 0,
          cooldown: 0,
          warningDuration: state.stage.definition.tileWarning,
          recoveryDuration: state.stage.definition.tileRecovery,
          phase: random() * Math.PI * 2
        }));
        state.environment.unstableTiles = unstableTiles;

        const solids = [
          { id: "west-boundary", type: "wall", x: 0, y: 0, width: 16, height: GROUND_Y },
          { id: "east-boundary", type: "wall", x: WIDTH - 16, y: 0, width: 16, height: GROUND_Y },
          { id: "west-pillar", type: "wall", x: 225, y: 358, width: 40, height: GROUND_Y - 358 },
          { id: "east-pillar", type: "wall", x: 695, y: 358, width: 40, height: GROUND_Y - 358 },
          { id: "north-column", type: "wall", x: 40, y: 374, width: 46, height: GROUND_Y - 374 },
          { id: "south-column", type: "wall", x: 874, y: 374, width: 46, height: GROUND_Y - 374 }
        ];
        let floorStart = 16;
        for (const tile of unstableTiles) {
          if (tile.x > floorStart) {
            solids.push({
              id: `stable-floor-${floorStart}`,
              type: "platform",
              x: floorStart,
              y: GROUND_Y,
              width: tile.x - floorStart,
              height: HEIGHT - GROUND_Y
            });
          }
          floorStart = tile.x + tile.width;
        }
        if (floorStart < WIDTH - 16) {
          solids.push({
            id: `stable-floor-${floorStart}`,
            type: "platform",
            x: floorStart,
            y: GROUND_Y,
            width: WIDTH - 16 - floorStart,
            height: HEIGHT - GROUND_Y
          });
        }
        for (const [side, left, right] of [["west", 14, 177], ["east", 783, 946]]) {
          for (const plankY of [277, 360, 444]) {
            solids.push({
              id: `${side}-scaffold-${plankY}`,
              type: "platform",
              x: left - 2,
              y: plankY - 5,
              width: right - left + 4,
              height: 10
            });
          }
        }
        solids.push(...coursePlatforms.map((platform) => ({
          ...platform,
          type: "platform"
        })));
        state.environment.solids = solids;
      }

      function resizeCanvas() {
        const bounds = canvas.getBoundingClientRect();
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.round(bounds.width * pixelRatio);
        const height = Math.round(bounds.height * pixelRatio);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        context.setTransform(
          canvas.width / WIDTH,
          0,
          0,
          canvas.height / HEIGHT,
          0,
          0
        );
      }

      function cacheArchitectureLayer() {
        if (!architectureCacheContext) {
          return;
        }
        architectureCacheContext.clearRect(0, 0, WIDTH, HEIGHT);
        drawArchitecture(architectureCacheContext);
      }

      function cacheCourseLayer() {
        if (!courseCacheContext) {
          return;
        }
        courseCacheContext.clearRect(0, 0, WIDTH, HEIGHT);
        drawScaffolding(courseCacheContext);
        drawCoursePlatforms(courseCacheContext);
      }

      function ensureAudioContext() {
        if (!audioContext) {
          const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextConstructor) {
            setAudioStatus("Audio unavailable");
            muteButton.disabled = true;
            volumeControl.disabled = true;
            menuAudioMute.disabled = true;
            menuVolumeControl.disabled = true;
            return null;
          }

          try {
            audioContext = new AudioContextConstructor();
            masterGain = audioContext.createGain();
            masterGain.gain.value = state.audio.muted ? 0 : state.audio.volume;
            masterGain.connect(audioContext.destination);
          } catch (error) {
            audioContext = null;
            masterGain = null;
            setAudioStatus("Audio unavailable");
            muteButton.disabled = true;
            volumeControl.disabled = true;
            menuAudioMute.disabled = true;
            menuVolumeControl.disabled = true;
            console.error("Web Audio could not be initialized.", error);
            return null;
          }
        }

        if (audioContext.state === "suspended") {
          setAudioStatus(state.audio.muted ? "Muted" : "Starting audio");
          audioContext.resume().then(() => {
            updateAudioControls();
          }).catch((error) => {
            setAudioStatus("Audio paused");
            console.error("Web Audio could not be resumed.", error);
          });
        } else {
          setAudioStatus(state.audio.muted ? "Muted" : "Audio on");
        }
        return audioContext;
      }

      function setAudioStatus(message) {
        audioStatus.textContent = message;
        menuAudioStatus.textContent = message;
      }

      function updateAudioControls() {
        muteButton.textContent = state.audio.muted ? "Unmute" : "Mute";
        muteButton.setAttribute("aria-pressed", String(state.audio.muted));
        menuAudioMute.textContent = state.audio.muted ? "Unmute" : "Mute";
        menuAudioMute.setAttribute("aria-pressed", String(state.audio.muted));
        volumeControl.value = String(state.audio.volume);
        menuVolumeControl.value = String(state.audio.volume);
        setAudioStatus(state.audio.muted
          ? "Muted"
          : audioContext && audioContext.state === "running" ? "Audio on" : audioContext ? "Starting audio" : "Audio ready");
        if (masterGain && audioContext) {
          const targetVolume = state.audio.muted ? 0 : state.audio.volume;
          masterGain.gain.setTargetAtTime(targetVolume, audioContext.currentTime, 0.02);
        }
      }

      function playTone(frequency, duration, waveform, peakVolume, delay, endFrequency) {
        if (state.audio.muted) {
          return;
        }
        const audio = ensureAudioContext();
        if (!audio) {
          return;
        }

        const startTime = audio.currentTime + delay;
        const oscillator = audio.createOscillator();
        const envelope = audio.createGain();
        oscillator.type = waveform;
        oscillator.frequency.setValueAtTime(frequency, startTime);
        if (endFrequency !== frequency) {
          oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration * 0.7);
        }
        envelope.gain.setValueAtTime(0.0001, startTime);
        envelope.gain.exponentialRampToValueAtTime(peakVolume, startTime + 0.015);
        envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        oscillator.connect(envelope);
        envelope.connect(masterGain);
        oscillator.addEventListener("ended", () => {
          oscillator.disconnect();
          envelope.disconnect();
        }, { once: true });
        oscillator.start(startTime);
        oscillator.stop(startTime + duration + 0.02);
      }

      function playBellTone(frequency) {
        playTone(frequency, 0.72, "sine", 0.2, 0, frequency);
        playTone(frequency * 2.76, 0.38, "sine", 0.045, 0, frequency * 2.76);
      }

      function playFootstep() {
        playTone(105, 0.075, "triangle", 0.12, 0, 82);
        playTone(188, 0.04, "sine", 0.035, 0, 150);
      }

      function playJumpSound() {
        playTone(210, 0.2, "triangle", 0.13, 0, 390);
      }

      function playMosaicSound(activated) {
        if (activated) {
          [523.25, 659.25, 783.99].forEach((frequency, index) => {
            playTone(frequency, 0.28, "sine", 0.1, index * 0.07, frequency);
          });
        } else {
          playTone(392, 0.16, "sine", 0.08, 0, 293.66);
        }
      }

      function playGateUnlockSound() {
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          playTone(frequency, 0.48, "sine", 0.13, index * 0.12, frequency);
        });
      }

      function playPuzzleChord(notes) {
        for (const note of notes) {
          const bell = state.carillon.bells.find((item) => item.note === note);
          playTone(bell.frequency, 0.9, "sine", 0.11, 0, bell.frequency);
        }
      }

      function drawBackground(time) {
        const sky = context.createLinearGradient(0, 0, 0, HEIGHT);
        sky.addColorStop(0, "#2a2520");
        sky.addColorStop(0.55, "#62513c");
        sky.addColorStop(1, "#30271e");
        context.fillStyle = sky;
        context.fillRect(0, 0, WIDTH, HEIGHT);

        const glow = context.createRadialGradient(480, 275, 15, 480, 275, 490);
        glow.addColorStop(0, "rgba(255, 222, 158, 0.2)");
        glow.addColorStop(0.55, "rgba(190, 133, 71, 0.08)");
        glow.addColorStop(1, "rgba(22, 16, 12, 0.24)");
        context.fillStyle = glow;
        context.fillRect(0, 0, WIDTH, HEIGHT);

        for (let row = 0; row < 7; row += 1) {
          const y = 18 + row * 52;
          const stagger = row % 2 === 0 ? 0 : 44;
          for (let x = -44 + stagger; x < WIDTH; x += 88) {
            const shade = (row * 3 + Math.floor((x + 44) / 88)) % 3;
            context.fillStyle = [
              "rgba(227, 197, 149, 0.08)",
              "rgba(47, 37, 29, 0.09)",
              "rgba(255, 226, 179, 0.045)"
            ][shade];
            context.fillRect(x, y, 87, 51);
            context.strokeStyle = "rgba(31, 24, 19, 0.3)";
            context.lineWidth = 1;
            context.strokeRect(x, y, 87, 51);
          }
        }

        drawSideWindows(time);
        drawAmbientLight(time);
      }

      function drawAmbientLight(time) {
        const shimmer = 0.8 + Math.sin(time * 0.7) * 0.08;
        const rays = [
          [[424, 124], [457, 124], [690, 505], [315, 505]],
          [[493, 124], [523, 124], [790, 505], [445, 505]]
        ];

        for (const ray of rays) {
          const beam = context.createLinearGradient(0, 130, 0, GROUND_Y);
          beam.addColorStop(0, `rgba(255, 224, 162, ${0.025 * shimmer})`);
          beam.addColorStop(0.65, `rgba(255, 216, 145, ${0.075 * shimmer})`);
          beam.addColorStop(1, "rgba(255, 218, 154, 0)");
          context.fillStyle = beam;
          context.beginPath();
          context.moveTo(ray[0][0], ray[0][1]);
          context.lineTo(ray[1][0], ray[1][1]);
          context.lineTo(ray[2][0], ray[2][1]);
          context.lineTo(ray[3][0], ray[3][1]);
          context.closePath();
          context.fill();
        }
      }

      function drawSideWindows(time) {
        for (const centerX of [112, 848]) {
          const top = 168;
          const bottom = 380;
          const halfWidth = 34;
          const pane = context.createLinearGradient(centerX, top, centerX, bottom);
          pane.addColorStop(0, "#83a9a0");
          pane.addColorStop(0.48, "#365f68");
          pane.addColorStop(1, "#b17d4b");

          context.save();
          context.beginPath();
          context.moveTo(centerX - halfWidth, bottom);
          context.lineTo(centerX - halfWidth, top + 44);
          context.quadraticCurveTo(centerX, top - 4, centerX + halfWidth, top + 44);
          context.lineTo(centerX + halfWidth, bottom);
          context.closePath();
          context.clip();
          context.fillStyle = pane;
          context.fillRect(centerX - halfWidth, top, halfWidth * 2, bottom - top);

          const colors = ["rgba(228, 185, 106, 0.55)", "rgba(95, 155, 148, 0.52)", "rgba(173, 90, 62, 0.42)"];
          for (let row = 0; row < 5; row += 1) {
            for (let column = 0; column < 3; column += 1) {
              context.fillStyle = colors[(row + column) % colors.length];
              context.beginPath();
              context.moveTo(centerX - 28 + column * 20, top + 26 + row * 34);
              context.lineTo(centerX - 18 + column * 20, top + 19 + row * 34);
              context.lineTo(centerX - 8 + column * 20, top + 26 + row * 34);
              context.lineTo(centerX - 18 + column * 20, top + 34 + row * 34);
              context.closePath();
              context.fill();
            }
          }

          context.strokeStyle = "rgba(238, 215, 164, 0.88)";
          context.lineWidth = 3;
          context.beginPath();
          context.moveTo(centerX, top + 18);
          context.lineTo(centerX, bottom);
          context.moveTo(centerX - halfWidth, 278);
          context.lineTo(centerX + halfWidth, 278);
          context.stroke();
          context.restore();

          context.strokeStyle = "rgba(37, 27, 20, 0.8)";
          context.lineWidth = 8;
          context.beginPath();
          context.moveTo(centerX - halfWidth, bottom);
          context.lineTo(centerX - halfWidth, top + 44);
          context.quadraticCurveTo(centerX, top - 4, centerX + halfWidth, top + 44);
          context.lineTo(centerX + halfWidth, bottom);
          context.stroke();

          const glow = context.createRadialGradient(centerX, 275, 4, centerX, 275, 100);
          glow.addColorStop(0, `rgba(255, 205, 123, ${0.13 + Math.sin(time + centerX) * 0.025})`);
          glow.addColorStop(1, "rgba(255, 205, 123, 0)");
          context.fillStyle = glow;
          context.fillRect(centerX - 100, 175, 200, 200);
        }
      }

      function drawLantern(time) {
        const glow = context.createRadialGradient(480, 73, 4, 480, 73, 88);
        glow.addColorStop(0, "rgba(255, 240, 197, 0.56)");
        glow.addColorStop(0.35, "rgba(255, 215, 137, 0.22)");
        glow.addColorStop(1, "rgba(255, 215, 137, 0)");
        context.fillStyle = glow;
        context.fillRect(390, 0, 180, 170);

        context.save();
        context.translate(480, 73);
        context.rotate(Math.sin(time * 0.35) * 0.012);
        context.fillStyle = "#604632";
        context.beginPath();
        context.arc(0, 0, 43, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#d5b879";
        context.beginPath();
        context.arc(0, 0, 37, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#283d42";
        context.beginPath();
        context.arc(0, 0, 29, 0, Math.PI * 2);
        context.fill();

        const glassColors = ["#d9aa62", "#51817a", "#b35f46", "#8497a0", "#e7d09a", "#4b6873"];
        for (let panel = 0; panel < 12; panel += 1) {
          const start = (panel * Math.PI) / 6;
          context.fillStyle = glassColors[panel % glassColors.length];
          context.beginPath();
          context.moveTo(0, 0);
          context.arc(0, 0, 24, start, start + Math.PI / 6);
          context.closePath();
          context.fill();
          context.strokeStyle = "rgba(246, 220, 165, 0.76)";
          context.lineWidth = 1;
          context.stroke();
        }

        context.fillStyle = "#f4d895";
        context.beginPath();
        context.arc(0, 0, 6, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      function drawDrumMosaic() {
        const top = 375;
        const height = 50;
        context.fillStyle = "#4a3024";
        context.fillRect(88, top, 784, height);

        context.save();
        context.beginPath();
        context.rect(88, top, 784, height);
        context.clip();
        const tileColors = ["#426a68", "#c19a55", "#9d5940", "#627c83", "#dfc68b"];
        for (let x = 92; x < 874; x += 24) {
          for (let row = 0; row < 2; row += 1) {
            const centerX = x + (row % 2) * 12;
            const centerY = top + 12 + row * 25;
            context.fillStyle = tileColors[Math.floor(x / 24 + row * 2) % tileColors.length];
            context.beginPath();
            context.moveTo(centerX, centerY - 10);
            context.lineTo(centerX + 10, centerY);
            context.lineTo(centerX, centerY + 10);
            context.lineTo(centerX - 10, centerY);
            context.closePath();
            context.fill();
            context.strokeStyle = "rgba(245, 220, 168, 0.68)";
            context.lineWidth = 1;
            context.stroke();
            context.fillStyle = "#f0d99e";
            context.beginPath();
            context.arc(centerX, centerY, 2.2, 0, Math.PI * 2);
            context.fill();
          }
        }
        context.restore();

        context.strokeStyle = "#d0ad67";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(88, top);
        context.lineTo(872, top);
        context.moveTo(88, top + height);
        context.lineTo(872, top + height);
        context.stroke();
      }

      function drawColumn(targetContext, x, top, width) {
        const bottom = GROUND_Y;
        const capitalWidth = width + 28;
        const stone = targetContext.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
        stone.addColorStop(0, "#786047");
        stone.addColorStop(0.2, "#c2a77a");
        stone.addColorStop(0.5, "#e0c99a");
        stone.addColorStop(0.78, "#ad8d62");
        stone.addColorStop(1, "#614a34");

        targetContext.fillStyle = "rgba(23, 16, 11, 0.35)";
        targetContext.fillRect(x - capitalWidth / 2 + 8, top + 7, capitalWidth, bottom - top);
        targetContext.fillStyle = stone;
        targetContext.fillRect(x - width / 2, top + 28, width, bottom - top - 48);

        targetContext.fillStyle = "#b99b6d";
        targetContext.fillRect(x - capitalWidth / 2, top + 14, capitalWidth, 17);
        targetContext.fillRect(x - capitalWidth / 2 - 4, top + 31, capitalWidth + 8, 8);
        targetContext.fillRect(x - capitalWidth / 2 - 5, bottom - 24, capitalWidth + 10, 14);
        targetContext.fillStyle = "#5b4430";
        targetContext.fillRect(x - capitalWidth / 2 - 10, bottom - 10, capitalWidth + 20, 10);

        for (let flute = -2; flute <= 2; flute += 1) {
          const fluteX = x + flute * (width / 6);
          targetContext.strokeStyle = flute % 2 === 0
            ? "rgba(244, 220, 174, 0.58)"
            : "rgba(78, 56, 38, 0.35)";
          targetContext.lineWidth = 2;
          targetContext.beginPath();
          targetContext.moveTo(fluteX, top + 38);
          targetContext.lineTo(fluteX, bottom - 28);
          targetContext.stroke();
        }

        targetContext.strokeStyle = "rgba(74, 52, 34, 0.64)";
        targetContext.lineWidth = 1;
        targetContext.beginPath();
        targetContext.moveTo(x - capitalWidth / 2, top + 24);
        targetContext.lineTo(x + capitalWidth / 2, top + 24);
        targetContext.moveTo(x - capitalWidth / 2 - 4, bottom - 18);
        targetContext.lineTo(x + capitalWidth / 2 + 4, bottom - 18);
        targetContext.stroke();
      }

      function drawArchitecture(targetContext = context) {
        const arches = [
          [28, 230, 383, 185],
          [232, 728, 356, 151],
          [730, 932, 383, 185]
        ];

        for (const [left, right, baseY, controlY] of arches) {
          targetContext.strokeStyle = "rgba(44, 31, 22, 0.62)";
          targetContext.lineWidth = 31;
          targetContext.lineCap = "round";
          targetContext.beginPath();
          targetContext.moveTo(left, baseY);
          targetContext.bezierCurveTo(left, controlY, right, controlY, right, baseY);
          targetContext.stroke();

          targetContext.strokeStyle = "#aa8a5e";
          targetContext.lineWidth = 23;
          targetContext.beginPath();
          targetContext.moveTo(left, baseY);
          targetContext.bezierCurveTo(left, controlY, right, controlY, right, baseY);
          targetContext.stroke();

          targetContext.strokeStyle = "rgba(239, 211, 158, 0.56)";
          targetContext.lineWidth = 2;
          targetContext.beginPath();
          targetContext.moveTo(left, baseY - 7);
          targetContext.bezierCurveTo(left, controlY - 5, right, controlY - 5, right, baseY - 7);
          targetContext.stroke();
        }

        drawColumn(targetContext, 63, 346, 34);
        drawColumn(targetContext, 245, 330, 40);
        drawColumn(targetContext, 715, 330, 40);
        drawColumn(targetContext, 897, 346, 34);
      }

      function drawScaffolding(targetContext = context) {
        const sections = [[14, 177], [783, 946]];
        for (const [left, right] of sections) {
          const levels = [282, 365, 449, 493];
          targetContext.lineCap = "square";
          targetContext.lineJoin = "round";
          targetContext.strokeStyle = "#3e2818";
          targetContext.lineWidth = 11;
          for (const x of [left + 14, left + 78, right - 14]) {
            targetContext.beginPath();
            targetContext.moveTo(x, 250);
            targetContext.lineTo(x, 501);
            targetContext.stroke();
          }

          targetContext.strokeStyle = "#9a6738";
          targetContext.lineWidth = 7;
          for (const y of levels) {
            targetContext.beginPath();
            targetContext.moveTo(left, y);
            targetContext.lineTo(right, y);
            targetContext.stroke();
          }

          targetContext.lineWidth = 6;
          for (const [x1, x2] of [[left + 16, left + 78], [left + 78, right - 16]]) {
            targetContext.beginPath();
            targetContext.moveTo(x1, 286);
            targetContext.lineTo(x2, 360);
            targetContext.moveTo(x2, 370);
            targetContext.lineTo(x1, 445);
            targetContext.stroke();
          }

          for (const y of [277, 360, 444]) {
            targetContext.fillStyle = "#b3834d";
            targetContext.fillRect(left - 2, y - 5, right - left + 4, 10);
            targetContext.strokeStyle = "rgba(51, 32, 18, 0.7)";
            targetContext.lineWidth = 1;
            targetContext.beginPath();
            targetContext.moveTo(left, y + 1);
            targetContext.lineTo(right, y + 1);
            targetContext.stroke();
          }

          targetContext.fillStyle = "#d0a265";
          for (const x of [left + 14, left + 78, right - 14]) {
            for (const y of levels) {
              targetContext.beginPath();
              targetContext.arc(x, y, 2.3, 0, Math.PI * 2);
              targetContext.fill();
            }
          }
        }
      }

      function drawCoursePlatforms(targetContext = context) {
        if (state.stage.number === 3) {
          drawShatteredPlatforms(targetContext);
          return;
        }

        for (const platform of state.environment.coursePlatforms) {
          const wood = targetContext.createLinearGradient(0, platform.y, 0, platform.y + platform.height);
          wood.addColorStop(0, "#c18a4d");
          wood.addColorStop(0.35, "#9a6337");
          wood.addColorStop(1, "#59381f");

          targetContext.fillStyle = "rgba(25, 16, 10, 0.4)";
          targetContext.fillRect(platform.x + 3, platform.y + platform.height, platform.width, 4);
          targetContext.fillStyle = "#57391f";
          targetContext.fillRect(platform.x, platform.y + 5, platform.width, platform.height - 5);
          targetContext.fillStyle = wood;
          targetContext.fillRect(platform.x, platform.y, platform.width, platform.height - 3);

          for (let boardX = platform.x; boardX < platform.x + platform.width; boardX += 31) {
            const boardWidth = Math.min(29, platform.x + platform.width - boardX);
            targetContext.strokeStyle = "rgba(69, 42, 23, 0.65)";
            targetContext.lineWidth = 1;
            targetContext.strokeRect(boardX + 0.5, platform.y + 1, boardWidth - 1, platform.height - 4);
            targetContext.strokeStyle = "rgba(242, 192, 120, 0.42)";
            targetContext.beginPath();
            targetContext.moveTo(boardX + 3, platform.y + 2);
            targetContext.lineTo(boardX + boardWidth - 4, platform.y + 2);
            targetContext.stroke();
          }

          targetContext.fillStyle = "#e0b56d";
          for (const nailX of [platform.x + 6, platform.x + platform.width - 6]) {
            targetContext.beginPath();
            targetContext.arc(nailX, platform.y + 6, 1.5, 0, Math.PI * 2);
            targetContext.fill();
          }

          targetContext.fillStyle = "#684324";
          targetContext.beginPath();
          targetContext.moveTo(platform.x + 8, platform.y + platform.height - 1);
          targetContext.lineTo(platform.x + 20, platform.y + platform.height - 1);
          targetContext.lineTo(platform.x + 13, platform.y + platform.height + 8);
          targetContext.closePath();
          targetContext.moveTo(platform.x + platform.width - 8, platform.y + platform.height - 1);
          targetContext.lineTo(platform.x + platform.width - 20, platform.y + platform.height - 1);
          targetContext.lineTo(platform.x + platform.width - 13, platform.y + platform.height + 8);
          targetContext.closePath();
          targetContext.fill();
        }
      }

      function drawShatteredPlatforms(targetContext) {
        for (const [index, platform] of state.environment.coursePlatforms.entries()) {
          const x = Math.round(platform.x);
          const y = Math.round(platform.y);
          const width = Math.round(platform.width);
          const braceHeight = index % 2 === 0 ? 28 : 18;

          targetContext.fillStyle = "rgba(22, 14, 9, 0.55)";
          targetContext.fillRect(x + 5, y + 11, width - 2, 8);

          if (index % 2 === 0) {
            targetContext.fillStyle = "#38251a";
            targetContext.fillRect(x + 12, y + 9, 9, braceHeight);
            targetContext.fillRect(x + width - 21, y + 9, 9, braceHeight);
            targetContext.fillRect(x + 15, y + 16, width - 30, 7);
            targetContext.fillStyle = "#a36e3c";
            targetContext.fillRect(x + 14, y + 10, 4, braceHeight - 2);
            targetContext.fillRect(x + width - 19, y + 10, 4, braceHeight - 2);
            targetContext.fillRect(x + 18, y + 17, width - 36, 3);
            targetContext.fillStyle = "#d1a263";
            targetContext.fillRect(x + 16, y + 12, 2, 2);
            targetContext.fillRect(x + width - 18, y + 12, 2, 2);
          } else {
            targetContext.fillStyle = "#3e291b";
            targetContext.fillRect(x + 8, y + 9, width - 16, 6);
            targetContext.fillStyle = "#98643a";
            targetContext.fillRect(x + 10, y + 10, width - 20, 3);
            targetContext.fillStyle = "#c18a4d";
            targetContext.fillRect(x + 16, y + 14, 3, 10);
            targetContext.fillRect(x + width - 19, y + 14, 3, 10);
          }

          targetContext.fillStyle = "#40372e";
          targetContext.fillRect(x + 3, y + 4, width - 6, 9);
          targetContext.fillStyle = "#81715c";
          targetContext.fillRect(x + 6, y + 1, width - 12, 8);
          targetContext.fillStyle = "#9c896d";
          targetContext.fillRect(x + 11, y, Math.max(12, Math.floor(width * 0.3)), 4);
          targetContext.fillRect(x + Math.floor(width * 0.58), y, Math.max(14, Math.floor(width * 0.27)), 3);

          const chipX = x + Math.floor(width * 0.43);
          targetContext.fillStyle = "#514638";
          targetContext.fillRect(chipX, y + 1, 7, 4);
          targetContext.fillRect(chipX + 5, y + 1, 5, 2);
          targetContext.fillStyle = "#a28e70";
          targetContext.fillRect(chipX + 1, y + 1, 3, 2);

          targetContext.fillStyle = "#b39d7b";
          targetContext.fillRect(x + 8, y + 2, 3, 2);
          targetContext.fillRect(x + Math.floor(width * 0.34), y + 5, 5, 2);
          targetContext.fillRect(x + Math.floor(width * 0.73), y + 4, 4, 2);
          targetContext.fillStyle = "#5f5345";
          targetContext.fillRect(x + 6, y + 9, 8, 3);
          targetContext.fillRect(x + width - 17, y + 8, 11, 4);

          targetContext.strokeStyle = "#302a23";
          targetContext.lineWidth = 2;
          targetContext.beginPath();
          targetContext.moveTo(x + Math.floor(width * 0.28), y + 2);
          targetContext.lineTo(x + Math.floor(width * 0.34), y + 6);
          targetContext.lineTo(x + Math.floor(width * 0.31), y + 10);
          targetContext.moveTo(x + Math.floor(width * 0.72), y + 3);
          targetContext.lineTo(x + Math.floor(width * 0.68), y + 6);
          targetContext.lineTo(x + Math.floor(width * 0.75), y + 9);
          targetContext.stroke();

          for (const rubbleOffset of [18, Math.floor(width * 0.48), width - 28]) {
            const rubbleX = x + rubbleOffset;
            targetContext.fillStyle = "#645746";
            targetContext.fillRect(rubbleX, y + 14, 7, 4);
            targetContext.fillStyle = "#a18d6f";
            targetContext.fillRect(rubbleX + 2, y + 12, 4, 3);
            targetContext.fillStyle = "#42382d";
            targetContext.fillRect(rubbleX + 1, y + 18, 8, 2);
          }
        }
      }

      function drawCarillonConnections() {
        const bells = state.carillon.bells;
        context.save();
        for (const connection of state.carillon.connections) {
          const from = bells.find((bell) => bell.id === connection.from);
          const to = bells.find((bell) => bell.id === connection.to);
          const resonating = from.activated || to.activated || from.pulse > 0 || to.pulse > 0;
          context.strokeStyle = resonating
            ? "rgba(134, 244, 216, 0.72)"
            : "rgba(244, 217, 168, 0.24)";
          context.lineWidth = resonating ? 2 : 1;
          context.beginPath();
          context.moveTo(from.x, from.y - 18);
          context.quadraticCurveTo(
            (from.x + to.x) / 2,
            Math.min(from.y, to.y) - 42,
            to.x,
            to.y - 18
          );
          context.stroke();
        }
        context.restore();
      }

      function drawBells(time) {
        const nearbyTarget = findNearestInteractionTarget();
        for (const bell of state.carillon.bells) {
          if (bell.vibration > 0) {
            context.save();
            context.lineWidth = 1.5;
            context.strokeStyle = bell.accent;
            for (let ring = 0; ring < 2; ring += 1) {
              const progress = Math.min(1, (1 - bell.vibration) * 1.35 + ring * 0.38);
              const alpha = bell.vibration * (1 - progress) * 0.72;
              if (alpha <= 0) {
                continue;
              }
              context.globalAlpha = alpha;
              context.beginPath();
              context.ellipse(
                bell.x,
                bell.y - 5,
                17 + progress * 43,
                9 + progress * 23,
                0,
                0,
                Math.PI * 2
              );
              context.stroke();
            }
            context.restore();
          }

          const glowStrength = (bell.activated ? 0.3 : 0) + bell.pulse * 0.42;
          if (glowStrength > 0) {
            const glow = context.createRadialGradient(bell.x, bell.y - 5, 2, bell.x, bell.y - 5, 48);
            glow.addColorStop(0, `rgba(255, 234, 173, ${glowStrength})`);
            glow.addColorStop(1, "rgba(255, 224, 153, 0)");
            context.fillStyle = glow;
            context.fillRect(bell.x - 50, bell.y - 55, 100, 100);
          }

          context.save();
          context.translate(bell.x, bell.y);
          context.rotate(Math.sin(time * 38 + bell.x) * bell.vibration * 0.2);
          context.scale(bell.scale, bell.scale);

          context.strokeStyle = "#4c3824";
          context.lineWidth = 3;
          context.beginPath();
          context.moveTo(0, -70);
          context.lineTo(0, -36);
          context.stroke();

          context.strokeStyle = bell.activated ? bell.accent : "#d7b772";
          context.lineWidth = 5;
          context.beginPath();
          context.moveTo(-14, -38);
          context.quadraticCurveTo(0, -48, 14, -38);
          context.stroke();

          const brass = context.createLinearGradient(-24, 0, 24, 0);
          brass.addColorStop(0, "#795323");
          brass.addColorStop(0.28, bell.activated ? bell.accent : "#e7c56e");
          brass.addColorStop(0.62, bell.activated ? "#fff6cf" : "#fff0a8");
          brass.addColorStop(1, "#805a27");
          context.fillStyle = brass;
          context.beginPath();
          context.moveTo(-12, -37);
          context.quadraticCurveTo(-15, -12, -24, 9);
          context.quadraticCurveTo(0, 19, 24, 9);
          context.quadraticCurveTo(15, -12, 12, -37);
          context.closePath();
          context.fill();

          context.strokeStyle = "rgba(255, 238, 173, 0.88)";
          context.lineWidth = 2;
          context.beginPath();
          context.moveTo(-23, 8);
          context.quadraticCurveTo(0, 17, 23, 8);
          context.stroke();
          context.fillStyle = "#4b3520";
          context.beginPath();
          context.ellipse(Math.sin(time * 1.4 + bell.x) * 2, 12, 4, 7, 0, 0, Math.PI * 2);
          context.fill();
          context.restore();

          context.font = "bold 10px 'Segoe UI', Arial, sans-serif";
          context.textAlign = "center";
          context.lineWidth = 3;
          context.strokeStyle = "rgba(35, 27, 20, 0.9)";
          context.strokeText(bell.note, bell.x, bell.y - 61);
          context.fillStyle = bell.activated ? bell.accent : "#f0dfc0";
          context.fillText(bell.note, bell.x, bell.y - 61);
          context.textAlign = "start";

          if (nearbyTarget && nearbyTarget.kind === "bell" && nearbyTarget.item === bell) {
            context.fillStyle = "rgba(31, 24, 18, 0.88)";
            context.beginPath();
            context.roundRect(bell.x - 10, bell.y - 81, 20, 14, 4);
            context.fill();
            context.fillStyle = "#ffe5aa";
            context.font = "bold 9px 'Segoe UI', Arial, sans-serif";
            context.textAlign = "center";
            context.fillText("E", bell.x, bell.y - 71);
            context.textAlign = "start";
          }
        }
      }

      function formatTime(seconds) {
        const totalSeconds = Math.floor(Math.max(0, seconds));
        const minutes = Math.floor(totalSeconds / 60);
        const remainder = String(totalSeconds % 60).padStart(2, "0");
        return `${String(minutes).padStart(2, "0")}:${remainder}`;
      }

      function showHudMessage(message, tone = "info") {
        hudMessage.textContent = message;
        hudMessage.dataset.tone = tone;
        if (typeof hudMessage.animate === "function" &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          for (const animation of hudMessage.getAnimations()) {
            animation.cancel();
          }
          hudMessage.animate(
            [
              { opacity: 0, transform: "translateY(4px)" },
              { opacity: 1, transform: "translateY(0)", offset: 0.14 },
              { opacity: 1, transform: "translateY(0)", offset: 0.82 },
              { opacity: 0, transform: "translateY(-2px)" }
            ],
            { duration: 3200, easing: "ease-out", fill: "forwards" }
          );
        }
      }

      function animateHudScore() {
        if (typeof hudScore.animate === "function" &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          hudScore.animate(
            [
              { transform: "scale(1)", color: "#fff0c7" },
              { transform: "scale(1.16)", color: "#a5edc7", offset: 0.45 },
              { transform: "scale(1)", color: "#fff0c7" }
            ],
            { duration: 520, easing: "ease-out" }
          );
        }
      }

      function setHudText(element, text) {
        if (element.textContent !== text) {
          element.textContent = text;
        }
      }

      function setProgressNotice(message, tone = "info") {
        state.progress.notice = message;
        stageSaveStatus.textContent = message;
        if (tone === "warning") {
          showHudMessage(message, "warning");
        }
      }

      function loadProgress() {
        let savedProgress;
        try {
          savedProgress = window.localStorage.getItem(STAGE_PROGRESS_KEY);
        } catch (error) {
          state.progress.storageAvailable = false;
          setProgressNotice("Local progress storage is unavailable; this run will not persist.", "warning");
          return;
        }

        if (savedProgress === null) {
          return;
        }

        let parsed;
        try {
          parsed = JSON.parse(savedProgress);
        } catch (error) {
          setProgressNotice("Saved progress was unreadable; starting with Stage 01.", "warning");
          return;
        }

        if (!parsed || typeof parsed !== "object" || parsed.version !== 1 ||
            !Array.isArray(parsed.unlockedStages) || !Array.isArray(parsed.completedStages)) {
          setProgressNotice("Saved progress was invalid; starting with Stage 01.", "warning");
          return;
        }

        const validStageId = (id) => Number.isInteger(id) && id >= 1 && id <= STAGE_DEFINITIONS.length;
        const validUnlocked = parsed.unlockedStages.filter(validStageId);
        const validCompleted = parsed.completedStages.filter(validStageId);
        const completedSet = new Set(validCompleted);
        const completedStages = [];
        for (let id = 1; id <= STAGE_DEFINITIONS.length && completedSet.has(id); id += 1) {
          completedStages.push(id);
        }

        const unlockedStages = Array.from(
          { length: Math.min(completedStages.length + 1, STAGE_DEFINITIONS.length) },
          (_, index) => index + 1
        );
        const expectedCompleted = completedStages.join(",");
        const expectedUnlocked = unlockedStages.join(",");
        const savedCompleted = Array.from(new Set(validCompleted)).sort((a, b) => a - b).join(",");
        const savedUnlocked = Array.from(new Set(validUnlocked)).sort((a, b) => a - b).join(",");
        const hasInvalidIds = validUnlocked.length !== parsed.unlockedStages.length ||
          validCompleted.length !== parsed.completedStages.length ||
          new Set(validUnlocked).size !== validUnlocked.length ||
          new Set(validCompleted).size !== validCompleted.length;
        const wasRepaired = hasInvalidIds || savedCompleted !== expectedCompleted || savedUnlocked !== expectedUnlocked;

        state.progress.unlockedStages = unlockedStages;
        state.progress.completedStages = completedStages;
        if (wasRepaired) {
          setProgressNotice("Saved progress contained invalid stage IDs and was repaired.", "warning");
        }
      }

      function saveProgress() {
        const progressData = {
          version: 1,
          unlockedStages: state.progress.unlockedStages,
          completedStages: state.progress.completedStages
        };
        try {
          window.localStorage.setItem(STAGE_PROGRESS_KEY, JSON.stringify(progressData));
          state.progress.storageAvailable = true;
          state.progress.notice = "Progress is saved on this device.";
        } catch (error) {
          state.progress.storageAvailable = false;
          setProgressNotice("Progress could not be saved on this device.", "warning");
        }
      }

      function renderStageSelector() {
        const completedStages = new Set(state.progress.completedStages);
        const unlockedStages = new Set(state.progress.unlockedStages);
        stageSummary.textContent =
          `${unlockedStages.size} of ${STAGE_DEFINITIONS.length} stages unlocked · ${completedStages.size} completed`;
        stageCurrentNumber.textContent = `CURRENT STAGE ${String(state.stage.number).padStart(2, "0")}`;
        stageCurrentTitle.textContent = state.stage.definition.title;
        stageCurrentDescription.textContent = state.stage.definition.description;
        stageToggle.textContent =
          `Stage ${String(state.stage.number).padStart(2, "0")} / ${String(STAGE_DEFINITIONS.length).padStart(2, "0")}`;
        stageGrid.replaceChildren();

        for (const definition of STAGE_DEFINITIONS) {
          const unlocked = unlockedStages.has(definition.id);
          const completed = completedStages.has(definition.id);
          const current = state.stage.number === definition.id;
          const card = document.createElement("button");
          card.type = "button";
          card.className = "stage-card";
          card.disabled = !unlocked;
          card.dataset.completed = String(completed);
          card.dataset.current = String(current);
          card.setAttribute(
            "aria-label",
            `Stage ${String(definition.id).padStart(2, "0")}: ${definition.title}. ${definition.description} ${completed ? "Completed" : unlocked ? "Unlocked" : "Locked"}.`
          );
          card.title = definition.description;

          const copy = document.createElement("span");
          copy.className = "stage-card-copy";
          const number = document.createElement("span");
          number.className = "stage-card-number";
          number.textContent = `STAGE ${String(definition.id).padStart(2, "0")}`;
          const title = document.createElement("span");
          title.className = "stage-card-title";
          title.textContent = definition.title;
          copy.append(number, title);

          const status = document.createElement("span");
          status.className = "stage-card-state";
          status.textContent = completed ? "COMPLETE" : unlocked ? current ? "CURRENT" : "PLAY" : "LOCKED";
          card.append(copy, status);
          card.addEventListener("click", () => loadStage(definition.id));
          stageGrid.append(card);
        }

        if (state.stage.completionNotice) {
          stageCurrentNumber.textContent = `LEVEL ${String(state.stage.number).padStart(2, "0")} COMPLETE`;
          stageCurrentDescription.textContent = state.stage.completionNotice;
        }

        stageSaveStatus.textContent = state.progress.notice ||
          (state.progress.storageAvailable
            ? "Progress is saved on this device."
            : "Local progress storage is unavailable.");
        stageToggle.setAttribute("aria-expanded", String(state.stage.selectorOpen));
      }

      function setStageSelectorOpen(open, returnFocus = true) {
        if (open && state.mode !== "playing") {
          return;
        }
        state.stage.selectorOpen = open;
        stageOverlay.hidden = !open;
        state.input.left = false;
        state.input.right = false;
        state.input.jumpQueued = false;
        state.input.interactQueued = false;
        if (open) {
          renderStageSelector();
          stageClose.focus();
        } else {
          stageToggle.setAttribute("aria-expanded", "false");
          if (returnFocus) {
            stageToggle.focus();
          }
        }
      }

      function loadStage(stageNumber) {
        const definition = STAGE_DEFINITIONS.find((stage) => stage.id === stageNumber);
        if (!definition || !state.progress.unlockedStages.includes(stageNumber)) {
          return;
        }

        state.stage.number = definition.id;
        state.stage.definition = definition;
        const stageLabel = `LEVEL ${String(definition.id).padStart(2, "0")} · ${definition.title.toUpperCase()}`;
        const stageNumberLabel = String(definition.id).padStart(2, "0");
        document.title = `The HARMONIC Dome - Level ${stageNumberLabel}: ${definition.title}`;
        headerNote.textContent = stageLabel;
        canvas.setAttribute(
          "aria-label",
          `The HARMONIC Dome, Level ${stageNumberLabel}: ${definition.title}. ${definition.description} Use A and D to move, Space to jump, and E to interact with nearby bells and mosaics.`
        );
        state.stage.scoreAtEntry = state.score;
        state.stage.completionPending = false;
        state.stage.completionNotice = "";
        state.stage.selectorOpen = false;
        stageOverlay.hidden = true;
        stageToggle.setAttribute("aria-expanded", "false");
        state.accumulator = 0;
        state.input.left = false;
        state.input.right = false;
        state.input.jumpQueued = false;
        state.input.interactQueued = false;

        const player = state.player;
        player.x = 480;
        player.y = GROUND_Y;
        player.spawnX = 480;
        player.spawnY = GROUND_Y;
        player.velocityY = 0;
        player.grounded = true;
        player.facing = 1;
        player.animationState = "idle";
        player.animationTime = 0;

        state.effects.count = 0;
        for (const [index, mosaic] of state.mosaics.entries()) {
          const baseDurations = BASE_PLASTER_DURATIONS[index];
          mosaic.activated = false;
          mosaic.pulse = 0;
          mosaic.plaster.stage = mosaic.plasterSurface ? "wet" : "dry";
          mosaic.plaster.timer = 0;
          mosaic.plaster.settingDuration = baseDurations.setting * definition.plasterScale;
          mosaic.plaster.progress = mosaic.plasterSurface ? 0 : 1;
          mosaic.plaster.transition = 0;
        }
        state.plaster.status = `${definition.title}: activate each seal mosaic before its lime plaster can set.`;

        const carillon = state.carillon;
        carillon.activeNotes = [];
        carillon.sequenceNotes = [];
        carillon.connections = BELL_CONNECTIONS.slice(0, Math.max(carillon.bells.length - 1, definition.connectionCount));
        carillon.puzzles = definition.puzzles.map((chordId) => ({
          name: CHORD_LIBRARY[chordId].name,
          notes: [...CHORD_LIBRARY[chordId].notes],
          sequence: CHORD_LIBRARY[chordId].sequence === true
        }));
        carillon.puzzleIndex = 0;
        carillon.puzzleDuration = definition.chordSeconds;
        carillon.puzzleTimer = definition.chordSeconds;
        carillon.feedback = "ready";
        carillon.feedbackTimer = 0;
        for (const bell of carillon.bells) {
          bell.activated = false;
          bell.pulse = 0;
          bell.vibration = 0;
        }
        state.audio.stepTimer = 0;

        state.gate.unlocked = false;
        state.gate.opening = false;
        state.gate.openProgress = 0;
        state.gate.pulse = 0;
        state.gate.waves = [];
        for (const object of state.environment.interactives) {
          object.activated = false;
          object.overlapping = false;
          object.pulse = 0;
        }

        createEnvironment();
        cacheCourseLayer();
        setPlasterStatus(state.plaster.status, false);
        updateChordStatus();
        updateGameHUD();
        renderStageSelector();
        stageToggle.focus();
        showHudMessage(`STAGE ${String(definition.id).padStart(2, "0")} · ${definition.title}`, "info");
      }

      function completeCurrentStage() {
        if (!state.stage.completionPending) {
          return;
        }
        state.stage.completionPending = false;
        const completionBonus = state.stage.definition.completionBonus || 0;
        if (completionBonus > 0) {
          state.score += completionBonus;
          animateHudScore();
        }
        const carillon = state.carillon;
        carillon.puzzleIndex = carillon.puzzles.length;
        carillon.feedback = "complete";
        carillon.feedbackTimer = 0;
        carillon.puzzleTimer = 0;
        carillon.activeNotes = [];
        carillon.sequenceNotes = [];
        for (const bell of carillon.bells) {
          bell.activated = false;
        }
        updateChordStatus();
        updateGameHUD();

        const completed = new Set(state.progress.completedStages);
        completed.add(state.stage.number);
        state.progress.completedStages = [...completed].sort((a, b) => a - b);
        if (state.stage.number < STAGE_DEFINITIONS.length) {
          state.progress.unlockedStages = Array.from(
            { length: Math.max(...state.progress.unlockedStages, state.stage.number + 1) },
            (_, index) => index + 1
          );
        }
        saveProgress();
        renderStageSelector();
        showHudMessage(
          !state.progress.storageAvailable
            ? "STAGE COMPLETE · LOCAL SAVE FAILED"
            : completionBonus > 0
              ? `LEVEL ${String(state.stage.number).padStart(2, "0")} COMPLETE · +${completionBonus} BONUS POINTS · LEVEL ${String(state.stage.number + 1).padStart(2, "0")} UNLOCKED`
            : state.stage.number === STAGE_DEFINITIONS.length
              ? "ALL TWENTY HARMONIES COMPLETE"
              : `STAGE ${String(state.stage.number).padStart(2, "0")} COMPLETE · NEXT STAGE UNLOCKED`,
          state.progress.storageAvailable ? "success" : "warning"
        );
        if (completionBonus > 0) {
          state.stage.completionNotice =
            `+${completionBonus} bonus points awarded. Level ${String(state.stage.number + 1).padStart(2, "0")} is unlocked.`;
        }
        setStageSelectorOpen(true, false);
      }

      function toggleStageSelector() {
        if (state.mode !== "playing") {
          return;
        }
        setStageSelectorOpen(!state.stage.selectorOpen);
      }

      function clearPlayerInput() {
        state.input.left = false;
        state.input.right = false;
        state.input.jumpQueued = false;
        state.input.interactQueued = false;
      }

      function updateMenuControls() {
        const highestUnlocked = Math.max(...state.progress.unlockedStages);
        const hasSavedProgress = highestUnlocked > 1 || state.progress.completedStages.length > 0;
        menuButtons.continue.disabled = !(state.session.active || hasSavedProgress);
        pauseToggle.disabled = state.mode !== "playing";
        stageToggle.disabled = state.mode !== "playing";
        menuProgressStatus.textContent = state.progress.notice ||
          (state.session.active
            ? `Session in progress · Stage ${String(state.stage.number).padStart(2, "0")} of 20`
            : hasSavedProgress
              ? `Saved progress · ${highestUnlocked} stages unlocked · ${state.progress.completedStages.length} completed`
              : "No saved progress yet · begin a new pilgrimage");
      }

      function showMenuScreen(screen) {
        if (menuCloseTimeout !== null) {
          window.clearTimeout(menuCloseTimeout);
          menuCloseTimeout = null;
        }
        menuOverlay.hidden = false;
        menuOverlay.inert = false;
        menuOverlay.removeAttribute("aria-hidden");
        menuOverlay.classList.remove("is-closing");
        for (const [screenName, element] of Object.entries(menuScreens)) {
          element.hidden = screenName !== screen;
        }
        state.menu.screen = screen;
        menuDialog.setAttribute("aria-labelledby", menuScreenTitles[screen]);
        updateMenuControls();
        const firstControl = menuScreens[screen].querySelector("button:not(:disabled), input:not(:disabled)");
        if (firstControl) {
          firstControl.focus();
        }
      }

      function closeMenuOverlay() {
        menuOverlay.classList.add("is-closing");
        menuOverlay.inert = true;
        menuOverlay.setAttribute("aria-hidden", "true");
        state.menu.screen = "closed";
        if (menuCloseTimeout !== null) {
          window.clearTimeout(menuCloseTimeout);
        }
        menuCloseTimeout = window.setTimeout(() => {
          menuOverlay.hidden = true;
          menuCloseTimeout = null;
        }, 240);
        updateMenuControls();
        pauseToggle.focus();
      }

      function openMenuSubscreen(screen) {
        state.menu.returnScreen = state.menu.screen;
        state.menu.returnMode = state.mode;
        showMenuScreen(screen);
      }

      function returnFromMenuSubscreen() {
        state.mode = state.menu.returnMode;
        showMenuScreen(state.menu.returnScreen);
      }

      function startNewGame() {
        setStageSelectorOpen(false, false);
        state.mode = "playing";
        state.session.active = true;
        state.score = 0;
        state.elapsed = 0;
        state.accumulator = 0;
        loadStage(1);
        closeMenuOverlay();
        showHudMessage("THE PILGRIMAGE BEGINS · FOLLOW THE TARGET NOTES", "info");
      }

      function continueGame() {
        if (state.session.active) {
          state.mode = "playing";
          state.accumulator = 0;
          closeMenuOverlay();
          return;
        }
        const highestUnlocked = Math.max(...state.progress.unlockedStages);
        state.mode = "playing";
        state.session.active = true;
        state.score = 0;
        state.elapsed = 0;
        state.accumulator = 0;
        loadStage(highestUnlocked);
        closeMenuOverlay();
      }

      function resumeGame() {
        if (state.mode !== "paused") {
          return;
        }
        state.mode = "playing";
        state.session.active = true;
        state.accumulator = 0;
        closeMenuOverlay();
      }

      function restartCurrentStage() {
        if (state.mode !== "paused") {
          return;
        }
        const stageNumber = state.stage.number;
        state.score = state.stage.scoreAtEntry;
        state.mode = "playing";
        state.session.active = true;
        state.accumulator = 0;
        loadStage(stageNumber);
        closeMenuOverlay();
        showHudMessage(`STAGE ${String(stageNumber).padStart(2, "0")} RESTARTED`, "info");
      }

      function openPauseMenu() {
        if (state.mode !== "playing") {
          return;
        }
        if (state.stage.selectorOpen) {
          setStageSelectorOpen(false, false);
        }
        state.mode = "paused";
        clearPlayerInput();
        state.accumulator = 0;
        showMenuScreen("pause");
      }

      function returnToMainMenu() {
        if (state.stage.selectorOpen) {
          setStageSelectorOpen(false, false);
        }
        state.mode = "menu";
        clearPlayerInput();
        state.accumulator = 0;
        showMenuScreen("main");
      }

      function getPlasterRequirementProgress() {
        const required = state.stage.definition.plasterRequired;
        const completed = state.mosaics
          .slice(0, required)
          .filter((mosaic) => mosaic.activated && mosaic.plaster.stage === "dry")
          .length;
        return { required, completed };
      }

      function updateGameHUD() {
        const carillon = state.carillon;
        const puzzle = carillon.puzzles[carillon.puzzleIndex];
        const hasPuzzle = Boolean(puzzle);
        const scoreText = String(state.score).padStart(6, "0");
        const elapsedText = formatTime(state.elapsed);
        setHudText(hudScore, scoreText);
        setHudText(hudElapsed, elapsedText);

        setHudText(hudProgressCount, hasPuzzle
          ? `${String(carillon.puzzleIndex + 1).padStart(2, "0")} / ${String(carillon.puzzles.length).padStart(2, "0")}`
          : `${String(carillon.puzzles.length).padStart(2, "0")} / ${String(carillon.puzzles.length).padStart(2, "0")}`);
        setHudText(hudPuzzleTitle, puzzle ? puzzle.name : "All harmonies complete");
        setHudText(hudTarget, puzzle
          ? puzzle.sequence ? puzzle.notes.join(" → ") : puzzle.notes.join(" + ")
          : "Gate passage earned");
        for (const [index, pip] of hudPips.entries()) {
          pip.hidden = index >= carillon.puzzles.length;
          pip.classList.toggle("is-complete", index < carillon.puzzleIndex);
          pip.classList.toggle("is-current", hasPuzzle && index === carillon.puzzleIndex);
        }

        setHudText(hudTimer, hasPuzzle ? formatTime(carillon.puzzleTimer) : "--:--");
        hudTimer.dataset.urgent = String(hasPuzzle && carillon.puzzleTimer <= 10);
        hudTimerFill.style.transform = `scaleX(${hasPuzzle
          ? Math.max(0, Math.min(1, carillon.puzzleTimer / carillon.puzzleDuration))
          : 0})`;

        for (const chip of hudNoteChips) {
          const active = carillon.activeNotes.includes(chip.dataset.note);
          chip.classList.toggle("is-active", active);
          const label = `${chip.dataset.note} ${active ? "active" : "inactive"}`;
          if (chip.getAttribute("aria-label") !== label) {
            chip.setAttribute("aria-label", label);
          }
        }

        const gateState = state.gate.unlocked ? "unlocked" : state.gate.opening ? "opening" : "locked";
        if (hudGate.dataset.state !== gateState) {
          hudGate.dataset.state = gateState;
        }
        setHudText(hudGate, state.gate.unlocked ? "Passage open" : state.gate.opening ? "Resonating" : "Sealed");
        const activatedMosaics = state.mosaics.filter((mosaic) => mosaic.activated).length;
        setHudText(hudMosaicCount, `${activatedMosaics} / ${state.mosaics.length}`);

        for (const readout of hudPlasterItems) {
          const item = readout.element;
          const mosaic = state.mosaics.find((candidate) => candidate.id === readout.mosaicId);
          if (!mosaic) {
            continue;
          }

          const plaster = mosaic.plaster;
          const value = plaster.stage === "setting"
            ? `setting ${Math.round(plaster.progress * 100)}%`
            : plaster.stage;
          if (item.dataset.stage !== plaster.stage) {
            item.dataset.stage = plaster.stage;
          }
          setHudText(readout.value, value);
          readout.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, plaster.progress))})`;
          const label = `${mosaic.id} plaster ${plaster.stage}${plaster.stage === "setting" ? `, ${Math.round(plaster.progress * 100)} percent set, ${plaster.timer.toFixed(1)} seconds remaining` : ""}`;
          if (item.getAttribute("aria-label") !== label) {
            item.setAttribute("aria-label", label);
          }
        }

        setHudText(hudPlayerPosition, `X ${Math.round(state.player.x)}  Y ${Math.round(state.player.y)}`);
        const plasterProgress = getPlasterRequirementProgress();
        const plasterHint = plasterProgress.required > 0
          ? `PLASTER ${plasterProgress.completed}/${plasterProgress.required}`
          : "PLASTER OPTIONAL";
        setHudText(
          gameHint,
          `STAGE ${String(state.stage.number).padStart(2, "0")} · ${state.stage.definition.title} · TILES ${state.stage.definition.tileWarning.toFixed(1)}s · ${plasterHint} · E INTERACT`
        );
      }

      function drawReliquary(time) {
        const relic = state.environment.interactives.find((object) => object.id === "reliquary");
        const centerX = 320;
        const glow = context.createRadialGradient(centerX, 472, 2, centerX, 472, 42);
        glow.addColorStop(0, `rgba(255, 218, 133, ${relic.activated ? 0.5 : 0.2 + Math.sin(time * 2) * 0.05})`);
        glow.addColorStop(1, "rgba(255, 218, 133, 0)");
        context.fillStyle = glow;
        context.fillRect(centerX - 42, 430, 84, 84);

        context.fillStyle = "#55402b";
        context.fillRect(centerX - 18, 494, 36, 10);
        context.fillStyle = "#bd9b64";
        context.fillRect(centerX - 14, 489, 28, 6);
        context.fillStyle = "#806345";
        context.fillRect(centerX - 9, 476, 18, 14);
        context.fillStyle = "#d4b578";
        context.fillRect(centerX - 12, 472, 24, 5);
        context.fillStyle = relic.activated ? "#fff0ae" : "#dfc783";
        context.beginPath();
        context.arc(centerX, 467, 6, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = relic.activated ? "#fff0ae" : "#947b4e";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(centerX, 476);
        context.lineTo(centerX, 489);
        context.stroke();
      }

      function drawGate(time) {
        const { collider, unlocked, opening: isOpening, openProgress, pulse, waves } = state.gate;
        const { x, y, width, height } = collider;
        const centerX = x + width / 2;
        const resonating = unlocked || isOpening;
        const glow = context.createRadialGradient(centerX, y + height * 0.58, 4, centerX, y + height * 0.58, 74);
        glow.addColorStop(0, `rgba(130, 244, 224, ${resonating ? 0.18 + openProgress * 0.3 + pulse * 0.2 : 0.025 + Math.sin(time * 2) * 0.01})`);
        glow.addColorStop(1, "rgba(255, 218, 133, 0)");
        context.fillStyle = glow;
        context.fillRect(x - 64, y - 10, width + 128, height + 20);

        context.fillStyle = "#201a17";
        context.fillRect(x, y + 18, width, height - 18);
        context.strokeStyle = resonating ? "#a5f5e5" : "#80694a";
        context.lineWidth = 8;
        context.lineJoin = "round";
        context.beginPath();
        context.moveTo(x - 4, GROUND_Y);
        context.lineTo(x - 4, y + 19);
        context.quadraticCurveTo(centerX, y - 24, x + width + 4, y + 19);
        context.lineTo(x + width + 4, GROUND_Y);
        context.stroke();

        if (resonating) {
          const opening = context.createLinearGradient(0, y + 24, 0, GROUND_Y);
          opening.addColorStop(0, `rgba(180, 255, 242, ${0.12 + openProgress * 0.5})`);
          opening.addColorStop(1, "rgba(93, 220, 199, 0.04)");
          context.fillStyle = opening;
          context.fillRect(x + 5, y + 22, width - 10, height - 22);

          context.save();
          context.beginPath();
          context.rect(x + 3, y + 18, width - 6, height - 18);
          context.clip();
          const lift = openProgress * (height + 20);
          context.strokeStyle = "#b8fff0";
          context.lineWidth = 3;
          for (let barX = x + 7; barX < x + width - 3; barX += 9) {
            context.beginPath();
            context.moveTo(barX, y + 24 - lift);
            context.lineTo(barX, GROUND_Y - 2 - lift);
            context.stroke();
          }
          for (const barY of [y + 48 - lift, y + 88 - lift]) {
            context.beginPath();
            context.moveTo(x + 4, barY);
            context.lineTo(x + width - 4, barY);
            context.stroke();
          }
          context.restore();
        } else {
          context.strokeStyle = "#b99a66";
          context.lineWidth = 3;
          for (let barX = x + 7; barX < x + width - 3; barX += 9) {
            context.beginPath();
            context.moveTo(barX, y + 24);
            context.lineTo(barX, GROUND_Y - 2);
            context.stroke();
          }
          for (const barY of [y + 48, y + 88]) {
            context.beginPath();
            context.moveTo(x + 4, barY);
            context.lineTo(x + width - 4, barY);
            context.stroke();
          }
        }

        context.fillStyle = resonating ? "#b8fff0" : "#d0b782";
        context.font = "9px 'Segoe UI', Arial, sans-serif";
        context.textAlign = "center";
        context.fillText(unlocked ? "OPEN" : isOpening ? "RESONATING" : "SEALED", centerX, y - 11);
        context.textAlign = "start";

        for (const wave of waves) {
          const age = wave.age - wave.delay;
          if (age < 0 || age >= 1.35) {
            continue;
          }
          const progress = age / 1.35;
          context.save();
          context.globalAlpha = (1 - progress) * 0.8;
          context.strokeStyle = "#91ffe8";
          context.lineWidth = 3;
          context.shadowColor = "#72f6df";
          context.shadowBlur = 16;
          context.beginPath();
          context.ellipse(
            centerX,
            y + height * 0.58,
            18 + progress * 112,
            12 + progress * 58,
            0,
            0,
            Math.PI * 2
          );
          context.stroke();
          context.restore();
        }
      }

      function findNearestInteractionTarget() {
        const player = state.player;
        const playerY = player.y - player.height / 2;
        const puzzle = state.carillon.puzzles[state.carillon.puzzleIndex];
        const expectedSequenceNote = puzzle && puzzle.sequence
          ? puzzle.notes[state.carillon.sequenceNotes.length]
          : null;
        const bellInteractionLocked = !puzzle ||
          state.carillon.feedback === "correct" ||
          state.carillon.feedback === "timeout" ||
          state.carillon.feedback === "complete" ||
          (state.carillon.feedback === "incorrect" && puzzle.sequence);
        const interactionTargets = [["mosaic", state.mosaics]];
        if (!bellInteractionLocked) {
          interactionTargets.push(["bell", state.carillon.bells]);
        }
        let nearest = null;
        let nearestDistance = Infinity;

        for (const [kind, targets] of interactionTargets) {
          for (const item of targets) {
            const centerX = kind === "bell" ? item.x : item.x + item.width / 2;
            const centerY = kind === "bell" ? item.y : item.y + item.height / 2;
            const dx = player.x - centerX;
            const dy = playerY - centerY;
            const distance = Math.hypot(dx, dy);
            const radius = item.radius || 112;
            const targetDistance = kind === "bell" && item.note === expectedSequenceNote
              ? distance * SEQUENCE_BELL_TARGET_FACTOR
              : distance;
            if (distance <= radius && targetDistance < nearestDistance) {
              nearest = { kind, item };
              nearestDistance = targetDistance;
            }
          }
        }
        return nearest;
      }

      function drawMosaicPanels(time) {
        const nearbyTarget = findNearestInteractionTarget();
        for (const mosaic of state.mosaics) {
          const centerX = mosaic.x + mosaic.width / 2;
          const centerY = mosaic.y + mosaic.height / 2;
          const plasterSurface = mosaic.plaster;
          const colors = mosaic.activated
            ? ["#5de3c2", "#f7d276", "#fa8e6d", "#8fd8ed"]
            : ["#547c73", "#b99359", "#985b49", "#879aa0"];
          const plasterGlow = PLASTER_GLOW_COLORS[plasterSurface.stage];
          const curingGlow = plasterSurface.stage === "setting"
            ? 0.1 + (0.5 + Math.sin(time * 5 + centerX) * 0.5) * 0.07
            : plasterSurface.stage === "wet" ? 0.045 : 0.04;
          const haloAlpha = mosaic.activated
            ? 0.27 + (0.5 + Math.sin(time * 3.2 + centerX * 0.04) * 0.5) * 0.12 + mosaic.pulse * 0.16
            : curingGlow + plasterSurface.transition * 0.16;
          const halo = context.createRadialGradient(centerX, centerY, 5, centerX, centerY, 72);
          halo.addColorStop(0, `rgba(${mosaic.activated ? "94, 242, 205" : plasterGlow}, ${haloAlpha})`);
          halo.addColorStop(1, `rgba(${mosaic.activated ? "94, 242, 205" : plasterGlow}, 0)`);
          context.fillStyle = halo;
          context.fillRect(centerX - 72, centerY - 72, 144, 144);

          context.save();
          context.shadowBlur = mosaic.activated ? 17 + mosaic.pulse * 12 : 0;
          context.shadowColor = "#6bffe0";
          context.fillStyle = "#47372a";
          context.beginPath();
          context.roundRect(mosaic.x, mosaic.y, mosaic.width, mosaic.height, 5);
          context.fill();
          context.shadowBlur = 0;

          const plaster = context.createLinearGradient(mosaic.x, mosaic.y, mosaic.x + mosaic.width, mosaic.y + mosaic.height);
          plaster.addColorStop(0, "#d5c09b");
          plaster.addColorStop(0.5, mosaic.activated ? "#c8ddbd" : "#b39b74");
          plaster.addColorStop(1, "#776047");
          context.fillStyle = plaster;
          context.beginPath();
          context.roundRect(mosaic.x + 3, mosaic.y + 3, mosaic.width - 6, mosaic.height - 6, 3);
          context.fill();

          context.save();
          context.beginPath();
          context.roundRect(mosaic.x + 7, mosaic.y + 7, mosaic.width - 14, mosaic.height - 14, 2);
          context.clip();
          context.fillStyle = "#263a3a";
          context.fillRect(mosaic.x + 7, mosaic.y + 7, mosaic.width - 14, mosaic.height - 14);

          if (mosaic.pattern === "sunburst") {
            for (let ray = 0; ray < 12; ray += 1) {
              const start = (ray * Math.PI) / 6;
              const end = start + Math.PI / 12;
              context.fillStyle = colors[ray % colors.length];
              context.beginPath();
              context.moveTo(centerX, centerY);
              context.lineTo(centerX + Math.cos(start) * 23, centerY + Math.sin(start) * 31);
              context.lineTo(centerX + Math.cos(end) * 23, centerY + Math.sin(end) * 31);
              context.closePath();
              context.fill();
            }
            context.fillStyle = mosaic.activated ? "#fff0a8" : "#e4c87e";
            context.beginPath();
            context.arc(centerX, centerY, 8, 0, Math.PI * 2);
            context.fill();
            context.beginPath();
            context.arc(centerX, centerY, 3, 0, Math.PI * 2);
            context.fillStyle = "#35564e";
            context.fill();
          } else if (mosaic.pattern === "rosette") {
            for (let petal = 0; petal < 8; petal += 1) {
              context.save();
              context.translate(centerX, centerY);
              context.rotate((petal * Math.PI) / 4);
              context.fillStyle = colors[petal % colors.length];
              context.beginPath();
              context.ellipse(0, -12, 5, 12, 0, 0, Math.PI * 2);
              context.fill();
              context.strokeStyle = "rgba(248, 224, 172, 0.72)";
              context.lineWidth = 1;
              context.stroke();
              context.restore();
            }
            context.fillStyle = mosaic.activated ? "#fff0a8" : "#dec27c";
            context.beginPath();
            context.arc(centerX, centerY, 6, 0, Math.PI * 2);
            context.fill();
          } else if (mosaic.pattern === "chevron") {
            for (let row = 0; row < 5; row += 1) {
              const y = mosaic.y + 13 + row * 10;
              context.fillStyle = colors[row % colors.length];
              context.beginPath();
              context.moveTo(mosaic.x + 9, y);
              context.lineTo(centerX, y + 8);
              context.lineTo(mosaic.x + mosaic.width - 9, y);
              context.lineTo(centerX, y + 4);
              context.closePath();
              context.fill();
              context.strokeStyle = "rgba(246, 221, 170, 0.72)";
              context.lineWidth = 1;
              context.stroke();
            }
          }

          if (mosaic.pattern === "diamond-grid") {
            for (let row = -1; row <= 1; row += 1) {
              for (let column = -1; column <= 1; column += 1) {
                const diamondX = centerX + column * 10;
                const diamondY = centerY + row * 12;
                context.fillStyle = colors[(row + column + 6) % colors.length];
                context.beginPath();
                context.moveTo(diamondX, diamondY - 5);
                context.lineTo(diamondX + 5, diamondY);
                context.lineTo(diamondX, diamondY + 5);
                context.lineTo(diamondX - 5, diamondY);
                context.closePath();
                context.fill();
                context.strokeStyle = "rgba(246, 221, 170, 0.72)";
                context.lineWidth = 1;
                context.stroke();
              }
            }
          } else if (mosaic.pattern === "quatrefoil") {
            for (let petal = 0; petal < 4; petal += 1) {
              context.save();
              context.translate(centerX, centerY);
              context.rotate((petal * Math.PI) / 2);
              context.fillStyle = colors[petal % colors.length];
              context.beginPath();
              context.ellipse(0, -9, 7, 12, 0, 0, Math.PI * 2);
              context.fill();
              context.strokeStyle = "rgba(246, 221, 170, 0.8)";
              context.lineWidth = 1;
              context.stroke();
              context.restore();
            }
            context.fillStyle = mosaic.activated ? "#fff0a8" : "#dec27c";
            context.beginPath();
            context.arc(centerX, centerY, 5, 0, Math.PI * 2);
            context.fill();
          } else if (mosaic.pattern === "labyrinth") {
            context.strokeStyle = colors[0];
            context.lineWidth = 3;
            for (let ring = 0; ring < 3; ring += 1) {
              const inset = 3 + ring * 5;
              context.strokeRect(
                centerX - 17 + inset,
                centerY - 22 + inset,
                34 - inset * 2,
                44 - inset * 2
              );
            }
            context.strokeStyle = colors[2];
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(centerX - 17, centerY);
            context.lineTo(centerX - 8, centerY);
            context.lineTo(centerX - 8, centerY + 10);
            context.lineTo(centerX + 8, centerY + 10);
            context.lineTo(centerX + 8, centerY - 10);
            context.lineTo(centerX - 1, centerY - 10);
            context.stroke();
          } else if (mosaic.pattern === "eight-point-star") {
            context.fillStyle = colors[1];
            context.strokeStyle = "rgba(246, 221, 170, 0.82)";
            context.lineWidth = 1;
            context.beginPath();
            for (let point = 0; point < 16; point += 1) {
              const angle = -Math.PI / 2 + (point * Math.PI) / 8;
              const radius = point % 2 === 0 ? 21 : 9;
              const pointX = centerX + Math.cos(angle) * radius;
              const pointY = centerY + Math.sin(angle) * radius;
              if (point === 0) {
                context.moveTo(pointX, pointY);
              } else {
                context.lineTo(pointX, pointY);
              }
            }
            context.closePath();
            context.fill();
            context.stroke();
            context.fillStyle = colors[3];
            context.beginPath();
            context.arc(centerX, centerY, 5, 0, Math.PI * 2);
            context.fill();
          } else if (mosaic.pattern === "interlace") {
            context.strokeStyle = colors[2];
            context.lineWidth = 4;
            for (let loop = 0; loop < 3; loop += 1) {
              context.beginPath();
              context.ellipse(centerX + (loop - 1) * 9, centerY, 10, 17, 0, 0, Math.PI * 2);
              context.stroke();
            }
            context.strokeStyle = colors[0];
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(centerX - 20, centerY);
            context.lineTo(centerX, centerY - 22);
            context.lineTo(centerX + 20, centerY);
            context.lineTo(centerX, centerY + 22);
            context.closePath();
            context.stroke();
          }
          context.restore();

          const frameColor = mosaic.activated
            ? "#b9ffe8"
            : plasterSurface.stage === "wet" ? "#8bd5d0"
              : plasterSurface.stage === "setting" ? "#f0ca70" : "#83dfb8";
          context.shadowBlur = mosaic.activated
            ? 10 + mosaic.pulse * 10
            : plasterSurface.transition * 10 + (plasterSurface.stage === "setting" ? 3 : 0);
          context.shadowColor = frameColor;
          context.strokeStyle = frameColor;
          context.lineWidth = mosaic.activated ? 2 : 1;
          context.beginPath();
          context.roundRect(mosaic.x + 2.5, mosaic.y + 2.5, mosaic.width - 5, mosaic.height - 5, 4);
          context.stroke();
          context.shadowBlur = 0;
          context.restore();

          if (plasterSurface.stage === "setting" || plasterSurface.transition > 0) {
            const sheenStrength = plasterSurface.stage === "setting"
              ? 0.14 + plasterSurface.progress * 0.08
              : plasterSurface.transition * 0.2;
            const sweepX = mosaic.x + ((time * 38 + mosaic.x) % (mosaic.width + 28)) - 14;
            const sheen = context.createLinearGradient(sweepX - 12, 0, sweepX + 12, 0);
            sheen.addColorStop(0, "rgba(255, 247, 215, 0)");
            sheen.addColorStop(0.5, `rgba(255, 247, 215, ${sheenStrength})`);
            sheen.addColorStop(1, "rgba(255, 247, 215, 0)");
            context.save();
            context.beginPath();
            context.roundRect(mosaic.x + 7, mosaic.y + 7, mosaic.width - 14, mosaic.height - 14, 2);
            context.clip();
            context.fillStyle = sheen;
            context.fillRect(mosaic.x + 7, mosaic.y + 7, mosaic.width - 14, mosaic.height - 14);
            context.restore();
          }

          const isNearby = nearbyTarget && nearbyTarget.kind === "mosaic" && nearbyTarget.item === mosaic;
          context.save();
          if (mosaic.plasterSurface) {
            const barX = mosaic.x + 4;
            const barY = mosaic.y - 7;
            const barWidth = mosaic.width - 8;
            context.fillStyle = "rgba(18, 19, 20, 0.9)";
            context.fillRect(barX, barY, barWidth, 4);
            context.fillStyle = PLASTER_BAR_COLORS[plasterSurface.stage];
            context.fillRect(barX, barY, barWidth * plasterSurface.progress, 4);
            const stageLabel = hasMissingMosaicPrerequisite(mosaic)
              ? "LOCKED"
              : plasterSurface.stage === "setting"
                ? `SET ${Math.round(plasterSurface.progress * 100)}%`
                : isNearby ? `E · ${plasterSurface.stage.toUpperCase()}` : plasterSurface.stage.toUpperCase();
            context.fillStyle = PLASTER_BAR_COLORS[plasterSurface.stage];
            context.font = "bold 7px 'Segoe UI', Arial, sans-serif";
            context.textAlign = "center";
            context.lineWidth = 2;
            context.strokeStyle = "rgba(25, 20, 15, 0.9)";
            context.strokeText(stageLabel, centerX, mosaic.y - 10);
            context.fillText(stageLabel, centerX, mosaic.y - 10);
          } else if (isNearby) {
            context.fillStyle = "rgba(31, 24, 18, 0.88)";
            context.beginPath();
            context.roundRect(centerX - 10, mosaic.y - 17, 20, 14, 4);
            context.fill();
            context.fillStyle = "#ffe5aa";
            context.font = "bold 8px 'Segoe UI', Arial, sans-serif";
            context.textAlign = "center";
            context.fillText("E", centerX, mosaic.y - 7);
          }
          context.restore();
        }
      }

      function drawDome(time) {
        const centerX = 480;
        const baseY = 378;
        const radiusX = 390;
        const radiusY = 344;

        context.save();
        context.beginPath();
        context.ellipse(centerX, baseY, radiusX, radiusY, 0, Math.PI, Math.PI * 2);
        context.clip();

        const domeFill = context.createLinearGradient(0, 34, 0, baseY);
        domeFill.addColorStop(0, "#d4bd91");
        domeFill.addColorStop(0.48, "#ae9168");
        domeFill.addColorStop(1, "#6d533a");
        context.fillStyle = domeFill;
        context.fillRect(centerX - radiusX, 34, radiusX * 2, baseY - 34);

        for (let panel = 0; panel < 14; panel += 1) {
          const angle = Math.PI + (Math.PI * panel) / 14;
          const nextAngle = angle + Math.PI / 14;
          const endX = centerX + Math.cos(angle) * radiusX;
          const endY = baseY + Math.sin(angle) * radiusY;
          const nextX = centerX + Math.cos(nextAngle) * radiusX;
          const nextY = baseY + Math.sin(nextAngle) * radiusY;
          context.fillStyle = panel % 2 === 0
            ? "rgba(245, 220, 174, 0.14)"
            : "rgba(74, 49, 33, 0.1)";
          context.beginPath();
          context.moveTo(centerX, 56);
          context.quadraticCurveTo(centerX + (endX - centerX) * 0.76, 195, endX, endY);
          context.lineTo(nextX, nextY);
          context.quadraticCurveTo(centerX + (nextX - centerX) * 0.76, 195, centerX, 56);
          context.fill();
        }

        context.lineWidth = 4;
        for (let rib = 0; rib <= 14; rib += 1) {
          const angle = Math.PI + (Math.PI * rib) / 14;
          const endX = centerX + Math.cos(angle) * radiusX;
          const endY = baseY + Math.sin(angle) * radiusY;
          context.strokeStyle = rib % 2 === 0
            ? "rgba(247, 224, 179, 0.72)"
            : "rgba(94, 65, 43, 0.55)";
          context.shadowBlur = 7;
          context.shadowColor = "rgba(255, 225, 163, 0.35)";
          context.beginPath();
          context.moveTo(centerX, 58);
          context.quadraticCurveTo(centerX + (endX - centerX) * 0.72, 185, endX, endY);
          context.stroke();
        }
        context.shadowBlur = 0;

        for (let band = 0; band < 5; band += 1) {
          const y = 105 + band * 48;
          const progress = (baseY - y) / radiusY;
          const halfWidth = radiusX * Math.sqrt(Math.max(0, 1 - progress * progress));
          context.strokeStyle = "rgba(255, 224, 177, 0.35)";
          context.lineWidth = band === 0 ? 2 : 1;
          context.beginPath();
          context.ellipse(centerX, y, halfWidth, Math.max(12, halfWidth * 0.2), 0, Math.PI, Math.PI * 2);
          context.stroke();
        }

        context.strokeStyle = "rgba(255, 231, 183, 0.86)";
        context.lineWidth = 3;
        context.beginPath();
        context.ellipse(centerX, baseY, radiusX, radiusY, 0, Math.PI, Math.PI * 2);
        context.stroke();
        context.restore();

        drawLantern(time);
        drawDrumMosaic();
      }

      function drawGround(time) {
        const ground = context.createLinearGradient(0, GROUND_Y, 0, HEIGHT);
        ground.addColorStop(0, "#64503a");
        ground.addColorStop(0.14, "#46372a");
        ground.addColorStop(1, "#201912");
        context.fillStyle = ground;
        context.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

        context.strokeStyle = "rgba(235, 197, 131, 0.76)";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(0, GROUND_Y + 0.5);
        context.lineTo(WIDTH, GROUND_Y + 0.5);
        context.stroke();

        const offset = (time * 12) % 120;
        for (let x = -120 + offset; x < WIDTH + 120; x += 120) {
          context.strokeStyle = "rgba(225, 194, 143, 0.2)";
          context.beginPath();
          context.moveTo(x, GROUND_Y);
          context.lineTo(x - 70, HEIGHT);
          context.stroke();
        }

        for (let row = 0; row < 3; row += 1) {
          const y = GROUND_Y + row * 32;
          context.strokeStyle = "rgba(26, 19, 14, 0.34)";
          context.beginPath();
          context.moveTo(0, y);
          context.lineTo(WIDTH, y);
          context.stroke();
        }

        drawUnstableFloorTiles(time);
        drawAmbientDust(time);
      }

      function drawUnstableFloorTiles(time) {
        for (const tile of state.environment.unstableTiles) {
          if (tile.state === "collapsed") {
            const pit = context.createLinearGradient(0, tile.y, 0, HEIGHT);
            pit.addColorStop(0, "#0b0908");
            pit.addColorStop(1, "#26180f");
            context.fillStyle = pit;
            context.beginPath();
            context.moveTo(tile.x, tile.y);
            context.lineTo(tile.x + 7, tile.y + 4);
            context.lineTo(tile.x + 15, tile.y + 1);
            context.lineTo(tile.x + 25, tile.y + 5);
            context.lineTo(tile.x + 34, tile.y + 1);
            context.lineTo(tile.x + tile.width, tile.y + 3);
            context.lineTo(tile.x + tile.width, HEIGHT);
            context.lineTo(tile.x, HEIGHT);
            context.closePath();
            context.fill();
            context.strokeStyle = "rgba(232, 116, 72, 0.8)";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(tile.x, tile.y + 1);
            context.lineTo(tile.x + 7, tile.y + 4);
            context.lineTo(tile.x + 15, tile.y + 1);
            context.lineTo(tile.x + 25, tile.y + 5);
            context.lineTo(tile.x + 34, tile.y + 1);
            context.lineTo(tile.x + tile.width, tile.y + 3);
            context.stroke();
          } else {
            const warning = tile.state === "warning";
            const flash = warning ? 0.5 + Math.sin(time * 16 + tile.phase) * 0.5 : 0;
            const shake = warning ? Math.sin(time * 36 + tile.phase) * (1 + flash * 1.5) : 0;
            const x = tile.x + shake;

            context.fillStyle = "#463528";
            context.fillRect(x, tile.y + 2, tile.width, tile.height);
            context.fillStyle = warning
              ? `rgba(208, 77, 47, ${0.34 + flash * 0.36})`
              : "#a18a69";
            context.fillRect(x + 1, tile.y, tile.width - 2, 7);
            context.fillStyle = warning ? "#6c362b" : "#77634d";
            context.fillRect(x + 2, tile.y + 7, tile.width - 4, 4);
            context.strokeStyle = warning ? "#ff9c6a" : "#d0b782";
            context.lineWidth = warning ? 2 : 1;
            context.strokeRect(x + 0.5, tile.y + 0.5, tile.width - 1, tile.height - 1);

            context.strokeStyle = warning
              ? `rgba(255, 222, 164, ${0.55 + flash * 0.4})`
              : "rgba(225, 203, 163, 0.55)";
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(x + 11, tile.y + 1);
            context.lineTo(x + 17, tile.y + 5);
            context.lineTo(x + 14, tile.y + 10);
            context.moveTo(x + 35, tile.y + 2);
            context.lineTo(x + 30, tile.y + 6);
            context.lineTo(x + 34, tile.y + 10);
            context.stroke();

            if (warning) {
              context.fillStyle = "#fff0cb";
              context.font = "bold 9px 'Segoe UI', Arial, sans-serif";
              context.textAlign = "center";
              context.fillText(String(Math.ceil(tile.timer)), x + tile.width / 2, tile.y - 4);
              context.textAlign = "start";
            } else if (tile.state === "collapsed") {
              context.fillStyle = "#ffb18e";
              context.font = "bold 9px 'Segoe UI', Arial, sans-serif";
              context.textAlign = "center";
              context.fillText(`${Math.ceil(tile.cooldown)}s`, x + tile.width / 2, tile.y - 4);
              context.textAlign = "start";
            }
          }

        }
      }

      function drawPlayer() {
        const player = state.player;
        const walking = player.animationState === "walking";
        const jumping = player.animationState === "jumping";
        const falling = player.animationState === "falling";
        const stride = walking ? Math.sin(player.animationTime * 12) : 0;
        const idleBreath = player.animationState === "idle"
          ? Math.sin(player.animationTime * 3.5) * 1.1
          : 0;
        const centerX = player.x;
        const centerY = player.y - player.height / 2 + idleBreath;

        context.fillStyle = "rgba(18, 12, 8, 0.38)";
        context.beginPath();
        context.ellipse(
          centerX,
          GROUND_Y + 4,
          player.grounded ? 18 : Math.max(10, 18 - (GROUND_Y - player.y) * 0.035),
          4,
          0,
          0,
          Math.PI * 2
        );
        context.fill();

        context.save();
        context.translate(centerX, centerY);
        context.scale(player.facing, 1);

        const armSwing = jumping ? -8 : falling ? 9 : stride * 7;
        const legSwing = jumping ? -3 : falling ? 3 : stride * 6;
        const fallingTilt = falling
          ? Math.min(0.38, 0.12 + player.velocityY * 0.00022)
          : jumping ? -0.07 : walking ? Math.sin(player.animationTime * 6) * 0.025 : 0;

        context.lineCap = "round";
        context.lineJoin = "round";
        context.rotate(fallingTilt);
        context.strokeStyle = "#8b5034";
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(-9, -5);
        context.lineTo(-12 + armSwing, 5);
        context.moveTo(9, -5);
        context.lineTo(12 - armSwing, 5);
        context.stroke();
        context.fillStyle = "#f4a66e";
        context.beginPath();
        context.arc(-12 + armSwing, 5, 3, 0, Math.PI * 2);
        context.arc(12 - armSwing, 5, 3, 0, Math.PI * 2);
        context.fill();

        context.shadowBlur = 12;
        context.shadowColor = "rgba(255, 185, 111, 0.55)";
        context.fillStyle = "#ae633f";
        context.beginPath();
        context.roundRect(-player.width / 2, -12, player.width, 30, 7);
        context.fill();
        context.shadowBlur = 0;

        context.fillStyle = "#d29358";
        context.fillRect(-player.width / 2 + 3, -9, player.width - 6, 4);
        context.fillStyle = "#f0d291";
        context.beginPath();
        context.arc(0, -5, 2, 0, Math.PI * 2);
        context.fill();

        context.fillStyle = "#f2d5a5";
        context.beginPath();
        context.arc(0, -19, 9, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#493327";
        context.beginPath();
        context.roundRect(-8, -25, 16, 5, [3, 3, 1, 1]);
        context.fill();
        context.fillStyle = "#d8b576";
        context.fillRect(-5, -29, 10, 4);

        context.strokeStyle = "#45352a";
        context.lineWidth = 6;
        context.beginPath();
        context.moveTo(-6, 16);
        context.lineTo(-7 - legSwing, jumping ? 23 : 26);
        context.moveTo(6, 16);
        context.lineTo(7 + legSwing, jumping ? 22 : 26);
        context.stroke();
        context.strokeStyle = "#d5a467";
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(-7 - legSwing, jumping ? 23 : 26);
        context.lineTo(-10 - legSwing, jumping ? 24 : 27);
        context.moveTo(7 + legSwing, jumping ? 22 : 26);
        context.lineTo(10 + legSwing, jumping ? 23 : 27);
        context.stroke();
        context.restore();

        if (playerStatus.dataset.state !== player.animationState) {
          playerStatus.dataset.state = player.animationState;
          playerStatus.textContent = `Pilgrim · ${player.animationState}`;
        }
      }

      function getPlayerAABB(player) {
        return {
          x: player.x - player.width / 2,
          y: player.y - player.height,
          width: player.width,
          height: player.height
        };
      }

      function intersectsAABB(first, second) {
        return first.x < second.x + second.width &&
          first.x + first.width > second.x &&
          first.y < second.y + second.height &&
          first.y + first.height > second.y;
      }

      function getSolidColliders() {
        return state.environment.solids.concat(
          state.environment.unstableTiles.filter((tile) => tile.state !== "collapsed"),
          state.gate.unlocked ? [] : [state.gate.collider]
        );
      }

      function movePlayerAxis(player, distance, axis) {
        const steps = Math.max(1, Math.ceil(Math.abs(distance) / 4));
        const step = distance / steps;
        const solids = getSolidColliders();
        let landed = false;

        for (let index = 0; index < steps; index += 1) {
          player[axis] += step;
          for (const solid of solids) {
            if (!intersectsAABB(getPlayerAABB(player), solid)) {
              continue;
            }

            if (axis === "x") {
              player.x = step > 0
                ? solid.x - player.width / 2
                : solid.x + solid.width + player.width / 2;
            } else if (step > 0) {
              player.y = solid.y;
              player.velocityY = 0;
              landed = true;
            } else if (step < 0) {
              player.y = solid.y + solid.height + player.height;
              player.velocityY = 0;
            }
          }
        }

        if (axis === "x") {
          player.x = Math.min(
            WIDTH - player.width / 2,
            Math.max(player.width / 2, player.x)
          );
        } else {
          const topLimit = player.height + 2;
          if (player.y < topLimit) {
            player.y = topLimit;
            player.velocityY = Math.max(0, player.velocityY);
          }
          player.grounded = landed;
        }
      }

      function detectInteractiveCollisions() {
        const playerBounds = getPlayerAABB(state.player);
        for (const object of state.environment.interactives) {
          const overlapping = intersectsAABB(playerBounds, object);
          if (overlapping && !object.overlapping) {
            object.activated = true;
            object.pulse = 1;
          }
          object.overlapping = overlapping;
        }
      }

      function setCollisionDebug(enabled) {
        state.debugCollisions = enabled;
        debugToggle.setAttribute("aria-pressed", String(enabled));
        debugToggle.textContent = `Hitboxes: ${enabled ? "On" : "Off"} (C)`;
      }

      function drawCollisionDebug() {
        if (!state.debugCollisions) {
          return;
        }

        context.save();
        context.lineWidth = 2;
        context.setLineDash([]);
        for (const solid of getSolidColliders()) {
          context.strokeStyle = solid.type === "wall"
            ? "#ff6d6d"
            : solid.type === "gate" ? "#ffe06e" : "#7ff0a7";
          context.strokeRect(solid.x, solid.y, solid.width, solid.height);
        }
        context.setLineDash([6, 4]);
        for (const tile of state.environment.unstableTiles) {
          if (tile.state === "collapsed") {
            context.strokeStyle = "#ff8b63";
            context.strokeRect(tile.x, tile.y, tile.width, tile.height);
          }
        }
        for (const object of state.environment.interactives) {
          context.strokeStyle = "#68dff5";
          context.strokeRect(object.x, object.y, object.width, object.height);
        }
        for (const mosaic of state.mosaics) {
          context.strokeStyle = "#68dff5";
          context.strokeRect(mosaic.x, mosaic.y, mosaic.width, mosaic.height);
        }
        for (const bell of state.carillon.bells) {
          context.strokeStyle = "#68dff5";
          context.beginPath();
          context.arc(bell.x, bell.y, bell.radius, 0, Math.PI * 2);
          context.stroke();
        }

        context.setLineDash([]);
        const playerBounds = getPlayerAABB(state.player);
        context.strokeStyle = "#ffb347";
        context.strokeRect(playerBounds.x, playerBounds.y, playerBounds.width, playerBounds.height);
        context.fillStyle = "rgba(20, 15, 11, 0.8)";
        context.fillRect(18, 124, 222, 22);
        context.fillStyle = "#ffe2a8";
        context.font = "11px 'Segoe UI', Arial, sans-serif";
        context.fillText("HITBOX DEBUG  ·  C TOGGLE", 28, 139);

        context.fillStyle = "rgba(20, 15, 11, 0.82)";
        context.fillRect(WIDTH - 192, 132, 174, 42);
        const legend = [
          { label: "PLAYER", color: "#ffb347", x: WIDTH - 182, y: 147 },
          { label: "PLATFORM", color: "#7ff0a7", x: WIDTH - 99, y: 147 },
          { label: "WALL", color: "#ff6d6d", x: WIDTH - 182, y: 164 },
          { label: "TRIGGER", color: "#68dff5", x: WIDTH - 99, y: 164 }
        ];
        context.font = "9px 'Segoe UI', Arial, sans-serif";
        for (const item of legend) {
          context.strokeStyle = item.color;
          context.strokeRect(item.x, item.y - 7, 8, 8);
          context.fillStyle = "#f3e5c7";
          context.fillText(item.label, item.x + 12, item.y);
        }
        context.restore();
      }

      function spawnVisualParticle(x, y, velocityX, velocityY, lifetime, size, color, gravity, drag) {
        const effects = state.effects;
        if (effects.count >= effects.particles.length) {
          return;
        }

        const particle = effects.particles[effects.count];
        effects.count += 1;
        particle.x = x;
        particle.y = y;
        particle.velocityX = velocityX;
        particle.velocityY = velocityY;
        particle.life = lifetime;
        particle.maxLife = lifetime;
        particle.size = size;
        particle.color = color;
        particle.gravity = gravity;
        particle.drag = drag;
      }

      function emitRadialParticles(x, y, count, color, minimumSpeed, maximumSpeed, lifetime, size, gravity, upwardBias) {
        const startAngle = Math.random() * Math.PI * 2;
        for (let index = 0; index < count; index += 1) {
          const angle = startAngle + (index / count) * Math.PI * 2;
          const speed = minimumSpeed + Math.random() * (maximumSpeed - minimumSpeed);
          const particleLife = lifetime * (0.8 + Math.random() * 0.4);
          spawnVisualParticle(
            x + Math.cos(angle) * 2,
            y + Math.sin(angle) * 2,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - upwardBias,
            particleLife,
            size * (0.65 + Math.random() * 0.7),
            color,
            gravity,
            0.7
          );
        }
      }

      function emitBellParticles(bell, count = 14) {
        emitRadialParticles(bell.x, bell.y - 5, count, bell.particleColor, 30, 115, 0.8, 2.4, -4, 0);
      }

      function emitPlasterParticles(mosaic, count = 10) {
        emitRadialParticles(
          mosaic.x + mosaic.width / 2,
          mosaic.y + mosaic.height / 2,
          count,
          PARTICLE_COLOR.LIME,
          12,
          52,
          0.8,
          2.1,
          -10,
          28
        );
      }

      function emitLandingDust(x, y) {
        emitRadialParticles(x, y - 2, 10, PARTICLE_COLOR.DUST, 24, 82, 0.5, 2.5, 210, 14);
      }

      function drawAmbientDust(time) {
        context.beginPath();
        for (const particle of state.environment.particles) {
          const driftX = Math.sin(time * particle.speed + particle.phase) * 7;
          const driftY = Math.cos(time * particle.speed * 0.7 + particle.phase) * 3;
          const twinkle = (Math.sin(time * 1.8 + particle.phase) + 1) * 0.5;
          const radius = 0.6 + twinkle * 0.55;
          context.moveTo(particle.x + driftX + radius, particle.y + driftY);
          context.arc(particle.x + driftX, particle.y + driftY, radius, 0, Math.PI * 2);
        }
        context.fillStyle = PARTICLE_PALETTE[PARTICLE_COLOR.DUST];
        context.fill();
      }

      function drawEffectParticles() {
        const effects = state.effects;
        for (let color = 0; color < PARTICLE_PALETTE.length; color += 1) {
          context.beginPath();
          let hasParticles = false;
          for (let index = 0; index < effects.count; index += 1) {
            const particle = effects.particles[index];
            if (particle.color !== color) {
              continue;
            }

            const lifeRatio = Math.max(0, particle.life / particle.maxLife);
            const radius = Math.max(0.45, particle.size * (0.25 + lifeRatio * 0.75));
            context.moveTo(particle.x + radius, particle.y);
            context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
            hasParticles = true;
          }
          if (hasParticles) {
            context.fillStyle = PARTICLE_PALETTE[color];
            context.fill();
          }
        }
      }

      function updateVisualParticles(deltaTime) {
        const effects = state.effects;
        for (let index = 0; index < effects.count;) {
          const particle = effects.particles[index];
          particle.life -= deltaTime;
          if (particle.life <= 0) {
            effects.count -= 1;
            effects.particles[index] = effects.particles[effects.count];
            effects.particles[effects.count] = particle;
            continue;
          }

          particle.velocityX *= Math.max(0, 1 - particle.drag * deltaTime);
          particle.velocityY += particle.gravity * deltaTime;
          particle.x += particle.velocityX * deltaTime;
          particle.y += particle.velocityY * deltaTime;
          index += 1;
        }
      }

      function updateUnstableFloorTiles(deltaTime) {
        const player = state.player;
        const playerBounds = getPlayerAABB(player);

        for (const tile of state.environment.unstableTiles) {
          if (tile.state === "ready") {
            const standingOnTile = player.grounded &&
              Math.abs(player.y - tile.y) < 0.1 &&
              playerBounds.x < tile.x + tile.width &&
              playerBounds.x + playerBounds.width > tile.x;
            if (standingOnTile) {
              tile.state = "warning";
              tile.timer = tile.warningDuration;
            }
          } else if (tile.state === "warning") {
            tile.timer = Math.max(0, tile.timer - deltaTime);
            if (tile.timer === 0) {
              tile.state = "collapsed";
              tile.cooldown = tile.recoveryDuration;
              emitRadialParticles(
                tile.x + tile.width / 2,
                tile.y,
                14,
                PARTICLE_COLOR.DUST,
                30,
                110,
                0.75,
                2.8,
                220,
                22
              );
            }
          } else if (tile.state === "collapsed") {
            tile.cooldown -= deltaTime;
            if (tile.cooldown <= 0) {
              if (!intersectsAABB(playerBounds, tile)) {
                tile.state = "ready";
                tile.timer = 0;
              } else {
                tile.cooldown = 0.1;
              }
            }
          }

        }
      }

      function setPlasterStatus(message, announce = true) {
        state.plaster.status = message;
        plasterStatus.textContent = message;
        if (announce) {
          const tone = /locked|wet|setting/i.test(message) ? "warning" : "info";
          showHudMessage(message, tone);
        }
      }

      function getMosaicPrerequisite(mosaic) {
        return mosaic.prerequisiteId
          ? state.mosaics.find((candidate) => candidate.id === mosaic.prerequisiteId) || null
          : null;
      }

      function hasMissingMosaicPrerequisite(mosaic) {
        const prerequisite = getMosaicPrerequisite(mosaic);
        return Boolean(mosaic.prerequisiteId &&
          (!prerequisite || !prerequisite.activated || prerequisite.plaster.stage !== "dry"));
      }

      function beginPlasterSetting(mosaic) {
        const plaster = mosaic.plaster;
        if (hasMissingMosaicPrerequisite(mosaic)) {
          const prerequisite = getMosaicPrerequisite(mosaic);
          const requirement = prerequisite
            ? `activate ${prerequisite.id}`
            : `restore ${mosaic.prerequisiteId}`;
          setPlasterStatus(`${mosaic.id} is locked until you ${requirement}.`);
          return;
        }

        plaster.stage = "setting";
        plaster.timer = plaster.settingDuration;
        plaster.progress = 0;
        plaster.transition = 1;
        mosaic.pulse = 1;
        emitPlasterParticles(mosaic);
        setPlasterStatus(`${mosaic.id} plaster is setting for ${plaster.timer.toFixed(1)} seconds. Activation is locked until it dries.`);
      }

      function updatePlasterSurfaces(deltaTime) {
        for (const mosaic of state.mosaics) {
          const plaster = mosaic.plaster;
          plaster.transition = Math.max(0, plaster.transition - deltaTime * 1.4);
          if (!mosaic.plasterSurface || plaster.stage !== "setting") {
            continue;
          }

          plaster.timer = Math.max(0, plaster.timer - deltaTime);
          plaster.progress = 1 - plaster.timer / plaster.settingDuration;
          if (plaster.timer > 0) {
            continue;
          }

          plaster.stage = "dry";
          plaster.timer = 0;
          plaster.progress = 1;
          plaster.transition = 1;
          mosaic.pulse = 1;
          emitPlasterParticles(mosaic, 14);
          setPlasterStatus(`${mosaic.id} plaster is dry. Its mosaic can now be activated.`);
        }
      }

      function tryBeginGateOpening() {
        const gate = state.gate;
        if (!state.stage.completionPending || gate.unlocked || gate.opening) {
          return;
        }

        const plasterProgress = getPlasterRequirementProgress();
        const remaining = plasterProgress.required - plasterProgress.completed;
        if (remaining > 0) {
          showHudMessage(
            `MUSIC RESOLVED · COMPLETE ${remaining} REQUIRED PLASTER SEAL${remaining === 1 ? "" : "S"}`,
            "warning"
          );
          updateChordStatus();
          return;
        }

        const requiredMosaics = state.stage.definition.mosaicsRequired || 0;
        const activatedMosaics = state.mosaics.filter((mosaic) => mosaic.activated).length;
        if (activatedMosaics < requiredMosaics) {
          showHudMessage(
            `GATE SEALED · ACTIVATE ALL ${requiredMosaics} MOSAICS (${activatedMosaics}/${requiredMosaics})`,
            "warning"
          );
          updateChordStatus();
          return;
        }
        beginGateOpening();
      }

      function beginGateOpening() {
        const gate = state.gate;
        if (gate.unlocked || gate.opening) {
          return;
        }

        gate.opening = true;
        gate.pulse = 1;
        gate.waves = [0, 0.18, 0.36].map((delay) => ({ age: 0, delay }));
        emitRadialParticles(
          gate.collider.x + gate.collider.width / 2,
          gate.collider.y + gate.collider.height * 0.58,
          32,
          PARTICLE_COLOR.GATE,
          35,
          155,
          1.2,
          2.8,
          -22,
          12
        );
        playGateUnlockSound();
        if (state.stage.definition.plasterRequired > 0) {
          showHudMessage("PLASTER SEALS COMPLETE · GATE RESONATING", "success");
        }
      }

      function updateGate(deltaTime) {
        const gate = state.gate;
        gate.pulse = Math.max(0, gate.pulse - deltaTime * 1.8);
        for (const wave of gate.waves) {
          wave.age += deltaTime;
        }
        gate.waves = gate.waves.filter((wave) => wave.age < wave.delay + 1.35);

        if (!gate.opening) {
          return;
        }

        gate.openProgress = Math.min(1, gate.openProgress + deltaTime / 1.35);
        if (gate.openProgress >= 1) {
          gate.opening = false;
          gate.unlocked = true;
          gate.pulse = 1;
          emitRadialParticles(
            gate.collider.x + gate.collider.width / 2,
            GROUND_Y - 4,
            18,
            PARTICLE_COLOR.GATE,
            18,
            95,
            0.9,
            2.4,
            45,
            10
          );
          showHudMessage("GATE UNLOCKED · PASSAGE OPEN", "success");
          updateChordStatus();
          completeCurrentStage();
        }
      }

      function evaluateChordPuzzle() {
        const carillon = state.carillon;
        const puzzle = carillon.puzzles[carillon.puzzleIndex];
        const activeNotes = carillon.bells
          .filter((bell) => bell.activated)
          .map((bell) => bell.note);
        carillon.activeNotes = activeNotes;
        if (!puzzle) {
          updateChordStatus();
          return;
        }

        const selectedNotes = puzzle.sequence ? carillon.sequenceNotes : activeNotes;
        const wrongSequence = puzzle.sequence && selectedNotes.some(
          (note, index) => puzzle.notes[index] !== note
        );
        const matchesTarget = !wrongSequence && selectedNotes.length === puzzle.notes.length &&
          (puzzle.sequence
            ? puzzle.notes.every((note, index) => selectedNotes[index] === note)
            : puzzle.notes.every((note) => selectedNotes.includes(note)));

        if (matchesTarget) {
          carillon.feedback = "correct";
          carillon.feedbackTimer = 1.6;
          state.score += 100;
          animateHudScore();
          showHudMessage(
            `${puzzle.sequence ? "SEQUENCE" : "HARMONY"} RESOLVED · +100 POINTS`,
            "success"
          );
          playPuzzleChord(puzzle.notes);
          if (carillon.puzzleIndex === carillon.puzzles.length - 1) {
            state.stage.completionPending = true;
            tryBeginGateOpening();
          }
        } else if (wrongSequence || (!puzzle.sequence &&
            selectedNotes.some((note) => !puzzle.notes.includes(note)))) {
          carillon.feedback = "incorrect";
          carillon.feedbackTimer = puzzle.sequence ? 0.9 : 0;
          showHudMessage(
            puzzle.sequence ? "WRONG ORDER · SEQUENCE RESETTING" : "DISSONANCE · ADJUST THE PLAYED NOTES",
            "warning"
          );
        } else {
          carillon.feedback = selectedNotes.length > 0 ? "partial" : "ready";
          carillon.feedbackTimer = 0;
          showHudMessage(
            selectedNotes.length > 0
              ? `${puzzle.sequence ? "SEQUENCE" : "PLAYED"} · ${selectedNotes.join(puzzle.sequence ? " → " : " + ")}`
              : "PLAYED NOTES CLEARED",
            "info"
          );
        }
        updateChordStatus();
      }

      function updateChordStatus() {
        const carillon = state.carillon;
        const puzzle = carillon.puzzles[carillon.puzzleIndex];
        const selectedNotes = puzzle && puzzle.sequence ? carillon.sequenceNotes : carillon.activeNotes;
        const selected = selectedNotes.length > 0
          ? selectedNotes.join(puzzle && puzzle.sequence ? " → " : ", ")
          : "none";
        const feedbackText = {
          ready: puzzle && puzzle.sequence ? "Play the target notes in order." : "Activate the target bells.",
          partial: puzzle && puzzle.sequence
            ? `${selectedNotes.length} sequence notes correct so far.`
            : `${selectedNotes.length} target notes selected.`,
          incorrect: puzzle && puzzle.sequence
            ? "Incorrect order. The sequence will clear; try again from the first note."
            : "Incorrect chord. Toggle off notes that are not in the target.",
          correct: carillon.puzzleIndex === carillon.puzzles.length - 1
            ? puzzle && puzzle.sequence ? "Final sequence resolved." : "Final harmony resolved."
            : puzzle && puzzle.sequence ? "Correct sequence. Preparing the next puzzle." : "Correct chord. Preparing the next harmony.",
          timeout: "Time expired. Selected bells cleared; retrying this puzzle.",
          complete: state.gate.opening
            ? "All music puzzles resolved. Gate opening."
            : state.stage.completionPending
              ? "Music puzzle solved. Complete the required plaster panels."
              : "All music puzzles solved."
        }[carillon.feedback];
        const gateText = state.gate.unlocked
          ? "Gate unlocked."
          : state.gate.opening ? "Gate resonating and opening." : "Gate sealed.";

        chordStatus.textContent = puzzle
          ? `${puzzle.sequence ? "Sequence" : "Puzzle"} ${carillon.puzzleIndex + 1} of ${carillon.puzzles.length}: ${puzzle.name}. Target ${puzzle.sequence ? "sequence" : "chord"}: ${puzzle.notes.join(puzzle.sequence ? " → " : ", ")}. Selected: ${selected}. ${feedbackText} ${gateText}`
          : `All music puzzles solved. Selected: ${selected}. ${gateText}`;
      }

      function updateChordPuzzle(deltaTime) {
        const carillon = state.carillon;
        const puzzle = carillon.puzzles[carillon.puzzleIndex];
        if (carillon.feedback === "incorrect" && puzzle && puzzle.sequence) {
          carillon.feedbackTimer -= deltaTime;
          if (carillon.feedbackTimer > 0) {
            return;
          }

          for (const bell of carillon.bells) {
            bell.activated = false;
          }
          carillon.activeNotes = [];
          carillon.sequenceNotes = [];
          carillon.feedback = "ready";
          carillon.feedbackTimer = 0;
          updateChordStatus();
          return;
        }

        if (carillon.feedback === "correct") {
          carillon.feedbackTimer -= deltaTime;
          if (carillon.feedbackTimer > 0) {
            return;
          }

          carillon.puzzleIndex += 1;
          for (const bell of carillon.bells) {
            bell.activated = false;
          }
          carillon.activeNotes = [];
          carillon.sequenceNotes = [];
          carillon.feedback = carillon.puzzleIndex < carillon.puzzles.length
            ? "ready"
            : "complete";
          carillon.puzzleTimer = carillon.feedback === "ready" ? carillon.puzzleDuration : 0;
          carillon.feedbackTimer = 0;
          updateChordStatus();
          return;
        }

        if (carillon.feedback === "timeout") {
          carillon.feedbackTimer -= deltaTime;
          if (carillon.feedbackTimer <= 0) {
            carillon.feedback = "ready";
            carillon.feedbackTimer = 0;
            carillon.puzzleTimer = carillon.puzzleDuration;
            updateChordStatus();
          }
          return;
        }

        if (carillon.feedback === "complete") {
          return;
        }

        carillon.puzzleTimer = Math.max(0, carillon.puzzleTimer - deltaTime);
        if (carillon.puzzleTimer > 0) {
          return;
        }

        for (const bell of carillon.bells) {
          bell.activated = false;
        }
        carillon.activeNotes = [];
        carillon.sequenceNotes = [];
        carillon.feedback = "timeout";
        carillon.feedbackTimer = 1.6;
        showHudMessage(
          puzzle && puzzle.sequence ? "SEQUENCE TIMED OUT · BELLS CLEARED" : "CHORD TIMED OUT · BELLS CLEARED",
          "warning"
        );
        updateChordStatus();
      }

      function interactWithNearbyTarget() {
        if (!state.input.interactQueued) {
          return;
        }
        state.input.interactQueued = false;

        const target = findNearestInteractionTarget();
        if (!target) {
          return;
        }

        if (target.kind === "mosaic") {
          const plaster = target.item.plaster;
          if (target.item.plasterSurface && plaster.stage === "wet") {
            if (hasMissingMosaicPrerequisite(target.item)) {
              const prerequisite = getMosaicPrerequisite(target.item);
              const requirement = prerequisite
                ? `activate ${prerequisite.id}`
                : `restore ${target.item.prerequisiteId}`;
              setPlasterStatus(`${target.item.id} is locked until you ${requirement}.`);
              return;
            }
            beginPlasterSetting(target.item);
            return;
          }
          if (plaster.stage !== "dry") {
            setPlasterStatus(`${target.item.id} plaster is ${plaster.stage} (${plaster.timer.toFixed(1)}s remaining). Mosaic activation is locked.`);
            return;
          }

          target.item.activated = !target.item.activated;
          target.item.pulse = 1;
          emitPlasterParticles(target.item, 12);
          playMosaicSound(target.item.activated);
          setPlasterStatus(`${target.item.id} mosaic ${target.item.activated ? "activated" : "deactivated"}.`);
          if (target.item.activated) {
            tryBeginGateOpening();
          }
          return;
        }

        const carillon = state.carillon;
        const puzzle = carillon.puzzles[carillon.puzzleIndex];
        if (!puzzle || carillon.feedback === "correct" || carillon.feedback === "timeout" ||
            (carillon.feedback === "incorrect" && puzzle && puzzle.sequence)) {
          return;
        }

        const bell = target.item;
        bell.activated = !bell.activated;
        if (puzzle && puzzle.sequence) {
          if (bell.activated) {
            carillon.sequenceNotes.push(bell.note);
          } else {
            const sequenceIndex = carillon.sequenceNotes.lastIndexOf(bell.note);
            if (sequenceIndex !== -1) {
              carillon.sequenceNotes.splice(sequenceIndex, 1);
            }
          }
        }
        bell.pulse = 1;
        bell.vibration = bell.activated ? 1 : 0.45;
        if (bell.activated) {
          emitBellParticles(bell);
          playBellTone(bell.frequency);
          for (const connection of state.carillon.connections) {
            if (connection.from === bell.id || connection.to === bell.id) {
              const connectedId = connection.from === bell.id ? connection.to : connection.from;
              const connectedBell = state.carillon.bells.find((item) => item.id === connectedId);
              connectedBell.pulse = Math.max(connectedBell.pulse, 0.6);
              connectedBell.vibration = Math.max(connectedBell.vibration, 0.68);
              emitBellParticles(connectedBell, 5);
            }
          }
        }
        evaluateChordPuzzle();
      }

      function update(deltaTime) {
        state.elapsed += deltaTime;
        const player = state.player;
        const wasGrounded = player.grounded;
        const direction = Number(state.input.right) - Number(state.input.left);
        const previousX = player.x;
        movePlayerAxis(player, direction * player.speed * deltaTime, "x");
        const movedHorizontally = Math.abs(player.x - previousX) > 0.1;

        if (direction !== 0) {
          player.facing = direction;
        }

        if (state.input.jumpQueued && player.grounded) {
          player.velocityY = -player.jumpStrength;
          player.grounded = false;
          playJumpSound();
        }
        state.input.jumpQueued = false;

        player.grounded = false;
        player.velocityY += 1250 * deltaTime;
        movePlayerAxis(player, player.velocityY * deltaTime, "y");
        if (!wasGrounded && player.grounded) {
          emitLandingDust(player.x, player.y);
        }
        if (direction !== 0 && movedHorizontally && player.grounded) {
          state.audio.stepTimer -= deltaTime;
          if (state.audio.stepTimer <= 0) {
            playFootstep();
            state.audio.stepTimer = 0.32;
          }
        } else {
          state.audio.stepTimer = 0;
        }
        if (player.y > HEIGHT + player.height) {
          player.x = player.spawnX;
          player.y = player.spawnY;
          player.velocityY = 0;
          player.grounded = false;
          emitLandingDust(player.x, GROUND_Y);
        }
        updateUnstableFloorTiles(deltaTime);
        updatePlasterSurfaces(deltaTime);
        for (const object of state.environment.interactives) {
          object.pulse = Math.max(0, object.pulse - deltaTime * 1.8);
        }
        for (const mosaic of state.mosaics) {
          mosaic.pulse = Math.max(0, mosaic.pulse - deltaTime * 1.8);
        }
        for (const bell of state.carillon.bells) {
          bell.pulse = Math.max(0, bell.pulse - deltaTime * 1.8);
          bell.vibration = Math.max(0, bell.vibration - deltaTime * 2.2);
        }
        interactWithNearbyTarget();
        updateGate(deltaTime);
        updateChordPuzzle(deltaTime);
        state.carillon.activeNotes = state.carillon.bells
          .filter((bell) => bell.activated)
          .map((bell) => bell.note);
        detectInteractiveCollisions();
        updateVisualParticles(deltaTime);

        const nextAnimationState = !player.grounded
          ? player.velocityY < 0 ? "jumping" : "falling"
          : direction !== 0 ? "walking" : "idle";
        if (player.animationState !== nextAnimationState) {
          player.animationState = nextAnimationState;
          player.animationTime = 0;
        } else {
          player.animationTime += deltaTime;
        }
      }

      function render() {
        drawBackground(state.elapsed);
        drawDome(state.elapsed);
        if (architectureCacheContext) {
          context.drawImage(architectureCache, 0, 0, WIDTH, HEIGHT);
        } else {
          drawArchitecture();
        }
        drawMosaicPanels(state.elapsed);
        drawCarillonConnections();
        drawBells(state.elapsed);
        if (courseCacheContext) {
          context.drawImage(courseCache, 0, 0, WIDTH, HEIGHT);
        } else {
          drawScaffolding();
          drawCoursePlatforms();
        }
        drawGround(state.elapsed);
        drawGate(state.elapsed);
        drawReliquary(state.elapsed);
        drawPlayer();
        drawEffectParticles();
        drawCollisionDebug();
        updateGameHUD();
      }

      function frame(timestamp) {
        const frameDelta = state.lastFrame === 0
          ? 0
          : Math.min(MAX_FRAME_DELTA, Math.max(0, (timestamp - state.lastFrame) / 1000));
        state.lastFrame = timestamp;
        if (state.mode === "playing" && !state.stage.selectorOpen) {
          state.accumulator += frameDelta;
          while (state.accumulator >= FIXED_TIMESTEP &&
              state.mode === "playing" &&
              !state.stage.selectorOpen) {
            update(FIXED_TIMESTEP);
            state.accumulator -= FIXED_TIMESTEP;
          }
          if (state.mode !== "playing" || state.stage.selectorOpen) {
            state.accumulator = 0;
          }
        } else {
          state.accumulator = 0;
        }
        render();
        window.requestAnimationFrame(frame);
      }

      function handleKey(event, isPressed) {
        const key = event.key.toLowerCase();
        if (state.stage.selectorOpen) {
          if (key === "escape" && isPressed && !event.repeat) {
            event.preventDefault();
            setStageSelectorOpen(false);
          }
          return;
        }
        if ((key === "escape" || key === "p") && isPressed && !event.repeat) {
          event.preventDefault();
          if (key === "escape") {
            if (state.mode === "playing") {
              openPauseMenu();
            } else if (state.mode === "paused") {
              if (state.menu.screen === "pause") {
                resumeGame();
              } else {
                returnFromMenuSubscreen();
              }
            } else if (state.menu.screen === "instructions" || state.menu.screen === "sound") {
              returnFromMenuSubscreen();
            }
          } else if (state.mode === "playing") {
            openPauseMenu();
          } else if (state.mode === "paused" && state.menu.screen === "pause") {
            resumeGame();
          }
          return;
        }
        if (state.mode !== "playing") {
          return;
        }
        if (isPressed && !event.repeat && !state.audio.muted && ["a", "d", "arrowleft", "arrowright", "arrowup", "w", " ", "e"].includes(key)) {
          ensureAudioContext();
        }
        if (["arrowleft", "arrowright", "arrowup", " ", "c"].includes(key)) {
          event.preventDefault();
        }

        if (key === "c" && isPressed && !event.repeat) {
          setCollisionDebug(!state.debugCollisions);
        } else if (key === "arrowleft" || key === "a") {
          state.input.left = isPressed;
        } else if (key === "arrowright" || key === "d") {
          state.input.right = isPressed;
        } else if ((key === "arrowup" || key === "w" || key === " ") && isPressed && !event.repeat) {
          state.input.jumpQueued = true;
        } else if (key === "e" && isPressed && !event.repeat) {
          state.input.interactQueued = true;
        }
      }

      function initializeGame() {
        loadProgress();
        cacheArchitectureLayer();
        loadStage(1);
        setPlasterStatus(state.plaster.status, false);
        updateChordStatus();
        updateAudioControls();
        updateGameHUD();
        updateMenuControls();
        showHudMessage(
          state.progress.notice || "CARILLON READY · FOLLOW THE TARGET NOTES",
          state.progress.notice ? "warning" : "info"
        );
        const toggleMute = () => {
          state.audio.muted = !state.audio.muted;
          if (!state.audio.muted) {
            ensureAudioContext();
          }
          updateAudioControls();
        };
        const setVolume = (event) => {
          state.audio.volume = Number(event.currentTarget.value);
          updateAudioControls();
        };
        muteButton.addEventListener("click", toggleMute);
        menuAudioMute.addEventListener("click", toggleMute);
        volumeControl.addEventListener("input", setVolume);
        menuVolumeControl.addEventListener("input", setVolume);
        debugToggle.addEventListener("click", () => {
          setCollisionDebug(!state.debugCollisions);
        });
        stageToggle.addEventListener("click", toggleStageSelector);
        pauseToggle.addEventListener("click", openPauseMenu);
        stageClose.addEventListener("click", () => setStageSelectorOpen(false));
        menuButtons.start.addEventListener("click", startNewGame);
        menuButtons.continue.addEventListener("click", continueGame);
        menuButtons.instructions.addEventListener("click", () => openMenuSubscreen("instructions"));
        menuButtons.sound.addEventListener("click", () => {
          updateAudioControls();
          openMenuSubscreen("sound");
        });
        menuButtons.resume.addEventListener("click", resumeGame);
        menuButtons.restart.addEventListener("click", restartCurrentStage);
        menuButtons.main.addEventListener("click", returnToMainMenu);
        menuButtons.pauseInstructions.addEventListener("click", () => openMenuSubscreen("instructions"));
        menuButtons.pauseSound.addEventListener("click", () => {
          updateAudioControls();
          openMenuSubscreen("sound");
        });
        menuButtons.instructionsBack.addEventListener("click", returnFromMenuSubscreen);
        menuButtons.soundBack.addEventListener("click", returnFromMenuSubscreen);
        menuOverlay.addEventListener("keydown", (event) => {
          if (event.key !== "Tab") {
            return;
          }
          const currentScreen = menuScreens[state.menu.screen];
          if (!currentScreen) {
            return;
          }
          const focusable = Array.from(currentScreen.querySelectorAll("button:not(:disabled), input:not(:disabled)"));
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        });
        stageOverlay.addEventListener("click", (event) => {
          if (event.target === stageOverlay) {
            setStageSelectorOpen(false);
          }
        });
        stageOverlay.addEventListener("keydown", (event) => {
          if (event.key !== "Tab") {
            return;
          }
          const focusable = Array.from(stageOverlay.querySelectorAll("button:not(:disabled)"));
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        });
        resizeCanvas();
        window.addEventListener("resize", resizeCanvas);
        window.addEventListener("keydown", (event) => handleKey(event, true));
        window.addEventListener("keyup", (event) => handleKey(event, false));
        window.addEventListener("blur", clearPlayerInput);
        showMenuScreen("main");
        window.requestAnimationFrame(frame);
      }

      initializeGame();
    })();
