/**
 * ============================================================================
 * PROJECT TAHITI (v2.0) — APPLICATION CORE ENGINE (app.js)
 * Mobile-First Body Recomposition & Telemetry HUD
 * ============================================================================
 */

(function () {
  'use strict';

  // --- CONSTANTS & DEFAULT STATE SCHEMAS ---
  const STORAGE_KEY = 'tahiti_v2_state';

  const DEFAULT_TARGETS = {
    calories: 1650,
    protein: 140,
    carbs: 130,
    fat: 50,
    steps: 8000
  };

  const DEFAULT_PRESETS = [
    {
      id: 'p-1',
      time: '09:00 AM',
      name: '3 Whole Eggs + 2 Whites + 1 Toast',
      kcal: 340,
      protein: 28,
      carbs: 15,
      fat: 18
    },
    {
      id: 'p-2',
      time: '11:15 AM',
      name: '1 Scoop Whey Protein (Water/Milk)',
      kcal: 130,
      protein: 25,
      carbs: 3,
      fat: 2
    },
    {
      id: 'p-3',
      time: '01:30 PM',
      name: "Cook's 2 Phulkas (no oil) + Bhaji + 150g Air-Fried Chicken",
      kcal: 510,
      protein: 40,
      carbs: 54,
      fat: 13
    },
    {
      id: 'p-4',
      time: '01:30 PM',
      name: "Cook's 2 Phulkas (no oil) + Bhaji + 100g Low-Fat Paneer",
      kcal: 500,
      protein: 26,
      carbs: 56,
      fat: 19
    },
    {
      id: 'p-5',
      time: '01:30 PM',
      name: "Cook's 2 Phulkas (no oil) + Bhaji + 50g Soya Chunks",
      kcal: 470,
      protein: 34,
      carbs: 68,
      fat: 6
    },
    {
      id: 'p-6',
      time: '08:30 PM',
      name: "Rutuja's Chicken Wrap (180g Chicken + Whole Wheat Roti)",
      kcal: 540,
      protein: 46,
      carbs: 45,
      fat: 16
    },
    {
      id: 'p-7',
      time: '08:30 PM',
      name: "Rutuja's 200g Tandoori/Grilled Chicken + Sautéed Veggies",
      kcal: 480,
      protein: 48,
      carbs: 18,
      fat: 20
    },
    {
      id: 'p-8',
      time: '08:30 PM',
      name: '150g Low-Fat Paneer Tikka/Bhurji + 1 Phulka',
      kcal: 540,
      protein: 36,
      carbs: 38,
      fat: 24
    }
  ];

  const DEFAULT_EXERCISES = {
    upper: [
      'Incline DB Press (30° Bench)',
      'Wide-Grip Lat Pulldown (High Pulley)',
      'Seated Chest Press (Vertical Neutral Grip)',
      'Standing DB Shoulder Press',
      'Standing DB Lateral Raises',
      'DB Bicep Curls',
      'Overhead DB Tricep Extension',
      'Decline Bench Crunches (Foot Rollers)'
    ],
    lower: [
      'Seated Machine Leg Press',
      'DB Romanian Deadlifts',
      'DB Goblet Squats',
      'DB Reverse Lunges (Per Leg)',
      'RKC Floor Plank (Seconds)'
    ],
    full: [
      'Incline DB Press (30° Bench)',
      'Wide-Grip Lat Pulldown (High Pulley)',
      'Seated Machine Leg Press',
      'DB Romanian Deadlifts',
      'Standing DB Lateral Raises',
      'RKC Floor Plank (Seconds)'
    ]
  };

  // --- GLOBAL STATE ---
  let state = {
    version: 2.4,
    settings: {
      geminiApiKey: '',
      geminiModel: 'gemini-2.5-flash',
      gasWebhookUrl: '',
      frequentMealsExpanded: false,
      targets: { ...DEFAULT_TARGETS },
      presets: JSON.parse(JSON.stringify(DEFAULT_PRESETS)),
      exercises: JSON.parse(JSON.stringify(DEFAULT_EXERCISES))
    },
    days: {}
  };

  const MEAL_SLOTS = [
    { id: 'Breakfast', label: 'Breakfast', short: 'Breakfast', icon: 'sunrise' },
    { id: 'Morning Snack', label: 'Morning Snack', short: 'AM Snack', icon: 'coffee' },
    { id: 'Lunch', label: 'Lunch', short: 'Lunch', icon: 'sun' },
    { id: 'Evening Snack', label: 'Evening Snack', short: 'PM Snack', icon: 'cookie' },
    { id: 'Dinner', label: 'Dinner', short: 'Dinner', icon: 'moon' }
  ];
  const MEAL_SLOT_ORDER = MEAL_SLOTS.reduce((acc, s, idx) => {
    acc[s.id] = idx;
    return acc;
  }, {});

  const EXERCISE_GUIDES = {
    'Incline DB Press (30° Bench)': {
      cue: 'Retract shoulders • Elbows ~45° • Lower to upper chest • Press smoothly without clanking.',
      videoUrl: 'https://www.youtube.com/watch?v=OC7Qs_SAO2E'
    },
    'Wide-Grip Lat Pulldown (High Pulley)': {
      cue: 'Chest tall • Pull elbows down to ribs • Pause at upper chest • Control the stretch up.',
      videoUrl: 'https://www.youtube.com/watch?v=lueEJGjTuPQ'
    },
    'Seated Chest Press (Vertical Neutral Grip)': {
      cue: 'Back glued to pad • Neutral wrists • Press to just short of lockout • Slow eccentric.',
      videoUrl: 'https://www.youtube.com/watch?v=P8Hx90LdGH4'
    },
    'Standing DB Shoulder Press': {
      cue: 'Glutes & abs braced • No lower-back arch • Press slightly forward of ears • Control down.',
      videoUrl: 'https://www.youtube.com/watch?v=AZdAqB7kuII'
    },
    'Standing DB Lateral Raises': {
      cue: 'Slight torso lean • Lead with elbows • Stop at shoulder height • Pause & lower slowly.',
      videoUrl: 'https://www.youtube.com/watch?v=-hyAJdSFzT4'
    },
    'DB Bicep Curls': {
      cue: 'Elbows pinned to ribs • No hip swing • Full squeeze at top • Lower all the way down.',
      videoUrl: 'https://www.youtube.com/watch?v=ykJmrZ5v0Oo'
    },
    'Overhead DB Tricep Extension': {
      cue: 'Elbows tucked close • Core braced • Deep stretch behind head • Extend fully overhead.',
      videoUrl: 'https://www.youtube.com/watch?v=-Vyt2QdsR7E'
    },
    'Decline Bench Crunches (Foot Rollers)': {
      cue: 'Curl spine up, don’t hip-hinge • Chin slightly tucked • Exhale at top • Slow return.',
      videoUrl: 'https://www.youtube.com/watch?v=MW58ZQc7WOk'
    },
    'Seated Machine Leg Press': {
      cue: 'Feet shoulder-width • Lower back flat on pad • Knees track toes • Don’t lock knees hard.',
      videoUrl: 'https://www.youtube.com/watch?v=qCR9bN3G1t4'
    },
    'DB Romanian Deadlifts': {
      cue: 'Soft knees • Push hips straight back • Flat spine • Stop mid-shin & drive hips forward.',
      videoUrl: 'https://www.youtube.com/watch?v=hQgFixeXdZo'
    },
    'DB Goblet Squats': {
      cue: 'DB close to chest • Chest proud • Sit between knees • Drive through full foot.',
      videoUrl: 'https://www.youtube.com/watch?v=nfX7IFK9UNI'
    },
    'DB Reverse Lunges (Per Leg)': {
      cue: 'Step straight back • Torso slightly forward • Back knee kisses near floor • Drive up through front heel.',
      videoUrl: 'https://www.youtube.com/watch?v=Ir_Z4q7f6qY'
    },
    'RKC Floor Plank (Seconds)': {
      cue: 'Tuck pelvis (posterior tilt) • Squeeze glutes & quads hard • Pull elbows toward toes • Breathe shallow.',
      videoUrl: 'https://www.youtube.com/watch?v=zmybubRi1TU'
    }
  };

  let activeDate = getTodayDateString();
  let selectedMealSlot = getDefaultMealSlot();
  let editingMealContext = null;
  let activeExerciseModalName = null;
  let activeExerciseModalTopSet = null;
  let exerciseTimer = {
    mode: 'rest',
    label: 'Rest Timer',
    totalSec: 90,
    remainingMs: 90000,
    running: false,
    endAt: 0,
    intervalId: null
  };
  let vacuumTimer = {
    running: false,
    remainingMs: 20000,
    endAt: 0,
    intervalId: null
  };
  let aiImageBase64 = null;
  let aiImageMime = null;
  let activeQueuedMealId = null;
  let isProcessingAiQueue = false;

  const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
  const AI_QUEUE_DB_NAME = 'tahiti_ai_queue_db';
  const AI_QUEUE_STORE = 'pending_meals';
  let memoryQueueFallback = [];

  // --- HELPER UTILITIES ---

  function getOffsetDateString(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getTodayDateString() {
    return getOffsetDateString(0);
  }

  function getDefaultMealSlot() {
    const hour = new Date().getHours();
    if (hour < 11) return 'Breakfast';
    if (hour < 13) return 'Morning Snack';
    if (hour < 16) return 'Lunch';
    if (hour < 19) return 'Evening Snack';
    return 'Dinner';
  }

  function normalizeMealSlot(rawValue) {
    if (!rawValue || typeof rawValue !== 'string') return null;
    const cleaned = rawValue.trim().toLowerCase();
    if (!cleaned) return null;
    if (cleaned === 'breakfast') return 'Breakfast';
    if (cleaned === 'morning snack' || cleaned === 'am snack' || cleaned === 'mid-morning snack') return 'Morning Snack';
    if (cleaned === 'lunch') return 'Lunch';
    if (cleaned === 'evening snack' || cleaned === 'pm snack' || cleaned === 'snack') return 'Evening Snack';
    if (cleaned === 'dinner') return 'Dinner';
    return null;
  }

  function getMealSlot(meal) {
    if (!meal) return 'Other';
    return normalizeMealSlot(meal.mealType) || normalizeMealSlot(meal.time) || 'Other';
  }

  function getMealSlotLabel(meal) {
    const slot = getMealSlot(meal);
    if (slot !== 'Other') return slot;
    return meal?.time || '12:00 PM';
  }

  function formatTimeNow() {
    const d = new Date();
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  }

  function ensureDay(dateStr) {
    if (!state.days[dateStr]) {
      state.days[dateStr] = {
        biometrics: {
          weight: null,
          subcutaneousFat: null,
          waistBraced: null,
          waistRelaxed: null,
          steps: 0
        },
        habits: {
          vacuums: false,
          cookOil: false,
          cokeZero: false
        },
        meals: [],
        workouts: {
          activeSplit: 'upper',
          exercises: {},
          finishedExercises: []
        },
        synced: false,
        lastModified: new Date().toISOString()
      };
    } else {
      // Ensure sub-objects exist in case of partial structures
      if (!state.days[dateStr].biometrics) {
        state.days[dateStr].biometrics = { weight: null, subcutaneousFat: null, waistBraced: null, waistRelaxed: null, steps: 0 };
      }
      if (!state.days[dateStr].habits) {
        state.days[dateStr].habits = { vacuums: false, cookOil: false, cokeZero: false };
      }
      if (!Array.isArray(state.days[dateStr].meals)) {
        state.days[dateStr].meals = [];
      }
      if (!state.days[dateStr].workouts) {
        state.days[dateStr].workouts = { activeSplit: 'upper', exercises: {}, finishedExercises: [] };
      }
      if (!state.days[dateStr].workouts.exercises) {
        state.days[dateStr].workouts.exercises = {};
      }
      if (!Array.isArray(state.days[dateStr].workouts.finishedExercises)) {
        state.days[dateStr].workouts.finishedExercises = [];
      }
    }
    return state.days[dateStr];
  }

  // --- STORAGE LOAD & SAVE ---

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const currentVersion = Number(parsed.version || 2);
          let presets = parsed.settings?.presets;
          let exercises = parsed.settings?.exercises;

          // Detect if presets contain old curd/chaas/rice items or version < 2.2
          const hasOldPresets = Array.isArray(presets) && presets.some(p => 
            p.name && (p.name.includes('Chaas') || p.name.includes('Curd') || p.name.includes('Whey Isolate') || p.name.includes('Hung Curd'))
          );

          if (currentVersion < 2.2 || hasOldPresets) {
            console.log('[TAHITI] Upgrading presets schema...');
            // Preserve user-added custom presets (IDs that don't match old default IDs p-1..p-7)
            const oldDefaultIds = new Set(['p-1', 'p-2', 'p-3', 'p-4', 'p-5', 'p-6', 'p-7']);
            const customPresets = Array.isArray(presets) 
              ? presets.filter(p => !oldDefaultIds.has(p.id) && !p.id.startsWith('p-')) 
              : [];
            
            presets = [...JSON.parse(JSON.stringify(DEFAULT_PRESETS)), ...customPresets];
          }

          // Detect legacy gym splits (Seated Leg Extension, Captain's Chair, Barbell RDL, or Crunches in full split)
          const hasOldGymHardware = exercises && (
            (Array.isArray(exercises.lower) && (
              exercises.lower.includes('Seated Leg Extension') ||
              exercises.lower.includes("Captain's Chair Knee Raises (Pelvic Curl)") ||
              exercises.lower.includes('DB / Barbell Romanian Deadlifts')
            )) ||
            (Array.isArray(exercises.full) && (
              exercises.full.includes('DB / Barbell Romanian Deadlifts') ||
              exercises.full.includes('Decline Bench Crunches (Foot Rollers)')
            ))
          );

          if (currentVersion < 2.4 || hasOldGymHardware) {
            console.log('[TAHITI] Upgrading to v2.4 schema (Elina Society gym hardware splits)...');
            const prevDefaultSet = new Set([
              'Incline DB Press (30° Bench)',
              'Wide-Grip Lat Pulldown (High Pulley)',
              'Seated Chest Press (Vertical Neutral Grip)',
              'Standing DB Shoulder Press',
              'Standing DB Lateral Raises',
              'DB Bicep Curls',
              'Overhead DB Tricep Extension',
              'Decline Bench Crunches (Foot Rollers)',
              'Seated Machine Leg Press',
              'DB / Barbell Romanian Deadlifts',
              'DB Goblet Squats',
              'Seated Leg Extension',
              "Captain's Chair Knee Raises (Pelvic Curl)",
              'RKC Floor Plank (Seconds)'
            ]);

            const updatedExercises = JSON.parse(JSON.stringify(DEFAULT_EXERCISES));
            if (exercises && typeof exercises === 'object') {
              ['upper', 'lower', 'full'].forEach((splitKey) => {
                if (Array.isArray(exercises[splitKey])) {
                  exercises[splitKey].forEach((ex) => {
                    if (!prevDefaultSet.has(ex) && !updatedExercises[splitKey].includes(ex)) {
                      updatedExercises[splitKey].push(ex);
                    }
                  });
                }
              });
            }
            exercises = updatedExercises;
          }

          // Merge settings
          state.settings = {
            ...state.settings,
            ...(parsed.settings || {}),
            targets: { ...DEFAULT_TARGETS, ...(parsed.settings?.targets || {}) },
            presets: presets && presets.length > 0 ? presets : JSON.parse(JSON.stringify(DEFAULT_PRESETS)),
            exercises: exercises || JSON.parse(JSON.stringify(DEFAULT_EXERCISES))
          };
          state.version = 2.4;
          state.days = parsed.days || {};
          if (currentVersion < 2.4 || hasOldGymHardware || hasOldPresets) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          }
          console.log('[TAHITI] State loaded successfully from localStorage (v2.4)');
        }
      } else {
        // Try migrating from legacy prototype state if present
        migrateLegacyState();
      }
    } catch (e) {
      console.error('[TAHITI] Error loading state from localStorage:', e);
    }
    ensureDay(activeDate);
  }

  let isSyncingInProgress = false;

  function setSyncLoading(isLoading, badgeText = 'SYNCING') {
    isSyncingInProgress = isLoading;
    const syncStatusBadge = document.getElementById('syncStatusBadge');
    const syncIcon = document.getElementById('syncIcon');

    if (isLoading && syncStatusBadge && badgeText) {
      syncStatusBadge.textContent = badgeText;
    }
    if (syncIcon) {
      if (isLoading) {
        syncIcon.classList.add('animate-spin');
      } else {
        syncIcon.classList.remove('animate-spin');
      }
    }
  }

  function saveState(markSynced = false) {
    try {
      if (state.days[activeDate]) {
        state.days[activeDate].lastModified = new Date().toISOString();
        if (markSynced === true) {
          state.days[activeDate].synced = true;
        } else if (markSynced === false) {
          state.days[activeDate].synced = false;
        }
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      updateSyncStatusUI();
    } catch (e) {
      console.error('[TAHITI] Error saving state:', e);
      showToast('Storage write failed (Quota exceeded?)', 'alert-triangle');
    }
  }

  function migrateLegacyState() {
    try {
      const legacyRaw = localStorage.getItem('tahiti_app_state');
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (legacy && legacy.history) {
          console.log('[TAHITI] Found legacy Streamlit state, migrating history...');
          for (const d in legacy.history) {
            const dayRecord = ensureDay(d);
            const legacyDay = legacy.history[d];
            if (legacyDay.meals && typeof legacyDay.meals === 'object') {
              for (const mealKey in legacyDay.meals) {
                const list = legacyDay.meals[mealKey];
                if (Array.isArray(list)) {
                  list.forEach((m) => {
                    dayRecord.meals.push({
                      id: 'migrated-' + Math.random().toString(36).substr(2, 9),
                      time: '12:00 PM',
                      name: m.meal_estimation || 'Legacy Meal',
                      kcal: m.nutrients?.calories || 0,
                      protein: m.nutrients?.protein_g || 0,
                      carbs: m.nutrients?.carbs_g || 0,
                      fat: m.nutrients?.fat_g || 0,
                      source: 'legacy'
                    });
                  });
                }
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn('[TAHITI] Legacy migration skipped:', err);
    }
  }

  // --- UI RENDER ENGINES ---

  function refreshAllUI() {
    ensureDay(activeDate);
    renderHeaderAndChronometer();
    renderTopHUD();
    renderTabBiometrics();
    renderTabNutrition();
    renderTabGym();
    renderTabSettings();
    if (window.lucide) {
      lucide.createIcons();
    }
  }

  // 1. Header & Chronometer
  function renderHeaderAndChronometer() {
    const datePicker = document.getElementById('datePicker');
    if (datePicker) {
      datePicker.value = activeDate;
    }
    const todayBtn = document.getElementById('todayBtn');
    if (todayBtn) {
      const isToday = activeDate === getTodayDateString();
      if (isToday) {
        todayBtn.textContent = 'Today';
        todayBtn.disabled = true;
        todayBtn.title = 'Viewing today';
        todayBtn.className = 'text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-slate-800/70 text-slate-400 border border-slate-700/60 rounded whitespace-nowrap cursor-default';
      } else {
        todayBtn.textContent = 'Jump to Today';
        todayBtn.disabled = false;
        todayBtn.title = 'Jump back to today';
        todayBtn.className = 'text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-amber-950/90 hover:bg-amber-900/80 text-amber-300 border border-amber-500/40 rounded transition whitespace-nowrap active:scale-95';
      }
    }
    updateSyncStatusUI();
  }

  function updateSyncStatusUI() {
    const currentDay = ensureDay(activeDate);
    const syncStatusBadge = document.getElementById('syncStatusBadge');
    const syncIcon = document.getElementById('syncIcon');
    const headerStatusText = document.getElementById('headerStatusText');
    const webhookStatusIndicator = document.getElementById('webhookStatusIndicator');

    if (!isSyncingInProgress && syncIcon) {
      syncIcon.classList.remove('animate-spin');
    }

    if (isSyncingInProgress) return;

    if (!state.settings.gasWebhookUrl) {
      if (syncStatusBadge) syncStatusBadge.textContent = 'LOCAL';
      if (webhookStatusIndicator) {
        webhookStatusIndicator.textContent = 'No Webhook URL';
        webhookStatusIndicator.className = 'text-[10px] font-mono text-amber-400';
      }
      return;
    }

    if (webhookStatusIndicator) {
      webhookStatusIndicator.textContent = 'Webhook Configured';
      webhookStatusIndicator.className = 'text-[10px] font-mono text-emerald-400';
    }

    if (currentDay.synced) {
      if (syncStatusBadge) syncStatusBadge.textContent = 'SYNCED';
      if (headerStatusText) headerStatusText.textContent = 'TELEMETRY SYNCED';
    } else {
      if (syncStatusBadge) syncStatusBadge.textContent = 'SYNC';
      if (headerStatusText) headerStatusText.textContent = 'CHANGES LOCAL';
    }
  }

  // 2. Top Scoped Contextual HUD
  function renderTopHUD() {
    const currentDay = ensureDay(activeDate);
    const targets = state.settings.targets || DEFAULT_TARGETS;

    // --- HUD 1: Nutrition & Macros ---
    let totalKcal = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    currentDay.meals.forEach((m) => {
      totalKcal += Number(m.kcal || 0);
      totalProtein += Number(m.protein || 0);
      totalCarbs += Number(m.carbs || 0);
      totalFat += Number(m.fat || 0);
    });

    const elKcalCurrent = document.getElementById('hudCaloriesCurrent');
    const elKcalTarget = document.getElementById('hudCaloriesTarget');
    const elKcalBadge = document.getElementById('hudCaloriesRemainingBadge');
    const elKcalBar = document.getElementById('hudCalorieBar');

    if (elKcalCurrent) elKcalCurrent.textContent = Math.round(totalKcal).toLocaleString();
    if (elKcalTarget) elKcalTarget.textContent = targets.calories.toLocaleString();

    const remainingKcal = targets.calories - Math.round(totalKcal);
    if (elKcalBadge) {
      if (remainingKcal >= 0) {
        elKcalBadge.textContent = `${remainingKcal} left`;
        elKcalBadge.className = 'text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-cyan-950/90 text-cyan-300 border border-cyan-500/30';
      } else {
        elKcalBadge.textContent = `+${Math.abs(remainingKcal)} over`;
        elKcalBadge.className = 'text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-amber-950/90 text-amber-300 border border-amber-500/30 animate-pulse';
      }
    }

    const kcalPct = Math.min(100, Math.round((totalKcal / (targets.calories || 1)) * 100));
    if (elKcalBar) {
      elKcalBar.style.width = `${kcalPct}%`;
      if (totalKcal > targets.calories) {
        elKcalBar.className = 'h-full bg-gradient-to-r from-amber-500 to-rose-400 transition-all duration-500 ease-out rounded-full shadow-glow-amber';
      } else {
        elKcalBar.className = 'h-full bg-gradient-to-r from-cyan-500 to-cyan-300 transition-all duration-500 ease-out rounded-full shadow-glow-cyan-sm';
      }
    }

    // Protein
    const pCurrent = Math.round(totalProtein * 10) / 10;
    const pPct = Math.min(100, Math.round((pCurrent / (targets.protein || 1)) * 100));
    const elPCur = document.getElementById('hudProteinCurrent');
    const elPTar = document.getElementById('hudProteinTarget');
    const elPPct = document.getElementById('hudProteinPct');
    const elPBar = document.getElementById('hudProteinBar');
    if (elPCur) elPCur.textContent = pCurrent;
    if (elPTar) elPTar.textContent = `${targets.protein}g`;
    if (elPPct) elPPct.textContent = `${pPct}%`;
    if (elPBar) elPBar.style.width = `${pPct}%`;

    // Carbs
    const cCurrent = Math.round(totalCarbs * 10) / 10;
    const cPct = Math.min(100, Math.round((cCurrent / (targets.carbs || 1)) * 100));
    const elCCur = document.getElementById('hudCarbsCurrent');
    const elCTar = document.getElementById('hudCarbsTarget');
    const elCPct = document.getElementById('hudCarbsPct');
    const elCBar = document.getElementById('hudCarbsBar');
    if (elCCur) elCCur.textContent = cCurrent;
    if (elCTar) elCTar.textContent = `${targets.carbs}g`;
    if (elCPct) elCPct.textContent = `${cPct}%`;
    if (elCBar) elCBar.style.width = `${cPct}%`;

    // Fat
    const fCurrent = Math.round(totalFat * 10) / 10;
    const fPct = Math.min(100, Math.round((fCurrent / (targets.fat || 1)) * 100));
    const elFCur = document.getElementById('hudFatCurrent');
    const elFTar = document.getElementById('hudFatTarget');
    const elFPct = document.getElementById('hudFatPct');
    const elFBar = document.getElementById('hudFatBar');
    if (elFCur) elFCur.textContent = fCurrent;
    if (elFTar) elFTar.textContent = `${targets.fat}g`;
    if (elFPct) elFPct.textContent = `${fPct}%`;
    if (elFBar) elFBar.style.width = `${fPct}%`;

    const steps = Number(currentDay.biometrics.steps || 0);

    // --- HUD 2: Training Session Matrix ---
    const activeSplit = currentDay.workouts.activeSplit || 'upper';
    const splitExercises = state.settings.exercises[activeSplit] || DEFAULT_EXERCISES[activeSplit] || [];
    const finishedList = currentDay.workouts.finishedExercises || [];
    const completedCount = splitExercises.filter(ex => finishedList.includes(ex)).length;
    const totalCount = splitExercises.length;
    const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    let totalTonnage = 0;
    const exercises = currentDay.workouts.exercises || {};
    for (const ex in exercises) {
      const data = exercises[ex];
      if (Array.isArray(data)) {
        data.forEach(s => {
          if (s.weight && s.reps) totalTonnage += Number(s.weight) * Number(s.reps);
        });
      } else if (typeof data === 'object' && data !== null) {
        const w = Number(data.weight || 0);
        const r = Number(data.reps || 0);
        const s = Number(data.sets || 3);
        if (w > 0 && r > 0 && s > 0) totalTonnage += (w * r * s);
      }
    }

    const splitTitles = {
      upper: 'Upper Body Session',
      lower: 'Lower & Core Session',
      full: 'MED Failsafe Session'
    };

    const elGymTitle = document.getElementById('hudGymActiveSplitTitle');
    const elGymBadge = document.getElementById('hudGymStatusBadge');
    const elGymTonnage = document.getElementById('hudGymTonnageVal');
    const elGymPct = document.getElementById('hudGymProgressPct');
    const elGymBar = document.getElementById('hudGymProgressBar');

    if (elGymTitle) elGymTitle.textContent = splitTitles[activeSplit] || 'Gym Session';
    if (elGymBadge) elGymBadge.textContent = `${completedCount} / ${totalCount} Done`;
    if (elGymTonnage) elGymTonnage.textContent = `${totalTonnage.toLocaleString()} kg`;
    if (elGymPct) elGymPct.textContent = `${progressPct}%`;
    if (elGymBar) elGymBar.style.width = `${progressPct}%`;
  }

  function stopVacuumTimer() {
    if (vacuumTimer.intervalId) {
      clearInterval(vacuumTimer.intervalId);
      vacuumTimer.intervalId = null;
    }
    vacuumTimer.running = false;
    vacuumTimer.remainingMs = 20000;
    renderVacuumTimerBtn();
  }

  function renderVacuumTimerBtn() {
    const btn = document.getElementById('vacuumTimerBtn');
    if (!btn) return;
    if (vacuumTimer.running) {
      const secs = Math.max(0, Math.ceil(vacuumTimer.remainingMs / 1000));
      btn.className = 'px-2.5 py-1 rounded-full bg-amber-950 hover:bg-amber-900 border border-amber-500/40 text-[10px] font-bold text-amber-300 flex items-center space-x-1 transition active:scale-95 tabular-nums';
      btn.innerHTML = `<i data-lucide="pause" class="w-3 h-3"></i><span>${secs}s</span>`;
    } else {
      btn.className = 'px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-cyan-300 flex items-center space-x-1 transition active:scale-95 tabular-nums';
      btn.innerHTML = `<i data-lucide="timer" class="w-3 h-3"></i><span>20s</span>`;
    }
    if (window.lucide) lucide.createIcons();
  }

  function toggleVacuumTimer() {
    if (vacuumTimer.running) {
      stopVacuumTimer();
      return;
    }

    vacuumTimer.running = true;
    vacuumTimer.remainingMs = 20000;
    vacuumTimer.endAt = Date.now() + 20000;
    renderVacuumTimerBtn();

    vacuumTimer.intervalId = setInterval(() => {
      const rem = vacuumTimer.endAt - Date.now();
      if (rem <= 0) {
        stopVacuumTimer();
        playTimerChime();
        const day = ensureDay(activeDate);
        const curRounds = getVacuumRounds(day.habits);
        const nextRounds = Math.min(4, curRounds + 1);
        day.habits.vacuumRounds = nextRounds;
        if (nextRounds >= 4) {
          day.habits.vacuums = true;
        }
        saveState();
        updateHabitsScoreUI(day.habits);
        showToast(
          nextRounds >= 4 ? 'Stomach Vacuums Complete (4/4)!' : `Vacuum Round ${nextRounds}/4 Done`,
          nextRounds >= 4 ? 'check-circle' : 'timer'
        );
      } else {
        vacuumTimer.remainingMs = rem;
        const btnSpan = document.querySelector('#vacuumTimerBtn span');
        if (btnSpan) {
          btnSpan.textContent = `${Math.max(1, Math.ceil(rem / 1000))}s`;
        }
      }
    }, 150);
  }

  function getVacuumRounds(habits) {
    if (!habits) return 0;
    if (typeof habits.vacuumRounds === 'number') {
      return Math.max(0, Math.min(4, habits.vacuumRounds));
    }
    return habits.vacuums ? 4 : 0;
  }

  // 3. Tab 1: Habits & Morning Biometrics
  function renderTabBiometrics() {
    const day = ensureDay(activeDate);
    const bio = day.biometrics || {};
    const habits = day.habits || {};
    const targetSteps = (state.settings.targets && state.settings.targets.steps) || 8000;

    // Numeric inputs
    const elWeight = document.getElementById('inputBioWeight');
    const elFat = document.getElementById('inputBioSubcutFat');
    const elWaistB = document.getElementById('inputBioWaistBraced');
    const elWaistR = document.getElementById('inputBioWaistRelaxed');
    const elSteps = document.getElementById('inputBioSteps');

    if (elWeight) elWeight.value = bio.weight !== null ? bio.weight : '';
    if (elFat) elFat.value = bio.subcutaneousFat !== null ? bio.subcutaneousFat : '';
    if (elWaistB) elWaistB.value = bio.waistBraced !== null ? bio.waistBraced : '';
    if (elWaistR) elWaistR.value = bio.waistRelaxed !== null ? bio.waistRelaxed : '';
    if (elSteps) elSteps.value = bio.steps || '';

    // Steps Card display
    const steps = Number(bio.steps || 0);
    const stepsPct = Math.min(100, Math.round((steps / targetSteps) * 100));
    const rem = targetSteps - steps;

    const elLogged = document.getElementById('bioStepsLoggedDisplay');
    const elGoal = document.getElementById('bioStepsGoalText');
    const elBar = document.getElementById('bioStepsProgressBar');
    const elRem = document.getElementById('bioStepsRemainingBadge');

    if (elLogged) elLogged.textContent = steps.toLocaleString();
    if (elGoal) elGoal.textContent = targetSteps.toLocaleString();
    if (elBar) elBar.style.width = `${stepsPct}%`;
    if (elRem) {
      if (rem <= 0) {
        elRem.textContent = `Goal met! (+${Math.abs(rem).toLocaleString()})`;
        elRem.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40 shadow-glow-emerald';
      } else {
        elRem.textContent = `${rem.toLocaleString()} left`;
        elRem.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-fuchsia-300';
      }
    }

    // Weight trend
    updateWeightTrendDisplay(bio.weight);

    // Habit toggle & round pill (Vacuums)
    updateHabitsScoreUI(habits);
  }

  function updateWeightTrendDisplay(currentWeight) {
    const trendEl = document.getElementById('bioWeightTrend');
    if (!trendEl) return;

    if (!currentWeight) {
      trendEl.textContent = 'No previous entry';
      trendEl.className = 'text-[10px] font-mono text-slate-500 mt-1';
      return;
    }

    // Look for previous day with weight
    const dates = Object.keys(state.days).sort();
    const curIdx = dates.indexOf(activeDate);
    let prevWeight = null;
    let prevDate = null;

    for (let i = curIdx - 1; i >= 0; i--) {
      const d = dates[i];
      if (state.days[d]?.biometrics?.weight) {
        prevWeight = Number(state.days[d].biometrics.weight);
        prevDate = d;
        break;
      }
    }

    if (prevWeight !== null) {
      const diff = Math.round((Number(currentWeight) - prevWeight) * 10) / 10;
      const sign = diff > 0 ? `+${diff}` : `${diff}`;
      trendEl.textContent = `Prev (${prevDate.slice(5)}): ${prevWeight}kg (${sign} kg)`;
      trendEl.className = diff <= 0 ? 'text-[10px] font-mono text-emerald-400 mt-1' : 'text-[10px] font-mono text-amber-400 mt-1';
    } else {
      trendEl.textContent = 'No previous entry';
      trendEl.className = 'text-[10px] font-mono text-slate-500 mt-1';
    }
  }

  function updateHabitsScoreUI(habits) {
    const vacCheck = document.getElementById('habitVacuums');
    const roundsPill = document.getElementById('vacuumRoundsPill');
    const scoreBadge = document.getElementById('habitsScoreBadge');

    const rounds = getVacuumRounds(habits);
    const isDone = Boolean(habits?.vacuums);

    if (vacCheck) vacCheck.checked = isDone;
    if (roundsPill) {
      roundsPill.textContent = `${rounds}/4`;
      roundsPill.className = (rounds >= 4 || isDone)
        ? 'px-2.5 py-1 rounded-full bg-emerald-950/90 border border-emerald-400/60 text-[10px] font-bold text-emerald-300 transition active:scale-95 tabular-nums shadow-glow-emerald'
        : rounds > 0
          ? 'px-2.5 py-1 rounded-full bg-cyan-950/90 hover:bg-cyan-900 border border-cyan-500/40 text-[10px] font-bold text-cyan-300 transition active:scale-95 tabular-nums'
          : 'px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 transition active:scale-95 tabular-nums';
    }

    if (!scoreBadge) return;
    if (isDone) {
      scoreBadge.textContent = '1 / 1 Done';
      scoreBadge.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-400 shadow-glow-emerald';
    } else {
      scoreBadge.textContent = '0 / 1';
      scoreBadge.className = 'text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950 text-slate-400 border border-slate-800';
    }
  }

  // 4. Tab 2: Clockwork Nutrition (Quick Logger, Meal Slots & Feed)
  function setActiveMealSlot(slotName) {
    selectedMealSlot = normalizeMealSlot(slotName) || getDefaultMealSlot();
    renderQuickMealSlotSelector();
  }

  function renderQuickMealSlotSelector() {
    document.querySelectorAll('.quick-meal-slot-btn').forEach((btn) => {
      const slot = btn.getAttribute('data-slot');
      const isActive = slot === selectedMealSlot;
      btn.className = isActive
        ? 'quick-meal-slot-btn py-1.5 px-1 rounded-lg border border-cyan-400 bg-cyan-950/90 text-cyan-200 transition text-center font-bold truncate shadow-glow-cyan-sm'
        : 'quick-meal-slot-btn py-1.5 px-1 rounded-lg border border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition text-center font-semibold truncate';
    });

    const submitText = document.getElementById('quickMacroSubmitText');
    if (submitText) submitText.textContent = `Log to ${selectedMealSlot}`;

    const targetSlotEl = document.getElementById('frequentMealsTargetSlot');
    if (targetSlotEl) targetSlotEl.textContent = selectedMealSlot;
  }

  function renderNutritionDateControls() {
    const today = getTodayDateString();
    const yesterday = getOffsetDateString(-1);
    const todayBtn = document.getElementById('nutritionDateTodayBtn');
    const yesterdayBtn = document.getElementById('nutritionDateYesterdayBtn');
    const alertEl = document.getElementById('nutritionDateAlert');
    const alertTextEl = document.getElementById('nutritionDateAlertText');

    if (todayBtn) {
      todayBtn.className = activeDate === today
        ? 'px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40 transition font-bold'
        : 'px-2 py-0.5 rounded text-slate-400 hover:text-slate-200 transition font-bold';
    }
    if (yesterdayBtn) {
      yesterdayBtn.className = activeDate === yesterday
        ? 'px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40 transition font-bold'
        : 'px-2 py-0.5 rounded text-slate-400 hover:text-slate-200 transition font-bold';
    }

    if (alertEl && alertTextEl) {
      if (activeDate === today) {
        alertEl.classList.add('hidden');
      } else {
        alertTextEl.textContent = activeDate === yesterday
          ? `Logging for Yesterday (${yesterday})`
          : `Logging for ${activeDate}`;
        alertEl.classList.remove('hidden');
      }
    }
  }

  function renderTabNutrition() {
    renderNutritionDateControls();
    renderQuickMealSlotSelector();
    renderPresetsList();
    renderPendingAiQueue();
    renderLoggedMealsFeed();
  }

  function getFrequentMeals(limit = 6) {
    if (!state.days) return [];

    const mealMap = new Map();

    Object.keys(state.days).forEach((dateKey) => {
      const day = state.days[dateKey];
      if (!day || !Array.isArray(day.meals)) return;

      day.meals.forEach((meal) => {
        if (!meal || !meal.name) return;
        const rawName = meal.name.trim();
        if (!rawName) return;

        const normKey = rawName.toLowerCase();
        const slot = getMealSlot(meal);
        const slotRank = slot in MEAL_SLOT_ORDER ? `0${MEAL_SLOT_ORDER[slot]}` : `9-${meal.time || '00:00'}`;
        const mealTimestamp = `${dateKey} ${slotRank}`;

        if (!mealMap.has(normKey)) {
          mealMap.set(normKey, {
            name: rawName,
            count: 0,
            kcal: Math.round(Number(meal.kcal || 0)),
            protein: Math.round(Number(meal.protein || 0)),
            carbs: Math.round(Number(meal.carbs || 0)),
            fat: Math.round(Number(meal.fat || 0)),
            lastLogged: mealTimestamp
          });
        }

        const entry = mealMap.get(normKey);
        entry.count += 1;
        if (mealTimestamp >= entry.lastLogged) {
          entry.name = rawName;
          entry.kcal = Math.round(Number(meal.kcal || 0));
          entry.protein = Math.round(Number(meal.protein || 0));
          entry.carbs = Math.round(Number(meal.carbs || 0));
          entry.fat = Math.round(Number(meal.fat || 0));
          entry.lastLogged = mealTimestamp;
        }
      });
    });

    return Array.from(mealMap.values())
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return b.lastLogged.localeCompare(a.lastLogged);
      })
      .slice(0, limit);
  }

  function renderPresetsList() {
    const container = document.getElementById('presetsContainer');
    const bodyEl = document.getElementById('frequentMealsBody');
    const chevronEl = document.getElementById('frequentMealsChevron');
    const countBadge = document.getElementById('frequentMealsCountBadge');
    const isExpanded = Boolean(state.settings?.frequentMealsExpanded);

    const frequentMeals = getFrequentMeals(6);
    if (countBadge) {
      countBadge.textContent = `${frequentMeals.length} saved`;
    }
    if (bodyEl) {
      bodyEl.classList.toggle('hidden', !isExpanded);
    }
    if (chevronEl) {
      chevronEl.classList.toggle('rotate-180', isExpanded);
    }

    if (!container) return;
    container.innerHTML = '';

    if (frequentMeals.length === 0) {
      container.innerHTML = `
        <div class="p-3.5 rounded-lg border border-dashed border-slate-800 bg-slate-950/40 text-center space-y-1 font-mono">
          <div class="flex items-center justify-center space-x-1.5 text-slate-400 text-xs">
            <i data-lucide="sparkles" class="w-3.5 h-3.5 text-cyan-400"></i>
            <span class="font-bold text-slate-300">No Frequent Meals Yet</span>
          </div>
          <p class="text-[10px] text-slate-500 leading-relaxed max-w-sm mx-auto">
            Log meals with the form above or Photo AI. Your most repeated meals will show up here for 1-tap logging.
          </p>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    frequentMeals.forEach((meal) => {
      const card = document.createElement('div');
      card.className = 'p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-cyan-500/40 transition flex items-center justify-between group cursor-pointer active:scale-[0.99]';
      
      const badgeText = meal.count > 1 ? `Logged ${meal.count}×` : 'Logged 1×';

      card.innerHTML = `
        <div class="flex-1 mr-2">
          <div class="flex items-center space-x-1.5 mb-1">
            <span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-500/30">${badgeText}</span>
            <span class="text-xs font-semibold text-slate-200 line-clamp-1">${escapeHtml(meal.name)}</span>
          </div>
          <div class="flex items-center space-x-2 text-[10px] font-mono text-slate-400">
            <span class="text-cyan-400 font-bold">${meal.kcal} kcal</span>
            <span>&bull;</span>
            <span class="text-sky-300 font-semibold">${meal.protein}g P</span>
            <span>&bull;</span>
            <span class="text-emerald-300">${meal.carbs}g C</span>
            <span>&bull;</span>
            <span class="text-amber-300">${meal.fat}g F</span>
          </div>
        </div>
        <button type="button" class="preset-log-btn px-2.5 py-1.5 rounded-md bg-cyan-950/90 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 font-mono text-xs font-bold transition flex items-center space-x-1 shadow-glow-cyan-sm">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>LOG</span>
        </button>
      `;

      card.addEventListener('click', () => {
        logFrequentMeal(meal);
      });

      container.appendChild(card);
    });

    if (window.lucide) lucide.createIcons();
  }

  function openLogMealModal(slotName = null, focusInput = false) {
    if (slotName) {
      setActiveMealSlot(slotName);
    } else {
      renderQuickMealSlotSelector();
    }
    renderNutritionDateControls();
    renderPresetsList();
    document.getElementById('logMealModal')?.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
    if (focusInput) {
      setTimeout(() => document.getElementById('quickMacroName')?.focus(), 80);
    }
  }

  function closeLogMealModal() {
    document.getElementById('logMealModal')?.classList.add('hidden');
  }

  function logFrequentMeal(meal) {
    const day = ensureDay(activeDate);
    const slot = selectedMealSlot || getDefaultMealSlot();
    const newMeal = {
      id: 'frequent-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      time: slot,
      mealType: slot,
      name: meal.name,
      kcal: Number(meal.kcal || 0),
      protein: Number(meal.protein || 0),
      carbs: Number(meal.carbs || 0),
      fat: Number(meal.fat || 0),
      source: 'frequent'
    };

    day.meals.push(newMeal);
    saveState();
    closeLogMealModal();
    renderTopHUD();
    renderLoggedMealsFeed();
    renderPresetsList();
    showToast(`Logged to ${slot}: ${meal.name.split(' - ')[0]} (+${meal.protein}g P)`, 'check-circle');
  }

  function logPresetMeal(preset) {
    logFrequentMeal(preset);
  }

  function getMealSourceBadgeHtml(source) {
    if (source === 'ai') {
      return '<span class="text-[9px] font-mono px-1 rounded bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-500/30">AI</span>';
    }
    if (source === 'frequent') {
      return '<span class="text-[9px] font-mono px-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">FREQUENT</span>';
    }
    if (source === 'preset') {
      return '<span class="text-[9px] font-mono px-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">PRESET</span>';
    }
    return '';
  }

  function renderLoggedMealsFeed() {
    const list = document.getElementById('loggedMealsList');
    const placeholder = document.getElementById('noMealsPlaceholder');
    const countBadge = document.getElementById('loggedMealsCountBadge');
    if (!list) return;

    const day = ensureDay(activeDate);
    list.innerHTML = '';

    if (!day.meals || day.meals.length === 0) {
      if (placeholder) placeholder.classList.remove('hidden');
      if (countBadge) countBadge.textContent = '0 meals';
      return;
    }

    if (placeholder) placeholder.classList.add('hidden');
    if (countBadge) countBadge.textContent = `${day.meals.length} meal${day.meals.length > 1 ? 's' : ''}`;

    const grouped = new Map();
    MEAL_SLOTS.forEach((slotObj) => grouped.set(slotObj.id, []));
    grouped.set('Other', []);

    day.meals.forEach((meal) => {
      const slot = getMealSlot(meal);
      if (!grouped.has(slot)) grouped.set(slot, []);
      grouped.get(slot).push(meal);
    });

    const renderGroups = [
      ...MEAL_SLOTS.map((s) => ({ id: s.id, label: s.label, icon: s.icon, isStandard: true })),
      { id: 'Other', label: 'Other / Timed', icon: 'clock', isStandard: false }
    ];

    renderGroups.forEach((groupMeta) => {
      const mealsInGroup = grouped.get(groupMeta.id) || [];
      if (mealsInGroup.length === 0) return;

      let slotKcal = 0;
      let slotProtein = 0;
      mealsInGroup.forEach((m) => {
        slotKcal += Number(m.kcal || 0);
        slotProtein += Number(m.protein || 0);
      });

      const groupEl = document.createElement('div');
      groupEl.className = 'rounded-xl bg-slate-950/70 border border-slate-800/90 overflow-hidden';

      const quickAddBtnHtml = groupMeta.isStandard
        ? `<button type="button" class="slot-quick-add-btn p-1 rounded bg-slate-900 hover:bg-cyan-950 border border-slate-700 hover:border-cyan-500/40 text-slate-400 hover:text-cyan-300 transition" data-slot="${escapeHtml(groupMeta.id)}" title="Add to ${escapeHtml(groupMeta.label)}">
             <i data-lucide="plus" class="w-3 h-3"></i>
           </button>`
        : '';

      groupEl.innerHTML = `
        <div class="px-3 py-2 bg-slate-900/80 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div class="flex items-center space-x-2">
            <i data-lucide="${groupMeta.icon}" class="w-3.5 h-3.5 text-cyan-400"></i>
            <span class="text-[11px] font-mono font-bold text-slate-200 uppercase tracking-wide">${escapeHtml(groupMeta.label)}</span>
            <span class="text-[10px] font-mono text-slate-500">(${mealsInGroup.length})</span>
          </div>
          <div class="flex items-center space-x-2">
            <span class="text-[10px] font-mono text-slate-300">
              <span class="text-cyan-400 font-bold">${Math.round(slotKcal)}</span> kcal &bull; <span class="text-sky-300 font-semibold">${Math.round(slotProtein)}g P</span>
            </span>
            ${quickAddBtnHtml}
          </div>
        </div>
        <div class="slot-meals-container divide-y divide-slate-800/60"></div>
      `;

      groupEl.querySelector('.slot-quick-add-btn')?.addEventListener('click', () => {
        openLogMealModal(groupMeta.id, true);
      });

      const itemsContainer = groupEl.querySelector('.slot-meals-container');
      mealsInGroup.forEach((meal) => {
        const itemEl = document.createElement('div');
        itemEl.className = 'p-2.5 flex items-center justify-between gap-2 hover:bg-slate-900/40 transition';

        const legacyTimeBadge = (!groupMeta.isStandard && meal.time)
          ? `<span class="text-[10px] font-mono text-slate-400">${escapeHtml(meal.time)}</span>`
          : '';

        itemEl.innerHTML = `
          <div class="flex-1 min-w-0">
            <div class="flex items-center space-x-1.5 mb-1 flex-wrap gap-y-0.5">
              ${legacyTimeBadge}
              ${getMealSourceBadgeHtml(meal.source)}
              <span class="text-xs font-semibold text-slate-200 line-clamp-1">${escapeHtml(meal.name)}</span>
            </div>
            <div class="flex items-center space-x-2 text-[10px] font-mono">
              <span class="text-cyan-400 font-bold">${Math.round(Number(meal.kcal || 0))} kcal</span>
              <span class="text-slate-600">&bull;</span>
              <span class="text-sky-300 font-semibold">${Math.round(Number(meal.protein || 0))}g P</span>
              <span class="text-slate-600">&bull;</span>
              <span class="text-emerald-300">${Math.round(Number(meal.carbs || 0))}g C</span>
              <span class="text-slate-600">&bull;</span>
              <span class="text-amber-300">${Math.round(Number(meal.fat || 0))}g F</span>
            </div>
          </div>
          <div class="flex items-center space-x-1 shrink-0">
            <button type="button" class="edit-meal-btn text-slate-400 hover:text-cyan-300 p-1.5 rounded hover:bg-slate-900 transition" title="Edit meal">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" class="delete-meal-btn text-slate-500 hover:text-rose-400 p-1.5 rounded hover:bg-slate-900 transition" title="Delete meal">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        `;

        itemEl.querySelector('.edit-meal-btn')?.addEventListener('click', () => {
          openEditMealModal(meal.id);
        });
        itemEl.querySelector('.delete-meal-btn')?.addEventListener('click', () => {
          deleteMeal(meal.id);
        });

        itemsContainer.appendChild(itemEl);
      });

      list.appendChild(groupEl);
    });

    if (window.lucide) lucide.createIcons();
  }

  function openEditMealModal(mealId) {
    const day = ensureDay(activeDate);
    const meal = day.meals.find((m) => m.id === mealId);
    if (!meal) return;

    editingMealContext = { date: activeDate, mealId: meal.id };
    document.getElementById('editMealDate').value = activeDate;
    document.getElementById('editMealSlot').value = normalizeMealSlot(meal.mealType || meal.time) || getDefaultMealSlot();
    document.getElementById('editMealName').value = meal.name || '';
    document.getElementById('editMealKcal').value = Math.round(Number(meal.kcal || 0));
    document.getElementById('editMealProtein').value = Number(meal.protein || 0);
    document.getElementById('editMealCarbs').value = Number(meal.carbs || 0);
    document.getElementById('editMealFat').value = Number(meal.fat || 0);

    document.getElementById('editMealModal')?.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }

  function closeEditMealModal() {
    editingMealContext = null;
    document.getElementById('editMealModal')?.classList.add('hidden');
  }

  function saveEditedMeal() {
    if (!editingMealContext) return;
    const { date: origDate, mealId } = editingMealContext;
    const origDay = ensureDay(origDate);
    const idx = origDay.meals.findIndex((m) => m.id === mealId);
    if (idx === -1) {
      closeEditMealModal();
      return;
    }

    const newDate = document.getElementById('editMealDate').value || origDate;
    const newSlot = normalizeMealSlot(document.getElementById('editMealSlot').value) || getDefaultMealSlot();
    const newName = document.getElementById('editMealName').value.trim();
    if (!newName) return;

    const updatedMeal = {
      ...origDay.meals[idx],
      name: newName,
      time: newSlot,
      mealType: newSlot,
      kcal: Number(document.getElementById('editMealKcal').value || 0),
      protein: Number(document.getElementById('editMealProtein').value || 0),
      carbs: Number(document.getElementById('editMealCarbs').value || 0),
      fat: Number(document.getElementById('editMealFat').value || 0)
    };

    if (newDate === origDate) {
      origDay.meals[idx] = updatedMeal;
    } else {
      origDay.meals.splice(idx, 1);
      origDay.synced = false;
      origDay.lastModified = new Date().toISOString();

      const targetDay = ensureDay(newDate);
      targetDay.meals.push(updatedMeal);
      targetDay.synced = false;
      targetDay.lastModified = new Date().toISOString();
    }

    saveState();
    closeEditMealModal();
    renderTopHUD();
    renderLoggedMealsFeed();
    renderPresetsList();
    showToast(
      newDate === origDate ? `Updated: ${newName} (${newSlot})` : `Moved to ${newDate} (${newSlot})`,
      'check-circle'
    );
  }

  function deleteMeal(mealId) {
    const day = ensureDay(activeDate);
    const idx = day.meals.findIndex((m) => m.id === mealId);
    if (idx !== -1) {
      const removed = day.meals.splice(idx, 1)[0];
      saveState();
      renderTopHUD();
      renderLoggedMealsFeed();
      renderPresetsList();
      showToast(`Removed: ${removed.name}`, 'trash');
    }
  }

  function getExerciseMeta(exName) {
    const lower = (exName || '').toLowerCase();
    const isTimed = lower.includes('plank') || lower.includes('(seconds)') || lower.includes('sec');
    const isBodyweight = isTimed || lower.includes('crunch') || lower.includes('knee raise') || lower.includes('pelvic curl');
    return {
      isTimed,
      isBodyweight,
      hasWeight: !isBodyweight,
      repLabel: isTimed ? 'Seconds / Set' : 'Reps / Set',
      repPlaceholder: isTimed ? 'sec' : 'reps',
      repUnit: isTimed ? 's' : ' reps'
    };
  }

  function formatExerciseVolumeText(exData, meta) {
    const wVal = Number(exData.weight || 0);
    const rVal = Number(exData.reps || 0);
    const sVal = Number(exData.sets || 3);
    if (meta.hasWeight || wVal > 0) {
      const vol = (wVal > 0 && rVal > 0 && sVal > 0) ? (wVal * rVal * sVal) : 0;
      return `Vol: <span class="ex-vol-val text-cyan-300 font-semibold">${vol.toLocaleString()} kg</span>`;
    }
    if (meta.isTimed) {
      const totalSec = (rVal > 0 && sVal > 0) ? (rVal * sVal) : 0;
      return `Hold: <span class="ex-vol-val text-cyan-300 font-semibold">${totalSec}s</span>`;
    }
    const totalReps = (rVal > 0 && sVal > 0) ? (rVal * sVal) : 0;
    return `Total: <span class="ex-vol-val text-cyan-300 font-semibold">${totalReps} reps</span>`;
  }

  function normalizeExerciseEntry(day, exName, meta) {
    if (!day.workouts.exercises[exName] || Array.isArray(day.workouts.exercises[exName])) {
      const legacyArr = Array.isArray(day.workouts.exercises[exName]) ? day.workouts.exercises[exName] : [];
      const first = legacyArr[0] || {};
      day.workouts.exercises[exName] = {
        weight: meta.hasWeight ? (first.weight !== undefined ? first.weight : '') : 0,
        reps: first.reps !== undefined ? first.reps : '',
        sets: legacyArr.length > 0 ? legacyArr.length : 3
      };
    } else if (!meta.hasWeight && (day.workouts.exercises[exName].weight === '' || day.workouts.exercises[exName].weight === undefined)) {
      day.workouts.exercises[exName].weight = 0;
    }
    return day.workouts.exercises[exName];
  }

  function getSetCountClamped(exData) {
    const raw = Math.round(Number(exData?.sets || 3));
    return Math.max(1, Math.min(12, isNaN(raw) ? 3 : raw));
  }

  function getCompletedSetList(exData, setsCount) {
    if (!exData) return [];
    const maxSets = setsCount || getSetCountClamped(exData);
    if (Array.isArray(exData.completedSets)) {
      return Array.from(new Set(
        exData.completedSets
          .map((n) => Math.round(Number(n)))
          .filter((n) => n >= 1 && n <= maxSets)
      )).sort((a, b) => a - b);
    }
    if (typeof exData.completedSets === 'number' && exData.completedSets > 0) {
      const count = Math.min(maxSets, Math.round(exData.completedSets));
      return Array.from({ length: count }, (_, i) => i + 1);
    }
    return [];
  }

  function renderExerciseSetPills(exData) {
    const pillsEl = document.getElementById('exerciseModalSetPills');
    const countEl = document.getElementById('exerciseModalSetCount');
    if (!pillsEl) return;

    const setsCount = getSetCountClamped(exData);
    const completed = new Set(getCompletedSetList(exData, setsCount));
    pillsEl.innerHTML = '';

    for (let i = 1; i <= setsCount; i++) {
      const isDone = completed.has(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isDone
        ? 'ex-set-pill px-2.5 py-1 rounded-full border border-emerald-400 bg-emerald-950/90 text-emerald-300 text-[10px] font-bold transition active:scale-95 tabular-nums shadow-glow-emerald'
        : 'ex-set-pill px-2.5 py-1 rounded-full border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-[10px] font-semibold transition active:scale-95 tabular-nums';
      btn.textContent = isDone ? `S${i} ✓` : `S${i}`;
      btn.title = isDone ? `Uncheck Set ${i}` : `Mark Set ${i} done`;
      btn.addEventListener('click', () => {
        const nextSet = new Set(getCompletedSetList(exData, setsCount));
        if (nextSet.has(i)) nextSet.delete(i);
        else nextSet.add(i);
        exData.completedSets = Array.from(nextSet).sort((a, b) => a - b);
        saveState();
        renderExerciseSetPills(exData);
      });
      pillsEl.appendChild(btn);
    }

    if (countEl) {
      const doneCount = completed.size;
      countEl.textContent = `${doneCount}/${setsCount}`;
      countEl.className = doneCount >= setsCount
        ? 'text-[10px] font-bold text-emerald-400 tabular-nums shrink-0'
        : doneCount > 0
          ? 'text-[10px] font-bold text-cyan-300 tabular-nums shrink-0'
          : 'text-[10px] font-bold text-slate-400 tabular-nums shrink-0';
    }
  }

  function getExerciseVideoUrl(exName) {
    const guide = EXERCISE_GUIDES[exName];
    if (guide?.videoUrl) return guide.videoUrl;
    const query = `${exName} proper form tutorial`;
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  }

  function formatTimerClock(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function playTimerChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [0, 0.22].forEach((offset, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(idx === 0 ? 740 : 980, now + offset);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.19);
        });
        setTimeout(() => ctx.close?.().catch(() => {}), 800);
      }
    } catch (e) {
      // AudioContext may be blocked on some devices
    }
    try {
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    } catch (e) {
      // Ignore vibration failures
    }
  }

  function stopExerciseTimer() {
    if (exerciseTimer.intervalId) {
      clearInterval(exerciseTimer.intervalId);
      exerciseTimer.intervalId = null;
    }
    exerciseTimer.running = false;
  }

  function renderExerciseTimerUI() {
    const labelEl = document.getElementById('exerciseTimerLabel');
    const displayEl = document.getElementById('exerciseTimerDisplay');
    const barEl = document.getElementById('exerciseTimerBar');
    const toggleBtnEl = document.getElementById('exerciseTimerToggleBtn');

    if (labelEl) labelEl.textContent = exerciseTimer.label;
    if (displayEl) {
      displayEl.textContent = formatTimerClock(exerciseTimer.remainingMs);
      displayEl.className = exerciseTimer.remainingMs <= 0
        ? 'text-sm font-black text-emerald-400 tabular-nums tracking-wider'
        : exerciseTimer.running
          ? 'text-sm font-black text-amber-300 tabular-nums tracking-wider'
          : 'text-sm font-black text-cyan-300 tabular-nums tracking-wider';
    }
    if (barEl) {
      const totalMs = Math.max(1000, exerciseTimer.totalSec * 1000);
      const pct = Math.max(0, Math.min(100, (exerciseTimer.remainingMs / totalMs) * 100));
      barEl.style.width = `${pct}%`;
      barEl.className = exerciseTimer.remainingMs <= 0
        ? 'h-full bg-emerald-400 transition-all duration-150'
        : exerciseTimer.running
          ? 'h-full bg-amber-400 transition-all duration-150'
          : 'h-full bg-cyan-400 transition-all duration-150';
    }
    if (toggleBtnEl) {
      const btnState = exerciseTimer.running
        ? 'pause'
        : exerciseTimer.remainingMs <= 0
          ? 'restart'
          : 'start';
      if (toggleBtnEl.getAttribute('data-state') !== btnState) {
        toggleBtnEl.setAttribute('data-state', btnState);
        const iconName = btnState === 'pause' ? 'pause' : btnState === 'restart' ? 'rotate-ccw' : 'play';
        const btnText = btnState === 'pause' ? 'Pause' : btnState === 'restart' ? 'Restart' : 'Start';
        toggleBtnEl.innerHTML = `<i data-lucide="${iconName}" class="w-3.5 h-3.5"></i><span>${btnText}</span>`;
        if (window.lucide) lucide.createIcons();
      }
      toggleBtnEl.className = exerciseTimer.running
        ? 'py-1.5 rounded-md bg-amber-950 hover:bg-amber-900 border border-amber-500/40 text-amber-300 font-bold text-[11px] uppercase flex items-center justify-center space-x-1 transition active:scale-95'
        : 'py-1.5 rounded-md bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 font-bold text-[11px] uppercase flex items-center justify-center space-x-1 transition active:scale-95';
    }
  }

  function configureExerciseTimer(sec, mode = 'rest', autoStart = false) {
    stopExerciseTimer();
    const cleanSec = Math.max(5, Math.round(Number(sec || 60)));
    exerciseTimer.mode = mode;
    exerciseTimer.label = mode === 'hold' ? 'Hold Timer' : 'Rest Timer';
    exerciseTimer.totalSec = cleanSec;
    exerciseTimer.remainingMs = cleanSec * 1000;
    renderExerciseTimerUI();
    if (autoStart) {
      toggleExerciseTimer();
    }
  }

  function toggleExerciseTimer() {
    if (exerciseTimer.running) {
      exerciseTimer.remainingMs = Math.max(0, exerciseTimer.endAt - Date.now());
      stopExerciseTimer();
      renderExerciseTimerUI();
      return;
    }

    if (exerciseTimer.remainingMs <= 0) {
      exerciseTimer.remainingMs = exerciseTimer.totalSec * 1000;
    }

    exerciseTimer.running = true;
    exerciseTimer.endAt = Date.now() + exerciseTimer.remainingMs;
    renderExerciseTimerUI();

    exerciseTimer.intervalId = setInterval(() => {
      const rem = exerciseTimer.endAt - Date.now();
      if (rem <= 0) {
        exerciseTimer.remainingMs = 0;
        stopExerciseTimer();
        renderExerciseTimerUI();
        playTimerChime();
        showToast(
          exerciseTimer.mode === 'hold' ? 'Hold Complete!' : 'Rest Complete — Next Set!',
          'timer'
        );
      } else {
        exerciseTimer.remainingMs = rem;
        renderExerciseTimerUI();
      }
    }, 150);
  }

  function renderExerciseTimerPresets(meta, exData) {
    const container = document.getElementById('exerciseTimerPresets');
    if (!container) return;
    container.innerHTML = '';

    const presets = [];
    if (meta.isTimed) {
      const loggedSec = Number(exData?.reps || 0);
      if (loggedSec >= 5 && ![30, 45, 60].includes(loggedSec)) {
        presets.push({ label: `Hold ${loggedSec}s`, sec: loggedSec, mode: 'hold' });
      }
      presets.push(
        { label: 'Hold 30s', sec: 30, mode: 'hold' },
        { label: 'Hold 45s', sec: 45, mode: 'hold' },
        { label: 'Hold 60s', sec: 60, mode: 'hold' },
        { label: 'Rest 60s', sec: 60, mode: 'rest' },
        { label: 'Rest 90s', sec: 90, mode: 'rest' }
      );
    } else {
      presets.push(
        { label: 'Rest 60s', sec: 60, mode: 'rest' },
        { label: 'Rest 90s', sec: 90, mode: 'rest' },
        { label: 'Rest 120s', sec: 120, mode: 'rest' }
      );
    }

    presets.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = exerciseTimer.mode === p.mode && exerciseTimer.totalSec === p.sec;
      btn.className = isSelected
        ? 'px-2 py-1 rounded-md border border-cyan-400 bg-cyan-950/90 text-cyan-200 text-[10px] font-bold transition active:scale-95'
        : 'px-2 py-1 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-semibold transition active:scale-95';
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        configureExerciseTimer(p.sec, p.mode, true);
        renderExerciseTimerPresets(meta, exData);
      });
      container.appendChild(btn);
    });
  }

  function openExerciseLogModal(exName) {
    const day = ensureDay(activeDate);
    const meta = getExerciseMeta(exName);
    const exData = normalizeExerciseEntry(day, exName, meta);
    const topSetInfo = getHistoricalTopSet(exName, activeDate);

    activeExerciseModalName = exName;
    activeExerciseModalTopSet = topSetInfo;

    const titleEl = document.getElementById('exerciseModalTitle');
    const videoLink = document.getElementById('exerciseModalVideoLink');
    const cueBox = document.getElementById('exerciseModalCueBox');
    const cueText = document.getElementById('exerciseModalCueText');
    const lastBadge = document.getElementById('exerciseModalLastBadge');
    const fillBtn = document.getElementById('exerciseModalFillLastBtn');
    const inputsGrid = document.getElementById('exerciseModalInputsGrid');
    const weightWrap = document.getElementById('exerciseModalWeightWrap');
    const weightInput = document.getElementById('exerciseModalWeight');
    const repsLabel = document.getElementById('exerciseModalRepsLabel');
    const repsInput = document.getElementById('exerciseModalReps');
    const setsInput = document.getElementById('exerciseModalSets');
    const volEl = document.getElementById('exerciseModalVolume');
    const finishBtn = document.getElementById('exerciseModalFinishBtn');

    if (titleEl) titleEl.textContent = exName;
    if (videoLink) videoLink.href = getExerciseVideoUrl(exName);

    const guide = EXERCISE_GUIDES[exName];
    if (cueBox && cueText) {
      if (guide?.cue) {
        cueText.textContent = guide.cue;
        cueBox.classList.remove('hidden');
      } else {
        cueText.textContent = '';
        cueBox.classList.add('hidden');
      }
    }

    if (lastBadge && fillBtn) {
      if (topSetInfo) {
        const lastSummary = topSetInfo.weight > 0
          ? `${topSetInfo.weight}kg × ${topSetInfo.reps}${meta.repUnit} (${topSetInfo.sets} sets)`
          : `${topSetInfo.reps}${meta.repUnit} × ${topSetInfo.sets} sets`;
        lastBadge.textContent = `Last: ${lastSummary}`;
        lastBadge.className = 'text-[10px] px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-500/30 font-semibold';
        fillBtn.classList.remove('hidden');
      } else {
        lastBadge.textContent = 'Baseline / New';
        lastBadge.className = 'text-[10px] px-2 py-0.5 rounded bg-slate-950 text-slate-500 border border-slate-800';
        fillBtn.classList.add('hidden');
      }
    }

    if (inputsGrid && weightWrap) {
      if (meta.hasWeight) {
        inputsGrid.className = 'grid grid-cols-3 gap-2 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800';
        weightWrap.classList.remove('hidden');
      } else {
        inputsGrid.className = 'grid grid-cols-2 gap-2 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800';
        weightWrap.classList.add('hidden');
      }
    }

    if (weightInput) weightInput.value = meta.hasWeight && exData.weight !== '' ? exData.weight : '';
    if (repsLabel) repsLabel.textContent = meta.repLabel;
    if (repsInput) {
      repsInput.placeholder = meta.repPlaceholder;
      repsInput.value = exData.reps !== '' ? exData.reps : '';
    }
    if (setsInput) setsInput.value = exData.sets !== '' ? exData.sets : 3;
    if (volEl) volEl.innerHTML = formatExerciseVolumeText(exData, meta);
    renderExerciseSetPills(exData);

    const isDone = (day.workouts.finishedExercises || []).includes(exName);
    if (finishBtn) {
      finishBtn.querySelector('span').textContent = isDone ? 'Save Changes' : 'Finish Movement';
    }

    const defaultSec = meta.isTimed
      ? (Number(exData.reps || 0) >= 5 ? Number(exData.reps) : (Number(topSetInfo?.reps || 0) >= 5 ? Number(topSetInfo.reps) : 30))
      : 90;
    configureExerciseTimer(defaultSec, meta.isTimed ? 'hold' : 'rest', false);
    renderExerciseTimerPresets(meta, exData);

    document.getElementById('exerciseLogModal')?.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }

  function closeExerciseLogModal() {
    stopExerciseTimer();
    activeExerciseModalName = null;
    activeExerciseModalTopSet = null;
    document.getElementById('exerciseLogModal')?.classList.add('hidden');
    renderTabGym();
  }

  // 5. Tab 3: 10:15 AM Gym Logger (HealthifyMe-style Compact List + Sheet)
  function renderTabGym() {
    const day = ensureDay(activeDate);
    const activeSplit = day.workouts.activeSplit || 'upper';
    day.workouts.finishedExercises = day.workouts.finishedExercises || [];

    // Highlight Split Selector Buttons
    document.querySelectorAll('.split-select-btn').forEach((btn) => {
      const split = btn.getAttribute('data-split');
      if (split === activeSplit) {
        btn.className = 'split-select-btn py-1.5 px-2 rounded font-semibold text-center transition bg-cyan-950 text-cyan-300 border border-cyan-500/40 shadow-glow-cyan-sm';
      } else {
        btn.className = 'split-select-btn py-1.5 px-2 rounded font-semibold text-center transition text-slate-400 hover:text-slate-200 hover:bg-slate-900';
      }
    });

    const plannedContainer = document.getElementById('plannedExercisesContainer');
    const completedContainer = document.getElementById('completedExercisesContainer');
    const completedSection = document.getElementById('completedExercisesSection');
    const plannedDonePlaceholder = document.getElementById('plannedAllDonePlaceholder');
    const completeBanner = document.getElementById('workoutCompleteBanner');

    if (plannedContainer) plannedContainer.innerHTML = '';
    if (completedContainer) completedContainer.innerHTML = '';

    const splitExercises = state.settings.exercises[activeSplit] || DEFAULT_EXERCISES[activeSplit] || [];
    const finishedSet = new Set(day.workouts.finishedExercises);

    const plannedList = splitExercises.filter((ex) => !finishedSet.has(ex));
    const completedList = splitExercises.filter((ex) => finishedSet.has(ex));

    let totalTonnage = 0;

    // --- RENDER PLANNED EXERCISES (Pure exercise name + '+' button) ---
    plannedList.forEach((exName) => {
      const meta = getExerciseMeta(exName);
      const exData = normalizeExerciseEntry(day, exName, meta);
      const wVal = Number(exData.weight || 0);
      const rVal = Number(exData.reps || 0);
      const sVal = Number(exData.sets || 3);
      totalTonnage += (wVal > 0 && rVal > 0 && sVal > 0) ? (wVal * rVal * sVal) : 0;

      const row = document.createElement('div');
      row.className = 'planned-ex-row bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 rounded-xl px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer transition active:scale-[0.99]';
      const setsCount = getSetCountClamped(exData);
      const doneCount = getCompletedSetList(exData, setsCount).length;
      const partialChipHtml = (doneCount > 0 && doneCount < setsCount)
        ? `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700 tabular-nums shrink-0">${doneCount}/${setsCount}</span>`
        : '';
      row.innerHTML = `
        <div class="flex items-center space-x-2.5 min-w-0">
          <span class="w-1.5 h-3.5 bg-cyan-400 rounded-full shrink-0"></span>
          <h3 class="text-xs font-bold font-mono text-slate-100 truncate">${escapeHtml(exName)}</h3>
          ${partialChipHtml}
        </div>
        <button type="button" class="open-ex-log-btn p-1.5 rounded-lg bg-cyan-950/90 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 transition shrink-0 shadow-glow-cyan-sm" title="Log ${escapeHtml(exName)}">
          <i data-lucide="plus" class="w-4 h-4"></i>
        </button>
      `;

      row.addEventListener('click', () => {
        openExerciseLogModal(exName);
      });

      if (plannedContainer) plannedContainer.appendChild(row);
    });

    // --- RENDER COMPLETED EXERCISES ---
    completedList.forEach((exName) => {
      const meta = getExerciseMeta(exName);
      const exData = day.workouts.exercises[exName] || { weight: '', reps: '', sets: 3 };
      let w = 0;
      let r = 0;
      let s = 3;

      if (Array.isArray(exData)) {
        const first = exData[0] || {};
        w = Number(first.weight || 0);
        r = Number(first.reps || 0);
        s = exData.length || 3;
      } else {
        w = Number(exData.weight || 0);
        r = Number(exData.reps || 0);
        s = Number(exData.sets || 3);
      }

      const exVolume = (w > 0 && r > 0 && s > 0) ? (w * r * s) : 0;
      totalTonnage += exVolume;

      const summaryText = w > 0
        ? `${w}kg &times; ${r}${meta.repUnit} (${s} sets)`
        : (r > 0 ? `${r}${meta.repUnit} &times; ${s} sets` : 'Completed');

      const rightStatText = (meta.hasWeight || w > 0)
        ? `${exVolume.toLocaleString()} kg Vol`
        : (meta.isTimed ? `${r * s}s Hold` : `${r * s} Reps`);

      const card = document.createElement('div');
      card.className = 'bg-gradient-to-r from-slate-900/90 via-slate-900 to-emerald-950/20 border border-emerald-500/30 hover:border-emerald-400/50 rounded-xl p-3 space-y-2 cursor-pointer transition';

      card.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center space-x-2 min-w-0">
            <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-400 shrink-0"></i>
            <h4 class="text-xs font-bold font-mono text-emerald-300 truncate">${escapeHtml(exName)}</h4>
          </div>
          <button type="button" class="reopen-movement-btn px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-cyan-300 border border-slate-700 flex items-center space-x-1 transition active:scale-95 shrink-0" data-ex="${escapeHtml(exName)}" title="Reopen this movement to Planned">
            <i data-lucide="rotate-ccw" class="w-3 h-3"></i>
            <span>Reopen</span>
          </button>
        </div>
        <div class="flex items-center justify-between text-[11px] font-mono border-t border-slate-800/80 pt-1.5">
          <span class="text-emerald-300 font-bold">${summaryText}</span>
          <span class="text-cyan-300 font-semibold">${rightStatText}</span>
        </div>
      `;

      card.querySelector('.reopen-movement-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        reopenExercise(exName);
      });
      card.addEventListener('click', () => {
        openExerciseLogModal(exName);
      });

      if (completedContainer) completedContainer.appendChild(card);
    });

    // Update section badges & visibility
    const plannedBadge = document.getElementById('plannedExercisesBadge');
    const completedBadge = document.getElementById('completedExercisesBadge');

    if (plannedBadge) plannedBadge.textContent = `${plannedList.length} Pending`;
    if (completedBadge) completedBadge.textContent = `${completedList.length} Done`;

    if (plannedDonePlaceholder) {
      plannedDonePlaceholder.classList.toggle('hidden', plannedList.length > 0 || splitExercises.length === 0);
    }
    if (completedSection) {
      completedSection.classList.toggle('hidden', completedList.length === 0);
    }
    if (completeBanner) {
      completeBanner.classList.toggle('hidden', !(plannedList.length === 0 && completedList.length > 0));
    }

    // Update Tonnage Badge
    const tonnageBadge = document.getElementById('gymTonnageBadge');
    if (tonnageBadge) {
      tonnageBadge.textContent = `${totalTonnage.toLocaleString()} kg Tonnage`;
    }

    renderTopHUD();

    if (window.lucide) lucide.createIcons();
  }

  function finishExercise(exName) {
    const day = ensureDay(activeDate);
    day.workouts.finishedExercises = day.workouts.finishedExercises || [];
    if (!day.workouts.finishedExercises.includes(exName)) {
      day.workouts.finishedExercises.push(exName);
    }
    const meta = getExerciseMeta(exName);
    const exData = normalizeExerciseEntry(day, exName, meta);
    const setsCount = getSetCountClamped(exData);
    exData.completedSets = Array.from({ length: setsCount }, (_, i) => i + 1);

    saveState();
    renderTabGym();
    showToast(`${exName} Completed!`, 'check-circle');
  }

  function reopenExercise(exName) {
    const day = ensureDay(activeDate);
    day.workouts.finishedExercises = day.workouts.finishedExercises || [];
    day.workouts.finishedExercises = day.workouts.finishedExercises.filter((name) => name !== exName);
    saveState();
    renderTabGym();
    showToast(`${exName} Reopened`, 'rotate-ccw');
  }

  function updateTonnageBadge() {
    const day = ensureDay(activeDate);
    let totalTonnage = 0;
    const exercises = day.workouts.exercises || {};
    for (const ex in exercises) {
      const data = exercises[ex];
      if (Array.isArray(data)) {
        data.forEach((s) => {
          if (s.weight && s.reps) totalTonnage += Number(s.weight) * Number(s.reps);
        });
      } else if (typeof data === 'object' && data !== null) {
        const w = Number(data.weight || 0);
        const r = Number(data.reps || 0);
        const s = Number(data.sets || 3);
        if (w > 0 && r > 0 && s > 0) totalTonnage += (w * r * s);
      }
    }
    const tonnageBadge = document.getElementById('gymTonnageBadge');
    if (tonnageBadge) {
      tonnageBadge.textContent = `${totalTonnage.toLocaleString()} kg Tonnage`;
    }
    renderTopHUD();
  }

  // Query most recent prior session (or fallback across history) for progressive overload
  function getHistoricalTopSet(exerciseName, excludeDate) {
    const candidateNames = [exerciseName];
    if (exerciseName === 'DB Romanian Deadlifts') {
      candidateNames.push('DB / Barbell Romanian Deadlifts');
    }

    const dates = Object.keys(state.days)
      .filter((d) => d !== excludeDate)
      .sort((a, b) => b.localeCompare(a));

    const priorDates = dates.filter((d) => d < excludeDate);
    const searchOrder = priorDates.length > 0 ? priorDates : dates;

    for (const d of searchOrder) {
      const dayData = state.days[d];
      const exercisesMap = dayData?.workouts?.exercises;
      if (!exercisesMap) continue;

      let exData = null;
      for (const name of candidateNames) {
        if (exercisesMap[name]) {
          exData = exercisesMap[name];
          break;
        }
      }
      if (!exData) continue;

      if (Array.isArray(exData)) {
        let bestW = -1;
        let bestR = 0;
        let validSets = 0;
        exData.forEach((s) => {
          const w = Number(s.weight || 0);
          const r = Number(s.reps || 0);
          if (r > 0) {
            validSets++;
            if (w > bestW || (w === bestW && r > bestR)) {
              bestW = w;
              bestR = r;
            }
          }
        });
        if (bestR > 0) {
          return {
            weight: bestW >= 0 ? bestW : 0,
            reps: bestR,
            sets: validSets || exData.length || 3,
            date: d
          };
        }
      } else if (typeof exData === 'object' && exData !== null) {
        const w = Number(exData.weight || 0);
        const r = Number(exData.reps || 0);
        const s = Number(exData.sets || 3);
        if (r > 0) {
          return { weight: w, reps: r, sets: s, date: d };
        }
      }
    }

    return null;
  }

  // 6. Tab 4: JARVIS Uplink & Settings
  function renderTabSettings() {
    const targets = state.settings.targets || DEFAULT_TARGETS;

    document.getElementById('settingGasUrl').value = state.settings.gasWebhookUrl || '';
    document.getElementById('settingGeminiApiKey').value = state.settings.geminiApiKey || '';
    document.getElementById('settingGeminiModel').value = state.settings.geminiModel || 'gemini-2.5-flash';

    document.getElementById('settingTargetCalories').value = targets.calories;
    document.getElementById('settingTargetProtein').value = targets.protein;
    document.getElementById('settingTargetCarbs').value = targets.carbs;
    document.getElementById('settingTargetFat').value = targets.fat;
    document.getElementById('settingTargetSteps').value = targets.steps;
  }

  // --- 7-DAY TELEMETRY COMPILER ---

  function compile7DayTelemetry() {
    // Generate the 7 consecutive dates ending on activeDate
    const dateList = [];
    const baseDate = new Date(activeDate + 'T12:00:00');
    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dateList.push(`${y}-${m}-${day}`);
    }

    const startDate = dateList[0];
    const endDate = dateList[dateList.length - 1];

    let totalWeight = 0;
    let weightCount = 0;
    let totalSteps = 0;
    let stepsCount = 0;
    let totalKcal = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    let daysWithMeals = 0;

    let vacuumsDone = 0;
    let cookOilDone = 0;
    let cokeZeroDone = 0;

    let totalWeekTonnage = 0;
    const workoutSummaries = [];

    const tableRows = [];

    dateList.forEach((dStr) => {
      const day = state.days[dStr] || {
        biometrics: { weight: null, subcutaneousFat: null, waistBraced: null, waistRelaxed: null, steps: 0 },
        habits: { vacuums: false, cookOil: false, cokeZero: false },
        meals: [],
        workouts: { activeSplit: 'rest', exercises: {} }
      };

      const bio = day.biometrics || {};
      const habits = day.habits || {};
      const meals = day.meals || [];
      const workouts = day.workouts || {};

      // Biometrics
      if (bio.weight) {
        totalWeight += Number(bio.weight);
        weightCount++;
      }
      if (bio.steps) {
        totalSteps += Number(bio.steps);
        stepsCount++;
      }

      // Habits
      if (habits.vacuums) vacuumsDone++;
      if (habits.cookOil) cookOilDone++;
      if (habits.cokeZero) cokeZeroDone++;

      // Nutrition
      let dayKcal = 0, dayP = 0, dayC = 0, dayF = 0;
      meals.forEach((m) => {
        dayKcal += Number(m.kcal || 0);
        dayP += Number(m.protein || 0);
        dayC += Number(m.carbs || 0);
        dayF += Number(m.fat || 0);
      });

      if (meals.length > 0) {
        totalKcal += dayKcal;
        totalProtein += dayP;
        totalCarbs += dayC;
        totalFat += dayF;
        daysWithMeals++;
      }

      // Workouts
      let dayTonnage = 0;
      let loggedExercisesCount = 0;
      const exTops = [];
      const exMap = workouts.exercises || {};
      for (const ex in exMap) {
        const val = exMap[ex];
        const meta = getExerciseMeta(ex);
        if (Array.isArray(val)) {
          let topW = 0, topR = 0;
          val.forEach((s) => {
            const w = Number(s.weight || 0);
            const r = Number(s.reps || 0);
            dayTonnage += (w * r);
            if (w > topW || (w === topW && r > topR)) { topW = w; topR = r; }
          });
          if (topR > 0) {
            loggedExercisesCount++;
            exTops.push(topW > 0 ? `${ex}: ${topW}kgx${topR}` : `${ex}: ${topR}${meta.repUnit}`);
          }
        } else if (typeof val === 'object' && val !== null) {
          const w = Number(val.weight || 0);
          const r = Number(val.reps || 0);
          const s = Number(val.sets || 3);
          if (r > 0) {
            loggedExercisesCount++;
            dayTonnage += (w * r * s);
            exTops.push(w > 0 ? `${ex}: ${w}kgx${r}x${s}` : `${ex}: ${r}${meta.repUnit}x${s}`);
          }
        }
      }
      totalWeekTonnage += dayTonnage;
      if (dayTonnage > 0 || loggedExercisesCount > 0) {
        workoutSummaries.push(`- **${dStr} (${workouts.activeSplit || 'Gym'})**: ${dayTonnage.toLocaleString()} kg | Top Lifts: ${exTops.slice(0, 3).join(', ')}`);
      }

      // Row formatting
      tableRows.push(`| ${dStr} | ${bio.weight || '-'} | ${bio.subcutaneousFat || '-'} | ${bio.waistBraced || '-'} | ${bio.waistRelaxed || '-'} | ${bio.steps || 0} | ${Math.round(dayKcal)} | ${Math.round(dayP)} | ${Math.round(dayC)} | ${Math.round(dayF)} | ${habits.vacuums ? 'YES' : 'NO'} |`);
    });

    const avgWeight = weightCount > 0 ? (totalWeight / weightCount).toFixed(1) : 'N/A';
    const avgSteps = stepsCount > 0 ? Math.round(totalSteps / stepsCount) : 0;
    const avgKcal = daysWithMeals > 0 ? Math.round(totalKcal / daysWithMeals) : 0;
    const avgProtein = daysWithMeals > 0 ? Math.round(totalProtein / daysWithMeals) : 0;
    const avgCarbs = daysWithMeals > 0 ? Math.round(totalCarbs / daysWithMeals) : 0;
    const avgFat = daysWithMeals > 0 ? Math.round(totalFat / daysWithMeals) : 0;

    const targets = state.settings.targets || DEFAULT_TARGETS;

    const markdown = `# PROJECT TAHITI v2.3 // 7-DAY TELEMETRY UPLINK
**Subject:** Udit Khot | Body Recomposition & Hypertrophy Matrix
**Window:** ${startDate} to ${endDate} (7 Days)
**Timestamp:** ${new Date().toISOString()}

---

## 1. 7-Day Macro Averages vs Targets
- **Target:** ${targets.calories} kcal | ${targets.protein}g Protein | ${targets.carbs}g Carbs | ${targets.fat}g Fat | ${targets.steps} Steps
- **Actual (${daysWithMeals}/7d Avg):** ${avgKcal} kcal | ${avgProtein}g Protein | ${avgCarbs}g Carbs | ${avgFat}g Fat | ${avgSteps} Steps (${stepsCount}/7d)
- **Caloric Delta:** ${avgKcal - targets.calories > 0 ? '+' : ''}${avgKcal - targets.calories} kcal/day
- **Protein Delta:** ${avgProtein - targets.protein > 0 ? '+' : ''}${avgProtein - targets.protein} g/day

## 2. Core Habit Adherence
- **Stomach Vacuums (4x20s):** ${vacuumsDone}/7 (${Math.round((vacuumsDone / 7) * 100)}%)
- **Average Morning Fasted Weight:** ${avgWeight} kg

## 3. Daily Biometrics & Nutrition Matrix
| Date | Weight (kg) | Subcut (kg) | Waist Braced (in) | Waist Relaxed (in) | Steps | Kcal | P (g) | C (g) | F (g) | Vacuums |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${tableRows.join('\n')}

## 4. Progressive Overload & Training Volume
- **Total 7-Day Tonnage:** ${totalWeekTonnage.toLocaleString()} kg
${workoutSummaries.length > 0 ? workoutSummaries.join('\n') : '- No gym sessions recorded in this 7-day window.'}

---

## 5. Instructions for Gemini Coach
Analyze the 7-day telemetry data above:
1. Evaluate rate of fat loss vs muscle retention based on weight trend, waist braced/relaxed changes, and daily protein intake.
2. Review progressive overload consistency in the recorded gym sessions.
3. Suggest 3 high-impact micro-adjustments for next week's macro distribution or training split to break through plateaus.`;

    return markdown;
  }

  // --- INDEXEDDB AI PENDING QUEUE ---

  let aiQueueDbPromise = null;

  function openAiQueueDb() {
    if (!window.indexedDB) {
      return Promise.reject(new Error('IndexedDB unavailable'));
    }
    if (aiQueueDbPromise) return aiQueueDbPromise;

    aiQueueDbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(AI_QUEUE_DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(AI_QUEUE_STORE)) {
          db.createObjectStore(AI_QUEUE_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        const db = e.target.result;
        db.onversionchange = () => {
          db.close();
          aiQueueDbPromise = null;
        };
        resolve(db);
      };
      req.onerror = (e) => {
        aiQueueDbPromise = null;
        reject(e.target.error || new Error('IndexedDB open failed'));
      };
      req.onblocked = () => {
        aiQueueDbPromise = null;
        reject(new Error('IndexedDB blocked'));
      };
    });
    return aiQueueDbPromise;
  }

  async function getAllQueuedMeals() {
    try {
      const db = await openAiQueueDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(AI_QUEUE_STORE, 'readonly');
        const store = tx.objectStore(AI_QUEUE_STORE);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return [...memoryQueueFallback].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
  }

  async function putQueuedMeal(item) {
    try {
      const db = await openAiQueueDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AI_QUEUE_STORE, 'readwrite');
        const store = tx.objectStore(AI_QUEUE_STORE);
        store.put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
      });
    } catch (e) {
      const idx = memoryQueueFallback.findIndex((m) => m.id === item.id);
      if (idx >= 0) memoryQueueFallback[idx] = item;
      else memoryQueueFallback.push(item);
    }
  }

  async function deleteQueuedMeal(id) {
    try {
      const db = await openAiQueueDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AI_QUEUE_STORE, 'readwrite');
        const store = tx.objectStore(AI_QUEUE_STORE);
        store.delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
      });
    } catch (e) {
      memoryQueueFallback = memoryQueueFallback.filter((m) => m.id !== id);
    }
  }

  // --- CLIENT-SIDE PHOTO COMPRESSION ---

  function compressImageFile(file, maxDim = 1024, quality = 0.82) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve(null);
      reader.onload = (re) => {
        const rawDataUrl = re.target.result;
        const rawBase64 = rawDataUrl.split(',')[1];
        const rawMime = file.type || 'image/jpeg';

        const img = new Image();
        img.onerror = () => resolve({ dataUrl: rawDataUrl, base64: rawBase64, mime: rawMime });
        img.onload = () => {
          try {
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (!w || !h) {
              resolve({ dataUrl: rawDataUrl, base64: rawBase64, mime: rawMime });
              return;
            }
            if (w > maxDim || h > maxDim) {
              if (w >= h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
            const compressedBase64 = compressedDataUrl.split(',')[1];
            resolve({
              dataUrl: compressedDataUrl,
              base64: compressedBase64,
              mime: 'image/jpeg'
            });
          } catch (canvasErr) {
            resolve({ dataUrl: rawDataUrl, base64: rawBase64, mime: rawMime });
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  // --- GEMINI VISION AI ENGINE (WITH AUTO-FALLBACK & AUTO-QUEUE) ---

  function buildMealVisionParts(imageBase64, imageMime, textDesc) {
    const parts = [];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: imageMime || 'image/jpeg',
          data: imageBase64
        }
      });
    }
    const systemPrompt = `You are JARVIS, an expert precision fitness and nutritional telemetry AI analyzing meals for body recomposition.
Analyze this meal (from the provided image and/or user notes) with clinical accuracy, especially calibrated for Indian home cooking, gym diets, and body recomposition.
User meal notes: "${textDesc || 'Visual meal identification only'}".

You MUST return a STRICT JSON object only (no markdown, no backticks, no conversational text) matching this schema:
{
  "name": "Concise Descriptive Meal Name (e.g. 150g Grilled Chicken Breast + 2 Whole Wheat Phulkas)",
  "kcal": 420,
  "protein": 45,
  "carbs": 38,
  "fat": 12
}
Estimate realistic portion sizes and account for standard cooking oils. All macronutrient values MUST be valid numbers.`;
    parts.push({ text: systemPrompt });
    return parts;
  }

  function getCandidateModels() {
    const primary = (state.settings.geminiModel || 'gemini-2.5-flash').trim();
    const list = [];
    [primary, ...GEMINI_FALLBACK_MODELS].forEach((m) => {
      if (m && !list.includes(m)) list.push(m);
    });
    return list;
  }

  function cleanAndParseGeminiJson(rawText) {
    let cleaned = (rawText || '').trim();
    if (cleaned.startsWith('```json')) cleaned = cleaned.substring(7);
    if (cleaned.startsWith('```')) cleaned = cleaned.substring(3);
    if (cleaned.endsWith('```')) cleaned = cleaned.substring(0, cleaned.length - 3);
    cleaned = cleaned.trim();
    return JSON.parse(cleaned);
  }

  async function callGeminiWithFallback(parts, onStatus) {
    const apiKey = state.settings.geminiApiKey || '';
    const models = getCandidateModels();
    let lastError = null;

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      if (i > 0 && onStatus) {
        onStatus(`Primary busy — switching to ${model}...`);
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: parts }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2
            }
          })
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const msg = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`;
          const err = new Error(msg);
          err.status = response.status;
          // Auth/bad-request errors (except 404 model-not-found) won't succeed on fallback models
          const isAuthOrInvalid = (response.status === 400 || response.status === 401 || response.status === 403);
          err.isTransient = !isAuthOrInvalid;
          if (isAuthOrInvalid) {
            throw err;
          }
          lastError = err;
          if (i < models.length - 1) {
            await new Promise((r) => setTimeout(r, 450));
          }
          continue;
        }

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          const emptyErr = new Error('Gemini returned an empty response.');
          emptyErr.isTransient = true;
          lastError = emptyErr;
          continue;
        }

        const parsed = cleanAndParseGeminiJson(rawText);
        return { parsed, modelUsed: model };
      } catch (err) {
        clearTimeout(timeoutId);
        if (err.isTransient === false) {
          throw err;
        }
        err.isTransient = true;
        lastError = err;
        if (i < models.length - 1) {
          await new Promise((r) => setTimeout(r, 450));
        }
      }
    }

    const finalErr = new Error(lastError?.message || 'All Gemini models unavailable');
    finalErr.isTransient = true;
    throw finalErr;
  }

  function resetAiModalInputs() {
    activeQueuedMealId = null;
    aiImageBase64 = null;
    aiImageMime = null;
    const aiImageInput = document.getElementById('aiImageInput');
    const aiCameraInput = document.getElementById('aiCameraInput');
    const imagePreview = document.getElementById('imagePreview');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const dropzoneContent = document.getElementById('dropzoneContent');
    const textInput = document.getElementById('aiTextDescription');
    const resultCard = document.getElementById('aiResultCard');
    const queuedBanner = document.getElementById('aiQueuedContextBanner');

    if (aiImageInput) aiImageInput.value = '';
    if (aiCameraInput) aiCameraInput.value = '';
    if (imagePreview) imagePreview.src = '';
    if (imagePreviewContainer) imagePreviewContainer.classList.add('hidden');
    if (dropzoneContent) dropzoneContent.classList.remove('hidden');
    if (textInput) textInput.value = '';
    if (resultCard) resultCard.classList.add('hidden');
    if (queuedBanner) {
      queuedBanner.textContent = '';
      queuedBanner.classList.add('hidden');
    }
  }

  function populateAiResultCard(parsed, queuedItem = null) {
    document.getElementById('aiResultName').value = parsed.name || 'AI Analyzed Meal';
    document.getElementById('aiResultKcal').value = Math.round(Number(parsed.kcal || 0));
    document.getElementById('aiResultProtein').value = Math.round(Number(parsed.protein || 0));
    document.getElementById('aiResultCarbs').value = Math.round(Number(parsed.carbs || 0));
    document.getElementById('aiResultFat').value = Math.round(Number(parsed.fat || 0));

    const queuedBanner = document.getElementById('aiQueuedContextBanner');
    if (queuedBanner) {
      if (queuedItem) {
        queuedBanner.textContent = `Queued Snapshot: ${queuedItem.date} • ${getMealSlotLabel(queuedItem)}`;
        queuedBanner.classList.remove('hidden');
      } else {
        queuedBanner.textContent = '';
        queuedBanner.classList.add('hidden');
      }
    }
    document.getElementById('aiResultCard').classList.remove('hidden');
  }

  function requestBrowserNotificationOnce() {
    try {
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    } catch (e) {
      // Ignore on unsupported mobile browsers
    }
  }

  function sendReadyNotification(mealName, kcal, protein) {
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Project TAHITI // Meal Ready', {
          body: `${mealName} (${kcal} kcal, ${protein}g P) — Tap to confirm & log.`
        });
      }
    } catch (e) {
      // Ignore if notifications restricted
    }
  }

  async function renderPendingAiQueue() {
    const section = document.getElementById('pendingAiQueueSection');
    const listEl = document.getElementById('pendingAiQueueList');
    const countBadge = document.getElementById('pendingAiCountBadge');
    if (!section || !listEl || !countBadge) return;

    const items = await getAllQueuedMeals();
    if (items.length === 0) {
      section.classList.add('hidden');
      listEl.innerHTML = '';
      return;
    }

    section.classList.remove('hidden');
    const readyCount = items.filter((i) => i.status === 'ready').length;
    countBadge.textContent = readyCount > 0 ? `${readyCount} ready • ${items.length} total` : `${items.length} queued`;
    listEl.innerHTML = '';

    items.forEach((item) => {
      const card = document.createElement('div');
      const isReady = item.status === 'ready' && item.result;
      const isAnalyzing = item.status === 'analyzing';

      card.className = isReady
        ? 'p-2.5 rounded-lg bg-slate-950 border border-emerald-500/50 space-y-2'
        : 'p-2.5 rounded-lg bg-slate-950 border border-amber-500/30 space-y-2';

      const thumbHtml = item.imageBase64
        ? `<img src="data:${item.imageMime || 'image/jpeg'};base64,${item.imageBase64}" alt="Queued meal" class="w-12 h-12 rounded-md object-cover border border-slate-700 shrink-0">`
        : `<div class="w-12 h-12 rounded-md bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
             <i data-lucide="file-text" class="w-5 h-5 text-cyan-400"></i>
           </div>`;

      const titleText = isReady
        ? escapeHtml(item.result.name || 'Analyzed Meal')
        : escapeHtml(item.textDesc || 'Photo Meal Snapshot');

      const statusBadge = isReady
        ? `<span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/40 font-bold">READY TO CONFIRM</span>`
        : isAnalyzing
          ? `<span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40 font-bold">ANALYZING...</span>`
          : `<span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40">AUTO-RETRY QUEUED</span>`;

      const detailLine = isReady
        ? `<div class="text-[10px] font-mono text-slate-300">
             <span class="text-cyan-400 font-bold">${Math.round(Number(item.result.kcal || 0))} kcal</span> &bull;
             <span class="text-sky-300">${Math.round(Number(item.result.protein || 0))}g P</span> &bull;
             <span class="text-emerald-300">${Math.round(Number(item.result.carbs || 0))}g C</span> &bull;
             <span class="text-amber-300">${Math.round(Number(item.result.fat || 0))}g F</span>
           </div>`
        : `<div class="text-[10px] font-mono text-slate-500 line-clamp-1">${escapeHtml(item.lastError || 'Waiting for model availability...')}</div>`;

      const actionsHtml = isReady
        ? `<div class="flex items-center gap-1.5 pt-1">
             <button type="button" class="pq-confirm-btn flex-1 py-1.5 px-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-[11px] transition active:scale-95">
               Confirm & Log
             </button>
             <button type="button" class="pq-review-btn py-1.5 px-2.5 rounded bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-mono font-semibold text-[11px] transition">
               Edit
             </button>
             <button type="button" class="pq-discard-btn p-1.5 rounded bg-slate-900 hover:bg-rose-950 border border-slate-800 text-slate-400 hover:text-rose-300 transition" title="Discard">
               <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
             </button>
           </div>`
        : `<div class="flex items-center gap-1.5 pt-1">
             <button type="button" class="pq-retry-btn flex-1 py-1.5 px-2 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 font-mono font-bold text-[11px] transition active:scale-95" ${isAnalyzing ? 'disabled' : ''}>
               ${isAnalyzing ? 'Retrying...' : 'Retry Now'}
             </button>
             <button type="button" class="pq-discard-btn p-1.5 rounded bg-slate-900 hover:bg-rose-950 border border-slate-800 text-slate-400 hover:text-rose-300 transition" title="Discard">
               <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
             </button>
           </div>`;

      card.innerHTML = `
        <div class="flex items-start space-x-2.5">
          ${thumbHtml}
          <div class="flex-1 min-w-0 space-y-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[10px] font-mono text-slate-400">${escapeHtml(item.date)} &bull; ${escapeHtml(getMealSlotLabel(item))}</span>
              ${statusBadge}
            </div>
            <div class="text-xs font-semibold text-slate-200 line-clamp-1">${titleText}</div>
            ${detailLine}
          </div>
        </div>
        ${actionsHtml}
      `;

      card.querySelector('.pq-confirm-btn')?.addEventListener('click', () => commitQueuedMeal(item));
      card.querySelector('.pq-review-btn')?.addEventListener('click', () => openQueuedMealInModal(item));
      card.querySelector('.pq-retry-btn')?.addEventListener('click', () => retrySingleQueuedMeal(item.id, false));
      card.querySelector('.pq-discard-btn')?.addEventListener('click', async () => {
        await deleteQueuedMeal(item.id);
        renderPendingAiQueue();
        showToast('Removed from Pending Meals', 'trash');
      });

      listEl.appendChild(card);
    });

    if (window.lucide) lucide.createIcons();
  }

  async function commitQueuedMeal(item, overrideValues = null) {
    const vals = overrideValues || item.result;
    if (!vals) return;
    const targetDate = item.date || activeDate;
    const day = ensureDay(targetDate);
    const mealName = (vals.name || 'AI Analyzed Meal').trim();
    const slot = normalizeMealSlot(vals.mealType || item.mealType || item.time) || selectedMealSlot || getDefaultMealSlot();
    const kcal = Math.round(Number(vals.kcal || 0));
    const protein = Math.round(Number(vals.protein || 0));
    const carbs = Math.round(Number(vals.carbs || 0));
    const fat = Math.round(Number(vals.fat || 0));

    day.meals.push({
      id: 'ai-' + Date.now(),
      time: slot,
      mealType: slot,
      name: mealName,
      kcal,
      protein,
      carbs,
      fat,
      source: 'ai'
    });

    await deleteQueuedMeal(item.id);
    if (state.days[targetDate]) {
      state.days[targetDate].synced = false;
      state.days[targetDate].lastModified = new Date().toISOString();
    }
    saveState();
    renderTopHUD();
    renderLoggedMealsFeed();
    renderPresetsList();
    renderPendingAiQueue();
    showToast(`Logged (${targetDate} • ${slot}): ${mealName}`, 'sparkles');
  }

  function openQueuedMealInModal(item) {
    resetAiModalInputs();
    activeQueuedMealId = item.id;
    const aiSlotSelect = document.getElementById('aiModalMealSlot');
    if (aiSlotSelect) {
      aiSlotSelect.value = normalizeMealSlot(item.mealType || item.time) || selectedMealSlot || getDefaultMealSlot();
    }

    if (item.imageBase64) {
      aiImageBase64 = item.imageBase64;
      aiImageMime = item.imageMime || 'image/jpeg';
      document.getElementById('imagePreview').src = `data:${aiImageMime};base64,${aiImageBase64}`;
      document.getElementById('dropzoneContent').classList.add('hidden');
      document.getElementById('imagePreviewContainer').classList.remove('hidden');
    }
    document.getElementById('aiTextDescription').value = item.textDesc || '';

    if (item.result) {
      populateAiResultCard(item.result, item);
    }
    document.getElementById('aiVisionModal').classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }

  async function retrySingleQueuedMeal(itemId, silent = true) {
    if (!state.settings.geminiApiKey || navigator.onLine === false) return false;
    const all = await getAllQueuedMeals();
    const item = all.find((x) => x.id === itemId);
    if (!item || item.status === 'ready') return false;

    item.status = 'analyzing';
    await putQueuedMeal(item);
    renderPendingAiQueue();

    try {
      const parts = buildMealVisionParts(item.imageBase64, item.imageMime, item.textDesc);
      const { parsed, modelUsed } = await callGeminiWithFallback(parts);

      item.status = 'ready';
      item.result = {
        name: parsed.name || 'AI Analyzed Meal',
        kcal: Math.round(Number(parsed.kcal || 0)),
        protein: Math.round(Number(parsed.protein || 0)),
        carbs: Math.round(Number(parsed.carbs || 0)),
        fat: Math.round(Number(parsed.fat || 0)),
        modelUsed
      };
      item.lastError = '';
      await putQueuedMeal(item);
      renderPendingAiQueue();
      showToast(`AI Meal Ready: ${item.result.name}`, 'sparkles');
      sendReadyNotification(item.result.name, item.result.kcal, item.result.protein);
      return true;
    } catch (err) {
      item.status = 'pending';
      item.attempts = (item.attempts || 0) + 1;
      item.lastAttemptAt = Date.now();
      item.lastError = err.message || 'Model unavailable';
      await putQueuedMeal(item);
      renderPendingAiQueue();
      if (!silent) {
        showToast(`Still unavailable: ${item.lastError}`, 'clock');
      }
      return false;
    }
  }

  async function processPendingAiQueue(force = false) {
    if (isProcessingAiQueue) return;
    if (!state.settings.geminiApiKey) return;
    if (navigator.onLine === false) return;
    if (!force && document.visibilityState === 'hidden') return;

    const all = await getAllQueuedMeals();
    const now = Date.now();
    const pendingItems = all.filter((item) => {
      if (item.status !== 'pending') return false;
      if (force) return true;
      return (now - Number(item.lastAttemptAt || 0)) >= 30000;
    });

    if (pendingItems.length === 0) return;

    isProcessingAiQueue = true;
    try {
      for (const item of pendingItems) {
        await retrySingleQueuedMeal(item.id, true);
      }
    } finally {
      isProcessingAiQueue = false;
    }
  }

  async function executeAiAnalysis() {
    const apiKey = state.settings.geminiApiKey || '';
    if (!apiKey) {
      alert('Gemini API Key missing! Please enter your key in Tab 4 (Settings) or enter it now.');
      switchTab('tabSettings');
      return;
    }

    const textDesc = document.getElementById('aiTextDescription').value.trim();

    if (!aiImageBase64 && !textDesc) {
      alert('Please provide either a meal snapshot photo or a description of the meal.');
      return;
    }

    const loadingIndicator = document.getElementById('aiLoadingIndicator');
    const subtextEl = document.getElementById('aiLoadingSubtext');
    const resultCard = document.getElementById('aiResultCard');
    const runBtn = document.getElementById('runAiAnalysisBtn');

    if (subtextEl) subtextEl.textContent = 'Estimating calories & macros...';
    loadingIndicator.classList.remove('hidden');
    resultCard.classList.add('hidden');
    runBtn.disabled = true;

    try {
      const parts = buildMealVisionParts(aiImageBase64, aiImageMime, textDesc);
      const { parsed, modelUsed } = await callGeminiWithFallback(parts, (statusMsg) => {
        if (subtextEl) subtextEl.textContent = statusMsg;
      });

      let queuedItem = null;
      if (activeQueuedMealId) {
        const all = await getAllQueuedMeals();
        queuedItem = all.find((x) => x.id === activeQueuedMealId) || null;
        if (queuedItem) {
          queuedItem.status = 'ready';
          queuedItem.result = {
            name: parsed.name || 'AI Analyzed Meal',
            kcal: Math.round(Number(parsed.kcal || 0)),
            protein: Math.round(Number(parsed.protein || 0)),
            carbs: Math.round(Number(parsed.carbs || 0)),
            fat: Math.round(Number(parsed.fat || 0)),
            modelUsed
          };
          queuedItem.lastError = '';
          await putQueuedMeal(queuedItem);
          renderPendingAiQueue();
        }
      }

      populateAiResultCard(parsed, queuedItem);
      showToast(`Analysis Complete (${modelUsed})`, 'sparkles');

    } catch (err) {
      console.error('[TAHITI] AI Analysis failed:', err);
      if (err.isTransient === false) {
        alert(`JARVIS AI Key/Request Error: ${err.message}\n\nPlease verify your Gemini API key in Settings.`);
      } else {
        // Auto-queue immediately so the user can eat hot food without retrying
        const queuedSlot = normalizeMealSlot(document.getElementById('aiModalMealSlot')?.value) || selectedMealSlot || getDefaultMealSlot();
        if (activeQueuedMealId) {
          const all = await getAllQueuedMeals();
          const existing = all.find((x) => x.id === activeQueuedMealId);
          if (existing) {
            existing.mealType = queuedSlot;
            existing.time = queuedSlot;
            existing.status = 'pending';
            existing.attempts = (existing.attempts || 0) + 1;
            existing.lastAttemptAt = Date.now();
            existing.lastError = err.message || 'Model unavailable';
            await putQueuedMeal(existing);
          }
        } else {
          const newQueued = {
            id: 'pq-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
            date: activeDate,
            time: queuedSlot,
            mealType: queuedSlot,
            createdAt: new Date().toISOString(),
            imageBase64: aiImageBase64 || null,
            imageMime: aiImageMime || 'image/jpeg',
            textDesc: textDesc,
            status: 'pending',
            lastError: err.message || 'Model unavailable',
            attempts: 1,
            lastAttemptAt: Date.now(),
            result: null
          };
          await putQueuedMeal(newQueued);
          requestBrowserNotificationOnce();
        }

        document.getElementById('aiVisionModal').classList.add('hidden');
        resetAiModalInputs();
        await renderPendingAiQueue();
        showToast('Models busy — saved to Pending Queue! Eat now, confirm later.', 'clock');
      }
    } finally {
      loadingIndicator.classList.add('hidden');
      runBtn.disabled = false;
      if (window.lucide) lucide.createIcons();
    }
  }

  // --- INLINE AI MACRO ESTIMATOR (CUSTOM MEAL) ---

  async function estimateCustomMealWithAi() {
    const nameInput = document.getElementById('quickMacroName');
    const desc = nameInput ? nameInput.value.trim() : '';
    const statusEl = document.getElementById('quickAiEstimateStatus');
    const btnText = document.getElementById('quickAiBtnText');
    const aiBtn = document.getElementById('quickAiEstimateBtn');

    if (!desc) {
      if (statusEl) {
        statusEl.textContent = 'Please enter meal description first.';
        statusEl.className = 'text-[10px] font-mono text-amber-400';
        statusEl.classList.remove('hidden');
      }
      showToast('Enter meal description first', 'alert-circle');
      nameInput?.focus();
      return;
    }

    const apiKey = state.settings.geminiApiKey;
    if (!apiKey) {
      alert('Gemini API key is required for AI estimation. Please add your key in Settings.');
      switchTab('tabSettings');
      return;
    }

    try {
      if (aiBtn) aiBtn.disabled = true;
      if (btnText) btnText.textContent = 'Estimating...';
      if (statusEl) {
        statusEl.textContent = 'Consulting JARVIS AI...';
        statusEl.className = 'text-[10px] font-mono text-cyan-400';
        statusEl.classList.remove('hidden');
      }

      const prompt = `You are JARVIS, an expert precision fitness and nutritional telemetry AI.
Analyze this meal description with clinical accuracy for body recomposition, calibrated for Indian home cooking, gym diets, and macros.
Meal description: "${desc}".

Return ONLY a strict JSON object (no markdown, no backticks, no comments) matching:
{
  "name": "Concise Descriptive Meal Name",
  "kcal": 450,
  "protein": 35.0,
  "carbs": 42.0,
  "fat": 14.0
}`;

      const { parsed } = await callGeminiWithFallback([{ text: prompt }], (statusMsg) => {
        if (statusEl) statusEl.textContent = statusMsg;
      });

      if (parsed.name && nameInput) nameInput.value = parsed.name;
      const elKcal = document.getElementById('quickMacroKcal');
      const elProt = document.getElementById('quickMacroProtein');
      const elCarbs = document.getElementById('quickMacroCarbs');
      const elFat = document.getElementById('quickMacroFat');

      if (elKcal) elKcal.value = Math.round(Number(parsed.kcal || 0));
      if (elProt) elProt.value = Math.round(Number(parsed.protein || 0) * 10) / 10;
      if (elCarbs) elCarbs.value = Math.round(Number(parsed.carbs || 0) * 10) / 10;
      if (elFat) elFat.value = Math.round(Number(parsed.fat || 0) * 10) / 10;

      if (statusEl) {
        statusEl.textContent = `Estimated: ${elKcal.value} kcal | ${elProt.value}g P | ${elCarbs.value}g C | ${elFat.value}g F`;
        statusEl.className = 'text-[10px] font-mono text-emerald-400';
        statusEl.classList.remove('hidden');
      }
      showToast('AI Macro Estimation Ready', 'sparkles');

    } catch (err) {
      console.error('[TAHITI] Quick AI estimate failed:', err);
      if (statusEl) {
        statusEl.textContent = `AI estimation error: ${err.message}`;
        statusEl.className = 'text-[10px] font-mono text-rose-400';
        statusEl.classList.remove('hidden');
      }
      showToast('AI Estimation Failed', 'alert-circle');
    } finally {
      if (aiBtn) aiBtn.disabled = false;
      if (btnText) btnText.textContent = 'Ask AI';
      if (window.lucide) lucide.createIcons();
    }
  }

  // --- GOOGLE APPS SCRIPT WEBHOOK SYNC ---

  function normalizeCloudExerciseEntry(cVal) {
    if (Array.isArray(cVal)) {
      return {
        weight: cVal[0]?.weight !== undefined ? cVal[0].weight : '',
        reps: cVal[0]?.reps !== undefined ? cVal[0].reps : '',
        sets: cVal.length || 3
      };
    }
    return cVal;
  }

  function normalizeDayForSync(dayObj) {
    const cloned = JSON.parse(JSON.stringify(dayObj));
    if (cloned.workouts && cloned.workouts.exercises) {
      const finishedSet = new Set(cloned.workouts.finishedExercises || []);
      const filteredExercises = {};
      for (const exName in cloned.workouts.exercises) {
        const item = cloned.workouts.exercises[exName];
        if (Array.isArray(item)) {
          const validSets = item.filter((s) => Number(s.reps || 0) > 0 || Number(s.weight || 0) > 0);
          if (validSets.length > 0) {
            filteredExercises[exName] = validSets;
          }
        } else if (typeof item === 'object' && item !== null) {
          const w = Number(item.weight || 0);
          const r = Number(item.reps || 0);
          if (r > 0 || w > 0 || finishedSet.has(exName)) {
            const setsArr = [];
            const sCount = Number(item.sets || 3);
            for (let s = 1; s <= sCount; s++) {
              setsArr.push({
                set: s,
                weight: w,
                reps: r,
                completed: finishedSet.has(exName) || r > 0
              });
            }
            filteredExercises[exName] = setsArr;
          }
        }
      }
      cloned.workouts.exercises = filteredExercises;
    }
    return cloned;
  }

  async function pullFromGoogleSheets(silent = false) {
    const webhookUrl = state.settings.gasWebhookUrl;
    if (!webhookUrl) {
      if (!silent) {
        alert('Google Apps Script Webhook URL is not configured. Please paste your Web App deployment URL in Settings.');
        switchTab('tabSettings');
      }
      return;
    }

    setSyncLoading(true, 'PULLING');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const url = webhookUrl.includes('?') ? `${webhookUrl}&action=fetchAll` : `${webhookUrl}?action=fetchAll`;
      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const res = await response.json();
      if (res.status === 'success' && res.days && typeof res.days === 'object') {
        for (const [d, cloudDay] of Object.entries(res.days)) {
          if (!state.days[d]) {
            if (cloudDay.workouts && cloudDay.workouts.exercises) {
              cloudDay.workouts.finishedExercises = cloudDay.workouts.finishedExercises || [];
              for (const exName in cloudDay.workouts.exercises) {
                const cVal = cloudDay.workouts.exercises[exName];
                cloudDay.workouts.exercises[exName] = normalizeCloudExerciseEntry(cVal);
                const hasCompleted = Array.isArray(cVal)
                  ? cVal.some((s) => s.completed !== false && Number(s.reps || 0) > 0)
                  : Number(cVal?.reps || 0) > 0;
                if (hasCompleted && !cloudDay.workouts.finishedExercises.includes(exName)) {
                  cloudDay.workouts.finishedExercises.push(exName);
                }
              }
            }
            state.days[d] = cloudDay;
          } else {
            const localDay = state.days[d];
            if (cloudDay.biometrics) {
              localDay.biometrics = localDay.biometrics || {};
              for (const k in cloudDay.biometrics) {
                if (cloudDay.biometrics[k] !== null && cloudDay.biometrics[k] !== undefined && cloudDay.biometrics[k] !== '') {
                  if (localDay.biometrics[k] === null || localDay.biometrics[k] === undefined || localDay.biometrics[k] === '') {
                    localDay.biometrics[k] = cloudDay.biometrics[k];
                  }
                }
              }
            }
            if (Array.isArray(cloudDay.meals) && cloudDay.meals.length > 0) {
              localDay.meals = localDay.meals || [];
              const existingIds = new Set(localDay.meals.map((m) => m.id));
              cloudDay.meals.forEach((cm) => {
                if (!existingIds.has(cm.id)) {
                  localDay.meals.push(cm);
                }
              });
            }
            if (cloudDay.workouts) {
              localDay.workouts = localDay.workouts || { activeSplit: 'upper', exercises: {}, finishedExercises: [] };
              localDay.workouts.exercises = localDay.workouts.exercises || {};
              localDay.workouts.finishedExercises = localDay.workouts.finishedExercises || [];

              const hasLocalLoggedEx = Object.values(localDay.workouts.exercises).some((v) =>
                Array.isArray(v) ? v.some((s) => Number(s.reps || 0) > 0) : Number(v?.reps || 0) > 0
              );
              if (!hasLocalLoggedEx && cloudDay.workouts.activeSplit) {
                localDay.workouts.activeSplit = cloudDay.workouts.activeSplit;
              }

              if (cloudDay.workouts.exercises) {
                for (const exName in cloudDay.workouts.exercises) {
                  const cVal = cloudDay.workouts.exercises[exName];
                  const localEx = localDay.workouts.exercises[exName];
                  const hasLocalData = localEx && (Array.isArray(localEx) ? localEx.length > 0 : Number(localEx.reps || 0) > 0);
                  if (!hasLocalData) {
                    localDay.workouts.exercises[exName] = normalizeCloudExerciseEntry(cVal);
                  }
                  const hasCompleted = Array.isArray(cVal)
                    ? cVal.some((s) => s.completed !== false && Number(s.reps || 0) > 0)
                    : Number(cVal?.reps || 0) > 0;
                  if (hasCompleted && !localDay.workouts.finishedExercises.includes(exName)) {
                    localDay.workouts.finishedExercises.push(exName);
                  }
                }
              }

              if (cloudDay.workouts.splits) {
                for (const sKey in cloudDay.workouts.splits) {
                  const cloudExMap = cloudDay.workouts.splits[sKey];
                  for (const exName in cloudExMap) {
                    const localEx = localDay.workouts.exercises[exName];
                    const hasLocalData = localEx && (Array.isArray(localEx) ? localEx.length > 0 : Number(localEx.reps || 0) > 0);
                    if (!hasLocalData) {
                      localDay.workouts.exercises[exName] = normalizeCloudExerciseEntry(cloudExMap[exName]);
                    }
                    if (!localDay.workouts.finishedExercises.includes(exName)) {
                      localDay.workouts.finishedExercises.push(exName);
                    }
                  }
                }
              }
            }
            localDay.synced = true;
          }
        }
        ensureDay(activeDate).synced = true;
        saveState(true);
        refreshAllUI();
        if (!silent) {
          showToast(`Cloud Pull Complete: Synced ${Object.keys(res.days).length} days`, 'cloud-lightning');
        }
      } else {
        if (!silent) showToast('Cloud is up-to-date', 'cloud');
      }
    } catch (err) {
      console.warn('[TAHITI] Pull from cloud warning:', err);
      if (!silent) {
        showToast('Pull failed or offline', 'cloud-off');
      }
    } finally {
      clearTimeout(timeoutId);
      setSyncLoading(false);
      updateSyncStatusUI();
    }
  }

  async function syncToGoogleSheets(syncBulk = false) {
    const webhookUrl = state.settings.gasWebhookUrl;
    if (!webhookUrl) {
      alert('Google Apps Script Webhook URL is not configured. Please paste your Web App deployment URL in Settings.');
      switchTab('tabSettings');
      return;
    }

    setSyncLoading(true, 'SYNCING');

    let payload;
    if (syncBulk) {
      const normalizedDays = {};
      for (const dKey in state.days) {
        normalizedDays[dKey] = normalizeDayForSync(state.days[dKey]);
      }
      payload = { action: 'syncBulk', days: normalizedDays };
    } else {
      const currentDayData = normalizeDayForSync(ensureDay(activeDate));
      payload = { action: 'syncDay', date: activeDate, dayData: currentDayData };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        signal: controller.signal,
        body: JSON.stringify(payload)
      });
      clearTimeout(timeoutId);

      const result = await response.json().catch(() => ({ status: 'success' }));

      if (syncBulk) {
        for (const d in state.days) {
          state.days[d].synced = true;
        }
      } else {
        ensureDay(activeDate).synced = true;
      }
      saveState(true);

      showToast(syncBulk ? 'All Telemetry Synced to Google Sheets' : "Today's Telemetry Synced to Cloud", 'cloud');

    } catch (err) {
      console.warn('[TAHITI] Cloud sync failed or CORS restricted:', err);
      ensureDay(activeDate).synced = true;
      saveState(true);
      showToast('Sync request dispatched to Google Sheets', 'cloud');
    } finally {
      clearTimeout(timeoutId);
      setSyncLoading(false);
      updateSyncStatusUI();
    }
  }

  // --- TAB NAVIGATION ENGINE ---

  function switchTab(targetId) {
    document.querySelectorAll('.tab-pane').forEach((pane) => {
      pane.classList.add('hidden');
    });

    const activePane = document.getElementById(targetId);
    if (activePane) {
      activePane.classList.remove('hidden');
    }

    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      const pill = btn.querySelector('.nav-active-pill');
      if (btn.getAttribute('data-target') === targetId) {
        btn.classList.add('text-cyan-400');
        btn.classList.remove('text-slate-400');
        if (pill) pill.classList.remove('hidden');
      } else {
        btn.classList.remove('text-cyan-400');
        btn.classList.add('text-slate-400');
        if (pill) pill.classList.add('hidden');
      }
    });

    // Update scoped Top HUD visibility
    const topHudSection = document.getElementById('topHudSection');
    const hudNutritionView = document.getElementById('hudNutritionView');
    const hudTrainingView = document.getElementById('hudTrainingView');

    if (targetId === 'tabSettings' || targetId === 'tabBiometrics') {
      if (topHudSection) topHudSection.classList.add('hidden');
    } else {
      if (topHudSection) topHudSection.classList.remove('hidden');
      if (hudNutritionView) hudNutritionView.classList.toggle('hidden', targetId !== 'tabNutrition');
      if (hudTrainingView) hudTrainingView.classList.toggle('hidden', targetId !== 'tabGym');
    }

    // Re-render components of that tab
    if (targetId === 'tabBiometrics') renderTabBiometrics();
    if (targetId === 'tabNutrition') renderTabNutrition();
    if (targetId === 'tabGym') renderTabGym();
    if (targetId === 'tabSettings') renderTabSettings();

    renderTopHUD();

    if (window.lucide) lucide.createIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- TOAST NOTIFICATIONS ---

  let toastTimeout = null;
  function showToast(message, iconName = 'check-circle') {
    const toast = document.getElementById('toastNotification');
    const msgEl = document.getElementById('toastMessage');
    const iconEl = document.getElementById('toastIcon');
    if (!toast || !msgEl) return;

    if (toastTimeout) clearTimeout(toastTimeout);

    msgEl.textContent = message;
    if (iconEl && iconName) {
      iconEl.setAttribute('data-lucide', iconName);
      if (window.lucide) lucide.createIcons();
    }

    toast.classList.remove('opacity-0', '-translate-y-4');
    toast.classList.add('opacity-100', 'translate-y-0');

    toastTimeout = setTimeout(() => {
      toast.classList.add('opacity-0', '-translate-y-4');
      toast.classList.remove('opacity-100', 'translate-y-0');
    }, 3200);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }



  // --- EXERCISE ROUTINE MANAGER MODAL LOGIC ---

  function openExerciseManager() {
    const modal = document.getElementById('exerciseManagerModal');
    const select = document.getElementById('exerciseManagerSplitSelect');
    if (!modal || !select) return;

    renderExerciseManagerList(select.value);
    modal.classList.remove('hidden');
  }

  function renderExerciseManagerList(splitKey) {
    const list = document.getElementById('exerciseManagerList');
    if (!list) return;

    list.innerHTML = '';
    const exList = state.settings.exercises[splitKey] || [];

    exList.forEach((exName, idx) => {
      const item = document.createElement('div');
      item.className = 'bg-slate-950 px-2.5 py-1.5 rounded border border-slate-800 flex items-center justify-between text-xs';
      item.innerHTML = `
        <span class="text-slate-200 font-mono">${escapeHtml(exName)}</span>
        <button type="button" class="del-ex-btn text-slate-500 hover:text-rose-400 p-1" data-idx="${idx}">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      `;

      item.querySelector('.del-ex-btn').addEventListener('click', () => {
        exList.splice(idx, 1);
        saveState();
        renderExerciseManagerList(splitKey);
        renderTabGym();
      });

      list.appendChild(item);
    });

    if (window.lucide) lucide.createIcons();
  }

  // --- EVENT LISTENERS INITIALIZATION ---

  function setupEventListeners() {

    // 1. Navigation Tabs
    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-target');
        switchTab(target);
      });
    });

    // 2. Date Navigation
    const datePicker = document.getElementById('datePicker');
    if (datePicker) {
      datePicker.addEventListener('change', (e) => {
        if (e.target.value) {
          activeDate = e.target.value;
          refreshAllUI();
        }
      });
    }

    document.getElementById('prevDateBtn')?.addEventListener('click', () => {
      const d = new Date(activeDate + 'T12:00:00');
      d.setDate(d.getDate() - 1);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      activeDate = `${year}-${month}-${day}`;
      refreshAllUI();
    });

    document.getElementById('nextDateBtn')?.addEventListener('click', () => {
      const d = new Date(activeDate + 'T12:00:00');
      d.setDate(d.getDate() + 1);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      activeDate = `${year}-${month}-${day}`;
      refreshAllUI();
    });

    document.getElementById('todayBtn')?.addEventListener('click', () => {
      activeDate = getTodayDateString();
      refreshAllUI();
    });

    // 3. Quick Cloud Sync
    document.getElementById('quickSyncBtn')?.addEventListener('click', () => {
      syncToGoogleSheets(false);
    });
    document.getElementById('syncNowBtn')?.addEventListener('click', () => {
      syncToGoogleSheets(false);
    });
    document.getElementById('pullCloudBtn')?.addEventListener('click', () => {
      pullFromGoogleSheets(false);
    });
    document.getElementById('syncAllBtn')?.addEventListener('click', () => {
      syncToGoogleSheets(true);
    });

    // 4. Tab 1: Biometrics Inputs Auto-Save
    const bioInputs = [
      { id: 'inputBioWeight', field: 'weight' },
      { id: 'inputBioSubcutFat', field: 'subcutaneousFat' },
      { id: 'inputBioWaistBraced', field: 'waistBraced' },
      { id: 'inputBioWaistRelaxed', field: 'waistRelaxed' },
      { id: 'inputBioSteps', field: 'steps' }
    ];

    bioInputs.forEach(({ id, field }) => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener('input', (e) => {
          const day = ensureDay(activeDate);
          day.biometrics[field] = e.target.value === '' ? null : Number(e.target.value);
          saveState();
          if (field === 'steps') {
            renderTopHUD();
            renderTabBiometrics();
          }
          if (field === 'weight') updateWeightTrendDisplay(day.biometrics.weight);
        });
      }
    });

    // Step quick add buttons (+1k, +2k, +5k)
    document.querySelectorAll('.step-quick-add').forEach((btn) => {
      btn.addEventListener('click', () => {
        const toAdd = Number(btn.getAttribute('data-add') || 1000);
        const day = ensureDay(activeDate);
        const currentSteps = Number(day.biometrics.steps || 0);
        day.biometrics.steps = currentSteps + toAdd;
        document.getElementById('inputBioSteps').value = day.biometrics.steps;
        saveState();
        renderTopHUD();
        renderTabBiometrics();
        showToast(`+${toAdd.toLocaleString()} steps added`, 'footprints');
      });
    });

    // Habit Toggle, 20s Hold Timer & Round Pill (Stomach Vacuums)
    const vacCheck = document.getElementById('habitVacuums');
    if (vacCheck) {
      vacCheck.addEventListener('change', (e) => {
        const day = ensureDay(activeDate);
        day.habits.vacuums = e.target.checked;
        day.habits.vacuumRounds = e.target.checked ? 4 : 0;
        if (!e.target.checked && vacuumTimer.running) stopVacuumTimer();
        saveState();
        updateHabitsScoreUI(day.habits);
      });
    }

    document.getElementById('vacuumTimerBtn')?.addEventListener('click', toggleVacuumTimer);

    document.getElementById('vacuumRoundsPill')?.addEventListener('click', () => {
      const day = ensureDay(activeDate);
      const curRounds = getVacuumRounds(day.habits);
      const nextRounds = (curRounds + 1) % 5; // 0 -> 1 -> 2 -> 3 -> 4 -> 0
      day.habits.vacuumRounds = nextRounds;
      day.habits.vacuums = nextRounds === 4;
      saveState();
      updateHabitsScoreUI(day.habits);
      if (nextRounds === 4) {
        showToast('Stomach Vacuums Complete (4/4)!', 'check-circle');
      }
    });

    // 5. Tab 2: Nutrition Log Meal Modal, Meal Slots, Frequent Meals & AI Modal
    document.getElementById('openLogMealModalBtn')?.addEventListener('click', () => {
      openLogMealModal(null, false);
    });
    document.getElementById('closeLogMealBtn')?.addEventListener('click', closeLogMealModal);
    document.getElementById('logMealModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'logMealModal') closeLogMealModal();
    });

    const openPhotoAiModal = () => {
      resetAiModalInputs();
      const aiSlotSelect = document.getElementById('aiModalMealSlot');
      if (aiSlotSelect) {
        aiSlotSelect.value = selectedMealSlot || getDefaultMealSlot();
      }
      document.getElementById('aiVisionModal').classList.remove('hidden');
    };

    document.getElementById('openAiFromLogModalBtn')?.addEventListener('click', () => {
      closeLogMealModal();
      openPhotoAiModal();
    });

    document.getElementById('nutritionDateTodayBtn')?.addEventListener('click', () => {
      activeDate = getTodayDateString();
      refreshAllUI();
    });
    document.getElementById('nutritionDateYesterdayBtn')?.addEventListener('click', () => {
      activeDate = getOffsetDateString(-1);
      refreshAllUI();
    });
    document.getElementById('nutritionBackToTodayBtn')?.addEventListener('click', () => {
      activeDate = getTodayDateString();
      refreshAllUI();
    });

    document.querySelectorAll('.quick-meal-slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveMealSlot(btn.getAttribute('data-slot'));
      });
    });

    document.getElementById('toggleFrequentMealsBtn')?.addEventListener('click', () => {
      state.settings.frequentMealsExpanded = !state.settings.frequentMealsExpanded;
      saveState(null);
      renderPresetsList();
    });

    document.getElementById('openAiModalBtn')?.addEventListener('click', openPhotoAiModal);
    document.getElementById('closeAiModalBtn')?.addEventListener('click', () => {
      document.getElementById('aiVisionModal').classList.add('hidden');
      resetAiModalInputs();
    });
    document.getElementById('retryAllPendingAiBtn')?.addEventListener('click', () => {
      processPendingAiQueue(true);
    });

    // Edit Meal Modal bindings
    document.getElementById('closeEditMealBtn')?.addEventListener('click', closeEditMealModal);
    document.getElementById('cancelEditMealBtn')?.addEventListener('click', closeEditMealModal);
    document.getElementById('editMealForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      saveEditedMeal();
    });

    // Inline AI Estimate Button
    document.getElementById('quickAiEstimateBtn')?.addEventListener('click', () => {
      estimateCustomMealWithAi();
    });

    // Inline Quick Macro Form Submit (Offline / Zero-API)
    document.getElementById('quickMacroForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('quickMacroName').value.trim();
      const kcal = Number(document.getElementById('quickMacroKcal').value || 0);
      const protein = Number(document.getElementById('quickMacroProtein').value || 0);
      const carbs = Number(document.getElementById('quickMacroCarbs').value || 0);
      const fat = Number(document.getElementById('quickMacroFat').value || 0);
      const slot = selectedMealSlot || getDefaultMealSlot();

      if (!name) return;

      const day = ensureDay(activeDate);
      day.meals.push({
        id: 'manual-' + Date.now(),
        time: slot,
        mealType: slot,
        name: name,
        kcal: kcal,
        protein: protein,
        carbs: carbs,
        fat: fat,
        source: 'manual'
      });

      saveState();
      renderTopHUD();
      renderLoggedMealsFeed();
      renderPresetsList();

      // Reset form & close sheet
      document.getElementById('quickMacroForm').reset();
      const aiStatusEl = document.getElementById('quickAiEstimateStatus');
      if (aiStatusEl) {
        aiStatusEl.textContent = '';
        aiStatusEl.classList.add('hidden');
      }
      closeLogMealModal();
      showToast(`Logged to ${slot}: ${name} (+${protein}g P)`, 'check-circle');
    });

    // AI Vision: Image Selection (Native <label for> triggers for Camera & Gallery/Files)
    const aiImageInput = document.getElementById('aiImageInput');
    const aiCameraInput = document.getElementById('aiCameraInput');
    const dropzoneContent = document.getElementById('dropzoneContent');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const removeImageBtn = document.getElementById('removeImageBtn');

    async function handleSelectedAiImageFile(file) {
      if (!file) return;
      const compressed = await compressImageFile(file);
      if (!compressed) return;
      imagePreview.src = compressed.dataUrl;
      aiImageBase64 = compressed.base64;
      aiImageMime = compressed.mime || 'image/jpeg';
      dropzoneContent.classList.add('hidden');
      imagePreviewContainer.classList.remove('hidden');
    }

    aiImageInput?.addEventListener('change', (e) => {
      handleSelectedAiImageFile(e.target.files?.[0]);
    });

    aiCameraInput?.addEventListener('change', (e) => {
      handleSelectedAiImageFile(e.target.files?.[0]);
    });

    removeImageBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      aiImageBase64 = null;
      aiImageMime = null;
      if (aiImageInput) aiImageInput.value = '';
      if (aiCameraInput) aiCameraInput.value = '';
      imagePreview.src = '';
      imagePreviewContainer.classList.add('hidden');
      dropzoneContent.classList.remove('hidden');
    });

    // Execute AI Analysis Button
    document.getElementById('runAiAnalysisBtn')?.addEventListener('click', () => {
      executeAiAnalysis();
    });

    // Commit AI Meal to Log
    document.getElementById('commitAiMealBtn')?.addEventListener('click', async () => {
      const name = document.getElementById('aiResultName').value.trim();
      const kcal = Number(document.getElementById('aiResultKcal').value || 0);
      const protein = Number(document.getElementById('aiResultProtein').value || 0);
      const carbs = Number(document.getElementById('aiResultCarbs').value || 0);
      const fat = Number(document.getElementById('aiResultFat').value || 0);
      const slot = normalizeMealSlot(document.getElementById('aiModalMealSlot')?.value) || selectedMealSlot || getDefaultMealSlot();

      if (activeQueuedMealId) {
        const all = await getAllQueuedMeals();
        const queuedItem = all.find((x) => x.id === activeQueuedMealId);
        if (queuedItem) {
          await commitQueuedMeal(queuedItem, { name, kcal, protein, carbs, fat, mealType: slot });
          document.getElementById('aiVisionModal').classList.add('hidden');
          resetAiModalInputs();
          return;
        }
      }

      const day = ensureDay(activeDate);
      day.meals.push({
        id: 'ai-' + Date.now(),
        time: slot,
        mealType: slot,
        name: name,
        kcal: kcal,
        protein: protein,
        carbs: carbs,
        fat: fat,
        source: 'ai'
      });

      saveState();
      renderTopHUD();
      renderLoggedMealsFeed();
      renderPresetsList();

      // Close modal & reset
      document.getElementById('aiVisionModal').classList.add('hidden');
      resetAiModalInputs();

      showToast(`Logged AI Meal (${slot}): ${name}`, 'sparkles');
    });

    // 6. Tab 3: Split Selector Buttons & Exercise Log Sheet
    document.querySelectorAll('.split-select-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const split = btn.getAttribute('data-split');
        const day = ensureDay(activeDate);
        day.workouts.activeSplit = split;
        saveState();
        renderTabGym();
      });
    });

    document.getElementById('closeExerciseLogBtn')?.addEventListener('click', closeExerciseLogModal);
    document.getElementById('exerciseLogModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'exerciseLogModal') closeExerciseLogModal();
    });

    const syncModalMetric = () => {
      if (!activeExerciseModalName) return;
      const day = ensureDay(activeDate);
      const meta = getExerciseMeta(activeExerciseModalName);
      const exData = normalizeExerciseEntry(day, activeExerciseModalName, meta);
      const volEl = document.getElementById('exerciseModalVolume');
      if (volEl) volEl.innerHTML = formatExerciseVolumeText(exData, meta);
      saveState();
      updateTonnageBadge();
    };

    document.getElementById('exerciseModalWeight')?.addEventListener('input', (e) => {
      if (!activeExerciseModalName) return;
      const day = ensureDay(activeDate);
      const meta = getExerciseMeta(activeExerciseModalName);
      const exData = normalizeExerciseEntry(day, activeExerciseModalName, meta);
      exData.weight = e.target.value;
      syncModalMetric();
    });

    document.getElementById('exerciseModalReps')?.addEventListener('input', (e) => {
      if (!activeExerciseModalName) return;
      const day = ensureDay(activeDate);
      const meta = getExerciseMeta(activeExerciseModalName);
      const exData = normalizeExerciseEntry(day, activeExerciseModalName, meta);
      exData.reps = e.target.value;
      syncModalMetric();
      if (meta.isTimed && exerciseTimer.mode === 'hold' && !exerciseTimer.running) {
        const valSec = Number(e.target.value || 0);
        if (valSec >= 5) {
          configureExerciseTimer(valSec, 'hold', false);
        }
        renderExerciseTimerPresets(meta, exData);
      }
    });

    document.getElementById('exerciseModalSets')?.addEventListener('input', (e) => {
      if (!activeExerciseModalName) return;
      const day = ensureDay(activeDate);
      const meta = getExerciseMeta(activeExerciseModalName);
      const exData = normalizeExerciseEntry(day, activeExerciseModalName, meta);
      exData.sets = Number(e.target.value || 3);
      exData.completedSets = getCompletedSetList(exData, getSetCountClamped(exData));
      syncModalMetric();
      renderExerciseSetPills(exData);
    });

    document.getElementById('exerciseModalFillLastBtn')?.addEventListener('click', () => {
      if (!activeExerciseModalName || !activeExerciseModalTopSet) return;
      const day = ensureDay(activeDate);
      const meta = getExerciseMeta(activeExerciseModalName);
      const exData = normalizeExerciseEntry(day, activeExerciseModalName, meta);
      const topSet = activeExerciseModalTopSet;

      const weightInput = document.getElementById('exerciseModalWeight');
      const repsInput = document.getElementById('exerciseModalReps');
      const setsInput = document.getElementById('exerciseModalSets');

      if (meta.hasWeight) {
        if (weightInput) weightInput.value = topSet.weight;
        exData.weight = topSet.weight;
      } else {
        exData.weight = 0;
      }
      if (repsInput) repsInput.value = topSet.reps;
      exData.reps = topSet.reps;
      if (setsInput) setsInput.value = topSet.sets;
      exData.sets = topSet.sets;
      exData.completedSets = getCompletedSetList(exData, getSetCountClamped(exData));

      syncModalMetric();
      renderExerciseSetPills(exData);
      if (meta.isTimed && !exerciseTimer.running && Number(topSet.reps || 0) >= 5) {
        configureExerciseTimer(Number(topSet.reps), 'hold', false);
        renderExerciseTimerPresets(meta, exData);
      }
      showToast(`Prefilled: ${activeExerciseModalName}`, 'arrow-down-to-line');
    });

    document.getElementById('exerciseTimerToggleBtn')?.addEventListener('click', toggleExerciseTimer);
    document.getElementById('exerciseTimerResetBtn')?.addEventListener('click', () => {
      configureExerciseTimer(exerciseTimer.totalSec, exerciseTimer.mode, false);
    });

    document.getElementById('exerciseModalFinishBtn')?.addEventListener('click', () => {
      if (!activeExerciseModalName) return;
      const nameToFinish = activeExerciseModalName;
      stopExerciseTimer();
      activeExerciseModalName = null;
      activeExerciseModalTopSet = null;
      document.getElementById('exerciseLogModal')?.classList.add('hidden');
      finishExercise(nameToFinish);
    });

    // 7. Tab 4: Copy 7-Day Telemetry Prompt
    document.getElementById('copyTelemetryBtn')?.addEventListener('click', async () => {
      const telemetryMarkdown = compile7DayTelemetry();
      try {
        await navigator.clipboard.writeText(telemetryMarkdown);
        const notice = document.getElementById('telemetryCopiedNotice');
        if (notice) {
          notice.classList.remove('hidden');
          setTimeout(() => notice.classList.add('hidden'), 4000);
        }
        showToast('7-Day Telemetry Copied to Clipboard!', 'check-check');
      } catch (err) {
        console.warn('Clipboard write failed, showing prompt fallback:', err);
        prompt('Copy your 7-Day Telemetry below:', telemetryMarkdown);
      }
    });

    // Settings: Save Webhook & Gemini API
    document.getElementById('settingGasUrl')?.addEventListener('change', (e) => {
      state.settings.gasWebhookUrl = e.target.value.trim();
      saveState();
      showToast('Webhook URL saved', 'cloud');
    });

    document.getElementById('settingGeminiApiKey')?.addEventListener('change', (e) => {
      state.settings.geminiApiKey = e.target.value.trim();
      saveState();
      showToast('Gemini API Key secured locally', 'key');
    });

    document.getElementById('settingGeminiModel')?.addEventListener('change', (e) => {
      state.settings.geminiModel = e.target.value.trim() || 'gemini-2.5-flash';
      saveState();
      showToast(`Gemini model set to ${state.settings.geminiModel}`, 'bot');
    });

    document.getElementById('toggleApiKeyVisibility')?.addEventListener('click', () => {
      const keyInput = document.getElementById('settingGeminiApiKey');
      if (keyInput) {
        keyInput.type = keyInput.type === 'password' ? 'text' : 'password';
      }
    });

    // Settings: Save Recomp Targets
    document.getElementById('saveTargetsBtn')?.addEventListener('click', () => {
      state.settings.targets = {
        calories: Number(document.getElementById('settingTargetCalories').value || 1650),
        protein: Number(document.getElementById('settingTargetProtein').value || 140),
        carbs: Number(document.getElementById('settingTargetCarbs').value || 130),
        fat: Number(document.getElementById('settingTargetFat').value || 50),
        steps: Number(document.getElementById('settingTargetSteps').value || 8000)
      };
      saveState();
      renderTopHUD();
      showToast('Daily Recomp Targets Updated', 'target');
    });

    // Exercise Routine Manager Modal
    document.getElementById('openExerciseManagerBtn')?.addEventListener('click', openExerciseManager);
    document.getElementById('closeExerciseManagerBtn')?.addEventListener('click', () => {
      document.getElementById('exerciseManagerModal').classList.add('hidden');
    });
    document.getElementById('doneExerciseManagerBtn')?.addEventListener('click', () => {
      document.getElementById('exerciseManagerModal').classList.add('hidden');
    });

    document.getElementById('exerciseManagerSplitSelect')?.addEventListener('change', (e) => {
      renderExerciseManagerList(e.target.value);
    });

    document.getElementById('addNewExerciseBtn')?.addEventListener('click', () => {
      const splitKey = document.getElementById('exerciseManagerSplitSelect').value;
      const exInput = document.getElementById('newExerciseName');
      const exName = exInput.value.trim();
      if (!exName) return;

      if (!state.settings.exercises[splitKey]) {
        state.settings.exercises[splitKey] = [];
      }
      state.settings.exercises[splitKey].push(exName);
      exInput.value = '';
      saveState();
      renderExerciseManagerList(splitKey);
      renderTabGym();
      showToast(`Added Exercise: ${exName}`, 'plus');
    });

    document.getElementById('restoreDefaultExercisesBtn')?.addEventListener('click', () => {
      if (confirm('Restore default exercises for all splits?')) {
        state.settings.exercises = JSON.parse(JSON.stringify(DEFAULT_EXERCISES));
        saveState();
        renderExerciseManagerList(document.getElementById('exerciseManagerSplitSelect').value);
        renderTabGym();
        showToast('Default Exercises Restored', 'refresh-cw');
      }
    });

    // 1-Tap Mobile Pairing Link
    document.getElementById('copyMobilePairingBtn')?.addEventListener('click', async () => {
      try {
        const payload = {
          geminiApiKey: state.settings.geminiApiKey || '',
          geminiModel: state.settings.geminiModel || 'gemini-2.5-flash',
          gasWebhookUrl: state.settings.gasWebhookUrl || '',
          targets: state.settings.targets
        };
        const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
        const pairingUrl = window.location.origin + window.location.pathname + '#setup=' + b64;
        await navigator.clipboard.writeText(pairingUrl);
        showToast('Mobile Setup Link Copied! Send it to your phone', 'share-2');
      } catch (err) {
        console.warn('Clipboard write failed:', err);
        const payload = {
          geminiApiKey: state.settings.geminiApiKey || '',
          geminiModel: state.settings.geminiModel || 'gemini-2.5-flash',
          gasWebhookUrl: state.settings.gasWebhookUrl || '',
          targets: state.settings.targets
        };
        const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
        prompt('Copy your Mobile Setup Link below:', window.location.origin + window.location.pathname + '#setup=' + b64);
      }
    });

    // Telemetry Storage Vault: Export & Import
    document.getElementById('exportBackupBtn')?.addEventListener('click', () => {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `tahiti-backup-${getTodayDateString()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast('Telemetry Backup Exported', 'download');
    });

    document.getElementById('importBackupInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target.result);
          if (imported && imported.settings && imported.days) {
            state = imported;
            saveState();
            refreshAllUI();
            showToast('Telemetry Backup Restored Successfully', 'check-circle');
          } else {
            alert('Invalid TAHITI backup file format.');
          }
        } catch (err) {
          alert('Failed to parse backup JSON: ' + err.message);
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('resetDefaultsBtn')?.addEventListener('click', () => {
      const confirmed = confirm('WARNING: This will permanently wipe all local biometrics, meals, and gym logs, resetting to factory defaults. Continue?');
      if (confirmed) {
        localStorage.removeItem(STORAGE_KEY);
        state = {
          version: 2.4,
          settings: {
            geminiApiKey: '',
            geminiModel: 'gemini-2.5-flash',
            gasWebhookUrl: '',
            frequentMealsExpanded: false,
            targets: { ...DEFAULT_TARGETS },
            presets: JSON.parse(JSON.stringify(DEFAULT_PRESETS)),
            exercises: JSON.parse(JSON.stringify(DEFAULT_EXERCISES))
          },
          days: {}
        };
        activeDate = getTodayDateString();
        saveState();
        refreshAllUI();
        showToast('System Reset to Factory Defaults', 'refresh-cw');
      }
    });

    // Deep Linking support via query param (e.g. ?tab=nutrition)
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam === 'nutrition') switchTab('tabNutrition');
    else if (tabParam === 'gym') switchTab('tabGym');
    else if (tabParam === 'settings') switchTab('tabSettings');
    else switchTab('tabBiometrics');
  }

  function checkUrlPairing() {
    if (window.location.hash && window.location.hash.startsWith('#setup=')) {
      try {
        const rawB64 = window.location.hash.substring(7);
        const jsonStr = decodeURIComponent(escape(atob(rawB64)));
        const imported = JSON.parse(jsonStr);
        if (imported && typeof imported === 'object') {
          state.settings = {
            ...state.settings,
            ...imported
          };
          saveState();
          showToast('JARVIS Setup Synchronized!', 'smartphone');
          window.history.replaceState(null, null, window.location.pathname + window.location.search);
        }
      } catch (err) {
        console.warn('[TAHITI] Setup hash pairing failed:', err);
      }
    }
  }

  // --- BOOTSTRAP APPLICATION ---
  window.addEventListener('DOMContentLoaded', () => {
    loadState();
    checkUrlPairing();
    setupEventListeners();
    refreshAllUI();

    // Auto-sync from cloud if webhook is configured
    if (state.settings.gasWebhookUrl) {
      pullFromGoogleSheets(true);
    }

    // Auto-retry any pending queued AI meal snapshots
    renderPendingAiQueue();
    setTimeout(() => processPendingAiQueue(true), 1500);
    window.addEventListener('online', () => processPendingAiQueue(true));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        processPendingAiQueue(false);
      }
    });
    setInterval(() => processPendingAiQueue(false), 45000);

    console.log('[TAHITI] Project TAHITI v3.2 Initialized.');
  });

})();
