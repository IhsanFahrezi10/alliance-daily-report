"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  Check,
  EyeOff,
  Footprints,
  Heart,
  Moon,
  MoreHorizontal,
  Pause,
  PawPrint,
  Pencil,
  Sun,
  Utensils,
  X,
} from "lucide-react";

type PetSpecies = "cat" | "shiba" | "bot";
type PetState = "idle" | "walk" | "sleep" | "happy" | "eat" | "drag";

type PetSave = {
  species: PetSpecies;
  name: string;
  hunger: number;
  happiness: number;
  energy: number;
  xp: number;
  roam: boolean;
  hidden: boolean;
  lastSavedAt: number;
};

type Particle = {
  id: number;
  kind: "heart" | "spark" | "food" | "xp";
  text?: string;
  dx: number;
};

const STORAGE_KEY = "alliance-dashboard-pet-v1";
const PET_SIZE = 68;
const MOBILE_BREAKPOINT = 768;

const SPECIES_META: Record<PetSpecies, { label: string; defaultName: string }> = {
  cat: { label: "Kucing", defaultName: "Mochi" },
  shiba: { label: "Shiba", defaultName: "Koko" },
  bot: { label: "Bot", defaultName: "Bit" },
};

const DEFAULT_SAVE: PetSave = {
  species: "cat",
  name: "Mochi",
  hunger: 82,
  happiness: 86,
  energy: 88,
  xp: 0,
  roam: true,
  hidden: false,
  lastSavedAt: 0,
};

const REMINDER_LINES = [
  "Logbook hari ini belum diisi nih",
  "Catat kerjaan dulu sebelum lupa",
  "Jangan lupa submit logbook ya",
];

const DONE_LINES = [
  "Mantap, logbook hari ini kelar!",
  "Kerjaan aman, boleh napas bentar",
  "Siap pulang dengan tenang nih",
];

const IDLE_LINES: Record<PetSpecies, string[]> = {
  cat: [
    "Jangan lupa minum air putih",
    "Duh ngantuk, elus bentar dong",
    "Semangat shift hari ini",
    "Kopi dulu gak sih?",
    "Meow~ aman semua?",
  ],
  shiba: [
    "Semangat! Jangan skip istirahat",
    "Air putih udah diminum belum?",
    "Woof! Semua beres hari ini?",
    "Boleh diajak main bentar nih",
    "Tetap fokus, pelan tapi kelar",
  ],
  bot: [
    "Ping 1ms, mood optimal",
    "Jangan lupa save kerjaan",
    "Cek printer sebelum dicariin",
    "Status sistem: aman terkendali",
    "Minum air.exe dijalankan",
  ],
};

const PET_LINES = ["Hehe, enak!", "Purrr~ makasih!", "+5 XP nih!", "Seneng banget!"];
const FEED_LINES = ["Nyam nyam, mantap!", "Kenyaang~", "Enak banget!"];
const DROP_LINES = ["Weee! Mendarat aman", "Eh diangkat lagi?", "Hap! Keren juga"];

const emptySubscribe = () => () => {};

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function loadPetSave(): PetSave {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, lastSavedAt: Date.now() };
    const parsed = JSON.parse(raw) as Partial<PetSave>;
    const species: PetSpecies =
      parsed.species === "cat" || parsed.species === "shiba" || parsed.species === "bot"
        ? parsed.species
        : "cat";

    const elapsedMin =
      typeof parsed.lastSavedAt === "number"
        ? clamp((Date.now() - parsed.lastSavedAt) / 60000, 0, 240)
        : 0;
    const softDecay = Math.min(24, Math.floor(elapsedMin / 15));

    return {
      species,
      name:
        typeof parsed.name === "string" && parsed.name.trim()
          ? parsed.name.trim().slice(0, 16)
          : SPECIES_META[species].defaultName,
      hunger: clamp(
        typeof parsed.hunger === "number" ? Math.round(parsed.hunger - softDecay) : 82,
        20,
        100
      ),
      happiness: clamp(
        typeof parsed.happiness === "number" ? Math.round(parsed.happiness - softDecay * 0.7) : 86,
        20,
        100
      ),
      energy: clamp(
        typeof parsed.energy === "number" ? Math.round(parsed.energy + softDecay * 0.4) : 88,
        20,
        100
      ),
      xp: typeof parsed.xp === "number" && parsed.xp >= 0 ? Math.floor(parsed.xp) : 0,
      roam: typeof parsed.roam === "boolean" ? parsed.roam : true,
      hidden: typeof parsed.hidden === "boolean" ? parsed.hidden : false,
      lastSavedAt: Date.now(),
    };
  } catch {
    return { ...DEFAULT_SAVE, lastSavedAt: Date.now() };
  }
}

function savePet(next: PetSave) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...next, lastSavedAt: Date.now() })
    );
  } catch {
    // Abaikan kalau storage diblokir
  }
}

function getBounds(w: number) {
  const isMobile = w < MOBILE_BREAKPOINT;
  const minX = isMobile ? 12 : 16;
  const rightReserve = isMobile ? 14 : 185; // Ruang aman buat tombol ChatFloatingButton di desktop
  const maxX = Math.max(minX + 20, w - PET_SIZE - rightReserve);
  const dragMaxX = Math.max(minX + 20, w - PET_SIZE - 12);
  return { minX, maxX, dragMaxX, isMobile };
}

function PetSvg({
  species,
  state,
  blinking,
  eyeGroupRef,
}: {
  species: PetSpecies;
  state: PetState;
  blinking: boolean;
  eyeGroupRef: React.RefObject<SVGGElement | null>;
}) {
  const isSleeping = state === "sleep";
  const isHappy = state === "happy" || state === "eat";
  const isWalking = state === "walk";
  const eyesClosed = blinking || isSleeping;

  const renderEyes = (y: number, leftX: number, rightX: number, color: string) => {
    if (isHappy) {
      return (
        <g ref={eyeGroupRef}>
          <path
            d={`M ${leftX - 3} ${y + 1} Q ${leftX} ${y - 2.8} ${leftX + 3} ${y + 1}`}
            fill="none"
            stroke={color}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d={`M ${rightX - 3} ${y + 1} Q ${rightX} ${y - 2.8} ${rightX + 3} ${y + 1}`}
            fill="none"
            stroke={color}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      );
    }
    if (eyesClosed) {
      return (
        <g ref={eyeGroupRef}>
          <line
            x1={leftX - 2.8}
            y1={y}
            x2={leftX + 2.8}
            y2={y}
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1={rightX - 2.8}
            y1={y}
            x2={rightX + 2.8}
            y2={y}
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
    }
    return (
      <g ref={eyeGroupRef}>
        <ellipse cx={leftX} cy={y} rx="2.3" ry="2.7" fill={color} />
        <ellipse cx={rightX} cy={y} rx="2.3" ry="2.7" fill={color} />
        {species !== "bot" && (
          <>
            <circle cx={leftX - 0.7} cy={y - 0.9} r="0.8" fill="#ffffff" />
            <circle cx={rightX - 0.7} cy={y - 0.9} r="0.8" fill="#ffffff" />
          </>
        )}
      </g>
    );
  };

  if (species === "bot") {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible select-none">
        {/* Antenna */}
        <line
          x1="32"
          y1="15"
          x2="32"
          y2="8"
          stroke="var(--pet-line)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle
          cx="32"
          cy="6.5"
          r="3"
          fill={isSleeping ? "#94a3b8" : "var(--color-brand-accent)"}
          className={!isSleeping ? "pet-blink-dot" : ""}
        />

        {/* Legs / Treads */}
        <g className={isWalking ? "pet-leg-a" : ""}>
          <rect
            x="22"
            y="50"
            width="7"
            height="8"
            rx="3.5"
            fill="var(--pet-line)"
          />
        </g>
        <g className={isWalking ? "pet-leg-b" : ""}>
          <rect
            x="35"
            y="50"
            width="7"
            height="8"
            rx="3.5"
            fill="var(--pet-line)"
          />
        </g>

        {/* Body */}
        <rect
          x="19"
          y="37"
          width="26"
          height="15"
          rx="6"
          fill="var(--pet-coat-alt)"
          stroke="var(--pet-line)"
          strokeWidth="2"
        />
        <rect
          x="26"
          y="41.5"
          width="12"
          height="6"
          rx="3"
          fill="var(--color-brand-primary)"
        />
        <circle cx="29.5" cy="44.5" r="1.1" fill="#ffffff" />
        <circle cx="34.5" cy="44.5" r="1.1" fill="var(--color-brand-accent)" />

        {/* Little Arms */}
        <rect
          x="13"
          y="39"
          width="6"
          height="9"
          rx="3"
          fill="var(--pet-coat)"
          stroke="var(--pet-line)"
          strokeWidth="1.8"
        />
        <rect
          x="45"
          y="39"
          width="6"
          height="9"
          rx="3"
          fill="var(--pet-coat)"
          stroke="var(--pet-line)"
          strokeWidth="1.8"
        />

        {/* Head */}
        <rect
          x="14"
          y="14"
          width="36"
          height="24"
          rx="9"
          fill="var(--pet-coat)"
          stroke="var(--pet-line)"
          strokeWidth="2"
        />
        {/* Side ears */}
        <rect x="10.5" y="22" width="3.5" height="8" rx="1.75" fill="var(--color-brand-primary)" />
        <rect x="50" y="22" width="3.5" height="8" rx="1.75" fill="var(--color-brand-primary)" />

        {/* Visor Screen */}
        <rect x="19" y="19" width="26" height="14" rx="5.5" fill="#0f172a" />
        {renderEyes(25.5, 26.5, 37.5, "var(--color-brand-accent)")}

        {/* Tiny mouth LED */}
        {state === "eat" ? (
          <circle cx="32" cy="30" r="1.8" fill="var(--color-brand-accent)" />
        ) : (
          <path
            d={isHappy ? "M 29.5 29.2 Q 32 31.6 34.5 29.2" : "M 30 29.8 L 34 29.8"}
            fill="none"
            stroke="var(--color-brand-accent)"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.85"
          />
        )}
      </svg>
    );
  }

  if (species === "shiba") {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible select-none">
        {/* Tail */}
        <g className={isHappy ? "pet-tail-fast" : "pet-tail"} style={{ transformOrigin: "17px 46px" }}>
          <path
            d="M 18 46 Q 9 43 11 35 Q 16 32 19 38"
            fill="#d98e46"
            stroke="var(--pet-line)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Legs */}
        <g className={isWalking ? "pet-leg-a" : ""}>
          <rect x="21" y="49" width="6.5" height="9" rx="3.2" fill="#f7ebd8" stroke="var(--pet-line)" strokeWidth="1.8" />
        </g>
        <g className={isWalking ? "pet-leg-b" : ""}>
          <rect x="36.5" y="49" width="6.5" height="9" rx="3.2" fill="#f7ebd8" stroke="var(--pet-line)" strokeWidth="1.8" />
        </g>

        {/* Body */}
        <rect
          x="17"
          y="36"
          width="30"
          height="16"
          rx="8"
          fill="#d98e46"
          stroke="var(--pet-line)"
          strokeWidth="2"
        />
        <ellipse cx="32" cy="45" rx="9" ry="6" fill="#fff6e8" />

        {/* Bandana Collar */}
        <path
          d="M 20 36.5 Q 32 41 44 36.5 L 40 41.5 Q 32 44.5 24 41.5 Z"
          fill="var(--color-brand-primary)"
          stroke="var(--pet-line)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Ears */}
        <path
          d="M 18 22 L 15 10 Q 20 11 24.5 16 Z"
          fill="#d98e46"
          stroke="var(--pet-line)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 46 22 L 49 10 Q 44 11 39.5 16 Z"
          fill="#d98e46"
          stroke="var(--pet-line)"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Head */}
        <ellipse
          cx="32"
          cy="26"
          rx="16.5"
          ry="13.5"
          fill="#e29a53"
          stroke="var(--pet-line)"
          strokeWidth="2"
        />
        {/* Cream Shiba cheeks & snout */}
        <ellipse cx="32" cy="30.5" rx="11.5" ry="7.8" fill="#fff6e8" />
        {/* Shiba eyebrows */}
        <ellipse cx="26" cy="21" rx="1.8" ry="1.2" fill="#fff6e8" />
        <ellipse cx="38" cy="21" rx="1.8" ry="1.2" fill="#fff6e8" />

        {renderEyes(25.2, 26, 38, "#1e293b")}

        {/* Nose & Mouth */}
        <ellipse cx="32" cy="29" rx="2.1" ry="1.5" fill="#1e293b" />
        {state === "eat" ? (
          <circle cx="32" cy="33" r="1.9" fill="#be123c" />
        ) : (
          <path
            d={isHappy ? "M 29 31.8 Q 32 35.2 35 31.8" : "M 29.5 31.5 Q 32 33.4 34.5 31.5"}
            fill="none"
            stroke="#1e293b"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  // Default: Clean minimal Cat (Mochi)
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible select-none">
      {/* Tail */}
      <g className={isHappy ? "pet-tail-fast" : "pet-tail"} style={{ transformOrigin: "18px 47px" }}>
        <path
          d="M 18 47 Q 7 45 9 35 Q 10 30 13 31"
          fill="none"
          stroke="var(--pet-line)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M 18 47 Q 7 45 9 35 Q 10 30 13 31"
          fill="none"
          stroke="var(--pet-coat)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </g>

      {/* Stubby Legs */}
      <g className={isWalking ? "pet-leg-a" : ""}>
        <rect
          x="21"
          y="49"
          width="6.5"
          height="9"
          rx="3.2"
          fill="var(--pet-coat)"
          stroke="var(--pet-line)"
          strokeWidth="1.9"
        />
      </g>
      <g className={isWalking ? "pet-leg-b" : ""}>
        <rect
          x="36.5"
          y="49"
          width="6.5"
          height="9"
          rx="3.2"
          fill="var(--pet-coat)"
          stroke="var(--pet-line)"
          strokeWidth="1.9"
        />
      </g>

      {/* Body */}
      <rect
        x="17"
        y="36"
        width="30"
        height="16"
        rx="8"
        fill="var(--pet-coat)"
        stroke="var(--pet-line)"
        strokeWidth="2"
      />

      {/* Brand Collar + Bell */}
      <rect x="20" y="36.2" width="24" height="3.8" rx="1.9" fill="var(--color-brand-primary)" />
      <circle cx="32" cy="40.5" r="2.3" fill="var(--color-brand-accent)" stroke="var(--pet-line)" strokeWidth="1" />

      {/* Ears */}
      <path
        d="M 18.5 23 L 15.5 9.5 Q 22 12 26 16.5 Z"
        fill="var(--pet-coat)"
        stroke="var(--pet-line)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M 18.5 18.8 L 17.5 12.6 Q 21 14 23 16.5 Z" fill="#f9a8d4" opacity="0.7" />
      <path
        d="M 45.5 23 L 48.5 9.5 Q 42 12 38 16.5 Z"
        fill="var(--pet-coat)"
        stroke="var(--pet-line)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M 45.5 18.8 L 46.5 12.6 Q 43 14 41 16.5 Z" fill="#f9a8d4" opacity="0.7" />

      {/* Head */}
      <ellipse
        cx="32"
        cy="26"
        rx="16"
        ry="13"
        fill="var(--pet-coat)"
        stroke="var(--pet-line)"
        strokeWidth="2"
      />

      {/* Subtle forehead stripes */}
      <path d="M 28.5 14.8 L 28.5 17.5 M 32 14.2 L 32 17.2 M 35.5 14.8 L 35.5 17.5" stroke="var(--pet-line)" strokeWidth="1.4" strokeLinecap="round" opacity="0.35" />

      {/* Blush */}
      <ellipse cx="22.5" cy="29.5" rx="2.7" ry="1.5" fill="#f472b6" opacity={isHappy ? "0.52" : "0.28"} />
      <ellipse cx="41.5" cy="29.5" rx="2.7" ry="1.5" fill="#f472b6" opacity={isHappy ? "0.52" : "0.28"} />

      {renderEyes(25.5, 26, 38, "#1e293b")}

      {/* Whiskers */}
      <path
        d="M 14 27 L 19 27.8 M 14.5 30.2 L 19 29.4 M 50 27 L 45 27.8 M 49.5 30.2 L 45 29.4"
        stroke="var(--pet-line)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.45"
      />

      {/* Nose & Mouth */}
      <path d="M 30.5 28.8 L 33.5 28.8 L 32 30.2 Z" fill="#f472b6" />
      {state === "eat" ? (
        <circle cx="32" cy="32.8" r="1.8" fill="#be123c" />
      ) : (
        <path
          d="M 29 31.2 Q 30.6 32.8 32 31.1 Q 33.4 32.8 35 31.2"
          fill="none"
          stroke="var(--pet-line)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function StatBar({ label, value }: { label: string; value: number }) {
  const tone =
    value < 35
      ? "bg-rose-500"
      : value < 60
        ? "bg-amber-500"
        : "bg-[var(--color-brand-primary)]";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-ink-muted">{label}</span>
        <span className="font-mono text-ink tabular-nums">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-ink/[0.08] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${tone}`}
          style={{ width: `${clamp(value, 0, 100)}%` }}
        />
      </div>
    </div>
  );
}

function DashboardPetInner({
  role,
  hasSubmittedToday,
  userName,
}: {
  role?: string;
  hasSubmittedToday?: boolean;
  userName?: string;
}) {
  const [pet, setPet] = useState<PetSave>(loadPetSave);
  const [state, setState] = useState<PetState>("idle");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [blinking, setBlinking] = useState(false);
  const [speech, setSpeech] = useState<string | null>(null);
  const [bubbleSide, setBubbleSide] = useState<"left" | "right">("left");
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(pet.name);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isMobileView, setIsMobileView] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);

  const moverRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const eyeGroupRef = useRef<SVGGElement>(null);

  const petRef = useRef(pet);
  const stateRef = useRef<PetState>(state);
  const panelOpenRef = useRef(panelOpen);
  const pointerRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  const physicsRef = useRef({
    x: 24,
    yOffset: 0,
    vy: 0,
    targetX: 24,
    pauseUntil: performance.now() + 2600,
    dragging: false,
    moved: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    startX: 24,
    startYOffset: 0,
    lastDragY: 0,
    lastDragTime: 0,
    facing: 1 as 1 | -1,
  });

  const speechTimerRef = useRef<number | null>(null);
  const actionTimerRef = useRef<number | null>(null);
  const particleTimersRef = useRef<number[]>([]);
  const particleIdRef = useRef(0);

  useEffect(() => {
    petRef.current = pet;
  }, [pet]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    panelOpenRef.current = panelOpen;
  }, [panelOpen]);

  const updatePet = useCallback((updater: (prev: PetSave) => PetSave) => {
    setPet((prev) => {
      const next = updater(prev);
      petRef.current = next;
      savePet(next);
      return next;
    });
  }, []);

  const syncBubbleSide = useCallback(() => {
    const px = physicsRef.current.x;
    setBubbleSide(px > window.innerWidth * 0.52 ? "right" : "left");
  }, []);

  const say = useCallback(
    (msg: string, ms = 3400) => {
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
      syncBubbleSide();
      setSpeech(msg);
      speechTimerRef.current = window.setTimeout(() => {
        setSpeech(null);
        speechTimerRef.current = null;
      }, ms);
    },
    [syncBubbleSide]
  );

  const spawnParticle = useCallback((kind: Particle["kind"], text?: string) => {
    const id = ++particleIdRef.current;
    const dx = Math.round((Math.random() - 0.5) * 34);
    setParticles((prev) => [...prev.slice(-6), { id, kind, text, dx }]);
    const timer = window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
      particleTimersRef.current = particleTimersRef.current.filter((t) => t !== timer);
    }, 950);
    particleTimersRef.current.push(timer);
  }, []);

  const triggerTempState = useCallback((next: PetState, ms: number) => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
    }
    stateRef.current = next;
    setState(next);
    actionTimerRef.current = window.setTimeout(() => {
      actionTimerRef.current = null;
      if (stateRef.current === next) {
        stateRef.current = "idle";
        setState("idle");
        physicsRef.current.pauseUntil = performance.now() + 2000 + Math.random() * 2200;
      }
    }, ms);
  }, []);

  const getAmbientQuote = useCallback(() => {
    const cur = petRef.current;
    if (role === "user" && !hasSubmittedToday && Math.random() < 0.48) {
      return pick(REMINDER_LINES);
    }
    if (role === "user" && hasSubmittedToday && Math.random() < 0.28) {
      return pick(DONE_LINES);
    }
    if (cur.hunger < 38) return "Laper nih, kasih makan dong";
    if (cur.energy < 30) return "Ngantuk banget nih...";
    return pick(IDLE_LINES[cur.species]);
  }, [role, hasSubmittedToday]);

  const handlePetAction = useCallback(() => {
    if (stateRef.current === "sleep") {
      stateRef.current = "idle";
      setState("idle");
      physicsRef.current.pauseUntil = performance.now() + 2500;
      say("Hoam... udah bangun nih");
      return;
    }
    updatePet((prev) => ({
      ...prev,
      happiness: clamp(prev.happiness + 8, 0, 100),
      xp: prev.xp + 5,
    }));
    triggerTempState("happy", 1050);
    spawnParticle("heart");
    spawnParticle("xp", "+5 XP");
    say(pick(PET_LINES), 2400);
  }, [say, spawnParticle, triggerTempState, updatePet]);

  const handleFeed = useCallback(() => {
    updatePet((prev) => ({
      ...prev,
      hunger: clamp(prev.hunger + 24, 0, 100),
      happiness: clamp(prev.happiness + 6, 0, 100),
      xp: prev.xp + 8,
    }));
    triggerTempState("eat", 1300);
    spawnParticle("food");
    spawnParticle("xp", "+8 XP");
    say(pick(FEED_LINES), 2600);
  }, [say, spawnParticle, triggerTempState, updatePet]);

  const handleToggleSleep = useCallback(() => {
    if (stateRef.current === "sleep") {
      stateRef.current = "idle";
      setState("idle");
      physicsRef.current.pauseUntil = performance.now() + 2000;
      say("Siap nemenin lagi!");
    } else {
      if (actionTimerRef.current !== null) {
        window.clearTimeout(actionTimerRef.current);
        actionTimerRef.current = null;
      }
      stateRef.current = "sleep";
      setState("sleep");
      say("Zzz... tidur sebentar ya", 2600);
    }
  }, [say]);

  const handleToggleRoam = useCallback(() => {
    updatePet((prev) => {
      const nextRoam = !prev.roam;
      if (!nextRoam && stateRef.current === "walk") {
        stateRef.current = "idle";
        setState("idle");
      }
      say(nextRoam ? "Oke, lanjut jalan santai" : "Siap, stay di sini aja", 2200);
      return { ...prev, roam: nextRoam };
    });
  }, [say, updatePet]);

  const handleSwitchSpecies = useCallback(
    (species: PetSpecies) => {
      updatePet((prev) => {
        const wasDefault =
          prev.name === SPECIES_META.cat.defaultName ||
          prev.name === SPECIES_META.shiba.defaultName ||
          prev.name === SPECIES_META.bot.defaultName;
        const nextName = wasDefault ? SPECIES_META[species].defaultName : prev.name;
        setNameDraft(nextName);
        return { ...prev, species, name: nextName };
      });
      triggerTempState("happy", 900);
      spawnParticle("spark");
      say(`Halo, aku ${SPECIES_META[species].label}!`, 2400);
    },
    [say, spawnParticle, triggerTempState, updatePet]
  );

  const handleCommitName = useCallback(() => {
    const clean = nameDraft.trim().slice(0, 16);
    if (!clean) {
      setNameDraft(petRef.current.name);
      setEditingName(false);
      return;
    }
    updatePet((prev) => ({ ...prev, name: clean }));
    setEditingName(false);
    say(`Sekarang panggil aku ${clean}!`, 2400);
  }, [nameDraft, say, updatePet]);

  // Physics, roaming & eye tracking loop (60fps tanpa re-render per frame)
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { minX, maxX } = getBounds(window.innerWidth);
    const startX = clamp(isMobileView ? 18 : 28, minX, maxX);
    physicsRef.current.x = startX;
    physicsRef.current.targetX = startX;

    let rafId = 0;
    let last = performance.now();

    const applyTransform = () => {
      const p = physicsRef.current;
      if (moverRef.current) {
        moverRef.current.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(-p.yOffset).toFixed(1)}px, 0)`;
      }
      if (shadowRef.current) {
        const ratio = clamp(1 - p.yOffset / 180, 0.35, 1);
        shadowRef.current.style.transform = `scaleX(${ratio.toFixed(2)})`;
        shadowRef.current.style.opacity = `${(ratio * 0.85).toFixed(2)}`;
      }
      if (eyeGroupRef.current && stateRef.current !== "sleep" && !reduced) {
        const rect = moverRef.current?.getBoundingClientRect();
        if (rect) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2 - 4;
          const dx = (pointerRef.current.x - cx) * p.facing;
          const dy = pointerRef.current.y - cy;
          const ex = clamp(dx / 90, -1.7, 1.7);
          const ey = clamp(dy / 110, -1.4, 1.4);
          eyeGroupRef.current.style.transform = `translate(${ex.toFixed(2)}px, ${ey.toFixed(2)}px)`;
        }
      } else if (eyeGroupRef.current) {
        eyeGroupRef.current.style.transform = "translate(0px, 0px)";
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const p = physicsRef.current;
      const curPet = petRef.current;

      if (!curPet.hidden) {
        const bounds = getBounds(window.innerWidth);

        // Gravity fallback after drag/toss
        if (!p.dragging && (p.yOffset > 0 || p.vy > 0)) {
          p.vy -= 1350 * dt;
          p.yOffset += p.vy * dt;
          if (p.yOffset <= 0) {
            p.yOffset = 0;
            if (p.vy < -220) {
              p.vy = -p.vy * 0.25;
            } else {
              p.vy = 0;
            }
          }
        }

        // Autonomous walking
        if (
          !reduced &&
          !p.dragging &&
          !panelOpenRef.current &&
          p.yOffset === 0 &&
          curPet.roam
        ) {
          if (stateRef.current === "idle" && now > p.pauseUntil) {
            const span = Math.max(40, bounds.maxX - bounds.minX);
            let nextX = bounds.minX + Math.random() * span;
            if (Math.abs(nextX - p.x) < 55) {
              nextX = p.x < bounds.minX + span / 2 ? bounds.maxX - 18 : bounds.minX + 18;
            }
            p.targetX = clamp(nextX, bounds.minX, bounds.maxX);
            stateRef.current = "walk";
            setState("walk");
          } else if (stateRef.current === "walk") {
            const diff = p.targetX - p.x;
            if (Math.abs(diff) <= 3) {
              p.x = p.targetX;
              stateRef.current = "idle";
              setState("idle");
              p.pauseUntil = now + 2600 + Math.random() * 3600;
            } else {
              const dir: 1 | -1 = diff > 0 ? 1 : -1;
              if (p.facing !== dir) {
                p.facing = dir;
                setFacing(dir);
              }
              const speed = bounds.isMobile ? 28 : 42;
              p.x = clamp(p.x + dir * speed * dt, bounds.minX, bounds.maxX);
            }
          }
        }

        applyTransform();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    applyTransform();
    rafId = window.requestAnimationFrame(tick);

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
    };

    const onResize = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobileView(mobile);
      const b = getBounds(window.innerWidth);
      physicsRef.current.x = clamp(physicsRef.current.x, b.minX, b.maxX);
      physicsRef.current.targetX = clamp(physicsRef.current.targetX, b.minX, b.maxX);
      applyTransform();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
    };
  }, [isMobileView]);

  // Greeting sekali saat dashboard dibuka
  useEffect(() => {
    if (petRef.current.hidden) return;
    const first = userName?.trim().split(/\s+/)[0];
    const greetTimer = window.setTimeout(() => {
      if (panelOpenRef.current || petRef.current.hidden) return;
      if (role === "user" && !hasSubmittedToday) {
        say(
          first
            ? `Hai ${first}, logbook hari ini belum diisi nih`
            : "Hai! Logbook hari ini belum diisi nih",
          4200
        );
      } else {
        say(
          first ? `Halo ${first}! Aku ${petRef.current.name}` : `Halo! Aku ${petRef.current.name}`,
          3200
        );
      }
    }, 1400);
    return () => window.clearTimeout(greetTimer);
  }, [hasSubmittedToday, role, say, userName]);

  // Blinking eyes
  useEffect(() => {
    const id = window.setInterval(() => {
      if (stateRef.current === "sleep" || petRef.current.hidden) return;
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 140);
    }, 4200);
    return () => window.clearInterval(id);
  }, []);

  // Occasional ambient speech + slow stats decay
  useEffect(() => {
    const speechId = window.setInterval(() => {
      if (
        document.hidden ||
        petRef.current.hidden ||
        panelOpenRef.current ||
        stateRef.current === "sleep" ||
        stateRef.current === "drag"
      ) {
        return;
      }
      if (Math.random() < 0.6) {
        say(getAmbientQuote(), 3600);
      }
    }, 26000);

    const decayId = window.setInterval(() => {
      if (petRef.current.hidden) return;
      updatePet((prev) => {
        const sleeping = stateRef.current === "sleep";
        const nextEnergy = clamp(prev.energy + (sleeping ? 8 : -2), 10, 100);
        const nextHunger = clamp(prev.hunger - (sleeping ? 1 : 2), 10, 100);
        const nextHappiness = clamp(prev.happiness - (nextHunger < 25 ? 2 : 1), 15, 100);
        if (!sleeping && nextEnergy <= 15 && stateRef.current !== "drag") {
          stateRef.current = "sleep";
          setState("sleep");
        }
        return {
          ...prev,
          energy: nextEnergy,
          hunger: nextHunger,
          happiness: nextHappiness,
        };
      });
    }, 45000);

    return () => {
      window.clearInterval(speechId);
      window.clearInterval(decayId);
    };
  }, [getAmbientQuote, say, updatePet]);

  // Cleanup pending timers
  useEffect(() => {
    const pTimers = particleTimersRef.current;
    return () => {
      if (speechTimerRef.current !== null) window.clearTimeout(speechTimerRef.current);
      if (actionTimerRef.current !== null) window.clearTimeout(actionTimerRef.current);
      pTimers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const onPetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = physicsRef.current;
    p.dragging = true;
    p.moved = false;
    p.pointerId = e.pointerId;
    p.startClientX = e.clientX;
    p.startClientY = e.clientY;
    p.startX = p.x;
    p.startYOffset = p.yOffset;
    p.lastDragY = e.clientY;
    p.lastDragTime = performance.now();
  };

  const onPetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.dragging || e.pointerId !== p.pointerId) return;
    const dx = e.clientX - p.startClientX;
    const dy = e.clientY - p.startClientY;

    if (!p.moved && Math.hypot(dx, dy) > 6) {
      p.moved = true;
      stateRef.current = "drag";
      setState("drag");
      setSpeech(null);
    }

    if (p.moved) {
      const bounds = getBounds(window.innerWidth);
      const nextX = clamp(p.startX + dx, bounds.minX, bounds.dragMaxX);
      const maxLift = Math.max(120, window.innerHeight - 200);
      p.yOffset = clamp(p.startYOffset - dy, 0, maxLift);
      if (Math.abs(nextX - p.x) > 1.2) {
        const dir: 1 | -1 = nextX > p.x ? 1 : -1;
        if (p.facing !== dir) {
          p.facing = dir;
          setFacing(dir);
        }
      }
      p.x = nextX;
      p.targetX = clamp(nextX, bounds.minX, bounds.maxX);
      p.lastDragY = e.clientY;
      p.lastDragTime = performance.now();
    }
  };

  const onPetPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.dragging || e.pointerId !== p.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Abaikan jika capture sudah dilepas
    }
    p.dragging = false;
    p.pointerId = -1;

    if (!p.moved) {
      handlePetAction();
      return;
    }

    const dt = Math.max(16, performance.now() - p.lastDragTime);
    const upVel = ((p.lastDragY - e.clientY) / dt) * 1000;
    p.vy = clamp(upVel * 0.45, -100, 420);
    stateRef.current = "happy";
    setState("happy");
    say(pick(DROP_LINES), 2000);
    triggerTempState("happy", 900);
  };

  const level = Math.floor(pet.xp / 100) + 1;
  const xpPct = pet.xp % 100;
  const bottomClass = isMobileView
    ? "bottom-[calc(5.1rem+env(safe-area-inset-bottom))]"
    : "bottom-3.5";

  if (pet.hidden) {
    return (
      <button
        type="button"
        onClick={() => {
          updatePet((prev) => ({ ...prev, hidden: false }));
          say(`${pet.name} balik lagi!`, 2200);
        }}
        className={`liquid-pill fixed left-4 ${bottomClass} z-30 h-9 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-ink/80 hover:text-brand-primary transition-colors cursor-pointer`}
        title={`Tampilkan ${pet.name}`}
        aria-label={`Tampilkan ${pet.name}`}
      >
        <PawPrint size={14} />
        <span className="hidden sm:inline">{pet.name}</span>
      </button>
    );
  }

  return (
    <>
      <style>{`
        .pet-vars {
          --pet-coat: #ffffff;
          --pet-coat-alt: #f1f5f9;
          --pet-line: #334155;
        }
        .dark .pet-vars,
        .theme-midnight .pet-vars {
          --pet-coat: #e2e8f0;
          --pet-coat-alt: #cbd5e1;
          --pet-line: #1e293b;
        }
        @keyframes pet-bob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2.5px); }
        }
        @keyframes pet-hop {
          0%, 100% { transform: translateY(0) scale(1, 1); }
          35% { transform: translateY(-12px) scale(0.95, 1.06); }
          70% { transform: translateY(0) scale(1.06, 0.94); }
        }
        @keyframes pet-leg-a {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes pet-leg-b {
          0%, 100% { transform: translateY(-3px); }
          50% { transform: translateY(0); }
        }
        @keyframes pet-tail-sway {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(10deg); }
        }
        @keyframes pet-tail-wag {
          0%, 100% { transform: rotate(-14deg); }
          50% { transform: rotate(16deg); }
        }
        @keyframes pet-particle-up {
          0% { opacity: 0; transform: translate(-50%, 0) scale(0.75); }
          22% { opacity: 1; transform: translate(calc(-50% + var(--dx) * 0.4), -12px) scale(1); }
          100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), -42px) scale(0.9); }
        }
        @keyframes pet-zzz {
          0% { opacity: 0; transform: translate(0, 0) scale(0.75); }
          35% { opacity: 0.9; }
          100% { opacity: 0; transform: translate(10px, -22px) scale(1.1); }
        }
        @keyframes pet-blink-dot {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        .pet-idle { animation: pet-bob 2.8s ease-in-out infinite; }
        .pet-walk { animation: pet-bob 0.42s ease-in-out infinite; }
        .pet-happy { animation: pet-hop 0.5s ease-out infinite; }
        .pet-eat { animation: pet-bob 0.28s ease-in-out infinite; }
        .pet-leg-a { animation: pet-leg-a 0.36s ease-in-out infinite; }
        .pet-leg-b { animation: pet-leg-b 0.36s ease-in-out infinite; }
        .pet-tail { animation: pet-tail-sway 2.2s ease-in-out infinite; }
        .pet-tail-fast { animation: pet-tail-wag 0.45s ease-in-out infinite; }
        .pet-blink-dot { animation: pet-blink-dot 1.8s ease-in-out infinite; }
        .pet-zzz-1 { animation: pet-zzz 2.1s ease-out infinite; }
        .pet-zzz-2 { animation: pet-zzz 2.1s ease-out 0.7s infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pet-idle, .pet-walk, .pet-happy, .pet-eat,
          .pet-leg-a, .pet-leg-b, .pet-tail, .pet-tail-fast,
          .pet-blink-dot, .pet-zzz-1, .pet-zzz-2 {
            animation: none !important;
          }
        }
      `}</style>

      {/* Panel Backdrop (ketika popover terbuka) */}
      {panelOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setPanelOpen(false);
            setEditingName(false);
          }}
          aria-hidden="true"
        />
      )}

      <div
        ref={moverRef}
        className={`pet-vars fixed left-0 ${bottomClass} ${panelOpen ? "z-[45]" : "z-30"} will-change-transform select-none`}
        style={{ width: PET_SIZE, height: PET_SIZE }}
      >
        {/* Speech Bubble */}
        {speech && !panelOpen && (
          <div
            className={`liquid-popover absolute bottom-full mb-2 w-max max-w-[210px] rounded-xl px-2.5 py-1.5 text-[11px] leading-snug text-ink pointer-events-none ${
              bubbleSide === "right" ? "right-0" : "left-0"
            }`}
            style={{ animation: "dropdown-in 0.14s ease-out" }}
          >
            {speech}
          </div>
        )}

        {/* Control Popover */}
        {panelOpen && (
          <div
            className={`liquid-popover w-[258px] rounded-2xl p-3 space-y-3 z-10 ${
              isMobileView
                ? "fixed left-1/2 -translate-x-1/2 bottom-[calc(9.75rem+env(safe-area-inset-bottom))]"
                : `absolute bottom-full mb-2.5 ${bubbleSide === "right" ? "right-0" : "left-0"}`
            }`}
            style={{ animation: "dropdown-in 0.14s ease-out" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-ink/10">
              <div className="min-w-0 flex-1">
                {editingName ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={nameDraft}
                      maxLength={16}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleCommitName();
                        if (e.key === "Escape") {
                          setNameDraft(pet.name);
                          setEditingName(false);
                        }
                      }}
                      autoFocus
                      className="h-6 w-full rounded-md border border-ink/15 bg-transparent px-1.5 text-xs font-medium text-ink focus:outline-none focus:border-brand-primary"
                    />
                    <button
                      type="button"
                      onClick={handleCommitName}
                      className="w-6 h-6 rounded-md bg-brand-primary text-white flex items-center justify-center shrink-0"
                      aria-label="Simpan nama"
                    >
                      <Check size={12} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">{pet.name}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(pet.name);
                        setEditingName(true);
                      }}
                      className="text-ink-muted hover:text-ink transition-colors shrink-0"
                      aria-label="Ubah nama pet"
                    >
                      <Pencil size={11} />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-ink-muted">
                  <span className="font-mono text-brand-primary font-medium">Lv.{level}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">{xpPct}/100 XP</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPanelOpen(false);
                  setEditingName(false);
                }}
                className="w-6 h-6 rounded-md hover:bg-ink/[0.06] text-ink-muted flex items-center justify-center shrink-0"
                aria-label="Tutup panel"
              >
                <X size={13} />
              </button>
            </div>

            {/* Stats */}
            <div className="space-y-2">
              <StatBar label="Lapar" value={pet.hunger} />
              <StatBar label="Mood" value={pet.happiness} />
              <StatBar label="Energi" value={pet.energy} />
            </div>

            {/* Actions */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={handlePetAction}
                className="h-8 rounded-lg border border-ink/10 hover:bg-ink/[0.04] flex items-center justify-center gap-1 text-[11px] font-medium text-ink transition-colors cursor-pointer"
              >
                <Heart size={12} className="text-rose-500" />
                <span>Elus</span>
              </button>
              <button
                type="button"
                onClick={handleFeed}
                className="h-8 rounded-lg border border-ink/10 hover:bg-ink/[0.04] flex items-center justify-center gap-1 text-[11px] font-medium text-ink transition-colors cursor-pointer"
              >
                <Utensils size={12} className="text-amber-500" />
                <span>Makan</span>
              </button>
              <button
                type="button"
                onClick={handleToggleSleep}
                className="h-8 rounded-lg border border-ink/10 hover:bg-ink/[0.04] flex items-center justify-center gap-1 text-[11px] font-medium text-ink transition-colors cursor-pointer"
              >
                {state === "sleep" ? (
                  <>
                    <Sun size={12} className="text-amber-500" />
                    <span>Bangun</span>
                  </>
                ) : (
                  <>
                    <Moon size={12} className="text-indigo-500" />
                    <span>Tidur</span>
                  </>
                )}
              </button>
            </div>

            {/* Species Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-ink/[0.04] p-0.5 border border-ink/[0.08]">
              {(["cat", "shiba", "bot"] as PetSpecies[]).map((sp) => {
                const active = pet.species === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => handleSwitchSpecies(sp)}
                    className={`h-7 rounded-md text-[11px] transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--glass-bg-strong)] text-ink font-medium border border-ink/10"
                        : "text-ink-muted hover:text-ink border border-transparent"
                    }`}
                  >
                    {SPECIES_META[sp].label}
                  </button>
                );
              })}
            </div>

            {/* Footer Toggles */}
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-ink/10">
              <button
                type="button"
                onClick={handleToggleRoam}
                className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                {pet.roam ? <Pause size={12} /> : <Footprints size={12} />}
                <span>{pet.roam ? "Diam di sini" : "Jalan santai"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPanelOpen(false);
                  setEditingName(false);
                  updatePet((prev) => ({ ...prev, hidden: true }));
                }}
                className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-rose-500 transition-colors cursor-pointer"
              >
                <EyeOff size={12} />
                <span>Sembunyikan</span>
              </button>
            </div>
          </div>
        )}

        {/* Particles */}
        {particles.map((pt) => (
          <span
            key={pt.id}
            className="pointer-events-none absolute left-1/2 top-0 text-[11px] font-mono font-semibold text-brand-primary whitespace-nowrap"
            style={
              {
                "--dx": `${pt.dx}px`,
                animation: "pet-particle-up 0.9s ease-out forwards",
              } as React.CSSProperties
            }
          >
            {pt.kind === "heart" && <Heart size={13} className="fill-rose-500 text-rose-500" />}
            {pt.kind === "food" && <Utensils size={12} className="text-amber-500" />}
            {pt.kind === "spark" && <PawPrint size={12} className="text-brand-primary" />}
            {pt.kind === "xp" && pt.text}
          </span>
        ))}

        {/* Sleeping zZz */}
        {state === "sleep" && (
          <div className="pointer-events-none absolute -top-2 right-1 font-mono font-semibold text-ink-muted">
            <span className="pet-zzz-1 absolute right-0 top-0 text-[11px]">z</span>
            <span className="pet-zzz-2 absolute right-2 -top-2 text-[9px]">Z</span>
          </div>
        )}

        {/* Ground Shadow */}
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -bottom-0.5 -translate-x-1/2 w-11 h-2 rounded-full bg-slate-900/18 dark:bg-black/45"
        />

        {/* Menu Button (micro glass pill) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            syncBubbleSide();
            setPanelOpen((v) => !v);
            setEditingName(false);
          }}
          className="liquid-pill absolute -top-1 -right-1 z-10 w-5 h-5 rounded-full flex items-center justify-center text-ink-muted hover:text-ink opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
          title={`Menu ${pet.name}`}
          aria-label={`Menu ${pet.name}`}
        >
          <MoreHorizontal size={11} />
        </button>

        {/* Interactive Pet Hitbox */}
        <div
          role="button"
          tabIndex={0}
          aria-label={`${pet.name} (${SPECIES_META[pet.species].label}) - klik untuk elus, drag untuk pindahkan`}
          onPointerDown={onPetPointerDown}
          onPointerMove={onPetPointerMove}
          onPointerUp={onPetPointerUp}
          onPointerCancel={onPetPointerUp}
          onContextMenu={(e) => {
            e.preventDefault();
            syncBubbleSide();
            setPanelOpen((v) => !v);
            setEditingName(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handlePetAction();
            }
          }}
          className={`w-full h-full touch-none focus:outline-none ${
            state === "drag" ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          <div
            className="w-full h-full transition-transform duration-150"
            style={{
              transform: `scaleX(${facing})${state === "drag" ? " rotate(-8deg)" : ""}`,
            }}
          >
            <div
              className={
                state === "walk"
                  ? "w-full h-full pet-walk"
                  : state === "happy"
                    ? "w-full h-full pet-happy"
                    : state === "eat"
                      ? "w-full h-full pet-eat"
                      : state === "drag" || state === "sleep"
                        ? "w-full h-full"
                        : "w-full h-full pet-idle"
              }
            >
              <PetSvg
                species={pet.species}
                state={state}
                blinking={blinking}
                eyeGroupRef={eyeGroupRef}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function DashboardPet({
  role,
  hasSubmittedToday,
  userName,
}: {
  role?: string;
  hasSubmittedToday?: boolean;
  userName?: string;
}) {
  const pathname = usePathname();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);

  if (!isClient || pathname !== "/dashboard") {
    return null;
  }

  return (
    <DashboardPetInner
      role={role}
      hasSubmittedToday={hasSubmittedToday}
      userName={userName}
    />
  );
}