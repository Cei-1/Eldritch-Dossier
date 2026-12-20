import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

// --- SCRAMBLE TEXT HOOK ---
// Texto sin acentos ni mayúsculas, para comparar búsquedas.
const foldText = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Nombre de una habilidad: lo que va antes de ":" ("Vuelo: puede volar..." → "Vuelo").
const abilityName = (ability) => String(ability || "").split(":")[0].trim();

// Muestra la animación de cifrado solo a la vista; los lectores de pantalla leen el texto real.
const Scrambled = ({ text, display }) => (
  <>
    <span aria-hidden="true">{display}</span>
    <span className="sr-only">{text}</span>
  </>
);

function useScrambleText(finalText, active = true, duration = 1500) {
  const [display, setDisplay] = useState("");
  const chars = "!@#$%^&*_+-=|;:<>?/~0123456789ABCDEF";
  useEffect(() => {
    if (!active || !finalText) {
      setDisplay(finalText || "");
      return;
    }
    let frame = 0;
    const totalFrames = Math.max(1, duration / 30);
    const interval = setInterval(() => {
      frame++;
      const progress = frame / totalFrames;
      let result = "";
      for (let i = 0; i < finalText.length; i++) {
        if (finalText[i] === " ") {
          result += " ";
        } else if (i / finalText.length < progress) {
          result += finalText[i];
        } else {
          result += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      setDisplay(result);
      if (frame >= totalFrames) {
        clearInterval(interval);
        setDisplay(finalText);
      }
    }, 30);
    return () => clearInterval(interval);
  }, [finalText, active]);
  return display;
}

// --- DECLASSIFY ACCESS OVERLAY ---
// Expedientes ya abiertos en esta visita: la segunda vez la animación es corta.
const seenDossiers = new Set();
const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const DeclassifyOverlay = ({ creatureId, dangerLevel, onComplete }) => {
  const isDanger = ["Extremo", "Absoluto"].includes(dangerLevel);
  const isAbsoluto = dangerLevel === "Absoluto";
  const line1Text = isAbsoluto
    ? "CONEXIÓN_FALLIDA"
    : isDanger
      ? "ALERTA_ACCESO_RESTRINGIDO"
      : "ACCEDIENDO_ARCHIVO_CLASIFICADO";
  const line3Text = isAbsoluto
    ? "INTEGRIDAD_SISTEMA_COMPROMETIDA..."
    : isDanger
      ? "VERIFICANDO_NIVEL_AUTORIZACIÓN..."
      : "VERIFICANDO_ACREDITACIÓN...";
  const accessLabel = isAbsoluto
    ? "ANOMALÍA_NIVEL_ABSOLUTO // PELIGRO_EXISTENCIAL"
    : isDanger
      ? `AMENAZA_${dangerLevel?.toUpperCase().replace(" ", "_")} // PROTOCOLO_ROJO`
      : "CIFRADO_ELDRITCH // NIVEL_ACCESO_4";
  const finished = useRef(false);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onComplete();
  };
  const line1 = useScrambleText(line1Text, true, 800);
  const line2 = useScrambleText(
    creatureId || "ED-000000-000",
    true,
    1000,
  );
  const line3 = useScrambleText(line3Text, true, 1200);
  const line4Warn = useScrambleText(
    isAbsoluto
      ? "[ ADVERTENCIA: LECTURA_PUEDE_CAUSAR_DAÑO_COGNITIVO ]"
      : "",
    isAbsoluto,
    1500,
  );

  useEffect(() => {
    // Play Glitch.mp3 for all creatures
    const glitchAudio = new Audio("./assets/audio/Glitch.mp3");
    glitchAudio.volume = 0.5;
    glitchAudio.play().catch(() => {});
    const quick = seenDossiers.has(creatureId) || prefersReducedMotion();
    seenDossiers.add(creatureId);
    const timer = setTimeout(
      finish,
      quick ? 600 : isAbsoluto ? 2800 : isDanger ? 2200 : 1800,
    );
    return () => clearTimeout(timer);
  }, []);

  const borderCls = isAbsoluto
    ? "border-purple-700 declass-access-void"
    : isDanger
      ? "declass-access-danger border-red-900"
      : "declass-access border-emerald-900";
  const textCls = isAbsoluto
    ? "text-purple-400"
    : isDanger
      ? "text-red-500"
      : "text-emerald-500";
  const subCls = isAbsoluto
    ? "text-purple-800"
    : isDanger
      ? "text-red-800"
      : "text-emerald-800";
  const barBg = isAbsoluto
    ? "bg-purple-950"
    : isDanger
      ? "bg-red-950"
      : "bg-emerald-950";
  const barFg = isAbsoluto
    ? "bg-purple-500"
    : isDanger
      ? "bg-red-500"
      : "bg-emerald-500";
  const labelCls = isAbsoluto
    ? "text-purple-950"
    : isDanger
      ? "text-red-950"
      : "text-emerald-950";
  const headerCls = isAbsoluto
    ? "text-purple-600"
    : isDanger
      ? "text-red-700"
      : "text-emerald-900";

  return (
    <div
      onClick={finish}
      title="Toca para saltar"
      className={`absolute inset-0 z-50 bg-black flex flex-col items-center justify-center gap-4 cursor-pointer ${isAbsoluto ? "modal-absoluto-shake" : ""}`}
    >
      <div
        className={`text-[10px] font-black uppercase tracking-[0.5em] animate-pulse ${headerCls}`}
      >
        {isAbsoluto
          ? "[ ⚠️ BRECHA_DE_CONTENCIÓN ]"
          : "[ PROTOCOLO_DE_ACCESO ]"}
      </div>
      <div className={`border-2 p-8 max-w-md w-full mx-4 ${borderCls}`}>
        <div
          className={`text-xs font-black uppercase tracking-[0.3em] mb-2 ${textCls}`}
        >
          <Scrambled text={line1Text} display={line1} />
        </div>
        <div
          className={`text-lg font-black uppercase tracking-[0.2em] mb-3 ${isAbsoluto ? "text-purple-300" : "text-white"}`}
        >
          <Scrambled text={creatureId || "ED-000000-000"} display={line2} />
        </div>
        <div
          className={`text-[10px] font-black uppercase tracking-[0.2em] mb-4 ${subCls}`}
        >
          <Scrambled text={line3Text} display={line3} />
        </div>
        <div className={`w-full h-1 overflow-hidden ${barBg}`}>
          <div className={`h-full declass-progress ${barFg}`}></div>
        </div>
        <div
          className={`text-[8px] font-black uppercase mt-2 tracking-[0.4em] ${labelCls}`}
        >
          {accessLabel}
        </div>
        {isAbsoluto && (
          <div className="text-[8px] text-purple-500 font-black uppercase mt-4 tracking-[0.2em] animate-pulse text-center">
            <Scrambled text="[ ADVERTENCIA: LECTURA_PUEDE_CAUSAR_DAÑO_COGNITIVO ]" display={line4Warn} />
          </div>
        )}
      </div>
    </div>
  );
};

// --- ICONOS SVG ---
const Icon = ({ name, className = "w-4 h-4" }) => {
  const icons = {
    search: <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />,
    plus: <path d="M12 4v16m8-8H4" />,
    database: (
      <path d="M4 7v10c0 1.1.9 2 2 2h12a2 2 0 002-2V7M4 7c0 1.1.9 2 2 2h12a2 2 0 002-2M4 7c0-1.1.9-2 2-2h12a2 2 0 012 2m-16 5c0 1.1.9 2 2 2h12a2 2 0 002-2m-16 5c0 1.1.9 2 2 2h12a2 2 0 002-2" />
    ),
    map: (
      <path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z M9 3v15m6-12v15" />
    ),
    save: (
      <path d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
    ),
    trash: (
      <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    ),
    edit: (
      <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    ),
    refresh: (
      <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    ),
    logout: (
      <path d="M17 16l4-4m0 0l-4-4m4 4H9m4 8H6a2 2 0 01-2-2V6a2 2 0 012-2h7" />
    ),
    x: <path d="M6 18L18 6M6 6l12 12" />,
    left: <path d="M15 19l-7-7 7-7" />,
    right: <path d="M9 5l7 7-7 7" />,
    settings: (
      <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    ),
    book: (
      <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.168.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5s3.168.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    ),
    eye: (
      <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    ),
    loader: (
      <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
    ),
    download: (
      <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    ),
    upload: (
      <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    ),
    moon: (
      <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    ),
    sun: (
      <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    ),
  };
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
};

const escapeRichText = (value = "") =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const sanitizeRichText = (value = "") => {
  if (!value) return "";
  if (!/<[a-z][\s\S]*>/i.test(value)) {
    return escapeRichText(value).replace(/\r?\n/g, "<br>");
  }

  const documentFragment = new DOMParser().parseFromString(value, "text/html");
  const allowedTags = new Set([
    "P", "DIV", "BR", "STRONG", "B", "EM", "I", "U", "S", "DEL",
    "UL", "OL", "LI", "BLOCKQUOTE", "A"
  ]);

  const cleanNode = (node) => {
    Array.from(node.children).forEach(cleanNode);
    if (!allowedTags.has(node.tagName)) {
      node.replaceWith(...node.childNodes);
      return;
    }

    Array.from(node.attributes).forEach((attribute) => {
      if (node.tagName !== "A" || attribute.name.toLowerCase() !== "href") {
        node.removeAttribute(attribute.name);
      }
    });

    if (node.tagName === "A") {
      const href = node.getAttribute("href") || "";
      if (!/^(https?:|mailto:)/i.test(href)) {
        node.removeAttribute("href");
      } else {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
    }
  };

  Array.from(documentFragment.body.children).forEach(cleanNode);
  const sanitizedValue = documentFragment.body.innerHTML;
  const visibleText = documentFragment.body.textContent.replace(/[\s\u200B\uFEFF]/g, "");
  return visibleText ? sanitizedValue : "";
};

const RichTextEditor = ({ value, onChange, placeholder, labelledBy }) => {
  const editorRef = useRef(null);
  const [activeFormats, setActiveFormats] = useState({});

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || document.activeElement === editor) return;
    const nextValue = sanitizeRichText(value || "");
    if (editor.innerHTML !== nextValue) editor.innerHTML = nextValue;
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    const sanitizedValue = sanitizeRichText(editorRef.current.innerHTML);
    if (!sanitizedValue) editorRef.current.innerHTML = "";
    onChange(sanitizedValue);
  };

  const syncActiveFormats = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.anchorNode || !editor.contains(selection.anchorNode)) {
      setActiveFormats({});
      return;
    }

    const formatBlock = String(document.queryCommandValue("formatBlock") || "")
      .replace(/[<>]/g, "")
      .toLowerCase();
    setActiveFormats({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strikeThrough: document.queryCommandState("strikeThrough"),
      insertUnorderedList: document.queryCommandState("insertUnorderedList"),
      insertOrderedList: document.queryCommandState("insertOrderedList"),
      formatBlock: formatBlock === "blockquote",
    });
  };

  const runCommand = (command, commandValue = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
    syncActiveFormats();
  };

  const addLink = () => {
    const url = window.prompt("URL del enlace (https://...)");
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) {
      window.alert("Utiliza una URL que comience con https://");
      return;
    }
    runCommand("createLink", url);
  };

  const toolbar = [
    ["bold", null, "B", "Negrita"],
    ["italic", null, "I", "Cursiva"],
    ["underline", null, "U", "Subrayado"],
    ["strikeThrough", null, "S", "Tachado"],
    ["insertUnorderedList", null, "• Lista", "Lista con viñetas"],
    ["insertOrderedList", null, "1. Lista", "Lista numerada"],
    ["formatBlock", "blockquote", "❯ Cita", "Cita"],
  ];

  return (
    <div className="rich-text-editor">
      <div className="rich-text-toolbar" role="toolbar" aria-label="Formato de texto">
        {toolbar.map(([command, commandValue, label, title]) => (
          <button
            key={command}
            type="button"
            title={title}
            aria-label={title}
            aria-pressed={Boolean(activeFormats[command])}
            className={activeFormats[command] ? "is-active" : ""}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(command, commandValue)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          title="Insertar enlace"
          aria-label="Insertar enlace"
          onMouseDown={(event) => event.preventDefault()}
          onClick={addLink}
        >
          🔗
        </button>
        <button
          type="button"
          title="Quitar formato"
          aria-label="Quitar formato"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("removeFormat")}
        >
          Tx
        </button>
      </div>
      <div
        ref={editorRef}
        className="rich-text-surface"
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-labelledby={labelledBy}
        data-placeholder={placeholder}
        onFocus={syncActiveFormats}
        onInput={() => {
          emitChange();
          syncActiveFormats();
        }}
        onKeyUp={syncActiveFormats}
        onMouseUp={syncActiveFormats}
        onBlur={() => {
          emitChange();
          setActiveFormats({});
        }}
        onPaste={(event) => {
          event.preventDefault();
          const plainText = event.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, plainText);
        }}
        suppressContentEditableWarning
      />
    </div>
  );
};

// --- TOAST COMPONENT ---

// --- TOAST COMPONENT ---
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, []);
  const colors = {
    success: "border-emerald-500 text-emerald-400 bg-emerald-950/40",
    error: "border-red-500 text-red-400 bg-red-950/40",
    info: "border-yellow-500 text-yellow-400 bg-yellow-950/40",
  };
  return (
    <div
      className={`fixed top-6 right-6 z-[400] px-6 py-4 border backdrop-blur-md text-[11px] font-black uppercase tracking-widest animate-in slide-in-from-top-2 duration-300 shadow-2xl ${colors[type] || colors.info}`}
    >
      {message}
    </div>
  );
};

// --- COMPONENTES ---
const DangerBadge = ({ level }) => {
  const colors = {
    Insignificante:
      "text-emerald-700 border-emerald-900 bg-emerald-950/20",
    Inofensivo: "text-emerald-600 border-emerald-900 bg-emerald-950/25",
    Neutral: "text-emerald-500 border-emerald-900 bg-emerald-950/30",
    Bajo: "text-green-400 border-green-900 bg-green-950/30",
    Medio: "text-yellow-400 border-yellow-900 bg-yellow-950/30",
    Alto: "text-orange-500 border-orange-900 bg-orange-950/30",
    "Muy Alto": "text-purple-400 border-purple-900 bg-purple-950/30",
    Extremo: "text-red-500 border-red-900 bg-red-950/30",
    Absoluto:
      "text-purple-400 border-purple-600 bg-purple-950/40 animate-pulse shadow-[0_0_10px_rgba(139,92,246,0.5)]",
  };
  return (
    <span
      className={`danger-badge px-2 py-0.5 rounded border text-[10px] uppercase font-bold tracking-widest ${colors[level] || "text-gray-400"}`}
    >
      Nivel: {level}
    </span>
  );
};

const GlitchText = ({ children, className = "" }) => (
  <div className={`glitch-text relative group inline-block ${className}`}>
    <span className="relative z-10">{children}</span>
    <span className="absolute top-0 left-0 -translate-x-[2px] translate-y-[1px] text-red-500 opacity-0 group-hover:opacity-70 group-hover:animate-pulse z-0">
      {children}
    </span>
    <span className="absolute top-0 left-0 translate-x-[2px] -translate-y-[1px] text-cyan-500 opacity-0 group-hover:opacity-70 group-hover:animate-pulse z-0">
      {children}
    </span>
  </div>
);

// --- TAG CHIP INPUT ---
const ChipInput = ({ items, onChange, placeholder, label }) => {
  const [inputVal, setInputVal] = useState("");
  const inputRef = useRef(null);

  const addItem = () => {
    const val = inputVal.trim();
    if (val && !items.includes(val)) {
      onChange([...items, val]);
      setInputVal("");
    }
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addItem();
    }
  };

  return (
    <div>
      <label className="text-[9px] uppercase font-black text-emerald-900 block mb-1 tracking-widest italic">
        {label}
      </label>
      <div className="bg-emerald-950/10 border border-emerald-900 p-2 min-h-[48px] flex flex-wrap gap-2 items-center focus-within:border-emerald-500 transition-colors">
        {items.map((item, i) => (
          <span key={i} className="chip-tag">
            {item}
            <span className="chip-remove" onClick={() => removeItem(i)}>
              ✕
            </span>
          </span>
        ))}
        <div className="flex-1 min-w-[120px] flex items-center gap-1">
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-xs text-emerald-400 placeholder:text-emerald-950 p-1"
            placeholder={placeholder}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            onClick={addItem}
            className="w-6 h-6 flex items-center justify-center bg-emerald-900/30 border border-emerald-900 text-emerald-500 hover:bg-emerald-500 hover:text-black text-sm font-black transition-all flex-shrink-0"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
};
// --- IMAGE ZOOM LIGHTBOX (PC + mobile pinch-zoom) ---
const ImageZoom = ({ src, onClose }) => {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const dragState = useRef({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const pinchState = useRef({
    active: false,
    startDist: 0,
    startScale: 1,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      setScale((s) =>
        Math.min(5, Math.max(0.5, s + (e.deltaY > 0 ? -0.2 : 0.2))),
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const getDist = (t) =>
    Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const getMid = (t) => ({
    x: (t[0].clientX + t[1].clientX) / 2,
    y: (t[0].clientY + t[1].clientY) / 2,
  });

  const startDrag = (clientX, clientY) => {
    dragState.current = {
      active: true,
      startX: clientX,
      startY: clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };
  const moveDrag = (clientX, clientY) => {
    if (!dragState.current.active) return;
    const dx = clientX - dragState.current.startX;
    const dy = clientY - dragState.current.startY;
    setPos({
      x: dragState.current.origX + dx,
      y: dragState.current.origY + dy,
    });
  };
  const endDrag = () => {
    dragState.current.active = false;
    pinchState.current.active = false;
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      pinchState.current = {
        active: true,
        startDist: getDist(e.touches),
        startScale: scale,
      };
      dragState.current.active = false;
    } else if (e.touches.length === 1) {
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchState.current.active) {
      e.preventDefault();
      const dist = getDist(e.touches);
      const newScale =
        pinchState.current.startScale *
        (dist / pinchState.current.startDist);
      setScale(Math.min(5, Math.max(0.5, newScale)));
      const mid = getMid(e.touches);
      if (dragState.current.active) moveDrag(mid.x, mid.y);
    } else if (e.touches.length === 1 && !pinchState.current.active) {
      moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-md flex items-center justify-center cursor-grab active:cursor-grabbing"
      style={{ touchAction: "none" }}
      onMouseDown={(e) => {
        if (e.button === 0) startDrag(e.clientX, e.clientY);
      }}
      onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={endDrag}
    >
      <img
        src={src}
        alt="Vista ampliada del expediente"
        className="max-w-[90vw] max-h-[90vh] select-none pointer-events-none"
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
          transition:
            dragState.current.active || pinchState.current.active
              ? "none"
              : "transform 0.15s",
        }}
        draggable="false"
      />
      <div className="absolute top-6 right-6 flex gap-3 z-10">
        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => {
            setScale(1);
            setPos({ x: 0, y: 0 });
          }}
          className="p-2 border border-emerald-900 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-all text-xs font-black uppercase tracking-wider"
        >
          1:1
        </button>
        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={onClose}
          className="p-2 border border-emerald-900 text-emerald-500 hover:bg-red-500 hover:text-black hover:border-red-500 transition-all"
        >
          <Icon name="x" className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

// --- CONFIRM DELETE MODAL ---
const ConfirmDeleteModal = ({ creature, onConfirm, onCancel }) => {
  const [inputVal, setInputVal] = useState("");
  const canDelete =
    inputVal.trim().toLowerCase() ===
    (creature?.nombre || "").toLowerCase();
  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/95 backdrop-blur-md"
        onClick={onCancel}
      ></div>
      <div className="relative w-full max-w-sm bg-black border-2 border-red-900 p-8 shadow-[0_0_80px_rgba(220,38,38,0.15)]">
        <div className="text-[10px] text-red-500 font-black uppercase tracking-[0.5em] mb-4 animate-pulse text-center">
          [ PROTOCOLO_ELIMINACIÓN ]
        </div>
        <div className="text-center mb-6">
          <div className="text-xs text-red-800 font-black uppercase tracking-widest mb-2">
            Escriba el nombre del sujeto para confirmar:
          </div>
          <div className="text-lg text-red-500 font-black uppercase italic tracking-tighter">
            {creature?.nombre}
          </div>
        </div>
        <input
          autoFocus
          className="w-full bg-red-950/10 border border-red-900 p-3 text-xs text-red-400 outline-none focus:border-red-500 uppercase text-center tracking-widest mb-6"
          placeholder="ESCRIBA EL NOMBRE..."
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && canDelete) onConfirm();
          }}
        />
        <div className="grid grid-cols-2 gap-3 text-[10px] font-black uppercase">
          <button
            onClick={onCancel}
            className="py-3 border border-emerald-900 text-emerald-900 hover:text-emerald-500 transition-colors"
          >
            Abortar
          </button>
          <button
            onClick={onConfirm}
            disabled={!canDelete}
            className="py-3 border border-red-900 text-red-500 hover:bg-red-600 hover:text-white transition-all disabled:opacity-20 disabled:cursor-not-allowed"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
};

// --- AUTH MODAL (Supabase Auth) ---
const AuthModal = ({ onLogin, onRegister, onClose }) => {
  const [tab, setTab] = useState("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [recoverSuccess, setRecoverSuccess] = useState(false);

  const scrambledTitle = useScrambleText(
    tab === "login"
      ? "PROTOCOLO_IDENTIFICACIÓN"
      : tab === "recover"
        ? "RESTAURAR_ACCESO"
        : "CREAR_IDENTIDAD",
    true,
    800,
  );

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setAuthLoading(true);
    setError("");
    const result = await onLogin(email.trim(), password);
    setAuthLoading(false);
    if (!result.success) setError(result.error);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!email.trim() || !username.trim() || !password) return;
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }
    if (password.length < 6) {
      setError("Mínimo 6 caracteres");
      return;
    }
    setAuthLoading(true);
    setError("");
    const result = await onRegister(
      email.trim(),
      username.trim(),
      password,
    );
    setAuthLoading(false);
    if (!result.success) setError(result.error);
    else setSignupSuccess(true);
  };

  const handleRecover = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setAuthLoading(true);
    setError("");
    try {
      await supaResetPasswordForEmail(email.trim());
      setRecoverSuccess(true);
    } catch (err) {
      console.error("Recovery error:", err);
      setError(
        err.message || "Credencial no encontrada en el archivo central",
      );
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[350] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div
        className="absolute inset-0 bg-black/95 backdrop-blur-md"
        onClick={onClose}
      ></div>
      <div className="relative w-full max-w-md bg-black border-2 border-emerald-500 p-10 shadow-[0_0_120px_rgba(16,185,129,0.2)]">
        <div className="text-center mb-8 border-b border-emerald-900 pb-4">
          <div className="text-[10px] text-emerald-950 font-black uppercase tracking-[0.5em] mb-2">
            [ Eldritch_Dossier ]
          </div>
          <h3 className="text-xl font-black uppercase tracking-tighter italic text-emerald-500">
            <Scrambled text={tab === "login" ? "PROTOCOLO_IDENTIFICACIÓN" : tab === "recover" ? "RESTAURAR_ACCESO" : "CREAR_IDENTIDAD"} display={scrambledTitle} />
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-0 mb-8">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError("");
              setEmail("");
              setPassword("");
              setSignupSuccess(false);
              setRecoverSuccess(false);
            }}
            className={`py-3 text-[10px] font-black uppercase tracking-widest border transition-all ${tab === "login" ? "bg-emerald-500 text-black border-emerald-500" : "border-emerald-900 text-emerald-900 hover:text-emerald-500"}`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setError("");
              setEmail("");
              setUsername("");
              setPassword("");
              setConfirmPassword("");
              setSignupSuccess(false);
              setRecoverSuccess(false);
            }}
            className={`py-3 text-[10px] font-black uppercase tracking-widest border border-l-0 transition-all ${tab === "register" ? "bg-emerald-500 text-black border-emerald-500" : "border-emerald-900 text-emerald-900 hover:text-emerald-500"}`}
          >
            Registrarse
          </button>
        </div>
        {error && (
          <div className="mb-6 p-3 border border-red-900 bg-red-950/20 text-red-500 text-[10px] font-black uppercase tracking-widest text-center animate-pulse">
            [ {error} ]
          </div>
        )}
        {tab === "login" && (
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="text-[9px] uppercase font-black text-emerald-900 block mb-2 tracking-widest italic text-center">
                Email
              </label>
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-emerald-950/10 border border-emerald-900 p-4 text-xs text-emerald-400 outline-none focus:border-emerald-500 placeholder:opacity-20 text-center"
                placeholder="usuario@email.com"
              />
            </div>
            <div>
              <label className="text-[9px] uppercase font-black text-emerald-900 block mb-2 tracking-widest italic text-center">
                Contraseña
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-emerald-950/10 border border-emerald-900 p-4 text-xs text-emerald-400 outline-none focus:border-emerald-500 placeholder:opacity-20 text-center"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-4 bg-emerald-500 text-black font-black uppercase text-[10px] tracking-[0.2em] hover:bg-white transition-all disabled:opacity-50"
            >
              {authLoading ? "Verificando..." : "Acceder"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("recover");
                setError("");
                setEmail("");
                setRecoverSuccess(false);
              }}
              className="w-full mt-4 text-center text-emerald-900 hover:text-emerald-500 text-[9px] uppercase font-black tracking-widest transition-colors block"
            >
              &gt; RECOVER_ACCESS
            </button>
          </form>
        )}
        {tab === "register" && !signupSuccess && (
          <form onSubmit={handleRegister} className="space-y-6">
            <div>
              <label className="text-[9px] uppercase font-black text-emerald-900 block mb-2 tracking-widest italic text-center">
                Email
              </label>
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-emerald-950/10 border border-emerald-900 p-4 text-xs text-emerald-400 outline-none focus:border-emerald-500 placeholder:opacity-20 text-center"
                placeholder="usuario@email.com"
              />
            </div>
            <div>
              <label className="text-[9px] uppercase font-black text-emerald-900 block mb-2 tracking-widest italic text-center">
                Nombre de Usuario
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-emerald-950/10 border border-emerald-900 p-4 text-xs text-emerald-400 outline-none focus:border-emerald-500 placeholder:opacity-20 text-center"
                placeholder="Tu nombre..."
              />
            </div>
            <div>
              <label className="text-[9px] uppercase font-black text-emerald-900 block mb-2 tracking-widest italic text-center">
                Contraseña
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-emerald-950/10 border border-emerald-900 p-4 text-xs text-emerald-400 outline-none focus:border-emerald-500 placeholder:opacity-20 text-center"
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            <div>
              <label className="text-[9px] uppercase font-black text-emerald-900 block mb-2 tracking-widest italic text-center">
                Confirmar Contraseña
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-emerald-950/10 border border-emerald-900 p-4 text-xs text-emerald-400 outline-none focus:border-emerald-500 placeholder:opacity-20 text-center"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-4 bg-emerald-500 text-black font-black uppercase text-[10px] tracking-[0.2em] hover:bg-white transition-all disabled:opacity-50"
            >
              {authLoading ? "Creando cuenta..." : "Crear Cuenta"}
            </button>
          </form>
        )}
        {tab === "register" && signupSuccess && (
          <div className="text-center space-y-4 py-6">
            <div className="text-emerald-500 text-lg font-black uppercase tracking-tighter italic">
              ✓ Cuenta Creada
            </div>
            <p className="text-[10px] text-emerald-800 font-black uppercase tracking-widest leading-relaxed">
              Revisa tu correo electrónico para verificar tu cuenta antes
              de iniciar sesión.
            </p>
          </div>
        )}
        {tab === "recover" && !recoverSuccess && (
          <form onSubmit={handleRecover} className="space-y-6">
            <div className="flex flex-col gap-2">
              <label className="text-[9px] uppercase font-black text-emerald-900 block tracking-widest italic text-center">
                Credencial de Correo
              </label>
              <div className="relative flex items-center bg-emerald-950/10 border border-emerald-900 focus-within:border-emerald-500 transition-colors">
                <span className="text-[10px] text-emerald-600 font-mono font-black ml-3 shrink-0 whitespace-nowrap">
                  [ LOGIN_SYS ] &gt;
                </span>
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent p-4 text-xs text-emerald-400 outline-none placeholder:opacity-20 flex-1 font-mono"
                  placeholder="usuario@email.com"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-4 bg-emerald-900/20 text-emerald-500 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-emerald-500 hover:text-black transition-all border border-emerald-500 disabled:opacity-50 mt-2 block"
            >
              {authLoading
                ? "> TRANSMITIENDO..."
                : "> EJECUTAR_RECUPERACION"}
            </button>
          </form>
        )}
        {tab === "recover" && recoverSuccess && (
          <div className="text-center space-y-4 py-6">
            <div className="text-emerald-500 text-[11px] font-black uppercase tracking-widest">
              [ OK ] Enlace de restauración enviado a la red
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-3 border border-emerald-900 text-emerald-900 hover:text-red-500 text-[10px] font-black uppercase tracking-widest transition-colors"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
};

// --- CHANGE PASSWORD MODAL (Supabase Auth) ---
const UpdateKeyModal = ({ onClose, onSuccess }) => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setError("Ingresa tu contraseña actual");
      return;
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }
    if (password.length < 6) {
      setError("Mínimo 6 caracteres");
      return;
    }
    if (currentPassword === password) {
      setError("La nueva contraseña debe ser diferente");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await supaChangePassword(currentPassword, password);
      onSuccess();
    } catch (err) {
      setError(err.message || "Error de actualización");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div
        className="absolute inset-0 bg-black/95 backdrop-blur-md"
        onClick={onClose}
      ></div>
      <div className="relative w-full max-w-md bg-black border-2 border-emerald-500 p-10 shadow-[0_0_120px_rgba(16,185,129,0.2)]">
        <div className="text-center mb-8 border-b border-emerald-900 pb-4">
          <div className="text-[10px] text-emerald-950 font-black uppercase tracking-[0.5em] mb-2">
            [ SEGURIDAD_DE_CUENTA ]
          </div>
          <h3 className="text-xl font-black uppercase tracking-tighter italic text-emerald-500">
            CAMBIAR CONTRASEÑA
          </h3>
        </div>

        {error && (
          <div className="mb-6 p-3 border border-red-900 bg-red-950/20 text-red-500 text-[10px] font-black uppercase tracking-widest text-center animate-pulse">
            [ ERROR: {error} ]
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-col gap-2">
            <label className="text-[9px] uppercase font-black text-emerald-900 block tracking-widest italic text-center">
              Contraseña actual
            </label>
            <div className="relative flex items-center bg-emerald-950/10 border border-emerald-900 focus-within:border-emerald-500 transition-colors">
              <span className="text-[10px] text-emerald-600 font-mono font-black ml-3 shrink-0 whitespace-nowrap">
                [ VERIFY ] &gt;
              </span>
              <input
                type="password"
                required
                autoFocus
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-transparent p-4 text-xs text-emerald-400 outline-none placeholder:opacity-20 flex-1 font-mono"
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[9px] uppercase font-black text-emerald-900 block tracking-widest italic text-center">
              Nueva contraseña
            </label>
            <div className="relative flex items-center bg-emerald-950/10 border border-emerald-900 focus-within:border-emerald-500 transition-colors">
              <span className="text-[10px] text-emerald-600 font-mono font-black ml-3 shrink-0 whitespace-nowrap">
                [ LOGIN_SYS ] &gt;
              </span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent p-4 text-xs text-emerald-400 outline-none placeholder:opacity-20 flex-1 font-mono"
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[9px] uppercase font-black text-emerald-900 block tracking-widest italic text-center">
              Confirmar contraseña
            </label>
            <div className="relative flex items-center bg-emerald-950/10 border border-emerald-900 focus-within:border-emerald-500 transition-colors">
              <span className="text-[10px] text-emerald-600 font-mono font-black ml-3 shrink-0 whitespace-nowrap">
                [ LOGIN_SYS ] &gt;
              </span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-transparent p-4 text-xs text-emerald-400 outline-none placeholder:opacity-20 flex-1 font-mono"
                placeholder="••••••••"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-emerald-900/20 text-emerald-500 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-emerald-500 hover:text-black transition-all border border-emerald-500 disabled:opacity-50 mt-2 block"
          >
            {loading ? "ACTUALIZANDO..." : "GUARDAR CONTRASEÑA"}
          </button>
        </form>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-3 border border-emerald-900 text-emerald-900 hover:text-red-500 text-[10px] font-black uppercase tracking-widest transition-colors"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
};

// --- TERMINAL BOOT LOADING ---
const BOOT_SEEN_KEY = "eldritch_boot_seen";

const TerminalBoot = ({ onComplete }) => {
  // Primera visita: secuencia completa. Después: versión rápida (todo el texto ya visible).
  const quick = useMemo(() => {
    try {
      return localStorage.getItem(BOOT_SEEN_KEY) === "1" || prefersReducedMotion();
    } catch {
      return false;
    }
  }, []);
  const lines = [
    { text: "> INICIANDO_SISTEMA_ELDRITCH...", delay: 0 },
    { text: "> VERIFICANDO_CIFRADO...", delay: 400 },
    { text: "> PROTOCOLO_ACCESO_BIOMÉTRICO: OK", delay: 800 },
    { text: "> CARGANDO_BASE_DE_DATOS...", delay: 1200 },
    { text: "> SINCRONIZANDO_ARCHIVOS...", delay: 1700 },
    { text: "> CONEXIÓN_ESTABLECIDA", delay: 2200 },
  ];
  const [visibleLines, setVisibleLines] = useState(quick ? lines.length : 0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const timers = quick
      ? []
      : lines.map((l, i) => setTimeout(() => setVisibleLines(i + 1), l.delay));
    timers.push(setTimeout(() => setDone(true), quick ? 250 : 2800));
    const skip = () => {
      setVisibleLines(lines.length);
      setDone(true);
    };
    window.addEventListener("keydown", skip);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
    };
  }, []);
  useEffect(() => {
    if (!done) return;
    try {
      localStorage.setItem(BOOT_SEEN_KEY, "1");
    } catch {}
    if (onComplete) onComplete();
  }, [done]);
  return (
    <div
      onClick={() => {
        setVisibleLines(lines.length);
        setDone(true);
      }}
      className={`min-h-screen bg-black flex flex-col items-center justify-center relative z-50 px-6 transition-opacity duration-500 cursor-pointer ${done && !quick ? "opacity-0" : "opacity-100"}`}
    >
      <div className="max-w-md w-full space-y-2 mb-8">
        {lines.slice(0, visibleLines).map((l, i) => (
          <div
            key={i}
            className={`text-[11px] font-black uppercase tracking-[0.2em] overflow-hidden whitespace-nowrap ${
              i === visibleLines - 1
                ? "text-emerald-400"
                : "text-emerald-900"
            }`}
            style={{ animation: `fieldReveal 0.3s ease-out both` }}
          >
            {l.text}
          </div>
        ))}
      </div>
      <div className="w-full max-w-md">
        <div className="flex justify-between text-[8px] text-emerald-950 font-black uppercase tracking-[0.4em] mb-2">
          <span>Cargando_Sistemas</span>
          <span>
            {Math.min(
              100,
              Math.round((visibleLines / lines.length) * 100),
            )}
            %
          </span>
        </div>
        <div className="w-full h-1 bg-emerald-950 overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${(visibleLines / lines.length) * 100}%` }}
          ></div>
        </div>
      </div>
      <div className="mt-6 text-[9px] text-emerald-950 font-black uppercase tracking-[0.5em] animate-pulse">
        Eldritch_Dossier
      </div>
      {!quick && !done && (
        <div className="absolute bottom-8 text-[8px] text-emerald-900 font-black uppercase tracking-[0.4em]">
          [ Toca para saltar ]
        </div>
      )}
    </div>
  );
};

// --- CRIATURA DEL DÍA WIDGET ---
const DailyCreatureWidget = ({ creature, onOpen }) => {
  // Duración rápida de 800ms para el nombre
  const scrambledName = useScrambleText(creature.nombre, true, 800);
  const scrambledLabel = useScrambleText("SUJETO_DESTACADO", true, 1200);
  const scrambledId = useScrambleText(creature.id, true, 1500);

  return (
    <div
      onClick={() => onOpen(creature)}
      data-nosnippet
      className="featured-dossier mb-10 cursor-pointer group relative overflow-hidden border border-emerald-900/40 bg-black hover:border-emerald-500/50 transition-all"
    >
      <div className="flex flex-col md:flex-row">
        {/* Imagen con fade hacia la derecha */}
        <div className="w-full md:w-48 h-40 md:h-auto relative overflow-hidden shrink-0">
          <img
            src={supaThumbUrl(creature.imagen_url)}
            alt={`Imagen de ${creature.nombre}`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover grayscale opacity-30 group-hover:grayscale-0 group-hover:opacity-80 transition-all duration-700"
            onError={(e) =>
              (e.target.src =
                "https://placehold.co/400x300/000/080?text=S/N")
            }
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/90 md:block hidden"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent md:hidden"></div>
        </div>

        {/* Columna de Info */}
        <div className="shrink-0 p-6 md:p-8 flex flex-col justify-center gap-2 md:w-[320px]">
          <div className="flex flex-col items-start gap-1">
            <span className="text-[8px] font-black uppercase tracking-[0.5em] text-emerald-900 border border-emerald-900/40 px-3 py-1 bg-emerald-950/20">
              <Scrambled text="SUJETO_DESTACADO" display={scrambledLabel} />
            </span>
            <span className="text-[8px] font-black text-emerald-950 tracking-[0.3em] ml-1">
              <Scrambled text={creature.id} display={scrambledId} />
            </span>
          </div>

          {/* Contenedor del nombre con altura mínima para evitar saltos */}
          <div className="min-h-[60px] md:min-h-[80px] flex items-center">
            <h3 className="text-2xl md:text-3xl font-black uppercase italic tracking-tighter text-emerald-500 group-hover:text-white transition-colors leading-tight">
              <Scrambled text={creature.nombre} display={scrambledName} />
            </h3>
          </div>

          <div className="flex items-center gap-4 mt-1">
            <DangerBadge level={creature.nivel_peligro} />
            <span className="text-[9px] text-emerald-800 font-black uppercase tracking-widest">
              {(() => {
                const m = creature.origen?.mitologia;
                const val = Array.isArray(m) ? m[0] : m;
                return val || "---";
              })()}
            </span>
          </div>
          <div className="text-[9px] text-emerald-900 font-black uppercase tracking-[0.3em] mt-2 group-hover:text-emerald-600 transition-colors">
            [ ACCEDER_DOSSIER → ]
          </div>
        </div>

        {/* Historia - Sin bordes de separación y con padding ajustado */}
        {creature.historia && (
          <div className="hidden md:flex flex-1 p-8 items-center">
            <p
              className="text-sm text-emerald-800/60 leading-relaxed italic font-serif text-justify line-clamp-5 group-hover:text-emerald-700 transition-colors"
              dangerouslySetInnerHTML={{
                // Las etiquetas se cambian por un espacio para que "Ritual:" no se pegue al texto siguiente.
                __html: creature.historia.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").replace(/\s+([:.,;])/g, "$1").trim(),
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const atlasRegions = [
  { name: "Mesoamérica", lat: 19.43, lng: -99.13, keywords: ["mesoamericana", "mictlan", "prehispanica", "quiche", "inframundo"], cultureKeywords: ["mexico", "mexica", "tolteca", "maya", "mesoamericana", "guatemalteca"] },
  { name: "Sur de Chile", lat: -42.8, lng: -73.1, keywords: ["folclore del sur de chile"], cultureKeywords: ["chilota"] },
  { name: "Andes", lat: -15.6, lng: -70.0, keywords: [], cultureKeywords: ["andina", "noroeste argentino"] },
  { name: "Colombia y los Llanos", lat: 4.7, lng: -74.1, keywords: [], cultureKeywords: ["colombiana", "llanos colombo-venezolanos"] },
  { name: "Islas Británicas", lat: 56.2, lng: -4.3, keywords: [], cultureKeywords: ["escocesa", "celta"] },
  { name: "Escandinavia", lat: 60.2, lng: 15.4, keywords: ["vikinga"], cultureKeywords: ["escandinava", "nordica"] },
  { name: "Europa Central", lat: 50.1, lng: 14.4, keywords: ["folclore de europa central", "folclore"], cultureKeywords: ["alpina", "austriaca", "europa central", "europea", "germanica", "alquimia medieval"] },
  { name: "Norteamérica", lat: 39.8, lng: -98.6, keywords: ["nativa americana"], cultureKeywords: ["algonquina"] },
  { name: "Providence / Archivo Cósmico", lat: 41.82, lng: -71.41, keywords: ["lovecraftiana", "cosmica", "hiperborea", "ocultista"], cultureKeywords: ["mitos de cthulhu"] },
  { name: "Levante", lat: 31.8, lng: 34.7, keywords: ["filistea"], cultureKeywords: [] },
  { name: "Archivo de Leyendas", lat: 20.0, lng: -102.0, keywords: ["leyenda urbana", "leyenda"], cultureKeywords: ["hispanoamericana"] },
];

const getAtlasRegion = (creature) => {
  const latitude = Number(creature.ubicacion?.latitud);
  const longitude = Number(creature.ubicacion?.longitud);
  if (
    creature.ubicacion?.latitud !== "" &&
    creature.ubicacion?.longitud !== "" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    return {
      name: creature.ubicacion?.lugar || creature.ubicacion?.region || creature.ubicacion?.pais || "Ubicación registrada",
      lat: latitude,
      lng: longitude,
      exact: true,
    };
  }
  const cultures = (Array.isArray(creature.origen?.cultura)
    ? creature.origen.cultura
    : creature.origen?.cultura ? [creature.origen.cultura] : [])
    .map((value) => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
  const cultureRegion = atlasRegions.find((region) =>
    cultures.some((culture) => (region.cultureKeywords || []).some((keyword) => culture.includes(keyword))),
  );
  if (cultureRegion) return cultureRegion;
  const mythologies = (Array.isArray(creature.origen?.mitologia)
    ? creature.origen.mitologia
    : creature.origen?.mitologia ? [creature.origen.mitologia] : [])
    .map((value) => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
  return atlasRegions.find((region) =>
    mythologies.some((mythology) => region.keywords.some((keyword) => mythology.includes(keyword))),
  ) || atlasRegions[7];
};

const CulturalAtlas = ({ creatures, onOpen, focusId }) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map());
  const boundsRef = useRef(null);
  // Encuadra todos los marcadores; en pantallas angostas el centro fijo dejaba Asia fuera.
  const fitAll = (map) => {
    if (boundsRef.current && boundsRef.current.isValid()) {
      map.fitBounds(boundsRef.current, { padding: [24, 24], maxZoom: 5 });
    } else {
      map.setView([21, -15], 2);
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || !window.L || mapRef.current) return;
    // La proyección Web Mercator llega hasta ±85.0511°. Horizontalmente el mundo se repite.
    const atlasBounds = window.L.latLngBounds([[-85.0511, -1000000], [85.0511, 1000000]]);
    const map = window.L.map(mapContainerRef.current, {
      scrollWheelZoom: false,
      minZoom: 1,
      maxZoom: 8,
      maxBounds: atlasBounds,
      maxBoundsViscosity: 1,
      worldCopyJump: true,
    }).setView([21, -15], 2);
    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      noWrap: false,
    }).addTo(map);
    const resetControl = window.L.control({ position: "topleft" });
    resetControl.onAdd = () => {
      const button = window.L.DomUtil.create("button", "atlas-reset-control");
      button.type = "button";
      button.title = "Recentrar atlas";
      button.setAttribute("aria-label", "Recentrar atlas");
      button.textContent = "⌖";
      window.L.DomEvent.on(button, "click", (event) => {
        window.L.DomEvent.stop(event);
        fitAll(map);
      });
      return button;
    };
    resetControl.addTo(map);
    mapRef.current = map;
    layerRef.current = window.L.layerGroup().addTo(map);
    requestAnimationFrame(() => map.invalidateSize());
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer || !window.L) return;
    layer.clearLayers();
    markersRef.current = new Map();
    const points = [];
    const visibleRegions = new Map();

    creatures.forEach((creature) => {
      const region = getAtlasRegion(creature);
      if (!region.exact) visibleRegions.set(region.name, region);
    });
    visibleRegions.forEach((region) => {
      window.L.circle([region.lat, region.lng], {
        radius: 650000,
        color: "#10b981",
        weight: 1,
        fillColor: "#065f46",
        fillOpacity: 0.14,
        interactive: false,
      }).bindTooltip(region.name, { direction: "top", opacity: 0.85 }).addTo(layer);
    });

    const offsets = {};
    creatures.forEach((creature) => {
      const region = getAtlasRegion(creature);
      const locationKey = region.exact
        ? `${region.lat.toFixed(6)},${region.lng.toFixed(6)}`
        : region.name;
      const index = offsets[locationKey] || 0;
      offsets[locationKey] = index + 1;
      const angle = index * 2.4;
      const distance = index === 0 ? 0 : 0.7 + Math.floor((index - 1) / 6) * 0.45;
      const lat = region.lat + Math.sin(angle) * distance;
      const lng = region.lng + Math.cos(angle) * distance;
      const extreme = ["Extremo", "Absoluto"].includes(creature.nivel_peligro);
      const marker = window.L.circleMarker([lat, lng], {
        radius: extreme ? 9 : 7,
        color: extreme ? "#ef4444" : "#34d399",
        weight: 2,
        fillColor: extreme ? "#7f1d1d" : "#064e3b",
        fillOpacity: 0.95,
      }).addTo(layer);
      markersRef.current.set(creature.id, marker);
      points.push([lat, lng]);
      const popup = document.createElement("div");
      popup.className = "font-mono min-w-[170px]";
      const title = document.createElement("div");
      title.className = "text-[11px] font-black uppercase leading-tight";
      title.textContent = creature.nombre;
      const meta = document.createElement("div");
      meta.className = "text-[8px] mt-2 text-emerald-700 uppercase tracking-widest";
      meta.textContent = `${region.name} // ${creature.nivel_peligro || "SIN NIVEL"}`;
      const button = document.createElement("button");
      button.className = "mt-3 w-full border border-emerald-700 py-2 text-[8px] font-black uppercase text-emerald-400 hover:bg-emerald-500 hover:text-black";
      button.textContent = "Abrir expediente";
      button.onclick = () => onOpen(creature);
      popup.append(title, meta, button);
      marker.bindPopup(popup);
    });
    boundsRef.current = points.length ? window.L.latLngBounds(points) : null;
    if (!focusId) fitAll(map);
  }, [creatures, onOpen]);

  // Al llegar desde un expediente, centrar su marcador y abrir su ficha.
  useEffect(() => {
    const map = mapRef.current;
    const marker = focusId && markersRef.current.get(focusId);
    if (!map || !marker) return;
    map.setView(marker.getLatLng(), 5);
    marker.openPopup();
  }, [focusId, creatures]);

  if (!window.L) {
    return <div className="atlas-map flex items-center justify-center text-[10px] uppercase tracking-widest text-emerald-700">Cargando cartografía...</div>;
  }
  return <div ref={mapContainerRef} className="atlas-map" aria-label="Mapa interactivo de procedencia cultural" />;
};

// --- APP PRINCIPAL ---
function App() {
  const [creatures, setCreatures] = useState([]);
  const [mythologyCatalog, setMythologyCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [bootDone, setBootDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingReport, setExportingReport] = useState(false);
  const [error, setError] = useState(null);
  const [view, setView] = useState("explorer");
  const [search, setSearch] = useState("");
  const [filterMito, setFilterMito] = useState("");
  const [filterAbility, setFilterAbility] = useState("");
  const [selectedCreature, setSelectedCreature] = useState(null);
  const [page, setPage] = useState(1);
  const [syncStatus, setSyncStatus] = useState("");
  const [declassPhase, setDeclassPhase] = useState(-1); // -1=none, 0=accessing, 1=revealed, 2=done(stamp faded)
  const [zoomImage, setZoomImage] = useState(null);
  const [atlasFocusId, setAtlasFocusId] = useState(null);
  const [toast, setToast] = useState(null);
  const [filterDanger, setFilterDanger] = useState("");
  const [sortBy, setSortBy] = useState("nombre");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [saveConfirm, setSaveConfirm] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUpdateKeyModal, setShowUpdateKeyModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const lovecraftCounter = useRef(0);
  const [corruptionActive, setCorruptionActive] = useState(false);
  const [themeCorrupted, setThemeCorrupted] = useState(() => {
    const saved = localStorage.getItem("eldritch_corruption");
    if (saved) {
      const today = new Date().toDateString();
      return saved === today;
    }
    return false;
  });
  const [rlyehActive, setRlyehActive] = useState(false);
  const [themeRlyeh, setThemeRlyeh] = useState(() => {
    const saved = localStorage.getItem("eldritch_rlyeh");
    if (saved) {
      const today = new Date().toDateString();
      return saved === today;
    }
    return false;
  });
  const logoTapCount = useRef(0);
  const logoTapTimer = useRef(null);
  const [logoTapFeedback, setLogoTapFeedback] = useState("");
  const swipeRef = useRef({ startX: 0, startY: 0 });

  // --- AMBIENT AUDIO STATE ---
  const ambientAudioRef = useRef(null);
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [showAudioPrompt, setShowAudioPrompt] = useState(false);
  const audioPromptShown = useRef(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const showToast = (message, type = "success") =>
    setToast({ message, type, key: Date.now() });

  // Config migrado a Supabase (ver supabaseClient.js)

  const [isEditing, setIsEditing] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  // Comprime la imagen en el navegador y la sube a Supabase Storage.
  const handleImageUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setImageUploading(true);
    try {
      const url = await supaUploadCreatureImage(
        file,
        isEditing ? formData.id : "",
      );
      setFormData((prev) => ({ ...prev, imagen_url: url }));
      showToast("📷 Imagen optimizada y subida");
    } catch (err) {
      showToast(`Error al subir imagen: ${err.message}`, "error");
    } finally {
      setImageUploading(false);
    }
  };
  const [formData, setFormData] = useState({
    id: "",
    nombre: "",
    imagen_url: "",
    origen: { cultura: [], mitologia: [], periodo: "" },
    ubicacion: { tipo: "cultural_origin", pais: "", region: "", lugar: "", latitud: "", longitud: "" },
    historia: "",
    descripcion_fisica: "",
    habilidades: [],
    nivel_peligro: "Insignificante",
    tags: [],
  });

  // --- LAYOUT ADAPTABLE ---
  // Las columnas coinciden con los breakpoints de .explorer-grid en CSS,
  // así cada página llena filas completas en cualquier monitor.
  const getGridLayout = () => {
    const w = window.innerWidth;
    if (w <= 640) return { cols: 2, mobile: true };
    if (w >= 2200) return { cols: 6, mobile: false };
    if (w >= 1700) return { cols: 5, mobile: false };
    if (w >= 1280) return { cols: 4, mobile: false };
    if (w >= 1024) return { cols: 3, mobile: false };
    return { cols: 2, mobile: false };
  };
  const [gridLayout, setGridLayout] = useState(getGridLayout);
  useEffect(() => {
    let frame = null;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = getGridLayout();
        setGridLayout((prev) =>
          prev.cols === next.cols && prev.mobile === next.mobile
            ? prev
            : next,
        );
      });
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  const isMobileLayout = gridLayout.mobile;
  const itemsPerPage = isMobileLayout
    ? 10
    : gridLayout.cols * (gridLayout.cols <= 3 ? 4 : 3);
  const explorerTopRef = useRef(null);

  // --- AUTO-FADE CLASIFICADO STAMP ---
  useEffect(() => {
    if (declassPhase === 1) {
      const timer = setTimeout(() => setDeclassPhase(2), 2000);
      return () => clearTimeout(timer);
    }
  }, [declassPhase]);

  // --- CARGAR DATOS (Supabase) ---
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSyncStatus("Sincronizando...");

      // 1. Cargar criaturas desde Supabase (JOINs relacionales)
      const data = await supaLoadCreatures();
      setCreatures(data);

      // 2. Cargar catálogo de mitologías directamente
      try {
        const myths = await supaLoadMythologies();
        setMythologyCatalog(myths);
      } catch (mythErr) {
        console.warn("Error cargando catálogo de mitologías:", mythErr);
      }

      setSyncStatus("Enlace_Supabase_Activo");

      // 2. Restaurar sesión activa de Supabase Auth
      try {
        const session = await supaGetSession();
        if (session && session.user) {
          const profile = await supaGetProfile(session.user.id);
          if (profile) {
            setCurrentUser(profile.username || session.user.email);
            setUserRole(profile.role_id);
          } else {
            setCurrentUser(session.user.email);
            setUserRole(3); // Default: Iniciado
          }
        }
      } catch (authErr) {
        console.warn("No hay sesión activa:", authErr);
      }
    } catch (err) {
      console.error("Error cargando datos:", err);
      setError(`ERROR_SUPABASE: ${err.message}`);
      setSyncStatus("Error_Conexión");
    } finally {
      setDataReady(true);
    }
  }, []);

  useEffect(() => {
    if (dataReady && bootDone) setLoading(false);
  }, [dataReady, bootDone]);

useEffect(() => {
  loadData();
}, [loadData]);

// Bloquea el documento detrás de pantallas de carga y expedientes.
// position: fixed evita el desplazamiento elástico de Safari en iOS.
useEffect(() => {
  const shouldLockScroll =
    loading ||
    selectedCreature !== null ||
    corruptionActive ||
    rlyehActive;

  if (!shouldLockScroll) return;

  const scrollY = window.scrollY;
  const previous = {
    overflow: document.body.style.overflow,
    position: document.body.style.position,
    top: document.body.style.top,
    width: document.body.style.width,
    overscroll: document.documentElement.style.overscrollBehavior,
  };

  document.body.style.overflow = "hidden";
  document.body.style.position = "fixed";
  document.body.style.top = `-${scrollY}px`;
  document.body.style.width = "100%";
  document.documentElement.style.overscrollBehavior = "none";

  return () => {
    document.body.style.overflow = previous.overflow;
    document.body.style.position = previous.position;
    document.body.style.top = previous.top;
    document.body.style.width = previous.width;
    document.documentElement.style.overscrollBehavior = previous.overscroll;
    window.scrollTo(0, scrollY);
  };
}, [
  loading,
  selectedCreature !== null,
  corruptionActive,
  rlyehActive,
]);

useEffect(() => {
  const goOnline = () => {
      setIsOnline(true);
      showToast("Conexión restaurada", "success");
    };
    const goOffline = () => {
      setIsOnline(false);
      showToast(
        "Modo sin conexión: los cambios están deshabilitados",
        "error",
      );
    };
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // --- PWA BACK BUTTON (HISTORY API) ---
  // Mantiene una entrada ficticia en el historial para interceptar el gesto
  // "atrás" del sistema y cerrar modales en lugar de salir de la app.
  const backGuardPushed = useRef(false);
  useEffect(() => {
    // Push una sola entrada centinela al montar la app
    if (!backGuardPushed.current) {
      // La entrada base queda sin #ID: así Atrás nunca reabre un expediente.
      const fullUrl = window.location.href;
      history.replaceState(history.state, "", window.location.pathname + window.location.search);
      history.pushState({ eldritchGuard: true }, "", fullUrl);
      backGuardPushed.current = true;
    }
  }, []);

  useEffect(() => {
    const onPopState = (e) => {
      // Determinar qué cerrar (prioridad: overlay más "encima")
      if (zoomImage) {
        setZoomImage(null);
      } else if (showExitConfirm) {
        setShowExitConfirm(false);
      } else if (deleteConfirm) {
        setDeleteConfirm(null);
      } else if (saveConfirm) {
        setSaveConfirm(false);
      } else if (showLogoutConfirm) {
        setShowLogoutConfirm(false);
      } else if (showUpdateKeyModal) {
        setShowUpdateKeyModal(false);
      } else if (showAuthModal) {
        setShowAuthModal(false);
      } else if (showSettingsModal) {
        setShowSettingsModal(false);
        setShowLogoutConfirm(false);
      } else if (showAudioPrompt) {
        setShowAudioPrompt(false);
      } else if (showMobileSearch) {
        setShowMobileSearch(false);
      } else if (selectedCreature) {
        setSelectedCreature(null);
        setDeclassPhase(-1);
      } else if (view === "editor" || view === "atlas") {
        setView("explorer");
        setShowMobileSearch(false);
      } else {
        // Nada abierto → mostrar diálogo de salida
        setShowExitConfirm(true);
      }
      // Re-push la entrada centinela para mantener la guardia activa
      history.pushState({ eldritchGuard: true }, "");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [
    zoomImage, showExitConfirm, deleteConfirm, saveConfirm,
    showLogoutConfirm, showUpdateKeyModal, showAuthModal,
    showSettingsModal, showAudioPrompt, showMobileSearch,
    selectedCreature, view,
  ]);

  // --- SUPABASE AUTH STATE LISTENER ---
  useEffect(() => {
    const {
      data: { subscription },
    } = window._supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "SIGNED_OUT") {
          setCurrentUser(null);
          setUserRole(null);
        } else if (event === "PASSWORD_RECOVERY") {
          // El usuario ha sido redirigido de vuelta con el token de recuperación en la URL
          setShowUpdateKeyModal(true);
        }
      },
    );
    return () => subscription.unsubscribe();
  }, []);

  // --- AMBIENT AUDIO SYSTEM ---
  // Initializes <audio> element once and manages user preference via localStorage.
  // On first visit: show a themed prompt. On subsequent visits: auto-play on first interaction.
  useEffect(() => {
    if (!ambientAudioRef.current) {
      const audio = new Audio("./assets/audio/VHS.mp3");
      audio.loop = false;
      audio.volume = 0.15;
      audio.preload = "auto";
      audio.playsInline = true;
      audio.setAttribute("playsinline", "");
      audio.setAttribute("webkit-playsinline", "");

      // Seamless loop via crossfade: start a clone before the track ends
      const CROSSFADE_TIME = 2; // seconds before end to start fading
      let crossfading = false;

      audio.addEventListener("timeupdate", () => {
        if (
          !crossfading &&
          audio.duration &&
          audio.currentTime > audio.duration - CROSSFADE_TIME
        ) {
          crossfading = true;
          // Create a clone that starts from 0
          const clone = audio.cloneNode();
          clone.volume = 0;
          clone.play().catch(() => {});

          // Fade out current, fade in clone
          const fadeSteps = 20;
          const fadeInterval = (CROSSFADE_TIME * 1000) / fadeSteps;
          let step = 0;
          const targetVol = audio.volume;
          const fader = setInterval(() => {
            step++;
            const progress = step / fadeSteps;
            clone.volume = targetVol * progress;
            audio.volume = targetVol * (1 - progress);
            if (step >= fadeSteps) {
              clearInterval(fader);
              audio.pause();
              audio.currentTime = 0;
              audio.volume = targetVol;
              // Swap: clone becomes the main audio
              ambientAudioRef.current = clone;
              crossfading = false;
              // Attach the same crossfade logic to clone
              let cloneCrossfading = false;
              clone.addEventListener(
                "timeupdate",
                function cloneHandler() {
                  if (
                    !cloneCrossfading &&
                    clone.duration &&
                    clone.currentTime > clone.duration - CROSSFADE_TIME
                  ) {
                    cloneCrossfading = true;
                    clone.removeEventListener("timeupdate", cloneHandler);
                    // Restart original
                    audio.currentTime = 0;
                    audio.volume = 0;
                    audio.play().catch(() => {});
                    let s2 = 0;
                    const f2 = setInterval(() => {
                      s2++;
                      const p2 = s2 / fadeSteps;
                      audio.volume = targetVol * p2;
                      clone.volume = targetVol * (1 - p2);
                      if (s2 >= fadeSteps) {
                        clearInterval(f2);
                        clone.pause();
                        clone.currentTime = 0;
                        clone.volume = targetVol;
                        ambientAudioRef.current = audio;
                        crossfading = false;
                      }
                    }, fadeInterval);
                  }
                },
              );
            }
          }, fadeInterval);
        }
      });

      ambientAudioRef.current = audio;
    }

    const pref = localStorage.getItem("eldritch_ambient_audio");

    if (pref === "enabled") {
      // User previously accepted — auto-play on first interaction
      const autoStart = () => {
        if (ambientAudioRef.current && ambientAudioRef.current.paused) {
          ambientAudioRef.current
            .play()
            .then(() => {
              setAmbientPlaying(true);
            })
            .catch(() => {});
        }
        document.removeEventListener("click", autoStart, true);
        document.removeEventListener("touchstart", autoStart, true);
      };
      document.addEventListener("click", autoStart, true);
      document.addEventListener("touchstart", autoStart, true);
      return () => {
        document.removeEventListener("click", autoStart, true);
        document.removeEventListener("touchstart", autoStart, true);
      };
    } else if (pref !== "disabled" && !audioPromptShown.current) {
      // First visit (no preference set) — show prompt after app loads
      if (!loading) {
        audioPromptShown.current = true;
        setShowAudioPrompt(true);
      }
    }
  }, [loading]);

  const startAmbientAudio = () => {
    const audio = ambientAudioRef.current;
    if (!audio) return;
    if (audio.ended) audio.currentTime = 0;
    audio.muted = false;
    audio
      .play()
      .then(() => {
        setAmbientPlaying(true);
        localStorage.setItem("eldritch_ambient_audio", "enabled");
      })
      .catch(() => {
        setAmbientPlaying(false);
        showToast("El navegador bloqueó el audio. Vuelve a pulsar Activar.", "error");
      });
  };

  const handleAudioAccept = () => {
    setShowAudioPrompt(false);
    startAmbientAudio();
  };

  const handleAudioDecline = () => {
    localStorage.setItem("eldritch_ambient_audio", "disabled");
    setShowAudioPrompt(false);
  };

  const toggleAmbientAudio = () => {
    if (!ambientAudioRef.current) return;
    if (ambientPlaying) {
      ambientAudioRef.current.pause();
      setAmbientPlaying(false);
      localStorage.setItem("eldritch_ambient_audio", "disabled");
    } else {
      startAmbientAudio();
    }
  };

  // --- PAUSE AUDIO WHEN TAB IS NOT VISIBLE ---
  const wasPlayingBeforeHidden = useRef(false);
  useEffect(() => {
    const handleVisibility = () => {
      if (!ambientAudioRef.current) return;
      if (document.hidden) {
        // Tab lost focus — remember state and pause
        wasPlayingBeforeHidden.current = ambientPlaying;
        if (!ambientAudioRef.current.paused) {
          ambientAudioRef.current.pause();
        }
      } else {
        // Tab regained focus — resume only if it was playing before
        if (wasPlayingBeforeHidden.current) {
          ambientAudioRef.current.play().catch(() => {});
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [ambientPlaying]);

  // --- EASTER EGG: KONAMI CODE (Desktop) ---
  useEffect(() => {
    const konamiSequence = [
      "ArrowUp",
      "ArrowUp",
      "ArrowDown",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowLeft",
      "ArrowRight",
      "b",
      "a",
    ];
    let konamiIndex = 0;
    const handleKeyDown = (e) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === konamiSequence[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiSequence.length) {
          konamiIndex = 0;
          if (!rlyehActive) {
            // Deactivate corruption theme if active, R'lyeh takes over
            if (themeCorrupted) {
              setThemeCorrupted(false);
              localStorage.removeItem("eldritch_corruption");
            }
            setRlyehActive(true);
          }
        }
      } else {
        konamiIndex = key === konamiSequence[0] ? 1 : 0;
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [rlyehActive, themeCorrupted]);

  // --- EASTER EGG: LOGO TAP (Mobile) ---
  const handleLogoTap = () => {
    if (rlyehActive) return;
    logoTapCount.current += 1;
    clearTimeout(logoTapTimer.current);

    // Visual feedback at thresholds
    if (logoTapCount.current >= 5) {
      setLogoTapFeedback("logo-tap-critical");
    } else if (logoTapCount.current >= 3) {
      setLogoTapFeedback("logo-tap-warning");
    } else {
      setLogoTapFeedback("logo-tap-feedback");
    }
    setTimeout(() => setLogoTapFeedback(""), 200);

    if (logoTapCount.current >= 7) {
      logoTapCount.current = 0;
      // Deactivate corruption theme if active, R'lyeh takes over
      if (themeCorrupted) {
        setThemeCorrupted(false);
        localStorage.removeItem("eldritch_corruption");
      }
      setRlyehActive(true);
      return;
    }
    // Reset counter after 3 seconds of inactivity
    logoTapTimer.current = setTimeout(() => {
      logoTapCount.current = 0;
    }, 3000);
  };

  // --- GUARD: redirect from editor if not authed ---
  useEffect(() => {
    if (!currentUser && view === "editor") setView("explorer");
  }, [currentUser, view]);

  // --- AUTH HANDLERS (Supabase Auth) ---
  const handleAuthLogin = async (email, password) => {
    try {
      const data = await supaLogin(email, password);
      if (data.user) {
        const profile = await supaGetProfile(data.user.id);
        setCurrentUser(profile ? profile.username || email : email);
        setUserRole(profile ? profile.role_id : 3);
        setShowAuthModal(false);
        showToast(`✅ Bienvenido, ${profile ? profile.username : email}`);
        return { success: true };
      }
      return { success: false, error: "No se pudo iniciar sesión" };
    } catch (err) {
      return {
        success: false,
        error: err.message || "Credenciales inválidas",
      };
    }
  };

  const handleAuthRegister = async (email, username, password) => {
    try {
      const data = await supaSignup(email, password, username);
      if (data.user && !data.session) {
        // Email confirmation required
        return { success: true };
      }
      if (data.session) {
        // Auto-confirmed (email confirmation disabled)
        const profile = await supaGetProfile(data.user.id);
        setCurrentUser(profile ? profile.username || email : username);
        setUserRole(profile ? profile.role_id : 3);
        setShowAuthModal(false);
        showToast(`✅ Cuenta creada: ${username}`);
      }
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err.message || "Error al registrar",
      };
    }
  };

  const handleLogout = async () => {
    try {
      await supaLogout();
    } catch (e) {
      console.warn(e);
    }
    setCurrentUser(null);
    setUserRole(null);
    setShowSettingsModal(false);
    setShowLogoutConfirm(false);
    if (view === "editor") setView("explorer");
    showToast("Sesión cerrada", "info");
  };

  // --- GUARDAR CRIATURA (Supabase) ---
  const handleSave = (e) => {
    e.preventDefault();
    if (!navigator.onLine) {
      showToast(
        "FUNCIONES DESHABILITADAS POR FALTA DE CONEXIÓN",
        "error",
      );
      return;
    }
    setSaveConfirm(true);
  };

  const confirmSave = async () => {
    setSaveConfirm(false);
    setSaving(true);
    try {
      await supaUpsertCreature(formData, isEditing, currentUser);
      // Recargar datos desde Supabase
      const data = await supaLoadCreatures();
      setCreatures(data);
      setView("explorer");
      setIsEditing(false);
      setSyncStatus("Enlace_Supabase_Activo");
      showToast(
        isEditing
          ? "✅ Registro actualizado"
          : "✅ Nuevo registro creado",
      );
    } catch (err) {
      showToast(`Error: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  // --- ELIMINAR (Supabase) ---
  const handleDelete = (id) => {
    if (!navigator.onLine) {
      showToast(
        "FUNCIONES DESHABILITADAS POR FALTA DE CONEXIÓN",
        "error",
      );
      return;
    }
    const creature = creatures.find((c) => c.id === id);
    setDeleteConfirm(creature);
  };
  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    const id = deleteConfirm.id;
    setDeleteConfirm(null);
    setSaving(true);
    try {
      await supaDeleteCreature(id);
      const data = await supaLoadCreatures();
      setCreatures(data);
      setSelectedCreature(null);
      setSyncStatus("Enlace_Supabase_Activo");
      showToast("🗑️ Registro eliminado");
    } catch (err) {
      showToast(`Error: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  // --- ABRIR EDITOR ---
  const openEditor = (creature = null) => {
    if (creature) {
      const toArr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
      setFormData({
        ...creature,
        origen: {
          cultura: toArr(creature.origen?.cultura),
          mitologia: toArr(creature.origen?.mitologia),
          periodo: creature.origen?.periodo || "",
        },
        ubicacion: {
          tipo: creature.ubicacion?.tipo || "cultural_origin",
          pais: creature.ubicacion?.pais || "",
          region: creature.ubicacion?.region || "",
          lugar: creature.ubicacion?.lugar || "",
          latitud: creature.ubicacion?.latitud ?? "",
          longitud: creature.ubicacion?.longitud ?? "",
        },
        habilidades: creature.habilidades || [],
        tags: creature.tags || [],
      });
      setIsEditing(true);
    } else {
      setFormData({
        nombre: "",
        imagen_url: "",
        origen: { cultura: [], mitologia: [], periodo: "" },
        ubicacion: { tipo: "cultural_origin", pais: "", region: "", lugar: "", latitud: "", longitud: "" },
        historia: "",
        descripcion_fisica: "",
        habilidades: [],
        nivel_peligro: "Insignificante",
        tags: [],
      });
      setIsEditing(false);
    }
    setView("editor");
    setSelectedCreature(null);
  };

  // --- RECARGAR DESDE SUPABASE ---
  const manualReload = async () => {
    setSaving(true);
    setSyncStatus("Recargando...");
    try {
      const data = await supaLoadCreatures();
      setCreatures(data);
      setSyncStatus("Enlace_Supabase_Activo");
      showToast(`✅ ${data.length} criaturas cargadas`);
    } catch (err) {
      showToast(`Error: ${err.message}`, "error");
      setSyncStatus("Error_Conexión");
    } finally {
      setSaving(false);
    }
  };

  // --- CATÁLOGO DE MITOLOGÍAS ---
  const allMythologies = useMemo(() => {
    // Usar catálogo directo de Supabase si está disponible
    if (mythologyCatalog.length > 0) return mythologyCatalog;
    // Fallback: extraer de las criaturas cargadas
    const set = new Set();
    creatures.forEach((c) => {
      if (c.status === "deleted") return;
      const m = c.origen?.mitologia;
      if (Array.isArray(m)) m.forEach((v) => v && set.add(v));
      else if (m) set.add(m);
    });
    return [...set].sort();
  }, [creatures, mythologyCatalog]);

  const allAbilities = useMemo(() => {
    const abilities = new Set();
    creatures.forEach((creature) => {
      (creature.habilidades || []).forEach((ability) => {
        const name = abilityName(ability);
        if (name) abilities.add(name);
      });
    });
    return [...abilities].sort((a, b) => a.localeCompare(b));
  }, [creatures]);

  const exportCreatureReport = async (creature) => {
    if (!window.jspdf?.jsPDF) {
      showToast("El generador de PDF no está disponible. Recarga la aplicación.", "error");
      return;
    }

    setExportingReport(true);
    try {
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 16;
      let pageNumber = 1;
      let y = 32;

      const toArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);
      const richTextBlocks = (value) => {
        const documentFragment = new DOMParser().parseFromString(
          sanitizeRichText(value || ""),
          "text/html",
        );
        const textWithBreaks = (node) => {
          if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
          if (node.nodeName === "BR") return "\n";
          return Array.from(node.childNodes).map(textWithBreaks).join("");
        };
        const blocks = [];
        Array.from(documentFragment.body.childNodes).forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            textWithBreaks(node).split(/\n+/).forEach((text) => {
              if (text.trim()) blocks.push({ text: text.trim() });
            });
            return;
          }
          if (node.nodeName === "UL" || node.nodeName === "OL") {
            Array.from(node.children).forEach((item, index) => {
              const text = textWithBreaks(item).trim();
              if (text) blocks.push({ text, prefix: node.nodeName === "OL" ? `${index + 1}. ` : "• " });
            });
            return;
          }
          const text = textWithBreaks(node).trim();
          if (text) blocks.push({ text, prefix: node.nodeName === "BLOCKQUOTE" ? "> " : "" });
        });
        return blocks.length ? blocks : [{ text: "Sin datos registrados." }];
      };
      const loadReportImage = async (source) => {
        if (!source) return null;
        const imageSources = [source];
        if (/^https?:\/\//i.test(source)) {
          const remotePath = source.replace(/^https?:\/\//i, "");
          imageSources.push(
            `https://images.weserv.nl/?url=${encodeURIComponent(remotePath)}&output=jpg&q=90`,
          );
        }

        for (const imageSource of imageSources) {
          try {
            const response = await fetch(imageSource);
            if (!response.ok) continue;
            const blob = await response.blob();
            if (!/^image\/(png|jpeg|jpg)$/i.test(blob.type)) continue;
            const dataUrl = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
            const dimensions = await new Promise((resolve, reject) => {
              const image = new Image();
              image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
              image.onerror = reject;
              image.src = dataUrl;
            });
            return {
              dataUrl,
              format: /png/i.test(blob.type) ? "PNG" : "JPEG",
              ...dimensions,
            };
          } catch (_error) {
            // Probar la siguiente fuente, incluido el proxy de imágenes.
          }
        }
        return null;
      };
      const reportImage = await loadReportImage(creature.imagen_url);
      const imageWasUnavailable = Boolean(creature.imagen_url) && !reportImage;
      const drawFrame = () => {
        pdf.setFillColor(2, 9, 7);
        pdf.rect(0, 0, pageWidth, pageHeight, "F");
        pdf.setDrawColor(16, 185, 129);
        pdf.setLineWidth(0.4);
        pdf.rect(7, 7, pageWidth - 14, pageHeight - 14);
        pdf.setFillColor(4, 43, 34);
        pdf.rect(7, 7, pageWidth - 14, 18, "F");
        pdf.setTextColor(110, 231, 183);
        pdf.setFont("courier", "bold");
        pdf.setFontSize(9);
        pdf.text("ELDRITCH DOSSIER // ARCHIVO CLASIFICADO", margin, 18);
        pdf.setFontSize(7);
        pdf.text(`EXPEDIENTE: ${creature.id || "S/N"}`, pageWidth - margin, 14, { align: "right" });
        pdf.text(`PÁGINA ${pageNumber}`, pageWidth - margin, pageHeight - 12, { align: "right" });
        pdf.setTextColor(52, 211, 153);
        pdf.text("ACCESO RESTRINGIDO - COPIA DE CONSULTA", margin, pageHeight - 12);
      };
      const nextPage = () => {
        pdf.addPage();
        pageNumber += 1;
        drawFrame();
        y = 34;
      };
      const ensureSpace = (height) => {
        if (y + height > pageHeight - 22) nextPage();
      };
      const startSection = (title) => {
        ensureSpace(13);
        pdf.setTextColor(52, 211, 153);
        pdf.setFont("courier", "bold");
        pdf.setFontSize(8);
        pdf.text(title.toUpperCase(), margin, y);
        y += 5;
        pdf.setDrawColor(6, 95, 70);
        pdf.line(margin, y, pageWidth - margin, y);
        y += 5;
      };
      const addParagraph = (text, prefix = "") => {
        pdf.setFont("courier", "normal");
        pdf.setFontSize(8.5);
        pdf.setTextColor(209, 250, 229);
        const indentation = prefix ? 5 : 0;
        const lines = pdf.splitTextToSize(text, pageWidth - margin * 2 - indentation);
        lines.forEach((line, index) => {
          ensureSpace(5);
          pdf.text(`${index === 0 ? prefix : ""}${line}`, margin + (index > 0 ? indentation : 0), y);
          y += 4.7;
        });
        y += 2.5;
      };
      const addSection = (title, value) => {
        startSection(title);
        addParagraph(value);
        y += 2.5;
      };
      const addRichTextSection = (title, blocks) => {
        startSection(title);
        blocks.forEach(({ text, prefix = "" }) => addParagraph(text, prefix));
        y += 5;
      };

      drawFrame();
      pdf.setTextColor(255, 255, 255);
      pdf.setFont("courier", "bold");
      pdf.setFontSize(reportImage ? 30 : 26);
      const imageWidth = 78;
      const imageY = 32;
      const imageHeight = reportImage
        ? Math.min(78, Math.max(50, imageWidth * reportImage.height / reportImage.width))
        : 0;
      const titleWidth = reportImage ? pageWidth - margin * 2 - imageWidth - 10 : pageWidth - margin * 2;
      const titleLines = pdf.splitTextToSize(
        (creature.nombre || "ENTIDAD SIN IDENTIFICAR").toUpperCase(),
        titleWidth,
      );
      const titleLineHeight = 10;
      const titleY = reportImage
        ? imageY + Math.max(7, (imageHeight - titleLines.length * titleLineHeight) / 2 + 7)
        : y;
      pdf.text(titleLines, margin, titleY);
      y = titleY + titleLines.length * titleLineHeight + 4;
      if (reportImage) {
        pdf.addImage(
          reportImage.dataUrl,
          reportImage.format,
          pageWidth - margin - imageWidth,
          imageY,
          imageWidth,
          imageHeight,
        );
        y = Math.max(y, imageY + imageHeight + 9);
      }
      pdf.setFillColor(16, 185, 129);
      pdf.rect(margin, y, pageWidth - margin * 2, 7, "F");
      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(8);
      pdf.text(`NIVEL DE PELIGRO: ${(creature.nivel_peligro || "NO CLASIFICADO").toUpperCase()}`, margin + 3, y + 4.7);
      y += 16;

      addSection("Ficha de clasificación", [
        `Cultura: ${toArray(creature.origen?.cultura).join(", ") || "Sin datos"}`,
        `Mitología: ${toArray(creature.origen?.mitologia).join(", ") || "Sin datos"}`,
        `Período: ${creature.origen?.periodo || "Sin datos"}`,
        `Ubicación: ${[creature.ubicacion?.lugar, creature.ubicacion?.region, creature.ubicacion?.pais].filter(Boolean).join(", ") || "Sin datos"}`,
        `Generado: ${new Date().toLocaleString("es-MX")}`,
      ].join("\n"));
      addRichTextSection("Bitácora de origen", richTextBlocks(creature.historia));
      addRichTextSection("Análisis morfológico", richTextBlocks(creature.descripcion_fisica));
      addRichTextSection(
        "Habilidades registradas",
        toArray(creature.habilidades).length
          ? toArray(creature.habilidades).map((ability) => ({ text: ability, prefix: "• " }))
          : [{ text: "Sin habilidades registradas." }],
      );
      addSection("Etiquetas", toArray(creature.tags).map((tag) => `#${tag}`).join(" ") || "Sin etiquetas registradas.");

      const safeName = (creature.nombre || creature.id || "expediente")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/(^-|-$)/g, "")
        .toLowerCase();
      pdf.save(`expediente-clasificado-${safeName}.pdf`);
      showToast(
        imageWasUnavailable
          ? "Informe generado sin imagen: la URL no permite su descarga."
          : "Informe PDF generado",
        imageWasUnavailable ? "info" : "success",
      );
    } catch (error) {
      console.error("No se pudo generar el informe PDF", error);
      showToast("No se pudo generar el informe PDF", "error");
    } finally {
      setExportingReport(false);
    }
  };

  // --- FILTRO Y ORDENAMIENTO ---
  const dangerOrder = {
    Insignificante: 1,
    Inofensivo: 2,
    Neutral: 3,
    Bajo: 4,
    Medio: 5,
    Alto: 6,
    "Muy Alto": 7,
    Extremo: 8,
    Absoluto: 9,
  };

  const filtered = useMemo(() => {
    let result = creatures.filter((c) => {
      if (c.status === "deleted") return false;
      if (search) {
        const m = c.origen?.mitologia;
        const mythologies = Array.isArray(m) ? m : m ? [m] : [];
        const searchableContent = [
          c.id,
          c.nombre,
          ...mythologies,
          ...(c.habilidades || []),
          ...(c.tags || []),
        ]
          .filter(Boolean)
          .join(" ");
        // Sin acentos ni mayúsculas: "ahuizotl" encuentra "Ahuízotl".
        const fold = (v) => String(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        if (!fold(searchableContent).includes(fold(search.trim()))) return false;
      }
      if (filterMito) {
        const m = c.origen?.mitologia;
        const arr = Array.isArray(m) ? m : m ? [m] : [];
        if (!arr.some((v) => v === filterMito)) return false;
      }
      if (filterDanger && c.nivel_peligro !== filterDanger) return false;
      if (
        filterAbility.trim() &&
        !(c.habilidades || []).some((ability) =>
          foldText(abilityName(ability)).includes(foldText(filterAbility.trim())),
        )
      )
        return false;
      return true;
    });
    // Sort
    result.sort((a, b) => {
      if (sortBy === "nombre")
        return (a.nombre || "").localeCompare(b.nombre || "");
      if (sortBy === "reciente")
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      if (sortBy === "antiguo")
        return new Date(a.created_at || 0) - new Date(b.created_at || 0);
      if (sortBy === "peligro_asc")
        return (
          (dangerOrder[a.nivel_peligro] || 0) -
          (dangerOrder[b.nivel_peligro] || 0)
        );
      if (sortBy === "peligro_desc")
        return (
          (dangerOrder[b.nivel_peligro] || 0) -
          (dangerOrder[a.nivel_peligro] || 0)
        );
      return 0;
    });
    return result;
  }, [creatures, search, filterMito, filterDanger, filterAbility, sortBy]);

  // En móvil se acumulan resultados ("cargar más"); en escritorio se pagina.
  const currentItems = isMobileLayout
    ? filtered.slice(0, page * itemsPerPage)
    : filtered.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / itemsPerPage),
  );
  const remainingItems = Math.max(
    0,
    filtered.length - currentItems.length,
  );

  // Si cambia el tamaño de página (resize) no dejar una página vacía.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const goToPage = (nextPage) => {
    setPage(nextPage);
    const top = explorerTopRef.current;
    if (top) {
      const headerOffset = 96;
      const y =
        top.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }
  };

  const DANGER_LEVELS = [
    "Insignificante",
    "Inofensivo",
    "Neutral",
    "Bajo",
    "Medio",
    "Alto",
    "Muy Alto",
    "Extremo",
    "Absoluto",
  ];
  const dangerCounts = useMemo(() => {
    const counts = {};
    creatures.forEach((c) => {
      counts[c.nivel_peligro] = (counts[c.nivel_peligro] || 0) + 1;
    });
    return counts;
  }, [creatures]);

  const activeFilterCount =
    (filterMito ? 1 : 0) +
    (filterDanger ? 1 : 0) +
    (filterAbility.trim() ? 1 : 0);
  const clearAllFilters = () => {
    setSearch("");
    setFilterMito("");
    setFilterDanger("");
    setFilterAbility("");
    setPage(1);
  };

  // Al cambiar de expediente (anterior/siguiente) empezar desde arriba.
  useEffect(() => {
    if (!selectedCreature) return;
    document
      .querySelectorAll(".dossier-modal, .dossier-modal-body")
      .forEach((el) => el.scrollTo({ top: 0 }));
  }, [selectedCreature?.id]);

  // --- SWIPE NAVIGATION ---
  const navigateCreature = (dir) => {
    if (!selectedCreature) return;
    const idx = filtered.findIndex((c) => c.id === selectedCreature.id);
    if (idx === -1) return;
    const next =
      dir === "next"
        ? filtered[(idx + 1) % filtered.length]
        : filtered[(idx - 1 + filtered.length) % filtered.length];
    setDeclassPhase(0);
    setSelectedCreature(next);
  };
  const openAtlasCreature = useCallback((creature) => {
    setDeclassPhase(0);
    setSelectedCreature(creature);
  }, []);

  // --- ENLACE POR EXPEDIENTE (#ID) ---
  // La dirección refleja el expediente abierto, para poder compartirlo.
  // Se usa replaceState para no romper la guardia del botón Atrás.
  const openFromHash = useCallback(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const target = creatures.find((c) => c.id === id && c.status !== "deleted");
    if (target && target.id !== selectedCreature?.id) {
      setView("explorer");
      setDeclassPhase(0);
      setSelectedCreature(target);
    }
  }, [creatures, selectedCreature?.id]);

  const hashChecked = useRef(false);
  useEffect(() => {
    if (hashChecked.current || !dataReady || !creatures.length) return;
    hashChecked.current = true;
    openFromHash();
  }, [dataReady, creatures, openFromHash]);

  useEffect(() => {
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [openFromHash]);

  useEffect(() => {
    if (!hashChecked.current) return;
    const wanted = selectedCreature ? `#${encodeURIComponent(selectedCreature.id)}` : "";
    if (window.location.hash === wanted) return;
    const url = window.location.pathname + window.location.search + wanted;
    history.replaceState(history.state, "", url);
  }, [selectedCreature?.id]);

  useEffect(() => {
    if (view !== "atlas") setAtlasFocusId(null);
  }, [view]);

  // --- ESCAPE CIERRA LA IMAGEN AMPLIADA O EL EXPEDIENTE ---
  useEffect(() => {
    const onKey = (e) => {
      // Flechas: anterior/siguiente con un expediente abierto (no mientras se escribe).
      if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && selectedCreature && !zoomImage && declassPhase !== 0) {
        const tag = (e.target && e.target.tagName) || "";
        if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.target.isContentEditable) return;
        navigateCreature(e.key === "ArrowLeft" ? "prev" : "next");
        return;
      }
      if (e.key !== "Escape") return;
      if (zoomImage) {
        setZoomImage(null);
      } else if (selectedCreature) {
        setSelectedCreature(null);
        setDeclassPhase(-1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoomImage, selectedCreature, declassPhase, filtered]);
  const handleSwipeStart = (e) => {
    const t = e.touches[0];
    swipeRef.current = { startX: t.clientX, startY: t.clientY };
  };
  const handleSwipeEnd = (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - swipeRef.current.startX;
    const dy = t.clientY - swipeRef.current.startY;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) navigateCreature("next");
      else navigateCreature("prev");
    }
  };

  // --- EASTER EGG: CORRUPTION OVERLAY ---
  const CorruptionOverlay = () => {
    const audioRef = useRef(null);

    useEffect(() => {
      const audio = new Audio("./assets/audio/Interferencia.mp3");
      audio.volume = 0.7;
      audioRef.current = audio;

      const handleEnded = () => {
        setCorruptionActive(false);
        // Deactivate R'lyeh theme if active, corruption takes over
        if (themeRlyeh) {
          setThemeRlyeh(false);
          localStorage.removeItem("eldritch_rlyeh");
        }
        setThemeCorrupted(true);
        localStorage.setItem(
          "eldritch_corruption",
          new Date().toDateString(),
        );
        // Open Nyarlathotep
        const nyar = creatures.find(
          (c) =>
            c.nombre && c.nombre.toLowerCase().includes("nyarlathotep"),
        );
        if (nyar) {
          setDeclassPhase(0);
          setSelectedCreature(nyar);
        }
      };

      audio.addEventListener("ended", handleEnded);
      audio.play().catch(() => {
        // If autoplay blocked, fallback to timeout
        setTimeout(handleEnded, 5000);
      });

      return () => {
        audio.removeEventListener("ended", handleEnded);
        audio.pause();
        audio.currentTime = 0;
      };
    }, []);

    return (
      <div className="corruption-overlay">
        <div className="corruption-glitch-layer"></div>
        <div className="corruption-flash"></div>
        <div className="corruption-scan-bar"></div>
        <div className="corruption-msg">
          <div
            className="msg-line text-[10px] text-gray-700 font-black uppercase tracking-[0.6em] mb-6"
            style={{ animationDelay: "0.3s", animationDuration: "4.5s" }}
          >
            [ ADVERTENCIA_CRÍTICA ]
          </div>
          <div
            className="msg-line text-2xl md:text-4xl font-black uppercase italic text-gray-400 mb-4"
            style={{ animationDelay: "0.8s", animationDuration: "3.5s" }}
          >
            ÉL TAMBIÉN TE OBSERVA
          </div>
          <div
            className="msg-line text-[10px] text-gray-600 font-black uppercase tracking-[0.4em] leading-relaxed"
            style={{ animationDelay: "1.5s", animationDuration: "3s" }}
          >
            Has mirado demasiado tiempo al abismo...
            <br />y algo ha notado tu presencia.
          </div>
          <div
            className="msg-line text-[9px] text-gray-800 font-black uppercase tracking-[0.8em] mt-8"
            style={{ animationDelay: "2.5s", animationDuration: "2.5s" }}
          >
            El Caos Reptante sabe tu nombre.
          </div>
        </div>
      </div>
    );
  };

  // --- EASTER EGG: R'LYEH OVERLAY ---
  const RlyehOverlay = () => {
    const audioRef = useRef(null);

    useEffect(() => {
      // Play Tormenta.mp3
      const audio = new Audio("./assets/audio/Tormenta.mp3");
      audio.volume = 0.7;
      audioRef.current = audio;

      const MIN_DISPLAY_MS = 8000; // Minimum time to keep overlay visible for reading
      const startTime = Date.now();
      let dismissed = false;

      const handleDismiss = () => {
        if (dismissed) return;
        dismissed = true;
        setRlyehActive(false);
        setThemeRlyeh(true);
        localStorage.setItem("eldritch_rlyeh", new Date().toDateString());
        // Open Cthulhu if exists
        const cthulhu = creatures.find(
          (c) => c.nombre && c.nombre.toLowerCase().includes("cthulhu"),
        );
        if (cthulhu) {
          setDeclassPhase(0);
          setSelectedCreature(cthulhu);
        }
      };

      const handleEnded = () => {
        // If audio ends before minimum display time, wait the remainder
        const elapsed = Date.now() - startTime;
        const remaining = MIN_DISPLAY_MS - elapsed;
        if (remaining > 0) {
          setTimeout(handleDismiss, remaining);
        } else {
          handleDismiss();
        }
      };

      audio.addEventListener("ended", handleEnded);
      audio.play().catch(() => {
        // If autoplay blocked, fallback to minimum display timeout
        setTimeout(handleDismiss, MIN_DISPLAY_MS);
      });

      // Safety fallback: always dismiss after max time
      const safetyTimer = setTimeout(handleDismiss, 12000);

      return () => {
        clearTimeout(safetyTimer);
        audio.removeEventListener("ended", handleEnded);
        audio.pause();
        audio.currentTime = 0;
      };
    }, []);

    return (
      <div className="rlyeh-overlay">
        <div className="rlyeh-water"></div>
        <div className="rlyeh-sonar"></div>
        <div className="rlyeh-sonar"></div>
        <div className="rlyeh-sonar"></div>
        <div className="rlyeh-symbols">⍜ ⎊ ⏣ ⏥</div>
        <div className="rlyeh-msg">
          <div
            className="rlyeh-line text-[10px] text-cyan-900 font-black uppercase tracking-[0.6em] mb-6"
            style={{ animationDelay: "0.3s" }}
          >
            [ SEÑAL_SUBMARINA_INTERCEPTADA ]
          </div>
          <div
            className="rlyeh-line text-[9px] text-cyan-700 font-black uppercase tracking-[0.4em] mb-8"
            style={{ animationDelay: "1s" }}
          >
            Coordenadas: 47°9'S 126°43'W // Profundidad: ████ m
          </div>
          <div
            className="rlyeh-line text-xl md:text-3xl font-black uppercase italic text-cyan-400 mb-4"
            style={{ animationDelay: "2s" }}
          >
            "Ph'nglui mglw'nafh Cthulhu
            <br />
            R'lyeh wgah'nagl fhtagn"
          </div>
          <div
            className="rlyeh-line text-[10px] text-cyan-600 font-black uppercase tracking-[0.3em] leading-relaxed mb-6"
            style={{ animationDelay: "3.2s" }}
          >
            "En su morada de R'lyeh, el muerto Cthulhu
            <br />
            espera soñando."
          </div>
          <div
            className="rlyeh-line text-[9px] text-cyan-800 font-black uppercase tracking-[0.8em] mt-4"
            style={{ animationDelay: "4.5s" }}
          >
            Algo despierta en las profundidades...
          </div>
        </div>
      </div>
    );
  };

// --- LOADING SCREEN ---
if (loading)
  return (
    <div className={themeRlyeh ? "theme-rlyeh" : themeCorrupted ? "theme-corrupted" : ""}>
      <TerminalBoot onComplete={() => setBootDone(true)} />
    </div>
  );

  // --- RENDER ---
  return (
    <div
      className={`app-root min-h-screen relative pb-20 ${themeRlyeh ? "theme-rlyeh" : themeCorrupted ? "theme-corrupted" : ""}`}
    >
      {corruptionActive && <CorruptionOverlay />}
      {rlyehActive && <RlyehOverlay />}
      <header className="app-header relative z-[110] pt-8 pb-5 border-b border-emerald-900/40 px-6 bg-black/60 backdrop-blur-md">
        <div className="header-inner mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div
            onClick={() => {
              handleLogoTap();
              setView("explorer");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleLogoTap();
                setView("explorer");
              }
            }}
            role="button"
            tabIndex="0"
            aria-label="Volver al explorador"
            className={`cursor-pointer text-center md:text-left ${logoTapFeedback}`}
          >
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase italic leading-none">
              <GlitchText>ELDRITCH DOSSIER</GlitchText>
            </h1>
            <p className="text-[9px] text-emerald-800 mt-2 tracking-[0.4em] font-black uppercase leading-none">
              Terminal_Eldritch_Dossier
            </p>
          </div>
          <div className="header-actions flex items-center gap-3">
            <button
              onClick={() => setView("explorer")}
              className={`px-4 py-2 border text-[10px] font-bold uppercase flex items-center gap-2 transition-all ${view === "explorer" ? "bg-emerald-500 text-black border-emerald-500" : "border-emerald-900 text-emerald-900 hover:text-emerald-500"}`}
            >
              <Icon name="database" /> Explorar
            </button>
            <button
              onClick={() => setView("atlas")}
              className={`px-4 py-2 border text-[10px] font-bold uppercase flex items-center gap-2 transition-all ${view === "atlas" ? "bg-emerald-500 text-black border-emerald-500" : "border-emerald-900 text-emerald-900 hover:text-emerald-500"}`}
            >
              <Icon name="map" /> Atlas
            </button>
            {currentUser &&
              userRole &&
              (userRole === 1 || userRole === 2) && (
                <button
                  onClick={() => openEditor()}
                  className={`px-4 py-2 border text-[10px] font-bold uppercase flex items-center gap-2 transition-all ${view === "editor" ? "bg-emerald-500 text-black border-emerald-500" : "border-emerald-900 text-emerald-900 hover:text-emerald-500"}`}
                >
                  <Icon name="plus" /> Registrar
                </button>
              )}
            <button
              onClick={manualReload}
              disabled={saving}
              className="p-2 border border-emerald-900 text-emerald-900 hover:text-emerald-500 hover:border-emerald-500 transition-colors disabled:opacity-30"
            >
              <Icon name="refresh" />
            </button>
            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-emerald-700 font-black uppercase tracking-widest hidden md:inline">
                  {currentUser}
                </span>
                <button
                  onClick={() => setShowSettingsModal(true)}
                  className="p-2 border border-emerald-900/50 text-emerald-900 hover:text-emerald-500 hover:border-emerald-500 transition-all"
                  title="Configuración de Cuenta"
                >
                  <Icon
                    name="settings"
                    className="w-[18px] h-[18px] md:w-5 md:h-5"
                  />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 border border-emerald-900 text-emerald-900 hover:text-emerald-500 hover:border-emerald-500 text-[10px] font-bold uppercase flex items-center gap-2 transition-all"
              >
                🔒 Acceder
              </button>
            )}
          </div>
        </div>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="relative z-20 bg-amber-950/40 border-b border-amber-700/50 p-3 text-center text-[10px] font-bold text-amber-400 uppercase tracking-widest"
        >
          [ MODO_OFFLINE ] Expedientes disponibles en caché · edición
          deshabilitada
        </div>
      )}

      {error && (
        <div className="relative z-20 bg-red-950/20 border-b border-red-900/50 p-4 text-center text-[10px] font-bold text-red-500 animate-pulse uppercase tracking-widest">
          [ ADVERTENCIA_CRÍTICA ] : {error}
        </div>
      )}

      {/* === EXPLORER === */}
      {/* === TOAST === */}
      {toast && (
        <Toast
          key={toast.key}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {view === "explorer" ? (
        <main className="app-shell explorer-shell relative z-10 mx-auto animate-in fade-in duration-500">
          <div className="explorer-layout">
            {/* === PANEL DE CONSULTA (lateral en escritorio) === */}
            <aside
              className="control-deck explorer-sidebar uppercase font-bold text-[10px]"
              aria-label="Consulta del archivo"
            >
              <div className="sidebar-heading">
                <div>
                  <div className="sidebar-kicker">Consulta_Archivo</div>
                  <div className="sidebar-count">
                    {filtered.length}
                    <span>/ {creatures.length} expedientes</span>
                  </div>
                </div>
                <button
                  onClick={loadData}
                  disabled={saving}
                  className="sidebar-icon-btn"
                  title="Sincronizar expedientes"
                  aria-label="Sincronizar expedientes"
                >
                  <Icon name="refresh" />
                </button>
              </div>

              <div className="relative group sidebar-search">
                <Icon
                  name="search"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-800 group-focus-within:text-emerald-400"
                />
                <input
                  type="search"
                  placeholder="NOMBRE, ID, ETIQUETA..."
                  aria-label="Buscar expedientes"
                  className="w-full bg-black border border-emerald-900/30 py-2 pl-10 pr-9 text-[11px] focus:border-emerald-500 outline-none placeholder:text-emerald-900 uppercase"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                {search && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-emerald-800 hover:text-white"
                    aria-label="Limpiar búsqueda"
                  >
                    <Icon name="x" className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="sidebar-filters">
                <label className="sidebar-field">
                  <span>Mitología</span>
                  <select
                    value={filterMito}
                    onChange={(e) => {
                      setFilterMito(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Todas</option>
                    {allMythologies.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="sidebar-field">
                  <span>Nivel de peligro</span>
                  <select
                    value={filterDanger}
                    onChange={(e) => {
                      setFilterDanger(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Todos</option>
                    {DANGER_LEVELS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="sidebar-field">
                  <span>Habilidad</span>
                  <input
                    type="search"
                    list="ability-suggestions"
                    placeholder="Escribe: vuelo, fuerza..."
                    value={filterAbility}
                    onChange={(e) => {
                      setFilterAbility(e.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                <label className="sidebar-field">
                  <span>Orden</span>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="nombre">A &rarr; Z</option>
                    <option value="reciente">Reciente</option>
                    <option value="antiguo">Antiguo</option>
                    <option value="peligro_desc">&uarr; Peligro</option>
                    <option value="peligro_asc">&darr; Peligro</option>
                  </select>
                </label>
              </div>

              {/* Distribución de peligro: filtro rápido con conteos */}
              <div className="danger-distribution">
                <div className="sidebar-kicker">Índice de amenaza</div>
                {DANGER_LEVELS.slice()
                  .reverse()
                  .filter((d) => dangerCounts[d])
                  .map((d) => {
                    const count = dangerCounts[d] || 0;
                    const max = Math.max(1, ...Object.values(dangerCounts));
                    return (
                      <button
                        key={d}
                        type="button"
                        className={`danger-row ${filterDanger === d ? "active" : ""}`}
                        data-level={d}
                        aria-pressed={filterDanger === d}
                        onClick={() => {
                          setFilterDanger(filterDanger === d ? "" : d);
                          setPage(1);
                        }}
                      >
                        <span className="danger-row-label">{d}</span>
                        <span className="danger-row-bar">
                          <span
                            style={{ width: `${(count / max) * 100}%` }}
                          ></span>
                        </span>
                        <span className="danger-row-count">{count}</span>
                      </button>
                    );
                  })}
              </div>

              {(search || activeFilterCount > 0) && (
                <button
                  onClick={clearAllFilters}
                  className="sidebar-clear"
                >
                  <Icon name="x" className="w-3 h-3" /> Limpiar consulta
                </button>
              )}
            </aside>

            <div className="explorer-content">
              {/* === CRIATURA DEL DÍA === */}
              {(() => {
                if (creatures.length === 0) return null;
                const today = new Date();
                const seed =
                  today.getFullYear() * 10000 +
                  (today.getMonth() + 1) * 100 +
                  today.getDate();
                const dailyCreature = creatures[seed % creatures.length];
                if (!dailyCreature) return null;
                return (
                  <DailyCreatureWidget
                    creature={dailyCreature}
                    onOpen={(c) => {
                      setDeclassPhase(0);
                      setSelectedCreature(c);
                    }}
                  />
                );
              })()}

              {/* === BARRA DE RESULTADOS === */}
              <div ref={explorerTopRef} className="results-bar">
                <div className="results-summary">
                  {filtered.length === 0 ? (
                    <span>Sin coincidencias</span>
                  ) : isMobileLayout ? (
                    <span>
                      <strong>{filtered.length}</strong> expediente
                      {filtered.length === 1 ? "" : "s"}
                    </span>
                  ) : (
                    <span>
                      Mostrando{" "}
                      <strong>
                        {(page - 1) * itemsPerPage + 1}–
                        {Math.min(page * itemsPerPage, filtered.length)}
                      </strong>{" "}
                      de <strong>{filtered.length}</strong>
                    </span>
                  )}
                </div>
                <div className="results-chips">
                  {search && (
                    <button
                      className="filter-chip"
                      onClick={() => {
                        setSearch("");
                        setPage(1);
                      }}
                      aria-label={`Quitar búsqueda ${search}`}
                    >
                      “{search}” <Icon name="x" className="w-3 h-3" />
                    </button>
                  )}
                  {filterMito && (
                    <button
                      className="filter-chip"
                      onClick={() => {
                        setFilterMito("");
                        setPage(1);
                      }}
                      aria-label={`Quitar filtro ${filterMito}`}
                    >
                      {filterMito} <Icon name="x" className="w-3 h-3" />
                    </button>
                  )}
                  {filterDanger && (
                    <button
                      className="filter-chip"
                      onClick={() => {
                        setFilterDanger("");
                        setPage(1);
                      }}
                      aria-label={`Quitar filtro ${filterDanger}`}
                    >
                      Nivel: {filterDanger}{" "}
                      <Icon name="x" className="w-3 h-3" />
                    </button>
                  )}
                  {filterAbility && (
                    <button
                      className="filter-chip"
                      onClick={() => {
                        setFilterAbility("");
                        setPage(1);
                      }}
                      aria-label={`Quitar filtro ${filterAbility}`}
                    >
                      {filterAbility}{" "}
                      <Icon name="x" className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <button
                  className="results-filter-btn"
                  onClick={() => setShowMobileSearch(true)}
                  aria-label="Abrir búsqueda y filtros"
                >
                  <Icon name="search" className="w-3.5 h-3.5" />
                  Filtros
                  {activeFilterCount + (search ? 1 : 0) > 0 && (
                    <span className="results-filter-count">
                      {activeFilterCount + (search ? 1 : 0)}
                    </span>
                  )}
                </button>
              </div>

              {filtered.length === 0 ? (
                <div className="empty-state">
                  <div>No hay registros recuperados</div>
                  {(search || activeFilterCount > 0) && (
                    <button onClick={clearAllFilters}>
                      Limpiar consulta
                    </button>
                  )}
                </div>
              ) : (
                <div data-nosnippet className="explorer-grid grid">
                  {currentItems.map((c) => {
                    const openCreature = (creature) => {
                      // --- EASTER EGG: track consecutive Lovecraftian opens ---
                      const toArr = (v) =>
                        Array.isArray(v) ? v : v ? [v] : [];
                      const mitos = toArr(creature.origen?.mitologia).map(
                        (m) => m.toLowerCase(),
                      );
                      if (mitos.some((m) => m.includes("lovecraftiana"))) {
                        lovecraftCounter.current += 1;
                        if (
                          lovecraftCounter.current >= 3 &&
                          !corruptionActive
                        ) {
                          lovecraftCounter.current = 0;
                          // Deactivate R'lyeh theme if active, corruption takes over
                          if (themeRlyeh) {
                            setThemeRlyeh(false);
                            localStorage.removeItem("eldritch_rlyeh");
                          }
                          setCorruptionActive(true);
                          return;
                        }
                      } else {
                        lovecraftCounter.current = 0;
                      }
                      setDeclassPhase(0);
                      setSelectedCreature(creature);
                    };
                    const dangerClass =
                      c.nivel_peligro === "Absoluto"
                        ? "card-danger-absolute"
                        : c.nivel_peligro === "Extremo"
                          ? "card-danger-extreme"
                          : "";
                    return (
                      <div
                        key={c.id}
                        role="button"
                        tabIndex="0"
                        aria-label={`Abrir expediente de ${c.nombre}`}
                        onClick={() => openCreature(c)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openCreature(c);
                          }
                        }}
                        className={`dossier-card group cursor-pointer border transition-all overflow-hidden ${dangerClass}`}
                      >
                        <div
                          className={`dossier-card-image relative overflow-hidden bg-emerald-950/5 ${c.nivel_peligro === "Absoluto" ? "card-img-wrap" : ""}`}
                        >
                          <img
                            src={supaThumbUrl(c.imagen_url)}
                            alt={`Imagen de ${c.nombre}`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                            onError={(e) =>
                              (e.target.src =
                                "https://placehold.co/400x300/000/080?text=S/N_FOTOGRAFICA")
                            }
                          />
                          <div className="absolute top-2 right-2">
                            <DangerBadge level={c.nivel_peligro} />
                          </div>
                        </div>
                        <div className="dossier-card-title">
                          <div className="dossier-card-id text-[8px] text-emerald-900 mb-1 font-black tracking-widest">
                            {c.id}
                          </div>
                          <h3
                            className={`text-xl font-black uppercase italic tracking-tighter group-hover:text-white transition-colors leading-none ${c.nivel_peligro === "Absoluto" ? "card-name-absoluto" : "text-emerald-500"}`}
                          >
                            {c.nombre}
                          </h3>
                        </div>
                        <div className="dossier-card-meta">
                          <span>
                            {(() => {
                              const m = c.origen?.mitologia;
                              return (
                                (Array.isArray(m) ? m[0] : m) ||
                                "Origen no clasificado"
                              );
                            })()}
                          </span>
                          <span className="dossier-card-cta">
                            Ver expediente →
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Escritorio: paginación numerada · Móvil: cargar más */}
              {isMobileLayout
                ? remainingItems > 0 && (
                    <button
                      className="load-more-btn"
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Cargar más expedientes
                      <span>{remainingItems} restantes</span>
                    </button>
                  )
                : totalPages > 1 && (
                    <nav
                      className="explorer-pagination"
                      aria-label="Paginación de expedientes"
                    >
                      <button
                        disabled={page === 1}
                        onClick={() => goToPage(page - 1)}
                        aria-label="Página anterior"
                      >
                        <Icon name="left" />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (n) => (
                          <button
                            key={n}
                            className={n === page ? "active" : ""}
                            aria-current={n === page ? "page" : undefined}
                            onClick={() => goToPage(n)}
                          >
                            {String(n).padStart(2, "0")}
                          </button>
                        ),
                      )}
                      <button
                        disabled={page === totalPages}
                        onClick={() => goToPage(page + 1)}
                        aria-label="Página siguiente"
                      >
                        <Icon name="right" />
                      </button>
                    </nav>
                  )}
            </div>
          </div>
        </main>
      ) : view === "atlas" ? (
        <main className="app-shell relative z-10 mx-auto animate-in fade-in duration-500">
          <section className="atlas-shell max-w-6xl mx-auto px-6 py-10">
            <div className="flex flex-col gap-5 mb-7">
              <div>
                <div className="text-[9px] text-emerald-800 font-black uppercase tracking-[0.35em] mb-2">Cartografía de procedencia</div>
                <h2 className="atlas-heading text-3xl md:text-4xl text-emerald-400 font-black uppercase italic tracking-tighter">Atlas paranormal</h2>
                <p className="text-[10px] text-emerald-700 uppercase tracking-widest mt-2">Zonas culturales aproximadas y {filtered.length} expediente{filtered.length === 1 ? "" : "s"} localizados</p>
              </div>
            </div>
            <div className="atlas-filters hidden md:grid grid-cols-2 lg:grid-cols-4 gap-2 mb-5">
              <input
                type="search"
                value={search}
                placeholder="Buscar expediente..."
                className="col-span-2 lg:col-span-1 bg-black border border-emerald-900/40 py-3 px-3 text-[10px] text-emerald-400 outline-none focus:border-emerald-500 uppercase"
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
              <select className="bg-black border border-emerald-900/40 py-3 px-3 text-[10px] text-emerald-500 outline-none uppercase" value={filterMito} onChange={(e) => { setFilterMito(e.target.value); setPage(1); }}>
                <option value="">Mitología</option>
                {allMythologies.map((mythology) => <option key={mythology} value={mythology}>{mythology}</option>)}
              </select>
              <select className="bg-black border border-emerald-900/40 py-3 px-3 text-[10px] text-emerald-500 outline-none uppercase" value={filterDanger} onChange={(e) => { setFilterDanger(e.target.value); setPage(1); }}>
                <option value="">Nivel de peligro</option>
                {Object.keys(dangerOrder).map((danger) => <option key={danger} value={danger}>{danger}</option>)}
              </select>
              <input type="search" list="ability-suggestions" placeholder="Habilidad..." aria-label="Filtrar por habilidad" className="bg-black border border-emerald-900/40 py-3 px-3 text-[10px] text-emerald-500 outline-none focus:border-emerald-500 uppercase" value={filterAbility} onChange={(e) => { setFilterAbility(e.target.value); setPage(1); }} />
            </div>
            {(search || activeFilterCount > 0) && (
              <div className="atlas-active-filters md:hidden flex items-center justify-between gap-3 mb-4 border border-emerald-900/50 bg-emerald-950/20 px-3 py-2 text-[9px] uppercase tracking-widest text-emerald-500">
                <span className="truncate">
                  Consulta activa: {[search && `"${search}"`, filterMito, filterDanger, filterAbility].filter(Boolean).join(" · ")}
                </span>
                <button type="button" onClick={clearAllFilters} className="shrink-0 border border-emerald-700 px-2 py-1 font-black text-emerald-400">
                  Limpiar
                </button>
              </div>
            )}
            <CulturalAtlas creatures={filtered} onOpen={openAtlasCreature} focusId={atlasFocusId} />
            <p className="mt-3 text-[8px] text-emerald-800 uppercase tracking-widest leading-relaxed">Las zonas indican áreas de influencia cultural aproximadas; los marcadores representan expedientes y avistamientos documentados.</p>
          </section>
        </main>
      ) : (
        /* === EDITOR === */
        <main className="editor-shell relative z-10 mx-auto animate-in slide-in-from-bottom-4 duration-500">
          <form
            onSubmit={handleSave}
            className="dossier-form grid grid-cols-1 md:grid-cols-2 gap-8 bg-black border border-emerald-900/40 p-10 shadow-2xl relative overflow-hidden"
          >
            <div className="editor-heading">
              <div className="text-[8px] text-emerald-900 font-black uppercase tracking-[0.35em] mb-2">
                [{" "}
                {isEditing ? "MODIFICAR_EXPEDIENTE" : "NUEVO_EXPEDIENTE"}{" "}
                ]
              </div>
              <h2 className="text-2xl md:text-3xl text-emerald-400 font-black uppercase italic tracking-tighter">
                {isEditing ? "Editar registro" : "Registrar criatura"}
              </h2>
              <p className="text-[9px] text-emerald-800 uppercase tracking-widest mt-2">
                Complete la información conocida del sujeto
              </p>
            </div>
            <div className="space-y-6">
              <div>
                <label className="text-[9px] uppercase font-black text-emerald-900 block mb-1 tracking-widest italic">
                  Identidad
                </label>
                <input
                  required
                  className="w-full bg-emerald-950/10 border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500"
                  value={formData.nombre}
                  onChange={(e) =>
                    setFormData({ ...formData, nombre: e.target.value })
                  }
                />
              </div>
              <fieldset className="border border-emerald-900/40 p-4 space-y-3">
                <legend className="px-2 text-[9px] uppercase font-black text-emerald-700 tracking-widest italic">
                  Ubicación cartográfica
                </legend>
                <select
                  className="w-full bg-emerald-950/20 border border-emerald-900 p-3 text-xs text-emerald-400 outline-none cursor-pointer"
                  value={formData.ubicacion.tipo}
                  onChange={(e) => setFormData({ ...formData, ubicacion: { ...formData.ubicacion, tipo: e.target.value } })}
                >
                  <option value="cultural_origin">Origen cultural</option>
                  <option value="sighting">Avistamiento</option>
                  <option value="fictional">Ubicación ficticia</option>
                  <option value="unknown">Sin ubicación precisa</option>
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input placeholder="País" className="bg-black border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500" value={formData.ubicacion.pais} onChange={(e) => setFormData({ ...formData, ubicacion: { ...formData.ubicacion, pais: e.target.value } })} />
                  <input placeholder="Estado / región" className="bg-black border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500" value={formData.ubicacion.region} onChange={(e) => setFormData({ ...formData, ubicacion: { ...formData.ubicacion, region: e.target.value } })} />
                </div>
                <input placeholder="Ciudad, zona o cuerpo de agua" className="w-full bg-black border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500" value={formData.ubicacion.lugar} onChange={(e) => setFormData({ ...formData, ubicacion: { ...formData.ubicacion, lugar: e.target.value } })} />
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" step="any" min="-90" max="90" placeholder="Latitud (ej. 19.4326)" className="bg-black border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500" value={formData.ubicacion.latitud} onChange={(e) => setFormData({ ...formData, ubicacion: { ...formData.ubicacion, latitud: e.target.value } })} />
                  <input type="number" step="any" min="-180" max="180" placeholder="Longitud (ej. -99.1332)" className="bg-black border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500" value={formData.ubicacion.longitud} onChange={(e) => setFormData({ ...formData, ubicacion: { ...formData.ubicacion, longitud: e.target.value } })} />
                </div>
                <p className="text-[8px] text-emerald-800 uppercase leading-relaxed">Las coordenadas son opcionales, pero colocan el marcador exactamente en el atlas.</p>
              </fieldset>
              <div>
                <label className="text-[9px] uppercase font-black text-emerald-900 block mb-1 tracking-widest italic">
                  Captura Visual
                </label>
                <label
                  className={`mb-2 flex items-center justify-center gap-2 border border-dashed border-emerald-700 p-3 text-[10px] uppercase font-black tracking-widest text-emerald-400 hover:border-emerald-400 hover:bg-emerald-950/20 transition-colors ${imageUploading ? "opacity-60 cursor-wait" : "cursor-pointer"}`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={imageUploading}
                    onChange={handleImageUpload}
                  />
                  {imageUploading
                    ? "[ Optimizando y subiendo... ]"
                    : "[ Subir imagen desde el dispositivo ]"}
                </label>
                <p className="text-[8px] text-emerald-800 uppercase leading-relaxed mb-2">
                  Se convierte a WebP y se genera una miniatura automáticamente. También puedes pegar una URL.
                </p>
                <input
                  required
                  placeholder="https://..."
                  className="w-full bg-emerald-950/10 border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500"
                  value={formData.imagen_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      imagen_url: e.target.value,
                    })
                  }
                />
                {formData.imagen_url && (
                  <div className="mt-2 border border-emerald-900/30 bg-black p-1 relative group">
                    <img
                      src={formData.imagen_url}
                      alt="Vista previa de la criatura"
                      className="w-full h-48 object-contain opacity-70 group-hover:opacity-100 transition-opacity"
                      onError={(e) => {
                        e.target.style.display = "none";
                        e.target.nextSibling.style.display = "flex";
                      }}
                      onLoad={(e) => {
                        e.target.style.display = "block";
                        if (e.target.nextSibling)
                          e.target.nextSibling.style.display = "none";
                      }}
                    />
                    <div
                      className="w-full h-48 items-center justify-center text-[9px] text-red-500 uppercase font-black tracking-widest"
                      style={{ display: "none" }}
                    >
                      [ URL_Inválida ]
                    </div>
                  </div>
                )}
              </div>
              <ChipInput
                items={formData.origen.cultura}
                onChange={(items) =>
                  setFormData({
                    ...formData,
                    origen: { ...formData.origen, cultura: items },
                  })
                }
                placeholder="Agregar cultura..."
                label="Cultura(s) de Origen"
              />
              <ChipInput
                items={formData.origen.mitologia}
                onChange={(items) =>
                  setFormData({
                    ...formData,
                    origen: { ...formData.origen, mitologia: items },
                  })
                }
                placeholder="Agregar mitología..."
                label="Mitología(s)"
              />
              <div>
                <label className="text-[9px] uppercase font-black text-emerald-900 block mb-1 tracking-widest italic">
                  Período de Avistamiento
                </label>
                <input
                  className="w-full bg-emerald-950/10 border border-emerald-900 p-3 text-xs text-emerald-400 outline-none focus:border-emerald-500"
                  value={formData.origen.periodo}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      origen: {
                        ...formData.origen,
                        periodo: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div>
                <label className="text-[9px] uppercase font-black text-emerald-900 block mb-1 tracking-widest italic">
                  Nivel de Amenaza
                </label>
                <select
                  className="w-full bg-emerald-950/20 border border-emerald-900 p-3 text-xs text-emerald-400 outline-none cursor-pointer"
                  value={formData.nivel_peligro}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nivel_peligro: e.target.value,
                    })
                  }
                >
                  {[
                    "Insignificante",
                    "Inofensivo",
                    "Neutral",
                    "Bajo",
                    "Medio",
                    "Alto",
                    "Muy Alto",
                    "Extremo",
                    "Absoluto",
                  ].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-6">
              <div>
                <label id="historia-label" className="text-[9px] uppercase font-black text-emerald-900 block mb-1 tracking-widest italic">
                  Trasfondo
                </label>
                <RichTextEditor
                  value={formData.historia}
                  onChange={(historia) =>
                    setFormData((current) => ({ ...current, historia }))
                  }
                  placeholder="Escribe el trasfondo de la criatura..."
                  labelledBy="historia-label"
                />
              </div>
              <div>
                <label id="descripcion-fisica-label" className="text-[9px] uppercase font-black text-emerald-900 block mb-1 tracking-widest italic">
                  Morfología
                </label>
                <RichTextEditor
                  value={formData.descripcion_fisica}
                  onChange={(descripcion_fisica) =>
                    setFormData((current) => ({
                      ...current,
                      descripcion_fisica,
                    }))
                  }
                  placeholder="Describe la morfología observada..."
                  labelledBy="descripcion-fisica-label"
                />
              </div>
              {/* CHIP INPUTS */}
              <ChipInput
                items={formData.habilidades}
                onChange={(items) =>
                  setFormData({ ...formData, habilidades: items })
                }
                placeholder="Agregar habilidad..."
                label="Atributos (Habilidades)"
              />
              <ChipInput
                items={formData.tags}
                onChange={(items) =>
                  setFormData({ ...formData, tags: items })
                }
                placeholder="Agregar etiqueta..."
                label="Etiquetas (Tags)"
              />
            </div>
            <div className="form-actions md:col-span-2 pt-6 border-t border-emerald-900 flex justify-end gap-4 font-black uppercase text-[10px]">
              <button
                type="button"
                onClick={() => setView("explorer")}
                className="px-8 py-3 border border-red-900/70 bg-red-950/10 text-red-500 hover:bg-red-600 hover:text-white transition-all flex items-center gap-2"
              >
                <Icon name="x" /> Abortar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-10 py-3 bg-emerald-900/20 border border-emerald-500 flex items-center gap-3 hover:bg-emerald-500 hover:text-black transition-all"
              >
                {saving ? (
                  <Icon
                    name="loader"
                    className="w-4 h-4 shrink-0 animate-spin"
                  />
                ) : (
                  <Icon name="save" />
                )}
                {isEditing ? "Guardar" : "Guardar"}
              </button>
            </div>
          </form>
        </main>
      )}

      {/* === CONFIRM SAVE MODAL === */}
      {saveConfirm && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/95 backdrop-blur-md"
            onClick={() => setSaveConfirm(false)}
          ></div>
          <div className="relative bg-black border-2 border-emerald-500 p-10 max-w-md w-full shadow-[0_0_100px_rgba(16,185,129,0.15)]">
            <div className="text-center space-y-6">
              <div className="text-[10px] text-emerald-950 font-black uppercase tracking-[0.5em]">
                [ Confirmación ]
              </div>
              <h3 className="text-lg font-black uppercase tracking-tighter italic text-emerald-500">
                {isEditing ? "ACTUALIZAR_REGISTRO" : "CREAR_REGISTRO"}
              </h3>
              <div className="border border-emerald-900 p-4">
                <div className="text-[9px] text-emerald-800 font-black uppercase tracking-widest mb-2">
                  Identidad
                </div>
                <div className="text-sm text-emerald-400 font-bold">
                  {formData.nombre || "Sin nombre"}
                </div>
              </div>
              <p className="text-[10px] text-emerald-800 font-black uppercase tracking-widest">
                {isEditing
                  ? "¿Desea guardar los cambios realizados?"
                  : "¿Desea registrar esta nueva criatura?"}
              </p>
              <div className="grid grid-cols-2 gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setSaveConfirm(false)}
                  className="py-4 border border-emerald-900 text-emerald-900 hover:text-red-500 hover:border-red-500 text-[10px] font-black uppercase tracking-widest transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmSave}
                  className="py-4 bg-emerald-500 text-black font-black uppercase text-[10px] tracking-[0.2em] hover:bg-white transition-all flex items-center justify-center gap-2"
                >
                  <Icon name="save" /> Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === CONFIRM DELETE MODAL === */}
      {deleteConfirm && (
        <ConfirmDeleteModal
          creature={deleteConfirm}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {/* === MODAL DETALLE === */}
    {selectedCreature && (
      <div
        className="fixed inset-0 z-[150] flex items-center justify-center p-0 md:p-8"
        style={{ touchAction: declassPhase === 0 ? "none" : "pan-y" }}
        onTouchStart={(e) => {
          // Con la imagen ampliada, los gestos son para mover/zoom, no para cambiar de criatura.
          if (declassPhase !== 0 && !zoomImage) handleSwipeStart(e);
        }}
        onTouchMove={(e) => {
          if (declassPhase === 0) e.preventDefault();
        }}
        onTouchEnd={(e) => {
          if (declassPhase !== 0 && !zoomImage) handleSwipeEnd(e);
        }}
      >
          <div
            className="absolute inset-0 bg-black/95 backdrop-blur-sm"
            onClick={() => {
              setSelectedCreature(null);
              setDeclassPhase(-1);
            }}
          ></div>
          {/* Anterior / Siguiente (escritorio). Van fuera del expediente porque este recorta lo que sobresale. */}
          {declassPhase !== 0 && filtered.length > 1 && (
            <>
              <button
                onClick={() => navigateCreature("prev")}
                className="dossier-nav-desktop hidden md:flex absolute left-2 lg:left-4 top-1/2 -translate-y-1/2 z-[2] p-3 bg-black/80 border border-emerald-900 text-emerald-600 hover:text-emerald-300 hover:border-emerald-500 transition-colors"
                aria-label="Expediente anterior"
                title="Expediente anterior (←)"
              >
                <Icon name="left" className="w-6 h-6" />
              </button>
              <button
                onClick={() => navigateCreature("next")}
                className="dossier-nav-desktop hidden md:flex absolute right-2 lg:right-4 top-1/2 -translate-y-1/2 z-[2] p-3 bg-black/80 border border-emerald-900 text-emerald-600 hover:text-emerald-300 hover:border-emerald-500 transition-colors"
                aria-label="Expediente siguiente"
                title="Expediente siguiente (→)"
              >
                <Icon name="right" className="w-6 h-6" />
              </button>
            </>
          )}
        <div
          className={`dossier-modal relative w-full max-w-5xl bg-black border-0 md:border shadow-2xl flex flex-col md:flex-row max-h-[100vh] md:max-h-[90vh] ${declassPhase === 0 ? "overflow-hidden" : "overflow-y-auto"} md:overflow-hidden ${selectedCreature.nivel_peligro === "Absoluto" ? "border-purple-500/30" : "border-emerald-500/30"}`}
        >
            {/* === DECLASSIFICATION OVERLAY === */}
            {declassPhase === 0 && (
              <DeclassifyOverlay
                creatureId={selectedCreature.id}
                dangerLevel={selectedCreature.nivel_peligro}
                onComplete={() => setDeclassPhase(1)}
              />
            )}

            {/* === CLASIFICADO STAMP === */}
            {(declassPhase === 1 || declassPhase === 2) &&
              ["Muy Alto", "Extremo", "Absoluto"].includes(
                selectedCreature.nivel_peligro,
              ) && (
                <div
                  className={`absolute top-1/2 left-1/2 z-40 pointer-events-none ${declassPhase === 1 ? "declass-stamp" : "declass-stamp-fade"}`}
                >
                  {selectedCreature.nivel_peligro === "Absoluto" ? (
                    <div
                      className="border-4 border-purple-500 px-6 py-3 text-purple-400 font-black text-2xl md:text-4xl uppercase tracking-[0.3em] whitespace-nowrap"
                      style={{
                        textShadow:
                          "0 0 15px rgba(139,92,246,0.6), -2px 0 #06b6d4, 2px 0 #a855f7",
                      }}
                    >
                      CONTENCIÓN_NULA
                    </div>
                  ) : selectedCreature.nivel_peligro === "Muy Alto" ? (
                    <div
                      className="border-4 border-orange-500 px-6 py-3 text-orange-400 font-black text-2xl md:text-4xl uppercase tracking-[0.3em] whitespace-nowrap"
                      style={{
                        textShadow: "0 0 10px rgba(249,115,22,0.5)",
                      }}
                    >
                      ALTO_RIESGO
                    </div>
                  ) : (
                    <div
                      className="border-4 border-red-600 px-6 py-3 text-red-600 font-black text-2xl md:text-4xl uppercase tracking-[0.3em] whitespace-nowrap"
                      style={{
                        textShadow: "0 0 10px rgba(220,38,38,0.5)",
                      }}
                    >
                      CLASIFICADO
                    </div>
                  )}
                </div>
              )}

            {/* X button - mobile */}
            {declassPhase !== 0 && (
              <button
                onClick={() => {
                  setSelectedCreature(null);
                  setDeclassPhase(-1);
                }}
                className="dossier-modal-close-mobile md:hidden fixed top-3 right-3 z-30 p-2 bg-black/70 border border-emerald-900 text-emerald-500 hover:text-red-500 hover:border-red-500 transition-colors backdrop-blur-sm"
                aria-label="Cerrar expediente"
              >
                <Icon name="x" className="w-6 h-6" />
              </button>
            )}

            {/* Barra de acciones del expediente (móvil) */}
            {declassPhase !== 0 && (
              <div className="dossier-mobile-actions md:hidden">
                <button
                  onClick={() => navigateCreature("prev")}
                  disabled={filtered.length < 2}
                  aria-label="Expediente anterior"
                >
                  <Icon name="left" className="w-5 h-5" />
                  <span>Anterior</span>
                </button>
                <button
                  onClick={() => exportCreatureReport(selectedCreature)}
                  disabled={exportingReport}
                  aria-label="Descargar informe PDF"
                >
                  <Icon
                    name={exportingReport ? "loader" : "download"}
                    className={exportingReport ? "w-5 h-5 animate-spin" : "w-5 h-5"}
                  />
                  <span>{exportingReport ? "Generando" : "PDF"}</span>
                </button>
                <button
                  onClick={() => navigateCreature("next")}
                  disabled={filtered.length < 2}
                  aria-label="Expediente siguiente"
                >
                  <Icon name="right" className="w-5 h-5" />
                  <span>Siguiente</span>
                </button>
              </div>
            )}

            <div
              onClick={() =>
                declassPhase !== 0 &&
                setZoomImage(selectedCreature.imagen_url)
              }
              className={`dossier-modal-media w-full md:w-1/2 relative bg-black flex items-center justify-center border-b md:border-b-0 md:border-r border-emerald-900/30 h-[55vh] md:h-auto shrink-0 ${declassPhase === 0 ? "opacity-0" : "cursor-zoom-in"}`}
            >
              <img
                src={selectedCreature.imagen_url}
                alt={`Imagen de ${selectedCreature.nombre}`}
                decoding="async"
                className={`w-full h-full object-cover md:object-contain opacity-90 transition-opacity ${declassPhase === 1 ? "declass-scan" : ""} ${selectedCreature.nivel_peligro === "Absoluto" && declassPhase !== 0 ? "modal-absoluto-img" : ""}`}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={
                  selectedCreature.nivel_peligro === "Absoluto"
                    ? {
                        background:
                          "radial-gradient(circle at center, transparent 0%, rgba(139,92,246,0.08) 50%, rgba(0,0,0,0.7) 100%)",
                      }
                    : {
                        background:
                          "radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.6) 100%)",
                      }
                }
              ></div>
              <div
                className={`absolute bottom-6 left-6 border-l-4 pl-4 bg-black/40 p-4 backdrop-blur-md ${declassPhase === 1 ? "declass-field" : ""} ${selectedCreature.nivel_peligro === "Absoluto" ? "border-purple-600" : "border-emerald-700"}`}
                style={
                  declassPhase === 1 ? { animationDelay: "1.2s" } : {}
                }
              >
                <div
                  className={`text-xs font-mono tracking-widest uppercase font-black ${selectedCreature.nivel_peligro === "Absoluto" ? "text-purple-400" : "text-emerald-500"}`}
                >
                  {selectedCreature.id}
                </div>
              </div>
            </div>

            {zoomImage && (
              <ImageZoom
                src={zoomImage}
                onClose={() => setZoomImage(null)}
              />
            )}

            <div
              className={`dossier-modal-body w-full md:w-1/2 p-8 md:p-12 md:overflow-y-auto bg-[#030303] flex flex-col gap-6 scrollbar-thin ${declassPhase === 0 ? "opacity-0" : ""} ${selectedCreature.nivel_peligro === "Absoluto" && declassPhase !== 0 ? "modal-absoluto-glitch" : ""}`}
            >
              <div className="flex justify-between items-start">
                <div
                  className={declassPhase === 1 ? "declass-field" : ""}
                  style={
                    declassPhase === 1 ? { animationDelay: "0.3s" } : {}
                  }
                >
                  <h2 className="text-3xl md:text-4xl font-black italic text-white uppercase mb-2 tracking-tighter leading-none">
                    {selectedCreature.nombre}
                  </h2>
                  <DangerBadge level={selectedCreature.nivel_peligro} />
                </div>
                <div className="hidden md:flex items-center gap-2">
                  <button
                    onClick={() => exportCreatureReport(selectedCreature)}
                    disabled={exportingReport}
                    className="flex items-center gap-2 px-3 py-2 border border-emerald-800 text-emerald-500 text-[8px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-black transition-all disabled:opacity-40"
                  >
                    <Icon name={exportingReport ? "loader" : "download"} className={exportingReport ? "w-4 h-4 animate-spin" : "w-4 h-4"} />
                    {exportingReport ? "Generando" : "PDF"}
                  </button>
                  <button
                    onClick={() => {
                      setSelectedCreature(null);
                      setDeclassPhase(-1);
                    }}
                    className="p-2 text-emerald-900 hover:text-red-500 transition-colors"
                    aria-label="Cerrar expediente"
                  >
                    <Icon name="x" className="w-8 h-8" />
                  </button>
                </div>
              </div>
              <div
                className={`grid grid-cols-3 gap-6 border-y border-emerald-900/30 py-6 text-[9px] uppercase font-black tracking-widest leading-tight ${declassPhase === 1 ? "declass-field" : ""}`}
                style={
                  declassPhase === 1 ? { animationDelay: "0.6s" } : {}
                }
              >
                <div>
                  <div className="text-emerald-900 mb-2 italic opacity-50">
                    Cultura
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(() => {
                      const c = selectedCreature.origen?.cultura;
                      const arr = Array.isArray(c) ? c : c ? [c] : [];
                      return arr.length > 0 ? (
                        arr.map((t, i) => (
                          <span
                            key={i}
                            className="chip-tag text-[8px] py-0.5 px-1.5"
                          >
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className="text-emerald-400">---</span>
                      );
                    })()}
                  </div>
                </div>
                <div>
                  <div className="text-emerald-900 mb-2 italic opacity-50">
                    Mitología
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(() => {
                      const m =
                        selectedCreature.origen?.mitologia ||
                        selectedCreature.origen?.mitología;
                      const arr = Array.isArray(m) ? m : m ? [m] : [];
                      return arr.length > 0 ? (
                        arr.map((t, i) => (
                          <span
                            key={i}
                            className="chip-tag text-[8px] py-0.5 px-1.5"
                          >
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className="text-emerald-400">---</span>
                      );
                    })()}
                  </div>
                </div>
                <div>
                  <div className="text-emerald-900 mb-2 italic opacity-50">
                    Período
                  </div>
                  <div className="text-emerald-400">
                    {selectedCreature.origen?.periodo || "---"}
                  </div>
                </div>
              </div>
              {(() => {
                const u = selectedCreature.ubicacion || {};
                const place = [u.lugar, u.region, u.pais].filter(Boolean).join(", ");
                const region = getAtlasRegion(selectedCreature);
                return (
                  <div className={`flex flex-wrap items-center justify-between gap-3 -mt-2 text-[9px] uppercase font-black tracking-widest ${declassPhase === 1 ? "declass-field" : ""}`}>
                    <div className="min-w-0">
                      <span className="text-emerald-900 italic opacity-50 mr-2">Ubicación</span>
                      <span className="text-emerald-400">{place || `${region.name} (aprox.)`}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAtlasFocusId(selectedCreature.id);
                        setSelectedCreature(null);
                        setDeclassPhase(-1);
                        setView("atlas");
                      }}
                      className="shrink-0 flex items-center gap-2 border border-emerald-800 px-3 py-2 text-[8px] text-emerald-500 hover:bg-emerald-500 hover:text-black transition-all"
                    >
                      <Icon name="map" className="w-3 h-3" /> Ver en Atlas
                    </button>
                  </div>
                );
              })()}
              <div
                className={`space-y-8 ${declassPhase === 1 ? "declass-field" : ""}`}
                style={
                  declassPhase === 1 ? { animationDelay: "0.9s" } : {}
                }
              >
                <div className="space-y-2">
                  <h4
                    className={`text-[10px] font-black uppercase flex items-center gap-2 border-b pb-1 tracking-widest ${selectedCreature.nivel_peligro === "Absoluto" ? "text-purple-400 border-purple-900" : "text-emerald-500 border-emerald-900"}`}
                  >
                    <Icon name="book" /> Bitácora de Origen
                  </h4>
                  <div
                    className={`rich-text-content text-xs leading-relaxed font-serif ${selectedCreature.nivel_peligro === "Absoluto" ? "text-purple-300/70" : "text-emerald-600"}`}
                    dangerouslySetInnerHTML={{
                      __html: sanitizeRichText(selectedCreature.historia || "S/N"),
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <h4
                    className={`text-[10px] font-black uppercase flex items-center gap-2 border-b pb-1 tracking-widest ${selectedCreature.nivel_peligro === "Absoluto" ? "text-purple-400 border-purple-900" : "text-emerald-500 border-emerald-900"}`}
                  >
                    <Icon name="eye" /> Análisis Morfológico
                  </h4>
                  <div
                    className={`rich-text-content text-xs leading-relaxed font-serif ${selectedCreature.nivel_peligro === "Absoluto" ? "text-purple-300/70" : "text-emerald-600"}`}
                    dangerouslySetInnerHTML={{
                      __html: sanitizeRichText(
                        selectedCreature.descripcion_fisica || "S/N",
                      ),
                    }}
                  />
                </div>
              </div>
              <div
                className={`space-y-4 pt-6 border-t ${selectedCreature.nivel_peligro === "Absoluto" ? "border-purple-900/30" : "border-emerald-900/30"} ${declassPhase === 1 ? "declass-field" : ""}`}
                style={
                  declassPhase === 1 ? { animationDelay: "1.2s" } : {}
                }
              >
                <div className="flex flex-wrap gap-2">
                  {selectedCreature.habilidades?.map((h) => (
                    <span
                      key={h}
                      className={`text-[9px] border px-3 py-1 uppercase font-black ${selectedCreature.nivel_peligro === "Absoluto" ? "border-purple-800 text-purple-400 bg-purple-950/20" : "border-emerald-900 text-emerald-500 bg-emerald-950/20"}`}
                    >
                      {h}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 opacity-50">
                  {selectedCreature.tags?.map((t) => (
                    <span
                      key={t}
                      className={`text-[8px] font-black italic tracking-widest uppercase ${selectedCreature.nivel_peligro === "Absoluto" ? "text-purple-700" : "text-emerald-800"}`}
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => exportCreatureReport(selectedCreature)}
                disabled={exportingReport}
                className="md:hidden flex items-center justify-center gap-2 py-3 border border-emerald-800 text-emerald-500 text-[9px] font-black uppercase tracking-[0.18em] hover:bg-emerald-500 hover:text-black transition-all disabled:opacity-40"
              >
                <Icon name={exportingReport ? "loader" : "download"} className={exportingReport ? "w-4 h-4 animate-spin" : "w-4 h-4"} />
                {exportingReport ? "Generando informe" : "Descargar informe PDF"}
              </button>
              {currentUser &&
                userRole &&
                (userRole === 1 || userRole === 2) && (
                  <div
                    className={`pt-10 grid ${userRole === 1 ? "grid-cols-2" : "grid-cols-1"} gap-4 pb-4 ${declassPhase === 1 ? "declass-field" : ""}`}
                    style={
                      declassPhase === 1 ? { animationDelay: "1.5s" } : {}
                    }
                  >
                    <button
                      onClick={() => openEditor(selectedCreature)}
                      className="flex items-center justify-center gap-2 py-4 bg-emerald-900/10 border border-emerald-800 text-[10px] font-black uppercase hover:bg-emerald-500 hover:text-black transition-all tracking-[0.2em]"
                    >
                      <Icon name="edit" /> Modificar
                    </button>
                    {userRole === 1 && (
                      <button
                        onClick={() => handleDelete(selectedCreature.id)}
                      className="flex items-center justify-center gap-2 py-4 bg-red-900/10 border border-red-900 text-red-500 text-[10px] font-black uppercase hover:bg-red-600 hover:text-white transition-all tracking-[0.2em]"
                      >
                        <Icon name="trash" /> Eliminar
                      </button>
                    )}
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* === AUTH MODAL === */}
      {showAuthModal && (
        <AuthModal
          onLogin={handleAuthLogin}
          onRegister={handleAuthRegister}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {/* === SETTINGS MODAL === */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-[350] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div
            className="absolute inset-0 bg-black/95 backdrop-blur-md"
            onClick={() => {
              setShowSettingsModal(false);
              setShowLogoutConfirm(false);
            }}
          ></div>
          <div className="relative w-full max-w-sm bg-black border border-emerald-500 p-8 shadow-[0_0_80px_rgba(16,185,129,0.15)]">
            <div className="text-center mb-8 border-b border-emerald-900 pb-4">
              <div className="text-[10px] text-emerald-950 font-black uppercase tracking-[0.5em] mb-2">
                [ ELDRITCH_DOSSIER ]
              </div>
              <h3 className="text-lg font-black uppercase tracking-tighter italic text-emerald-500">
                CUENTA
              </h3>
            </div>
            <div className="space-y-4">
              <div className="border border-emerald-950 bg-emerald-950/10 p-4">
                <div className="text-[8px] text-emerald-900 uppercase font-black tracking-[0.25em] mb-2">
                  Usuario autenticado
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm text-emerald-400 font-black break-all min-w-0">
                    {currentUser}
                  </div>
                  <div className="shrink-0 inline-flex border border-emerald-900 px-2 py-1 text-[8px] text-emerald-600 uppercase font-black tracking-widest">
                    {userRole === 1
                      ? "Archivista"
                      : userRole === 2
                        ? "Erudito"
                        : "Iniciado"}
                  </div>
                </div>
              </div>

              <div className="sm:hidden border border-emerald-950 bg-emerald-950/10 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[8px] text-emerald-900 uppercase font-black tracking-[0.25em]">
                      Audio ambiental
                    </div>
                    <div
                      className={`text-[10px] mt-2 font-black uppercase tracking-widest ${ambientPlaying ? "text-emerald-400" : "text-emerald-800"}`}
                    >
                      {ambientPlaying ? "Reproduciendo" : "Silenciado"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAmbientAudio}
                    className={`min-w-[96px] py-3 border text-[9px] font-black uppercase tracking-widest transition-all ${
                      ambientPlaying
                        ? "border-emerald-500 bg-emerald-500 text-black"
                        : "border-emerald-900 text-emerald-700 hover:border-emerald-500 hover:text-emerald-400"
                    }`}
                    aria-pressed={ambientPlaying}
                  >
                    {ambientPlaying ? "Apagar" : "Activar"}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowSettingsModal(false);
                  setShowLogoutConfirm(false);
                  setShowUpdateKeyModal(true);
                }}
                className="w-full py-4 bg-emerald-950/10 border border-emerald-900 text-emerald-500 font-black uppercase text-[10px] tracking-widest hover:bg-emerald-500 hover:text-black transition-all flex items-center justify-center gap-3"
              >
                <Icon name="settings" /> Cambiar contraseña
              </button>

              {!showLogoutConfirm ? (
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="w-full py-4 bg-red-950/10 border border-red-900/70 text-red-500 font-black uppercase text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all flex items-center justify-center gap-3"
                >
                  <Icon name="logout" /> Cerrar sesión
                </button>
              ) : (
                <div className="border border-red-900/70 bg-red-950/15 p-4">
                  <p className="text-[10px] text-red-400 font-black uppercase tracking-widest text-center mb-4 leading-relaxed">
                    ¿Confirmas que deseas cerrar la sesión?
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setShowLogoutConfirm(false)}
                      className="py-3 border border-emerald-900 text-emerald-700 text-[9px] font-black uppercase"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleLogout}
                      className="py-3 border border-red-700 bg-red-700/20 text-red-400 text-[9px] font-black uppercase hover:bg-red-600 hover:text-white"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowSettingsModal(false);
                  setShowLogoutConfirm(false);
                }}
                className="mt-4 w-full py-3 border border-emerald-900 text-emerald-900 hover:text-red-500 text-[10px] font-black uppercase tracking-widest transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === UPDATE KEY MODAL === */}
      {showUpdateKeyModal && (
        <UpdateKeyModal
          onClose={() => setShowUpdateKeyModal(false)}
          onSuccess={() => {
            setShowUpdateKeyModal(false);
            showToast("CONTRASEÑA ACTUALIZADA", "success");
          }}
        />
      )}

      {/* Settings modal removed — Supabase config is in supabaseClient.js */}

      {/* Sugerencias para los campos de habilidad (filtran mientras escribes). */}
      <datalist id="ability-suggestions">
        {allAbilities.map((ability) => (
          <option key={ability} value={ability} />
        ))}
      </datalist>

      {/* === AUDIO PROMPT (first visit) === */}
      {showAudioPrompt && (
        <div className="audio-prompt-overlay">
          <div className="audio-prompt-box">
            <div className="text-[10px] text-emerald-950 font-black uppercase tracking-[0.5em] mb-3">
              [ Sistema_Audio ]
            </div>
            <div className="audio-wave-bars">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>
            <h3 className="text-lg font-black uppercase tracking-tighter italic text-emerald-500 mb-2">
              Audio Ambiental
            </h3>
            <p className="text-[10px] text-emerald-800 font-black uppercase tracking-widest mb-6 leading-relaxed">
              ¿Activar audio ambiental para mejorar la experiencia de
              inmersión?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleAudioDecline}
                className="py-3 border border-emerald-900 text-emerald-900 hover:text-red-500 hover:border-red-500 text-[10px] font-black uppercase tracking-widest transition-all"
              >
                Silencio
              </button>
              <button
                onClick={handleAudioAccept}
                className="py-3 bg-emerald-500 text-black font-black uppercase text-[10px] tracking-[0.2em] hover:bg-white transition-all"
              >
                ▶ Activar
              </button>
            </div>
          </div>
        </div>
      )}

      {showMobileSearch && (
        <>
          <button
            className="fixed inset-0 z-[118] bg-black/55 sm:hidden"
            onClick={() => setShowMobileSearch(false)}
            aria-label="Cerrar búsqueda móvil"
          />
          <section
            className="mobile-search-sheet sm:hidden"
            aria-label={view === "atlas" ? "Filtros rápidos del atlas" : "Búsqueda rápida"}
          >
            <div className="flex items-center justify-between mt-2 mb-3">
              <div>
                <div className="text-[8px] text-emerald-800 font-black tracking-[0.28em] uppercase">
                  {view === "atlas" ? "Consulta del atlas" : "Consulta rápida"}
                </div>
                <div className="text-[11px] text-emerald-400 font-black uppercase mt-1">
                  {filtered.length} expediente
                  {filtered.length === 1 ? "" : "s"}
                </div>
              </div>
              <button
                onClick={() => setShowMobileSearch(false)}
                className="p-2 text-emerald-700 hover:text-red-400"
                aria-label="Cerrar panel de búsqueda"
              >
                <Icon name="x" />
              </button>
            </div>
            <div className="relative">
              <Icon
                name="search"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-700"
              />
              <input
                autoFocus
                type="search"
                value={search}
                placeholder="NOMBRE, ID, ETIQUETA..."
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-800 hover:text-white"
                  aria-label="Limpiar búsqueda"
                >
                  <Icon name="x" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <select
                className="mobile-filter-select"
                aria-label="Filtrar por mitología"
                value={filterMito}
                onChange={(e) => {
                  setFilterMito(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Mitología</option>
                {allMythologies.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                className="mobile-filter-select"
                aria-label="Filtrar por nivel de peligro"
                value={filterDanger}
                onChange={(e) => {
                  setFilterDanger(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Nivel</option>
                {[
                  "Insignificante",
                  "Inofensivo",
                  "Neutral",
                  "Bajo",
                  "Medio",
                  "Alto",
                  "Muy Alto",
                  "Extremo",
                  "Absoluto",
                ].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="search"
                list="ability-suggestions"
                className="mobile-filter-select"
                aria-label="Filtrar por habilidad"
                placeholder="Habilidad..."
                value={filterAbility}
                onChange={(e) => {
                  setFilterAbility(e.target.value);
                  setPage(1);
                }}
              />
              <select
                className="mobile-filter-select"
                aria-label="Ordenar expedientes"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
              >
                <option value="nombre">A → Z</option>
                <option value="reciente">Reciente</option>
                <option value="antiguo">Antiguo</option>
                <option value="peligro_desc">↑ Peligro</option>
                <option value="peligro_asc">↓ Peligro</option>
              </select>
            </div>
            {(search ||
              filterMito ||
              filterDanger ||
              filterAbility ||
              sortBy !== "nombre") && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilterMito("");
                  setFilterDanger("");
                  setFilterAbility("");
                  setSortBy("nombre");
                  setPage(1);
                }}
                className="w-full mt-3 py-2 text-[8px] text-emerald-800 border border-emerald-950 uppercase font-black tracking-[0.2em]"
              >
                Limpiar consulta
              </button>
            )}
          </section>
        </>
      )}

      {/* === EXIT CONFIRM DIALOG (PWA back button) === */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div
            className="absolute inset-0 bg-black/95 backdrop-blur-md"
            onClick={() => setShowExitConfirm(false)}
          ></div>
          <div className="relative w-full max-w-xs bg-black border border-emerald-500 p-8 shadow-[0_0_80px_rgba(16,185,129,0.15)]">
            <div className="text-center mb-6 border-b border-emerald-900 pb-4">
              <div className="text-[10px] text-emerald-950 font-black uppercase tracking-[0.5em] mb-2">
                [ SISTEMA ]
              </div>
              <h3 className="text-lg font-black uppercase tracking-tighter italic text-emerald-500">
                DESCONEXIÓN
              </h3>
            </div>
            <p className="text-[10px] text-emerald-700 font-black uppercase tracking-widest mb-6 leading-relaxed text-center">
              ¿Abandonar la terminal clasificada?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="py-3 border border-emerald-900 text-emerald-600 hover:text-emerald-400 hover:border-emerald-500 text-[10px] font-black uppercase tracking-widest transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  // Navegar atrás de verdad (sale de la app)
                  history.go(-1);
                }}
                className="py-3 border border-red-700 bg-red-700/20 text-red-400 text-[10px] font-black uppercase hover:bg-red-600 hover:text-white transition-all"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="app-footer fixed bottom-0 left-0 right-0 p-5 border-t border-emerald-950 bg-black/90 flex justify-between items-center px-10 text-[9px] font-black text-emerald-950 tracking-[0.3em] uppercase backdrop-blur-md z-[120]">
        <div className="desktop-status hidden sm:block italic opacity-60">
          Eldritch_Dossier // V6.0_Supabase
        </div>
        <nav
          className={`mobile-command-bar ${currentUser && (userRole === 1 || userRole === 2) ? "has-register" : ""}`}
          aria-label="Navegación móvil"
        >
          <button
            className={view === "explorer" ? "active" : ""}
            onClick={() => {
              setView("explorer");
              setShowMobileSearch(false);
            }}
          >
            <Icon name="database" /> Explorar
          </button>
          <button
            className={showMobileSearch ? "active" : ""}
            onClick={() => {
              if (view === "atlas") {
                setShowMobileSearch((open) => !open);
                return;
              }
              setView("explorer");
              setShowMobileSearch((open) => !open);
            }}
            aria-expanded={showMobileSearch}
          >
            <Icon name="search" /> Buscar
          </button>
          <button
            className={view === "atlas" ? "active" : ""}
            onClick={() => {
              setView("atlas");
              setShowMobileSearch(false);
            }}
          >
            <Icon name="map" /> Atlas
          </button>
          {currentUser && (userRole === 1 || userRole === 2) && (
            <button
              className={view === "editor" ? "active" : ""}
              onClick={() => {
                setShowMobileSearch(false);
                openEditor();
              }}
            >
              <Icon name="plus" /> Registrar
            </button>
          )}
          <button
            className={showSettingsModal || showAuthModal ? "active" : ""}
            onClick={() => {
              setShowMobileSearch(false);
              currentUser
                ? setShowSettingsModal(true)
                : setShowAuthModal(true);
            }}
          >
            <Icon name="settings" /> Cuenta
          </button>
        </nav>
        <div className="desktop-status flex items-center gap-4">
          <button
            onClick={toggleAmbientAudio}
            className={`audio-toggle-btn ${ambientPlaying ? "active" : ""}`}
            title={
              ambientPlaying
                ? "Silenciar audio ambiental"
                : "Activar audio ambiental"
            }
          >
            <div className="audio-bars-mini">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>
            {ambientPlaying ? "ON" : "OFF"}
          </button>
          <div className="animate-pulse flex items-center gap-3">
            <div
              className={`w-1.5 h-1.5 rounded-full shadow-[0_0_5px_#10b981] ${creatures.length > 0 ? "bg-emerald-500" : "bg-red-600 animate-ping"}`}
            ></div>
            {syncStatus ||
              (creatures.length > 0
                ? "Enlace_Supabase_Activo"
                : "Conectando...")}
          </div>
        </div>
      </footer>
    </div>
  );
}

const container = document.getElementById("root");
const root = createRoot(container);
root.render(<App />);
