/* =========================================================
   Orbia — Curated Puzzle Pack & Orbit Lexicon (Demo Data)
   Rarity figures below are simulated sample percentages.
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  const PUZZLES = [
    {
      id: "echo-mirror",
      number: "01",
      title: "Lingering Signals",
      difficulty: "Balanced",
      words: ["Mirror", "Camera", "Memory", "Echo"],
      nudge: "Think about what remains after a moment happens.",
      lexiconId: "reverberate",
      clusters: [
        {
          canonical: "reflection",
          aliases: ["reflect", "reflections", "reflective", "mirror image"],
          fit: 1.0,
          rarityPct: 48,
          tier: "Classic Orbit",
          explanation:
            "A mirror reflects your face, a camera reflects light onto a sensor, memory reflects past moments, and an echo reflects sound back to its source."
        },
        {
          canonical: "image",
          aliases: ["copy", "duplicate", "imprint", "trace", "shadow", "double"],
          fit: 0.94,
          rarityPct: 21,
          tier: "Comet Link",
          explanation:
            "Each one preserves a copy or imprint of the original — whether visual, mental, or acoustic — after it has already moved on."
        },
        {
          canonical: "repeat",
          aliases: ["replay", "recall", "playback", "return", "recur", "resonate", "reverberate", "reverberation", "boomerang"],
          fit: 0.92,
          rarityPct: 11,
          tier: "Pulsar Spark",
          explanation:
            "All four send something back to you a second time: bouncing light, revisiting moments, replaying a captured frame, or returning sound."
        },
        {
          canonical: "record",
          aliases: ["capture", "preserve", "archive", "snapshot", "keep", "save", "hold", "past", "history", "memento", "relic", "time"],
          fit: 0.88,
          rarityPct: 6,
          tier: "Nova Leap",
          explanation:
            "Every word in this orbit holds onto a trace of what just happened, turning a fleeting second into something you can experience again."
        },
        {
          canonical: "afterimage",
          aliases: ["ghost", "residue", "vestige", "remnant", "whisper", "lingering", "hangover", "haunt", "distort", "distortion"],
          fit: 0.9,
          rarityPct: 2.5,
          tier: "Singularity",
          explanation:
            "Creative angle! None of these is the original event — each is a faint, slightly altered afterimage left behind in light, film, thought, or air."
        }
      ],
      wildcards: [
        "light", "sound", "mind", "brain", "dream", "story", "art", "glass", "lens", "flash",
        "frame", "face", "voice", "back", "twice", "rebound", "bounce", "signal", "feedback",
        "still", "moment", "nostalgia", "forget", "remember", "fade", "phantom", "mirage", "clone",
        "replica", "likeness", "version", "sim", "impression", "impressionism", "record", "tape"
      ]
    },
    {
      id: "clock-river",
      number: "02",
      title: "Unstoppable Motion",
      difficulty: "Warm-Up",
      words: ["Clock", "River", "Music", "Money"],
      nudge: "Notice the verb you can use with all four nouns.",
      lexiconId: "flux",
      clusters: [
        {
          canonical: "flow",
          aliases: ["flows", "flowing", "drift", "stream", "glide", "pass", "move"],
          fit: 1.0,
          rarityPct: 54,
          tier: "Classic Orbit",
          explanation:
            "Time flows on a clock, water flows in a river, melody flows through music, and cash flows through an economy."
        },
        {
          canonical: "current",
          aliases: ["currents", "tide", "rush", "surge", "wave"],
          fit: 0.96,
          rarityPct: 16,
          tier: "Comet Link",
          explanation:
            "Clever double meaning: a river has a current, money is called currency, music rides a rhythmic current, and a clock marks the current moment."
        },
        {
          canonical: "run",
          aliases: ["runs", "running", "spend", "spent", "save", "bank", "waste"],
          fit: 0.89,
          rarityPct: 12,
          tier: "Pulsar Spark",
          explanation:
            "Clocks and rivers both run, money runs out, and a musical run glides rapidly across a scale — everyday language binds all four."
        },
        {
          canonical: "tempo",
          aliases: ["pace", "rhythm", "beat", "speed", "measure", "cadence", "pulse", "timing"],
          fit: 0.9,
          rarityPct: 7,
          tier: "Nova Leap",
          explanation:
            "Each moves at a measurable pace: ticks per minute, river speed, musical BPM, and how quickly money changes hands."
        },
        {
          canonical: "flux",
          aliases: ["momentum", "ephemeral", "fluid", "liquid", "liquidity", "currency", "cycle", "circulation", "motion", "slip", "drain"],
          fit: 0.94,
          rarityPct: 3,
          tier: "Singularity",
          explanation:
            "Sharp vocabulary leap! Every one of these exists in constant flux — impossible to freeze in place for long."
        }
      ],
      wildcards: [
        "time", "water", "notes", "coins", "energy", "change", "continue", "keep", "track",
        "forward", "go", "tick", "meter", "scale", "count", "bar", "note", "bill", "banknote",
        "value", "balance", "transfer", "loss", "gain", "fast", "slow", "smooth", "break"
      ]
    },
    {
      id: "bubble-comet",
      number: "03",
      title: "Here for a Second",
      difficulty: "Balanced",
      words: ["Bubble", "Firework", "Comet", "Dream"],
      nudge: "Ask yourself how long any of these actually last.",
      lexiconId: "ephemeral",
      clusters: [
        {
          canonical: "fleeting",
          aliases: ["brief", "short", "temporary", "momentary", "quick", "transient", "passing"],
          fit: 1.0,
          rarityPct: 38,
          tier: "Classic Orbit",
          explanation:
            "Bubbles burst, fireworks fade to smoke, comets swing out of sight, and dreams dissolve the second you wake up."
        },
        {
          canonical: "ephemeral",
          aliases: ["evanescent", "impermanent", "fragile", "delicate", "shortlived", "fading"],
          fit: 1.0,
          rarityPct: 4.5,
          tier: "Singularity",
          explanation:
            "Exact high-level word! Ephemeral describes dazzling things designed to vanish almost as soon as they appear."
        },
        {
          canonical: "fade",
          aliases: ["vanish", "disappear", "pop", "burst", "dissolve", "melt", "evaporate", "end", "blink"],
          fit: 0.93,
          rarityPct: 24,
          tier: "Comet Link",
          explanation:
            "Every word in this orbit ends abruptly — popping, burning out, streaking past, or slipping away in the morning."
        },
        {
          canonical: "wish",
          aliases: ["wonder", "magic", "sparkle", "glow", "shine", "bright", "beauty", "beautiful", "awe", "sky", "night"],
          fit: 0.87,
          rarityPct: 14,
          tier: "Pulsar Spark",
          explanation:
            "All four carry a touch of wonder — fragile, bright spectacles people stare up at and make wishes on."
        },
        {
          canonical: "float",
          aliases: ["drift", "fly", "soar", "air", "light", "weightless", "illusive", "illusion", "mirage", "vapor", "smoke"],
          fit: 0.86,
          rarityPct: 7.5,
          tier: "Nova Leap",
          explanation:
            "They feel almost weightless: drifting across air, lighting the sky, sailing through space, or hovering inside your mind."
        }
      ],
      wildcards: [
        "flash", "spark", "trail", "streak", "boom", "color", "colour", "star", "space", "sleep",
        "night", "fast", "soon", "gone", "lost", "rare", "precious", "soft", "thin", "bursting",
        "boom", "popping", "imagination", "hope", "fantasy", "skyline", "spectacle", "glimmer"
      ]
    },
    {
      id: "lens-horizon",
      number: "04",
      title: "Shaping What You See",
      difficulty: "Balanced",
      words: ["Lens", "Prism", "Horizon"],
      nudge: "Three words — all about light, sight, and angles.",
      lexiconId: "refraction",
      clusters: [
        {
          canonical: "light",
          aliases: ["beam", "ray", "rays", "sun", "glow", "shine", "sunlight"],
          fit: 0.96,
          rarityPct: 46,
          tier: "Classic Orbit",
          explanation:
            "A lens bends light to focus it, a prism splits light into color, and the horizon glows where light meets Earth’s curve."
        },
        {
          canonical: "spectrum",
          aliases: ["rainbow", "color", "colour", "colors", "prism", "hue", "wavelength", "gradient"],
          fit: 0.94,
          rarityPct: 19,
          tier: "Comet Link",
          explanation:
            "Each reveals hidden bands of color and depth — from optical rainbows to sweeping sunset horizons."
        },
        {
          canonical: "perspective",
          aliases: ["view", "vision", "sight", "angle", "focus", "clarity", "frame", "vantage", "outlook", "see", "eye"],
          fit: 0.96,
          rarityPct: 11,
          tier: "Pulsar Spark",
          explanation:
            "All three change how you see the world: sharpening details, splitting a single idea into layers, or stretching your gaze outward."
        },
        {
          canonical: "bend",
          aliases: ["refract", "refraction", "curve", "shift", "warp", "tilt", "split", "scatter", "disperse"],
          fit: 1.0,
          rarityPct: 5,
          tier: "Nova Leap",
          explanation:
            "Optical physics ties them together: glass lenses and prisms refract light rays, and atmospheric refraction even bends light over the horizon."
        },
        {
          canonical: "optics",
          aliases: ["perception", "boundary", "threshold", "distance", "far", "infinity", "clarity", "glass", "crystal", "aperture"],
          fit: 0.9,
          rarityPct: 2.8,
          tier: "Singularity",
          explanation:
            "Clean conceptual leap! Every item sits inside the language of optics and perception — shaping the boundary of what becomes visible."
        }
      ],
      wildcards: [
        "sky", "sunset", "sunrise", "edge", "line", "clear", "blur", "camera", "zoom", "scope",
        "telescope", "bright", "flare", "arc", "depth", "space", "future", "beyond", "discover",
        "observe", "look", "watch", "gaze", "mirror", "prism"
      ]
    },
    {
      id: "key-bridge",
      number: "05",
      title: "Between Two Worlds",
      difficulty: "Warm-Up",
      words: ["Key", "Map", "Password", "Bridge"],
      nudge: "What do all four let you do when something is blocked?",
      lexiconId: "conduit",
      clusters: [
        {
          canonical: "access",
          aliases: ["entry", "enter", "open", "unlock", "unlocking", "admit", "permission", "let in"],
          fit: 1.0,
          rarityPct: 45,
          tier: "Classic Orbit",
          explanation:
            "A key opens a door, a map opens a route, a password opens a system, and a bridge opens passage across a gap."
        },
        {
          canonical: "path",
          aliases: ["way", "route", "guide", "passage", "cross", "crossing", "shortcut", "direction", "navigate"],
          fit: 0.94,
          rarityPct: 22,
          tier: "Comet Link",
          explanation:
            "Each turns a dead end into a way forward — whether physically over water or mentally through a puzzle or city."
        },
        {
          canonical: "connect",
          aliases: ["connection", "link", "gateway", "portal", "door", "doorway", "threshold", "bridge"],
          fit: 0.93,
          rarityPct: 11,
          tier: "Pulsar Spark",
          explanation:
            "All four sit right between two sides, connecting where you currently stand with where you want to be."
        },
        {
          canonical: "solution",
          aliases: ["solve", "clue", "code", "cipher", "hint", "tool", "answer", "secret", "trust", "safe"],
          fit: 0.87,
          rarityPct: 6.5,
          tier: "Nova Leap",
          explanation:
            "Notice how each works like a problem-solver: unlocking obstacles with the right code, clue, or crossing."
        },
        {
          canonical: "conduit",
          aliases: ["passkey", "mediator", "corridor", "channel", "transition", "enable", "enabler", "intermediary", "escape"],
          fit: 0.93,
          rarityPct: 2.2,
          tier: "Singularity",
          explanation:
            "Standout choice! A conduit is literally anything that carries you — or a message — safely from one realm to the next."
        }
      ],
      wildcards: [
        "travel", "journey", "adventure", "quest", "reach", "goal", "destination", "gate", "lock",
        "security", "explore", "find", "lead", "help", "through", "over", "across", "move",
        "forward", "step", "span", "road", "trail", "login", "sign", "barrier", "gap"
      ]
    },
    {
      id: "shadow-curtain",
      number: "06",
      title: "Hidden in Plain Sight",
      difficulty: "Challenging",
      words: ["Shadow", "Secret", "Storm", "Curtain"],
      nudge: "Think about what falls over something to conceal it.",
      lexiconId: "shroud",
      clusters: [
        {
          canonical: "cover",
          aliases: ["hide", "hidden", "conceal", "mask", "block", "shield", "shelter", "bury", "disguise"],
          fit: 1.0,
          rarityPct: 40,
          tier: "Classic Orbit",
          explanation:
            "Shadows cover the ground, secrets cover the truth, storm clouds cover the sun, and curtains cover a stage or window."
        },
        {
          canonical: "dark",
          aliases: ["darkness", "dim", "shade", "night", "gloomy", "gloom", "black", "grey", "gray", "moody"],
          fit: 0.92,
          rarityPct: 24,
          tier: "Comet Link",
          explanation:
            "All four dim the room and heighten suspense — whether literally blocking light or creating a quiet sense of mystery."
        },
        {
          canonical: "veil",
          aliases: ["cloak", "screen", "layer", "drape", "blanket", "fog", "mist", "haze", "cloud"],
          fit: 0.97,
          rarityPct: 9.5,
          tier: "Pulsar Spark",
          explanation:
            "Beautiful metaphor: each drapes across a scene like a veil, making you wonder what waits just behind it."
        },
        {
          canonical: "mystery",
          aliases: ["suspense", "drama", "tension", "reveal", "twist", "whisper", "quiet", "unseen", "unknown", "omen"],
          fit: 0.9,
          rarityPct: 6,
          tier: "Nova Leap",
          explanation:
            "Every storyteller loves these four words because each builds tension right before the big reveal."
        },
        {
          canonical: "shroud",
          aliases: ["eclipse", "obfuscate", "obscure", "envelop", "loom", "brood", "fall", "hush", "umbra", "threshold"],
          fit: 0.98,
          rarityPct: 2.6,
          tier: "Singularity",
          explanation:
            "Exact poetic fit! Shroud captures both physical covering (a curtain, a storm cloud) and emotional concealment (shadow, secret)."
        }
      ],
      wildcards: [
        "close", "shut", "behind", "under", "silent", "silence", "fear", "heavy", "thick", "cast",
        "fall", "stage", "window", "rain", "thunder", "truth", "lie", "private", "lock", "keep",
        "whispered", "mood", "cinematic", "scene", "drop", "draw", "gather", "approaching"
      ]
    },
    {
      id: "battery-lightning",
      number: "07",
      title: "High Voltage",
      difficulty: "Warm-Up",
      words: ["Battery", "Story", "Spark", "Lightning"],
      nudge: "One word works in physics class AND English class.",
      lexiconId: "catalyst",
      clusters: [
        {
          canonical: "charge",
          aliases: ["charged", "charging", "energy", "power", "electric", "electricity", "volt", "voltage", "current"],
          fit: 1.0,
          rarityPct: 47,
          tier: "Classic Orbit",
          explanation:
            "Batteries hold a charge, lightning discharges energy, sparks kick off combustion, and a dramatic story keeps its audience charged."
        },
        {
          canonical: "arc",
          aliases: ["arcs", "arcing", "curve", "storyline", "plot", "trajectory"],
          fit: 0.98,
          rarityPct: 9,
          tier: "Pulsar Spark",
          explanation:
            "Smart wordplay! Electricity jumps in an arc (sparks, lightning, battery terminals), and every great story follows a character arc."
        },
        {
          canonical: "flash",
          aliases: ["bolt", "burst", "strike", "jolt", "shock", "zap", "boom", "bang", "climax", "snap"],
          fit: 0.91,
          rarityPct: 18,
          tier: "Comet Link",
          explanation:
            "All four deliver a sudden burst that wakes you up — physically, visually, or right at a story’s turning point."
        },
        {
          canonical: "ignite",
          aliases: ["start", "begin", "trigger", "launch", "fire", "drive", "fuel", "momentum", "push", "tension"],
          fit: 0.92,
          rarityPct: 6.5,
          tier: "Nova Leap",
          explanation:
            "Each supplies the initial push that sets something bigger in motion — turning quiet potential into action."
        },
        {
          canonical: "catalyst",
          aliases: ["kinetic", "potential", "discharge", "surge", "impulse", "thrill", "drama", "conflict", "turn", "twist"],
          fit: 0.95,
          rarityPct: 3.1,
          tier: "Singularity",
          explanation:
            "A catalyst speeds up a reaction without disappearing itself — just like a spark, a storm bolt, a battery jump, or a story’s inciting event."
        }
      ],
      wildcards: [
        "bright", "fast", "sudden", "alive", "awake", "buzz", "action", "heat", "light", "sky",
        "storm", "phone", "wire", "hook", "twist", "ending", "beginning", "middle", "idea",
        "inspiration", "rush", "heat", "intense", "dramatic", "peak", "high", "boom"
      ]
    },
    {
      id: "compass-tide",
      number: "08",
      title: "Steady Pull",
      difficulty: "Challenging",
      words: ["Compass", "Heartbeat", "Metronome", "Tide"],
      nudge: "Listen for the quiet pattern repeating in each one.",
      lexiconId: "cadence",
      clusters: [
        {
          canonical: "rhythm",
          aliases: ["beat", "beats", "pulse", "tempo", "timing", "tick", "swing", "pattern"],
          fit: 1.0,
          rarityPct: 43,
          tier: "Classic Orbit",
          explanation:
            "Heartbeats and metronomes keep steady beats, tides rise and fall on a lunar rhythm, and a compass settles back into a predictable direction."
        },
        {
          canonical: "cycle",
          aliases: ["repeat", "loop", "wave", "ebb", "flow", "oscillate", "oscillation", "pendulum", "return"],
          fit: 0.94,
          rarityPct: 16,
          tier: "Comet Link",
          explanation:
            "Every word in this orbit repeats faithfully, moving away and pulling back to center in an endless loop."
        },
        {
          canonical: "pull",
          aliases: ["gravity", "magnet", "magnetic", "force", "attract", "attraction", "moon", "north", "pole"],
          fit: 0.95,
          rarityPct: 10,
          tier: "Pulsar Spark",
          explanation:
            "Hidden forces guide all four: Earth’s magnetism pulls a compass needle, the Moon pulls the tide, and internal cues drive your heartbeat and tempo."
        },
        {
          canonical: "steady",
          aliases: ["guide", "reliable", "constant", "balance", "measure", "meter", "align", "alignment", "true", "sync"],
          fit: 0.89,
          rarityPct: 6.8,
          tier: "Nova Leap",
          explanation:
            "When everything else feels chaotic, these four act as calm anchors that keep travelers, musicians, oceans, and bodies in sync."
        },
        {
          canonical: "cadence",
          aliases: ["resonance", "equilibrium", "periodic", "metronomic", "harmonic", "sync", "synchrony", "anchor", "nature", "instinct"],
          fit: 0.98,
          rarityPct: 2.4,
          tier: "Singularity",
          explanation:
            "Remarkable connection! Cadence describes a measured, reliable fall and return — the exact pulse shared by oceans, music, biology, and direction."
        }
      ],
      wildcards: [
        "ocean", "water", "music", "heart", "life", "clock", "time", "direction", "map", "needle",
        "move", "motion", "back", "forth", "keep", "sound", "feel", "alive", "calm", "drift",
        "center", "centre", "swinging", "rising", "falling", "regular", "pace", "normal"
      ]
    },
    {
      id: "web-constellation",
      number: "09",
      title: "Hidden Maps",
      difficulty: "Balanced",
      words: ["Spiderweb", "Constellation", "Subway"],
      nudge: "Zoom out and trace how the dots connect.",
      lexiconId: "nexus",
      clusters: [
        {
          canonical: "network",
          aliases: ["net", "grid", "mesh", "system", "web", "interconnect", "interconnected", "matrix"],
          fit: 1.0,
          rarityPct: 50,
          tier: "Classic Orbit",
          explanation:
            "A spiderweb links anchor points with silk, constellations link stars with imaginary lines, and a subway links stations across a city."
        },
        {
          canonical: "map",
          aliases: ["route", "routes", "line", "lines", "path", "paths", "pattern", "chart", "diagram", "blueprint"],
          fit: 0.92,
          rarityPct: 20,
          tier: "Comet Link",
          explanation:
            "All three turn scattered points into a recognizable shape you can trace from one corner to the other."
        },
        {
          canonical: "node",
          aliases: ["nodes", "connect", "connection", "junction", "hub", "stop", "station", "star", "intersection", "point", "dots"],
          fit: 0.94,
          rarityPct: 9.5,
          tier: "Pulsar Spark",
          explanation:
            "Think in graphs: stations, stars, and silk anchors are all nodes where lines cross and travel becomes possible."
        },
        {
          canonical: "structure",
          aliases: ["architecture", "design", "geometry", "thread", "strand", "link", "links", "branch", "circuit", "orbit"],
          fit: 0.88,
          rarityPct: 5.5,
          tier: "Nova Leap",
          explanation:
            "Whether built by nature, imagination, or engineers, each relies on clean intersecting geometry to stay whole."
        },
        {
          canonical: "nexus",
          aliases: ["topology", "lattice", "infrastructure", "constellation", "labyrinth", "maze", "tapestry", "tangle", "weave", "graph"],
          fit: 0.96,
          rarityPct: 2.3,
          tier: "Singularity",
          explanation:
            "Spot-on! A nexus is the central hub where multiple threads, routes, or stars converge into one living system."
        }
      ],
      wildcards: [
        "city", "sky", "space", "silk", "internet", "train", "metro", "track", "underground",
        "night", "trap", "travel", "cross", "center", "shape", "image", "picture", "draw",
        "together", "branching", "spread", "complex", "order", "guide", "navigate"
      ]
    }
  ];

  const LEXICON = [
    {
      id: "ephemeral",
      word: "Ephemeral",
      partOfSpeech: "adjective",
      ipa: "/ɪˈfɛm.ər.əl/",
      phonetic: "ih-FEM-er-ul",
      puzzleId: "bubble-comet",
      definition: "Lasting for only a very short time before fading or disappearing — often memorable precisely because it is brief.",
      example: "The glowing streaks of the meteor shower were ephemeral, vanishing before anyone could grab a phone to film them.",
      hook: "From Greek ephemeros (“lasting just one day”): think of a firework or soap bubble that lives for seconds.",
      related: [
        { word: "fleeting", note: "Everyday synonym for something that zips past quickly." },
        { word: "transient", note: "Formal word for temporary stays, feelings, or trends." },
        { word: "evanescent", note: "Poetic cousin meaning melting away like mist or vapor." },
        { word: "perpetual", note: "Direct antonym: continuing forever without stopping." }
      ]
    },
    {
      id: "reverberate",
      word: "Reverberate",
      partOfSpeech: "verb",
      ipa: "/rɪˈvɜːr.bə.reɪt/",
      phonetic: "rih-VUR-buh-rayt",
      puzzleId: "echo-mirror",
      definition: "To echo back repeatedly as a sound, or to keep having a lasting effect long after an event has ended.",
      example: "Her unexpected speech didn’t just end with applause; the idea continued to reverberate through the school all week.",
      hook: "Spot “re-” (again) + “verb” (sound/word in Latin): a word or sound hitting a wall and bouncing back.",
      related: [
        { word: "resonate", note: "To echo strongly — physically or emotionally with people." },
        { word: "echo", note: "The crisp acoustic cousin when sound returns clearly." },
        { word: "ripple", note: "Visual metaphor for effects spreading outward in waves." },
        { word: "fade", note: "Opposite movement: growing fainter until silent." }
      ]
    },
    {
      id: "flux",
      word: "Flux",
      partOfSpeech: "noun",
      ipa: "/flʌks/",
      phonetic: "FLUKS",
      puzzleId: "clock-river",
      definition: "A state of continuous change, movement, or instability — when nothing settles permanently in one place.",
      example: "With finals ending and summer plans shifting, everyone’s schedule felt completely in flux.",
      hook: "From Latin fluxus (“flow”): the same root inside “fluid,” “fluent,” and “influence.”",
      related: [
        { word: "current", note: "Steady directional flow in rivers, electricity, or trends." },
        { word: "shift", note: "A quick change in position, focus, or direction." },
        { word: "turbulence", note: "Rough, unpredictable motion inside a flow." },
        { word: "stasis", note: "Direct antonym: frozen stillness with zero change." }
      ]
    },
    {
      id: "refraction",
      word: "Refraction",
      partOfSpeech: "noun",
      ipa: "/rɪˈfræk.ʃən/",
      phonetic: "rih-FRAK-shun",
      puzzleId: "lens-horizon",
      definition: "The bending of light, sound, or waves as they pass from one material into another — changing angle and sometimes revealing hidden colors.",
      example: "Refraction made the straw in her iced tea look sharply bent right where it entered the water.",
      hook: "“Re-” + Latin fractus (“broken”): the beam looks “broken” at a new angle, like in a prism.",
      related: [
        { word: "prism", note: "Glass shape that uses refraction to split white light." },
        { word: "spectrum", note: "The full band of colors revealed by bending light." },
        { word: "perspective", note: "Mental version: seeing the same thing from a fresh angle." },
        { word: "reflection", note: "Close cousin — bouncing off a surface instead of passing through." }
      ]
    },
    {
      id: "conduit",
      word: "Conduit",
      partOfSpeech: "noun",
      ipa: "/ˈkɒn.duː.ɪt/",
      phonetic: "KON-doo-it",
      puzzleId: "key-bridge",
      definition: "A channel, bridge, or person that carries energy, information, or ideas cleanly from one place to another.",
      example: "The student newsletter became a conduit between the science club and the rest of the campus.",
      hook: "Related to “conduct” (to lead or guide): a pipe, bridge, or link that conducts things across.",
      related: [
        { word: "gateway", note: "An opening that grants access into a new place or network." },
        { word: "channel", note: "A path or medium through which messages travel." },
        { word: "mediator", note: "A person acting as a human bridge between two sides." },
        { word: "barrier", note: "Antonym: something that blocks passage instead of enabling it." }
      ]
    },
    {
      id: "shroud",
      word: "Shroud",
      partOfSpeech: "noun / verb",
      ipa: "/ʃraʊd/",
      phonetic: "SHROWD",
      puzzleId: "shadow-curtain",
      definition: "Something that covers, wraps, or conceals — often creating mystery, fog, or dramatic darkness around an object or truth.",
      example: "Low clouds formed a silver shroud over the mountain trail until noon.",
      hook: "Picture a dramatic velvet curtain or thick fog draping over a quiet scene.",
      related: [
        { word: "veil", note: "A lighter, translucent covering that hints at what’s behind." },
        { word: "obscure", note: "To blur, darken, or make something harder to recognize." },
        { word: "eclipse", note: "When one body crosses in front of another and hides its light." },
        { word: "expose", note: "Antonym: stripping away cover so everything is clearly seen." }
      ]
    },
    {
      id: "catalyst",
      word: "Catalyst",
      partOfSpeech: "noun",
      ipa: "/ˈkæt.ə.lɪst/",
      phonetic: "KAT-uh-list",
      puzzleId: "battery-lightning",
      definition: "Something (or someone) that triggers a major change or speeds up a reaction — both in chemistry and in everyday stories.",
      example: "A single viral sketch was the catalyst that convinced her to apply for design school.",
      hook: "Borrowed straight from chemistry labs: a spark that unlocks action fast.",
      related: [
        { word: "spark", note: "A tiny burst that sets a much bigger reaction alight." },
        { word: "trigger", note: "The exact event or button that sets off a chain reaction." },
        { word: "impetus", note: "The driving force or momentum behind a new effort." },
        { word: "deterrent", note: "Opposite role: something that slows or stops action." }
      ]
    },
    {
      id: "cadence",
      word: "Cadence",
      partOfSpeech: "noun",
      ipa: "/ˈkeɪ.dəns/",
      phonetic: "KAY-dens",
      puzzleId: "compass-tide",
      definition: "The natural, rhythmic rise and fall of sound, movement, or activity — like waves, speech, or a steady running pace.",
      example: "After the first mile, the runners locked into a calm cadence matched to their breathing.",
      hook: "From Latin cadere (“to fall”): the way a voice or musical line rises and gracefully falls.",
      related: [
        { word: "rhythm", note: "The repeating pattern of beats organizing music or motion." },
        { word: "pulse", note: "A steady, lifelike beat felt at regular intervals." },
        { word: "meter", note: "Measured structure behind poetic lines or musical bars." },
        { word: "arrhythmia", note: "Disrupted or irregular beat with no steady cadence." }
      ]
    },
    {
      id: "nexus",
      word: "Nexus",
      partOfSpeech: "noun",
      ipa: "/ˈnɛk.səs/",
      phonetic: "NEK-sus",
      puzzleId: "web-constellation",
      definition: "A central point or link where many paths, ideas, systems, or groups come together and intersect.",
      example: "The library café became a nexus where coders, artists, and debaters traded ideas every Friday.",
      hook: "From Latin nexus (“binding together”): think of the busiest hub station on a glowing map.",
      related: [
        { word: "hub", note: "Everyday word for the busy center of a network." },
        { word: "node", note: "One connection point inside a larger graph or web." },
        { word: "junction", note: "A physical place where roads, tracks, or lines cross." },
        { word: "outlier", note: "Contrast: a distant point sitting far outside the cluster." }
      ]
    }
  ];

  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getDailyPuzzle() {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const diffDays = Math.floor((now - startOfYear) / 86400000);
    const idx = Math.abs(diffDays) % PUZZLES.length;
    return PUZZLES[idx];
  }

  function getPuzzleById(id) {
    return PUZZLES.find((p) => p.id === id) || PUZZLES[0];
  }

  function getLexiconById(id) {
    return LEXICON.find((item) => item.id === id) || LEXICON[0];
  }

  function formatDisplayDate() {
    try {
      return new Intl.DateTimeFormat(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric"
      }).format(new Date());
    } catch {
      return getTodayKey();
    }
  }

  window.Orbia.Data = {
    ROUND_SECONDS: 20,
    PUZZLES,
    LEXICON,
    getTodayKey,
    getDailyPuzzle,
    getPuzzleById,
    getLexiconById,
    formatDisplayDate
  };
})();
