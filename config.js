window.PORTFOLIO_CONFIG = {
  profile: {
    name: "Ahnaf Atef",
    role: "Embedded Intelligence & Smart Materials Engineer | Power Electronics & EV Charging Systems",
    status: "Hamm, Germany · Open to Werkstudent & Internship Opportunities",
    pillars: [
      "IoT-Integrated Hardware",
      "Intelligent Embedded Solutions",
      "EV Charging Systems"
    ],
    bio: "Electrical and Electronic Engineer pursuing a M.Sc. in Smart Materials and Systems in Germany, focused on EV battery/BMS validation, embedded firmware, and IoT-integrated hardware.",
    quote: "“It is not what you look at that matters, but what you see. Striving to look beyond the surface.”",
    quoteSub: "— Henry David Thoreau",
    portraitPath: "assets/ahnafatef.jpg",
    cvPath: "assets/ahnafatef_cv.pdf" // Upload Web Edition PDF
  },

  contact: {
    location: "Hamm, Germany",
    linkedin: "https://www.linkedin.com/in/ahnaf-atef-20ahnaf66",
    github: "https://github.com/Techro0",
    // Split into parts so scrapers cannot harvest the raw email from HTML
    emailParts: {
      user: ["ahnaf", ".", "atef", ".", "de"],
      domain: ["gmail", ".", "com"]
    }
  },

  github: {
    username: "Techro0",
    excludeRepos: ["Techro0.github.io"], // Excludes your GitHub Pages site repo itself
    hiddenRepos: [],                     // Add scratch/test repo names here to hide them
    topicFilter: "",                     // Leave "" for all public non-fork repos, or set "portfolio"
    sortMode: "pinned-then-updated",     // "pinned-then-updated" | "updated"
    thumbnailExtensions: ["png", "jpg", "jpeg", "webp"], // Order probed (lowercase extensions)
    maxRepos: 100,
    showCvFallbackIfOffline: true        // Shows CV projects if GitHub API is offline/rate-limited
  },

  // Per-repo polish & optional custom thumbnail mapping.
  // Keys are matched flexibly (case-, hyphen-, underscore-, and space-insensitive).
  // Set thumbnail to a filename inside assets/thumbnails/ (e.g. "bms-cover.webp")
  // or leave "" to auto-check <repo-name>.{png,jpg,jpeg,webp} and repo thumbnail.{ext}.
  repoOverrides: {
    "bms-telemetry-validator": {
      order: 1,
      displayTitle: "BMS Telemetry Validator & CI/CD Suite",
      description:
        "Automated EV BMS UART telemetry frame parser with XOR-checksum verification, a 19-case boundary and fault-injection Pytest suite, and a GitHub Actions CI/CD pipeline.",
      extraTags: ["EV BMS", "UART", "Pytest", "CI/CD"],
      subsystems: ["embedded", "power", "iot"],
      thumbnail: "" // Optional: e.g. "bms-validator.webp"
    },
    "tinyml-based-driver-drowsiness-detection": {
      order: 2,
      displayTitle: "TinyML Driver Drowsiness Detection",
      // Tip: tweak to mention your exact model architecture, dataset, or target board
      description:
        "Lightweight TinyML pipeline focused on real-time driver drowsiness detection for resource-constrained embedded systems.",
      extraTags: ["TinyML", "Edge AI", "Python"],
      subsystems: ["embedded", "smart"],
      thumbnail: "" // Optional: e.g. "drowsiness.jpg"
    },
    "iot-home-automation": {
      order: 3,
      displayTitle: "IoT Home Automation System",
      // Drawn from your CV summary — edit if this repo covers a specific subset
      description:
        "Connected embedded home automation prototype integrating RFID access control, Adafruit MQTT messaging, and Google Voice Command support.",
      extraTags: ["IoT", "MQTT", "RFID", "C++"],
      subsystems: ["embedded", "iot"],
      thumbnail: "" // Optional: e.g. "home-automation.jpg"
    },
    "universal-resistor-color-code-identifier": {
      order: 4,
      displayTitle: "Universal Resistor Color Code Identifier",
      description:
        "Interactive tool that decodes 3-, 4-, 5-, and 6-band resistor color codes (including tolerance) and generates color bands from resistance values. Final project for Stanford Code in Place (CIP-2024).",
      extraTags: ["Hardware Tool", "Stanford CIP-2024", "3–6 Band"],
      subsystems: ["power", "embedded"],
      thumbnail: "" // Optional: e.g. "resistor-tool.png"
    },
    "face-detection-using-haar": {
      order: 5,
      displayTitle: "Face Detection Using Haar Cascade",
      description:
        "Fast classical computer vision pipeline running Haar Cascade human face detection across image inputs in Python and Jupyter Notebook.",
      extraTags: ["Computer Vision", "Haar Cascade", "Python"],
      subsystems: ["embedded", "smart"],
      thumbnail: "" // Optional: e.g. "haar-face.webp"
    }
  },

  // physical hardware stays inside 04 // Experience).
  featuredHardware: [],

  // Interactive Skill Pinout (03 // Skills) — clicking filters 02 // Projects
  skillSubsystems: [
    {
      id: "embedded",
      code: "PIN-01",
      label: "Embedded & Firmware",
      skills: [
        "C", "C++", "Python", "Bash/Shell", "MCU Coding & Debugging",
        "Sensor Interfacing (I2C, SPI)", "ATmega328", "ESP Boards",
        "Arduino Boards", "Arduino IDE", "VS Code"
      ],
      keywords: [
        "c", "c++", "cpp", "python", "bash", "shell", "mcu", "uart", "i2c", "spi",
        "atmega328", "atmega", "esp", "esp32", "esp8266", "arduino", "firmware",
        "embedded", "opencv", "microcontroller", "sensor", "jupyter"
      ]
    },
    {
      id: "power",
      code: "PIN-02",
      label: "Power, Hardware & PCB",
      skills: [
        "PCB Design & Testing", "Logic & IC Integration", "EasyEDA",
        "Eagle", "Proteus", "AutoCAD 2D", "Fusion 360"
      ],
      keywords: [
        "pcb", "power", "resistor", "circuit", "hardware", "easyeda", "eagle",
        "proteus", "autocad", "fusion", "ic", "bms", "battery", "charger",
        "solar", "gas", "rfid", "gsm", "voltage", "current", "band"
      ]
    },
    {
      id: "iot",
      code: "PIN-03",
      label: "IoT, Testing & CI/CD",
      skills: [
        "Pytest", "GitHub Actions (CI/CD)", "GitHub", "MATLAB/Simulink",
        "Google Firebase", "Adafruit MQTT", "SQL"
      ],
      keywords: [
        "pytest", "test", "ci", "cd", "ci/cd", "ci-cd", "actions", "validator",
        "telemetry", "matlab", "simulink", "firebase", "mqtt", "iot", "sql",
        "home-automation", "automation", "checksum", "fault", "uart"
      ]
    },
    {
      id: "smart",
      code: "PIN-04",
      label: "Design & Smart Systems",
      skills: [
        "Smart Materials & Systems (M.Sc.)", "EV Fast-Charging & BMS Validation",
        "TinyML", "Adobe Suite", "MS Office"
      ],
      keywords: [
        "tinyml", "ml", "motion", "recognition", "vision", "ai", "smart",
        "materials", "ev", "charging", "fast-charging", "bms", "adobe",
        "haar", "face", "detection", "drowsiness", "driver"
      ]
    }
  ],

  // Fallback showcase pulled from your CV (used only if GitHub API is offline/rate-limited)
  fallbackProjects: [
    {
      id: "bms-telemetry-validator",
      name: "bms-telemetry-validator",
      displayTitle: "BMS Telemetry Validator & CI/CD Suite",
      description: "Automated EV BMS UART telemetry frame parser with XOR-checksum verification, a 19-case boundary and fault-injection Pytest suite, and a GitHub Actions CI/CD pipeline.",
      language: "Python",
      extraTags: ["EV BMS", "UART", "Pytest", "CI/CD"],
      topics: ["bms", "uart", "pytest", "ci-cd", "ev"],
      year: "2026",
      url: "https://github.com/Techro0",
      homepage: "",
      defaultBranch: "main",
      source: "CV SHOWCASE"
    },
    {
      id: "tinyml-based-driver-drowsiness-detection",
      name: "TinyML-Based-Driver-Drowsiness-Detection",
      displayTitle: "TinyML Driver Drowsiness Detection",
      description: "Lightweight TinyML pipeline focused on real-time driver drowsiness detection for resource-constrained embedded systems.",
      language: "Python",
      extraTags: ["TinyML", "Edge AI", "Python"],
      topics: ["tinyml", "embedded", "ml"],
      year: "2025",
      url: "https://github.com/Techro0",
      homepage: "",
      defaultBranch: "main",
      source: "CV SHOWCASE"
    },
    {
      id: "iot-home-automation",
      name: "iot-home-automation",
      displayTitle: "IoT Home Automation System",
      description: "Connected embedded home automation prototype integrating RFID access control, Adafruit MQTT messaging, and Google Voice Command support.",
      language: "C++",
      extraTags: ["IoT", "MQTT", "RFID", "C++"],
      topics: ["iot", "mqtt", "rfid", "automation"],
      year: "2025",
      url: "https://github.com/Techro0",
      homepage: "",
      defaultBranch: "main",
      source: "CV SHOWCASE"
    },
    {
      id: "universal-resistor-color-code-identifier",
      name: "universal-resistor-color-code-identifier",
      displayTitle: "Universal Resistor Color Code Identifier",
      description: "Interactive tool that decodes 3-, 4-, 5-, and 6-band resistor color codes (including tolerance) and generates color bands from resistance values. Final project for Stanford Code in Place (CIP-2024).",
      language: "Jupyter Notebook",
      extraTags: ["Hardware Tool", "Stanford CIP-2024", "3–6 Band"],
      topics: ["python", "resistor", "stanford-cip", "hardware"],
      year: "2025",
      url: "https://github.com/Techro0",
      homepage: "",
      defaultBranch: "main",
      source: "CV SHOWCASE"
    },
    {
      id: "face-detection-using-haar",
      name: "Face-Detection-using-haar",
      displayTitle: "Face Detection Using Haar Cascade",
      description: "Fast classical computer vision pipeline running Haar Cascade human face detection across image inputs in Python and Jupyter Notebook.",
      language: "Jupyter Notebook",
      extraTags: ["Computer Vision", "Haar Cascade", "Python"],
      topics: ["python", "vision", "haar"],
      year: "2026",
      url: "https://github.com/Techro0",
      homepage: "",
      defaultBranch: "main",
      source: "CV SHOWCASE"
    },
    {
      id: "automated-gas-leakage-detector",
      name: "Automated-Gas-Leakage-Detector",
      displayTitle: "Automated Gas Leakage Detector",
      description: "Hazardous gas monitoring node with local alert handling and automated GSM authority alert dispatch.",
      language: "C++",
      extraTags: ["Arduino", "Sensor", "GSM"],
      topics: ["arduino", "sensor", "gsm", "gas"],
      year: "2021",
      url: "https://github.com/Techro0",
      homepage: "",
      defaultBranch: "main",
      source: "CV SHOWCASE"
    }
  ],

  // 04 // Experience, Research & Education (includes non-GitHub hardware prototypes)
  experience: [
    {
      type: "Education",
      kind: "education",
      title: "M.Sc. in Smart Materials and Systems",
      org: "Bergische Universität Wuppertal · Germany",
      date: "2026 – Present",
      bullets: [
        "Focus on Circuits, Devices and Systems, smart materials, functional systems, and modern sensor/actuator integration."
      ]
    },
    {
      type: "Industry",
      kind: "industry",
      title: "Electrical Integration Engineer",
      org: "ZEROOZEN · EV Smart Battery Pack & Advanced BMS Manufacturer",
      date: "Nov 2022 – Jun 2023",
      bullets: [
        "Assembled a Prototype of a Smart Charging System enabled Fast Charging.",
        "R&D an IOT integrated Battery Monitoring System utilizing google firebase, GSM and NEO 5M, 6M GPS.",
        "Designed and implemented two testing products by integrating electronic components and ICs."
      ]
    },
    {
      type: "Research · FYDP (Final Year Design Project) Thesis",
      kind: "research",
      title: "Foldable and Portable Solar Module Based Power Generation and Management System",
      org: "Undergraduate Thesis — The Bangladesh Army Perspective",
      date: "Jan 2022 – Dec 2022",
      bullets: [
        "The aim of our FYDP was to make a prototype for Military Portable camps (consists of 8-10 members). Our system will manage the whole squads Communication segment power requirement through renewable energy source (for this project we designed and developed foldable, light-weight and portable Photo-Voltaic Module), convey the present state of current consumption, battery storage and suggest them the next day power consumption through our developed algorithm."
      ]
    },
    {
      type: "Education",
      kind: "education",
      title: "B.Sc. in Electrical and Electronic Engineering (Major: Power)",
      org: "BRAC University · Dhaka, Bangladesh",
      date: "2019 – 2022",
      bullets: [
        "CGPA: 3.29 (German Grade: 2.0) · Focused on power engineering, embedded hardware, and electronics design."
      ]
    }
  ],

  achievements: [
    { year: "2024", text: "Certificate of Completion “Stanford University Code in Place – 2024” Python campaign" },
    { year: "2022", text: "Completed a Cisco training workshop on “IOT Fundamentals: Connecting Things”." },
    { year: "2022", text: "Champion at the segment of Soccer Robot in SPECTRA 2.0 organized by (BRAC University Electrical and Electronics Club)." },
    { year: "2021", text: "Treasurer, IEEE RAS BRACU SBC & Director of Editorial and Publications, BUEEC" }
  ]
};
