import { useState, useEffect, useRef, useCallback, useMemo, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
const T = {
  cream: "#FFFCF7",
  warmWhite: "#FEF9F0",
  sand: "#F0E2C8",
  sandLight: "#FAF3E4",
  coral: "#FF5C38",
  coralSoft: "#FF7A5C",
  amber: "#FFAA00",
  amberSoft: "#FFC840",
  sage: "#4CB87A",
  sageSoft: "#6FD49A",
  sky: "#4A9EFF",
  plum: "#8B7CF6",
  ink: "#120D06",
  inkLight: "#2D2014",
  muted: "#8A7860",
  mutedLight: "#B8A88A",
  cardBg: "#FFFFFF",
  border: "#EDE0C8",
  shadow: "rgba(18,13,6,0.07)",
  shadowMd: "rgba(18,13,6,0.13)",
  shadowLg: "rgba(18,13,6,0.20)",
};

// ─── MOODS ───────────────────────────────────────────────────────────────────
const MOODS = [
  { id: "lazy",     emoji: "😴", label: "Lazy",     color: "#8B7CF6", bg: "#F0EEFF", desc: "couch cuisine" },
  { id: "comfort",  emoji: "🍜", label: "Comfort",  color: "#FF5C38", bg: "#FFF0ED", desc: "hug in a bowl" },
  { id: "fast",     emoji: "⚡", label: "Fast",     color: "#FFAA00", bg: "#FFF8E0", desc: "5 min or bust" },
  { id: "healthy",  emoji: "🥗", label: "Healthy",  color: "#4CB87A", bg: "#EDFAF3", desc: "actually good 4u" },
  { id: "protein",  emoji: "💪", label: "Gains",    color: "#FF5C38", bg: "#FFF0ED", desc: "gym approved" },
  { id: "sweet",    emoji: "🍫", label: "Sweet",    color: "#8B7CF6", bg: "#F0EEFF", desc: "treat yourself" },
  { id: "midnight", emoji: "🌙", label: "Midnight", color: "#4A9EFF", bg: "#EEF6FF", desc: "3am cravings" },
  { id: "chaotic",  emoji: "🌶️", label: "Chaos",   color: "#FF3860", bg: "#FFF0F3", desc: "no rules apply" },
];

// ─── QUICK INGREDIENTS ───────────────────────────────────────────────────────
const QUICK_INGREDIENTS = [
  { name: "eggs", emoji: "🥚" }, { name: "butter", emoji: "🧈" },
  { name: "cheese", emoji: "🧀" }, { name: "bread", emoji: "🍞" },
  { name: "pasta", emoji: "🍝" }, { name: "rice", emoji: "🍚" },
  { name: "onion", emoji: "🧅" }, { name: "garlic", emoji: "🧄" },
  { name: "tomato", emoji: "🍅" }, { name: "potato", emoji: "🥔" },
  { name: "chicken", emoji: "🍗" }, { name: "milk", emoji: "🥛" },
  { name: "olive oil", emoji: "🫙" }, { name: "bacon", emoji: "🥓" },
  { name: "lemon", emoji: "🍋" }, { name: "beans", emoji: "🫘" },
  { name: "spinach", emoji: "🥬" }, { name: "avocado", emoji: "🥑" },
];

// ─── FILTERS ─────────────────────────────────────────────────────────────────
const FILTERS = [
  { id: "quick", label: "⚡ Under 15 min" },
  { id: "onepan", label: "🍳 One pan" },
  { id: "healthy", label: "🥦 Healthy" },
  { id: "highprotein", label: "💪 High protein" },
  { id: "vegan", label: "🌱 Vegan" },
  { id: "budget", label: "💸 Budget" },
  { id: "snack", label: "🍿 Snack" },
];

// ─── HEALTH BADGES ───────────────────────────────────────────────────────────
const ALL_BADGES = [
  { id: "highprotein", icon: "💪", label: "High Protein", color: "#FF5C38" },
  { id: "energyboost", icon: "⚡", label: "Energy Boost", color: "#FFAA00" },
  { id: "vitaminrich", icon: "🍊", label: "Vitamin Rich", color: "#FF8800" },
  { id: "lowfat", icon: "🥗", label: "Low Fat", color: "#4CB87A" },
  { id: "comfort", icon: "🍜", label: "Comfort Meal", color: "#FF5C38" },
  { id: "studyfuel", icon: "📚", label: "Study Fuel", color: "#8B7CF6" },
  { id: "postworkout", icon: "🔥", label: "Post Workout", color: "#FF3860" },
  { id: "antioxidant", icon: "🫐", label: "Antioxidant", color: "#6B4EFF" },
  { id: "heartHealthy", icon: "❤️", label: "Heart Healthy", color: "#FF5C8A" },
  { id: "gutFriendly", icon: "🌿", label: "Gut Friendly", color: "#4CB87A" },
];

// ─── UTILS ───────────────────────────────────────────────────────────────────
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const load = (k, d) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch { return d; } };
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sp = { type: "spring", stiffness: 360, damping: 28 };
const spSlow = { type: "spring", stiffness: 200, damping: 22 };

// ─── LOADING MESSAGES ────────────────────────────────────────────────────────
const LOADING_MSGS = [
  "Rummaging through your virtual fridge...",
  "Negotiating with your ingredients...",
  "Consulting the flavor oracle...",
  "Manifesting a meal from chaos...",
  "Running culinary algorithms...",
  "Begging your pantry to cooperate...",
  "Assembling something suspiciously good...",
];

// ─── CLAUDE API CALL ─────────────────────────────────────────────────────────
async function generateRecipes(ingredients, mood, filters) {
  const moodObj = MOODS.find(m => m.id === mood) || MOODS[0];
  const filterStr = filters.length ? `Filters: ${filters.join(", ")}.` : "";

  const prompt = `You are FridgeAI, a witty AI chef and nutrition expert. Generate exactly 3 creative recipes using primarily these ingredients: ${ingredients.join(", ")}.

Mood: ${moodObj.label} (${moodObj.desc}). ${filterStr}

Return ONLY valid JSON, no markdown, no explanation. Format:
{
  "chefQuip": "one clever, charming line about this cooking session (funny but not cringe)",
  "recipes": [
    {
      "title": "Recipe Name",
      "emoji": "🍳",
      "chefComment": "one witty line about this dish",
      "time": "12 min",
      "difficulty": "Easy",
      "serves": 2,
      "mood": "${mood}",
      "ingredients": ["egg", "butter", "cheese"],
      "steps": ["Step 1 detail", "Step 2 detail", "Step 3 detail", "Step 4 detail"],
      "nutrition": {
        "calories": 420,
        "protein": 22,
        "carbs": 38,
        "fat": 18,
        "fiber": 4,
        "sugar": 6,
        "iron": 12,
        "calcium": 15,
        "potassium": 18,
        "magnesium": 10,
        "sodium": 520,
        "vitaminA": 14,
        "vitaminC": 22,
        "vitaminD": 8
      },
      "healthScore": 78,
      "badges": ["highprotein", "energyboost"],
      "wellnessInsight": "2-3 sentence insight about why this meal is good for you, when to eat it, and its nutritional benefits",
      "imageKeywords": "pasta carbonara creamy italian"
    }
  ]
}

Badges must be from: highprotein, energyboost, vitaminrich, lowfat, comfort, studyfuel, postworkout, antioxidant, heartHealthy, gutFriendly.
Health score 0-100. Make recipes genuinely creative and delicious.`;

  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || "API request failed");
  }

  const data = await response.json();
  const text = data.content.map(b => b.text || "").join("");
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

// ─── NUTRITION BAR ───────────────────────────────────────────────────────────
const NutritionBar = memo(({ label, value, max, color, unit = "g", delay = 0 }) => {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: T.inkLight, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 600, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{value}{unit}</span>
      </div>
      <div style={{ height: 7, background: T.sand, borderRadius: 99, overflow: "hidden" }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, delay, ease: [0.34, 1.26, 0.64, 1] }}
          style={{ height: "100%", background: color, borderRadius: 99 }}
        />
      </div>
    </div>
  );
});

// ─── MACRO CIRCLE ────────────────────────────────────────────────────────────
const MacroCircle = memo(({ label, value, unit, color, icon, delay = 0 }) => (
  <motion.div
    initial={{ scale: 0, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ ...sp, delay }}
    style={{
      flex: 1, minWidth: 72,
      background: T.cardBg,
      border: `1.5px solid ${T.border}`,
      borderRadius: 18,
      padding: "14px 10px",
      display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
      boxShadow: `0 2px 12px ${T.shadow}`,
    }}
  >
    <span style={{ fontSize: 20 }}>{icon}</span>
    <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 20, fontWeight: 800, color, lineHeight: 1 }}>{value}</span>
    <span style={{ fontSize: 10, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 600 }}>{unit}</span>
    <span style={{ fontSize: 10, color: T.mutedLight, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase" }}>{label}</span>
  </motion.div>
));

// ─── HEALTH SCORE RING ───────────────────────────────────────────────────────
const HealthScoreRing = memo(({ score }) => {
  const r = 44, circ = 2 * Math.PI * r;
  const color = score >= 75 ? T.sage : score >= 50 ? T.amber : T.coral;
  const label = score >= 80 ? "Excellent" : score >= 65 ? "Great" : score >= 50 ? "Good" : "Fair";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ position: "relative", width: 108, height: 108 }}>
        <svg width="108" height="108" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="54" cy="54" r={r} fill="none" stroke={T.sand} strokeWidth="8" />
          <motion.circle
            cx="54" cy="54" r={r} fill="none"
            stroke={color} strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: circ - (score / 100) * circ }}
            transition={{ duration: 1.2, ease: [0.34, 1.26, 0.64, 1], delay: 0.3 }}
          />
        </svg>
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        }}>
          <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 26, fontWeight: 800, color, lineHeight: 1 }}>{score}</span>
          <span style={{ fontSize: 10, color: T.muted, fontWeight: 700, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>/ 100</span>
        </div>
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, color, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{label} Score</span>
    </div>
  );
});

// ─── BADGE CHIP ──────────────────────────────────────────────────────────────
const BadgeChip = memo(({ badge, delay = 0 }) => {
  const b = ALL_BADGES.find(x => x.id === badge);
  if (!b) return null;
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
      transition={{ ...sp, delay }}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        background: `${b.color}18`,
        border: `1.5px solid ${b.color}40`,
        borderRadius: 100,
        padding: "5px 12px",
        fontSize: 12, fontWeight: 700,
        color: b.color,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        whiteSpace: "nowrap",
      }}
    >
      <span>{b.icon}</span> {b.label}
    </motion.div>
  );
});

// ─── NUTRITION PANEL ─────────────────────────────────────────────────────────
const NutritionPanel = memo(({ nutrition, healthScore, badges, wellnessInsight, serves }) => {
  const [perServing, setPerServing] = useState(true);
  const mult = perServing ? 1 : (serves || 2);
  const n = nutrition;

  const micros = [
    { label: "Iron", value: Math.round(n.iron * mult), max: 100, color: "#E07040", unit: "%" },
    { label: "Calcium", value: Math.round(n.calcium * mult), max: 100, color: "#60A0E0", unit: "%" },
    { label: "Potassium", value: Math.round(n.potassium * mult), max: 100, color: "#A060D0", unit: "%" },
    { label: "Magnesium", value: Math.round(n.magnesium * mult), max: 100, color: "#40A880", unit: "%" },
    { label: "Vitamin A", value: Math.round(n.vitaminA * mult), max: 100, color: "#FF9030", unit: "%" },
    { label: "Vitamin C", value: Math.round(n.vitaminC * mult), max: 100, color: "#FF5C38", unit: "%" },
    { label: "Vitamin D", value: Math.round(n.vitaminD * mult), max: 100, color: "#FFCC00", unit: "%" },
  ];

  return (
    <div style={{ padding: "20px", borderTop: `1px solid ${T.sand}` }}>
      {/* Toggle */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 15, fontWeight: 800, color: T.ink }}>
          Nutrition Facts
        </div>
        <div style={{
          display: "flex", background: T.sandLight, borderRadius: 12, padding: 3,
          border: `1px solid ${T.border}`,
        }}>
          {["Per Serving", "Total"].map((opt, i) => (
            <motion.button key={opt}
              onClick={() => setPerServing(i === 0)}
              style={{
                padding: "5px 12px", borderRadius: 9, border: "none", cursor: "pointer",
                fontSize: 11, fontWeight: 700,
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                background: (i === 0) === perServing ? T.cardBg : "transparent",
                color: (i === 0) === perServing ? T.ink : T.muted,
                boxShadow: (i === 0) === perServing ? `0 1px 6px ${T.shadow}` : "none",
                transition: "all 0.2s",
              }}
            >{opt}</motion.button>
          ))}
        </div>
      </div>

      {/* Macro circles */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <MacroCircle label="Calories" value={Math.round(n.calories * mult)} unit="kcal" color={T.coral} icon="🔥" delay={0} />
        <MacroCircle label="Protein" value={Math.round(n.protein * mult)} unit="g" color={T.sage} icon="💪" delay={0.05} />
        <MacroCircle label="Carbs" value={Math.round(n.carbs * mult)} unit="g" color={T.amber} icon="⚡" delay={0.1} />
        <MacroCircle label="Fat" value={Math.round(n.fat * mult)} unit="g" color={T.sky} icon="🫙" delay={0.15} />
      </div>

      {/* Health score + badges */}
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", marginBottom: 20 }}>
        <HealthScoreRing score={healthScore} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 11, fontWeight: 700, color: T.mutedLight, letterSpacing: "0.08em", marginBottom: 8 }}>HEALTH BADGES</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {badges?.map((b, i) => <BadgeChip key={b} badge={b} delay={i * 0.05} />)}
          </div>
        </div>
      </div>

      {/* Micronutrients */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 11, fontWeight: 700, color: T.mutedLight, letterSpacing: "0.08em", marginBottom: 12 }}>MICRONUTRIENTS · % DAILY VALUE</div>
        {micros.map((m, i) => (
          <NutritionBar key={m.label} {...m} delay={i * 0.06} />
        ))}
      </div>

      {/* Fiber & Sugar */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        {[
          { label: "Fiber", val: Math.round(n.fiber * mult), max: 28, color: T.sage, icon: "🌿" },
          { label: "Sugar", val: Math.round(n.sugar * mult), max: 50, color: T.coral, icon: "🍬" },
          { label: "Sodium", val: Math.round(n.sodium * mult), max: 2300, color: T.sky, icon: "🧂", unit: "mg" },
        ].map((item) => (
          <div key={item.label} style={{
            flex: 1, background: T.warmWhite, border: `1px solid ${T.border}`,
            borderRadius: 14, padding: "12px 10px", textAlign: "center",
          }}>
            <div style={{ fontSize: 16, marginBottom: 4 }}>{item.icon}</div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: item.color }}>{item.val}</div>
            <div style={{ fontSize: 10, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 600 }}>{item.unit || "g"}</div>
            <div style={{ fontSize: 10, color: T.mutedLight, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>{item.label}</div>
          </div>
        ))}
      </div>

      {/* AI Wellness Insight */}
      <div style={{
        background: `linear-gradient(135deg, ${T.sage}14, ${T.amber}0A)`,
        border: `1.5px solid ${T.sage}40`,
        borderRadius: 18, padding: "16px 16px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 20 }}>🧠</span>
          <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 800, color: T.sage }}>AI Wellness Insight</span>
        </div>
        <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, color: T.inkLight, lineHeight: 1.65, margin: 0 }}>
          {wellnessInsight}
        </p>
      </div>

      <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 10, color: T.mutedLight, textAlign: "center", marginTop: 12, fontStyle: "italic" }}>
        * Nutrition values are AI-estimated and may vary.
      </p>
    </div>
  );
});

// ─── RECIPE IMAGE ────────────────────────────────────────────────────────────
const RecipeImage = memo(({ title, mood, emoji, imageKeywords }) => {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const moodObj = MOODS.find(m => m.id === mood);
  const kw = encodeURIComponent((imageKeywords || title.split(" ").slice(0,3).join(" ")) + " food");
  const src = `https://source.unsplash.com/featured/800x500/?${kw}`;

  return (
    <div style={{
      position: "relative", height: 230, overflow: "hidden",
      background: moodObj ? `linear-gradient(135deg, ${moodObj.bg}, ${moodObj.color}22)` : T.sand,
      borderRadius: "24px 24px 0 0",
    }}>
      {!errored && (
        <img src={src} alt={title}
          onLoad={() => setLoaded(true)} onError={() => setErrored(true)}
          style={{
            width: "100%", height: "100%", objectFit: "cover",
            opacity: loaded ? 1 : 0,
            transition: "opacity 0.6s ease",
            borderRadius: "24px 24px 0 0",
            filter: loaded ? "none" : "blur(8px)",
          }}
        />
      )}
      {!loaded && !errored && (
        <motion.div
          animate={{ x: ["-100%", "200%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)",
            width: "55%",
          }}
        />
      )}
      {errored && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", flexDirection: "column", gap: 10 }}>
          <motion.span animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 2, repeat: Infinity }}
            style={{ fontSize: 64 }}>{emoji}</motion.span>
          <span style={{ fontSize: 12, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>tap to reveal steps</span>
        </div>
      )}
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(to bottom, rgba(0,0,0,0) 35%, rgba(0,0,0,0.55) 100%)",
        borderRadius: "24px 24px 0 0",
      }} />
      {/* Emoji badge */}
      <motion.div
        initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}
        transition={sp}
        style={{
          position: "absolute", top: 14, right: 14,
          background: "rgba(255,255,255,0.94)",
          backdropFilter: "blur(12px)",
          borderRadius: 14, padding: "7px 11px", fontSize: 24,
          boxShadow: "0 4px 16px rgba(0,0,0,0.14)",
        }}
      >{emoji}</motion.div>
      {/* Mood badge */}
      {moodObj && (
        <div style={{
          position: "absolute", top: 14, left: 14,
          background: moodObj.bg,
          border: `1.5px solid ${moodObj.color}40`,
          borderRadius: 100, padding: "5px 12px",
          display: "flex", alignItems: "center", gap: 5,
        }}>
          <span style={{ fontSize: 12 }}>{moodObj.emoji}</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: moodObj.color, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{moodObj.label}</span>
        </div>
      )}
    </div>
  );
});

// ─── RECIPE CARD ─────────────────────────────────────────────────────────────
const RecipeCard = memo(({ recipe, index, onSave, saved }) => {
  const [open, setOpen] = useState(false);
  const [showNutrition, setShowNutrition] = useState(false);
  const [liked, setLiked] = useState(false);
  const [reaction, setReaction] = useState(null);
  const [shared, setShared] = useState(false);
  const moodObj = MOODS.find(m => m.id === recipe.mood);

  const reactions = [
    { r: "🤤", label: "I need this now." },
    { r: "😤", label: "Challenge accepted." },
    { r: "💀", label: "RIP my diet." },
    { r: "🔥", label: "Absolutely legendary." },
  ];

  const handleShare = useCallback(() => {
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  }, []);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 60, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...spSlow, delay: index * 0.12 }}
      style={{
        background: T.cardBg,
        borderRadius: 24,
        overflow: "hidden",
        marginBottom: 20,
        boxShadow: `0 4px 28px ${T.shadowMd}, 0 1px 4px ${T.shadow}`,
        border: `1px solid ${T.border}`,
      }}
    >
      <RecipeImage title={recipe.title} mood={recipe.mood} emoji={recipe.emoji} imageKeywords={recipe.imageKeywords} />

      <div style={{ padding: "18px 20px 20px" }}>
        {/* Title + actions */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <div style={{ flex: 1, paddingRight: 10 }}>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 21, fontWeight: 800, color: T.ink, lineHeight: 1.15, marginBottom: 4 }}>
              {recipe.title}
            </div>
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, color: T.muted, fontStyle: "italic", lineHeight: 1.45 }}>
              "{recipe.chefComment}"
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {[
              { icon: liked ? "❤️" : "🤍", action: () => setLiked(l => !l), active: liked, activeBg: "#FEE2E2", activeBorder: "#FECACA" },
              { icon: saved ? "🔖" : "📌", action: () => onSave(recipe), active: saved, activeBg: "#FEF3C7", activeBorder: "#FDE68A" },
              { icon: shared ? "✅" : "↗️", action: handleShare, active: shared, activeBg: "#DCFCE7", activeBorder: "#BBF7D0" },
            ].map((btn, i) => (
              <motion.button key={i} whileTap={{ scale: 0.72 }} onClick={btn.action}
                style={{
                  background: btn.active ? btn.activeBg : T.warmWhite,
                  border: `1.5px solid ${btn.active ? btn.activeBorder : T.border}`,
                  borderRadius: 13, width: 40, height: 40, cursor: "pointer",
                  fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: `0 2px 8px ${T.shadow}`,
                }}
              >{btn.icon}</motion.button>
            ))}
          </div>
        </div>

        {/* Meta badges */}
        <div style={{ display: "flex", gap: 7, marginBottom: 14, flexWrap: "wrap" }}>
          {[
            { icon: "⏱", val: recipe.time },
            { icon: "📊", val: recipe.difficulty },
            { icon: "🍽", val: `${recipe.serves} serving${recipe.serves > 1 ? "s" : ""}` },
          ].map((b, i) => (
            <span key={i} style={{
              background: moodObj ? moodObj.bg : T.sandLight,
              color: moodObj ? moodObj.color : T.inkLight,
              borderRadius: 100, padding: "5px 13px",
              fontSize: 12, fontWeight: 700,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              border: `1px solid ${moodObj ? moodObj.color + "30" : T.border}`,
            }}>
              {b.icon} {b.val}
            </span>
          ))}
          {/* Health score chip */}
          {recipe.healthScore && (
            <span style={{
              background: recipe.healthScore >= 70 ? `${T.sage}18` : `${T.amber}18`,
              color: recipe.healthScore >= 70 ? T.sage : T.amber,
              border: `1px solid ${recipe.healthScore >= 70 ? T.sage : T.amber}40`,
              borderRadius: 100, padding: "5px 13px",
              fontSize: 12, fontWeight: 700,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}>
              ❤️ {recipe.healthScore}/100
            </span>
          )}
        </div>

        {/* Ingredients */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.1em", color: T.mutedLight, marginBottom: 7, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>INGREDIENTS</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {recipe.ingredients?.map((ing, i) => (
              <span key={i} style={{
                background: T.warmWhite, border: `1px solid ${T.border}`,
                borderRadius: 100, padding: "4px 11px",
                fontSize: 12, color: T.inkLight,
                fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 500,
              }}>{ing}</span>
            ))}
          </div>
        </div>

        {/* Health badges */}
        {recipe.badges?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
            {recipe.badges.map((b, i) => <BadgeChip key={b} badge={b} delay={i * 0.04} />)}
          </div>
        )}

        {/* Action buttons */}
        <div style={{ display: "flex", gap: 8, marginBottom: 0 }}>
          <motion.button
            whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}
            onClick={() => setOpen(o => !o)}
            style={{
              flex: 1, background: open ? T.ink : T.warmWhite,
              border: `1.5px solid ${open ? T.ink : T.border}`,
              borderRadius: 14, padding: "11px",
              color: open ? "#fff" : T.ink,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontWeight: 700, fontSize: 13,
              cursor: "pointer", transition: "all 0.2s",
            }}
          >
            {open ? "↑ Hide Steps" : "👨‍🍳 View Steps"}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}
            onClick={() => setShowNutrition(s => !s)}
            style={{
              flex: 1,
              background: showNutrition ? T.sage : T.warmWhite,
              border: `1.5px solid ${showNutrition ? T.sage : T.border}`,
              borderRadius: 14, padding: "11px",
              color: showNutrition ? "#fff" : T.ink,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontWeight: 700, fontSize: 13,
              cursor: "pointer", transition: "all 0.2s",
            }}
          >
            {showNutrition ? "↑ Hide Nutrition" : "🥗 Nutrition"}
          </motion.button>
        </div>

        {/* Steps */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}
              style={{ overflow: "hidden" }}
            >
              <div style={{ paddingTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                {recipe.steps?.map((step, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.07 }}
                    style={{ display: "flex", gap: 12, alignItems: "flex-start" }}
                  >
                    <div style={{
                      minWidth: 30, height: 30, borderRadius: "50%",
                      background: `linear-gradient(135deg, ${moodObj?.color || T.coral}, ${T.amber})`,
                      color: "#fff", fontSize: 13, fontWeight: 800,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "'Plus Jakarta Sans', sans-serif", flexShrink: 0,
                      boxShadow: `0 3px 10px ${(moodObj?.color || T.coral)}50`,
                    }}>{i + 1}</div>
                    <div style={{ fontSize: 13, color: T.inkLight, lineHeight: 1.6, fontFamily: "'Plus Jakarta Sans', sans-serif", paddingTop: 5 }}>
                      {step}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reactions */}
        <div style={{ marginTop: 18, paddingTop: 16, borderTop: `1px solid ${T.sand}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: T.mutedLight, textAlign: "center", marginBottom: 10, fontFamily: "'Plus Jakarta Sans', sans-serif", letterSpacing: "0.06em" }}>
            WOULD YOU EAT THIS?
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            {reactions.map(({ r, label }) => (
              <motion.button key={r}
                whileHover={{ scale: 1.22, y: -2 }} whileTap={{ scale: 0.78 }}
                onClick={() => setReaction(reaction === r ? null : r)}
                style={{
                  background: reaction === r ? T.warmWhite : "transparent",
                  border: `2px solid ${reaction === r ? T.border : "transparent"}`,
                  borderRadius: 14, padding: "8px 12px",
                  cursor: "pointer", fontSize: 24,
                  boxShadow: reaction === r ? `0 2px 12px ${T.shadow}` : "none",
                  transition: "all 0.15s",
                }}
              >{r}</motion.button>
            ))}
          </div>
          <AnimatePresence>
            {reaction && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                style={{ textAlign: "center", marginTop: 8, fontSize: 13, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontStyle: "italic" }}>
                {reactions.find(x => x.r === reaction)?.label}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Nutrition Panel */}
      <AnimatePresence>
        {showNutrition && recipe.nutrition && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }}
            style={{ overflow: "hidden" }}
          >
            <NutritionPanel
              nutrition={recipe.nutrition}
              healthScore={recipe.healthScore}
              badges={recipe.badges}
              wellnessInsight={recipe.wellnessInsight}
              serves={recipe.serves}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

// ─── LOADING STATE ────────────────────────────────────────────────────────────
const LoadingState = memo(() => {
  const [msgIdx, setMsgIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMsgIdx(i => (i + 1) % LOADING_MSGS.length), 1900);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ padding: "52px 20px", textAlign: "center" }}
    >
      <motion.div
        animate={{ rotate: [0, 10, -10, 8, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 1.8, repeat: Infinity }}
        style={{ fontSize: 72, marginBottom: 24, display: "inline-block" }}
      >👨‍🍳</motion.div>
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 20 }}>
        {[0, 1, 2].map(d => (
          <motion.div key={d}
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 0.72, repeat: Infinity, delay: d * 0.14 }}
            style={{ width: 10, height: 10, borderRadius: "50%", background: T.coral }}
          />
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={msgIdx}
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
          style={{ fontSize: 14, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontStyle: "italic" }}
        >
          {LOADING_MSGS[msgIdx]}
        </motion.div>
      </AnimatePresence>
      {/* Skeleton cards */}
      <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 16 }}>
        {[0, 1].map(k => (
          <div key={k} style={{
            background: T.cardBg, borderRadius: 24, overflow: "hidden",
            border: `1px solid ${T.border}`, opacity: 0.55,
          }}>
            <div style={{ height: 190, background: T.sand, position: "relative", overflow: "hidden" }}>
              <motion.div animate={{ x: ["-100%", "200%"] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: k * 0.3 }}
                style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)", width: "50%" }}
              />
            </div>
            <div style={{ padding: 20 }}>
              {[60, 90, 75].map((w, i) => (
                <div key={i} style={{ height: i === 0 ? 22 : 14, background: T.sand, borderRadius: 8, width: `${w}%`, marginBottom: 12 }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
});

// ─── STREAK BANNER ────────────────────────────────────────────────────────────
const StreakBanner = memo(({ streak, xp }) => (
  <motion.div
    initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
    style={{
      background: `linear-gradient(135deg, ${T.amber}22, ${T.coral}14)`,
      border: `1.5px solid ${T.amber}40`,
      borderRadius: 18, padding: "12px 18px",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      marginBottom: 16,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <motion.span
        animate={{ scale: [1, 1.2, 1] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        style={{ fontSize: 28 }}
      >🔥</motion.span>
      <div>
        <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 16, fontWeight: 800, color: T.ink }}>
          {streak} Day Streak
        </div>
        <div style={{ fontSize: 11, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Keep cooking to maintain it!</div>
      </div>
    </div>
    <div style={{ textAlign: "right" }}>
      <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: T.amber }}>{xp} XP</div>
      <div style={{ fontSize: 10, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 600 }}>Total Points</div>
    </div>
  </motion.div>
));

// ─── SAVED MEALS PANEL ────────────────────────────────────────────────────────
const SavedPanel = memo(({ saved, onClose, onRemove }) => (
  <motion.div
    initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
    transition={spSlow}
    style={{
      position: "fixed", inset: 0, background: T.cream, zIndex: 200,
      overflowY: "auto", padding: "24px 20px 40px",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
      <motion.button whileTap={{ scale: 0.9 }} onClick={onClose}
        style={{
          background: T.cardBg, border: `1.5px solid ${T.border}`,
          borderRadius: 13, width: 42, height: 42, cursor: "pointer",
          fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: `0 2px 8px ${T.shadow}`,
        }}>←</motion.button>
      <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, color: T.ink }}>Saved Recipes</div>
    </div>
    {saved.length === 0 ? (
      <div style={{ textAlign: "center", paddingTop: 60 }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>📌</div>
        <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: T.ink, marginBottom: 8 }}>Nothing saved yet</div>
        <div style={{ fontSize: 13, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Pin recipes to find them here.</div>
      </div>
    ) : (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {saved.map((r, i) => (
          <motion.div key={r.title + i}
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            style={{
              background: T.cardBg, border: `1px solid ${T.border}`,
              borderRadius: 18, padding: "14px 16px",
              display: "flex", alignItems: "center", gap: 14,
              boxShadow: `0 2px 12px ${T.shadow}`,
            }}
          >
            <span style={{ fontSize: 32 }}>{r.emoji}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 15, fontWeight: 800, color: T.ink }}>{r.title}</div>
              <div style={{ fontSize: 11, color: T.muted, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{r.time} · {r.difficulty}</div>
            </div>
            <motion.button whileTap={{ scale: 0.8 }} onClick={() => onRemove(r.title)}
              style={{
                background: "#FEE2E2", border: "none", borderRadius: 10,
                width: 32, height: 32, cursor: "pointer", fontSize: 14,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>🗑️</motion.button>
          </motion.div>
        ))}
      </div>
    )}
  </motion.div>
));

// ─── INGREDIENT CHIP ─────────────────────────────────────────────────────────
const IngredientChip = memo(({ name, emoji, onRemove }) => (
  <motion.button
    layout
    initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
    exit={{ scale: 0, opacity: 0, x: -8 }}
    whileHover={{ scale: 1.04, y: -1 }} whileTap={{ scale: 0.92 }}
    onClick={onRemove}
    style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      background: T.warmWhite, border: `1.5px solid ${T.border}`,
      borderRadius: 100, padding: "7px 14px 7px 10px",
      fontSize: 13, fontWeight: 600, color: T.inkLight,
      cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif",
      boxShadow: `0 2px 8px ${T.shadow}`,
    }}
  >
    <span style={{ fontSize: 16 }}>{emoji || "🥄"}</span>
    {name}
    <span style={{ color: T.mutedLight, fontSize: 11, fontWeight: 700, marginLeft: 2 }}>✕</span>
  </motion.button>
));

// ─── ONLINE/OFFLINE INDICATOR ─────────────────────────────────────────────────
const OfflineBar = memo(() => (
  <motion.div
    initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
    exit={{ y: -40, opacity: 0 }}
    style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 9000,
      background: "#1C1409", color: "#FFF3DC",
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      fontSize: 12, fontWeight: 700,
      padding: "10px 20px",
      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      paddingTop: `calc(10px + env(safe-area-inset-top))`,
    }}
  >
    <span>🔌</span> You're offline — saved recipes still available
  </motion.div>
));

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function FridgeAI() {
  const [ingredients, setIngredients] = useState(() => load("fi_ingredients", []));
  const [inputVal, setInputVal] = useState("");
  const [selectedMood, setSelectedMood] = useState("comfort");
  const [filters, setFilters] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [chefQuip, setChefQuip] = useState("");
  const [savedRecipes, setSavedRecipes] = useState(() => load("fi_saved", []));
  const [showSaved, setShowSaved] = useState(false);
  const [streak] = useState(3);
  const [xp, setXP] = useState(() => load("fi_xp", 0));
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const inputRef = useRef(null);

  useEffect(() => { save("fi_ingredients", ingredients); }, [ingredients]);
  useEffect(() => { save("fi_saved", savedRecipes); }, [savedRecipes]);
  useEffect(() => { save("fi_xp", xp); }, [xp]);

  // Online/offline detection
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const addIngredient = useCallback((name, emoji) => {
    const clean = name.trim().toLowerCase();
    if (!clean || ingredients.find(i => i.name === clean)) return;
    setIngredients(prev => [...prev, { name: clean, emoji: emoji || "🥄" }]);
    setInputVal("");
  }, [ingredients]);

  const removeIngredient = useCallback((name) => {
    setIngredients(prev => prev.filter(i => i.name !== name));
  }, []);

  const toggleFilter = useCallback((id) => {
    setFilters(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  }, []);

  const handleGenerate = useCallback(async () => {
    if (ingredients.length === 0) {
      setError("Add at least one ingredient first!");
      setTimeout(() => setError(""), 3000);
      return;
    }
    setLoading(true);
    setError("");
    setRecipes([]);
    try {
      const result = await generateRecipes(ingredients.map(i => i.name), selectedMood, filters);
      setRecipes(result.recipes || []);
      setChefQuip(result.chefQuip || "");
      setHasGenerated(true);
      setXP(x => x + 50);
    } catch (e) {
      setError("Something went wrong. Try again!");
    } finally {
      setLoading(false);
    }
  }, [ingredients, selectedMood, filters]);

  const handleSave = useCallback((recipe) => {
    setSavedRecipes(prev => {
      if (prev.find(r => r.title === recipe.title)) return prev.filter(r => r.title !== recipe.title);
      return [...prev, recipe];
    });
  }, []);

  const handleKey = useCallback((e) => {
    if (e.key === "Enter") addIngredient(inputVal, "🥄");
  }, [inputVal, addIngredient]);

  const moodObj = useMemo(() => MOODS.find(m => m.id === selectedMood) || MOODS[0], [selectedMood]);

  return (
    <div style={{
      minHeight: "100vh",
      background: T.cream,
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      maxWidth: 480,
      margin: "0 auto",
      position: "relative",
    }}>
      {/* ── OFFLINE INDICATOR ── */}
      <AnimatePresence>
        {!isOnline && <OfflineBar />}
      </AnimatePresence>

      {/* ── SAVED PANEL ── */}
      <AnimatePresence>
        {showSaved && (
          <SavedPanel
            saved={savedRecipes}
            onClose={() => setShowSaved(false)}
            onRemove={(title) => setSavedRecipes(prev => prev.filter(r => r.title !== title))}
          />
        )}
      </AnimatePresence>

      {/* ── TOP NAV ── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(255,252,247,0.92)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: `1px solid ${T.border}`,
        padding: "14px 20px",
        paddingTop: "calc(14px + env(safe-area-inset-top, 0px))",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Mini logo */}
          <svg width="34" height="34" viewBox="0 0 200 200" fill="none">
            <defs>
              <linearGradient id="nav-g" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FF6A3D"/><stop offset="100%" stopColor="#FFC13D"/>
              </linearGradient>
            </defs>
            <rect width="200" height="200" rx="48" fill="url(#nav-g)"/>
            <path d="M100 162 C91 162,87 156,87 148 L87 112 C87 109,85 107,83 104 C78 96,75 87,75 77 C75 55,86.2 38,100 38 C113.8 38,125 55,125 77 C125 87,122 96,117 104 C115 107,113 109,113 112 L113 148 C113 156,109 162,100 162Z" fill="white" opacity="0.96"/>
            <path d="M100 90 C100 90,88 80,88 71 C88 63.3,93.4 57,100 57 C106.6 57,112 63.3,112 71 C112 80,100 90,100 90Z" fill="white" opacity="0.75"/>
          </svg>
          <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 20, fontWeight: 800, color: T.ink, letterSpacing: "-0.03em" }}>
            Fridge<span style={{ color: T.coral }}>AI</span>
          </span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <motion.button whileTap={{ scale: 0.88 }} onClick={() => setShowSaved(true)}
            style={{
              background: T.warmWhite, border: `1.5px solid ${T.border}`,
              borderRadius: 13, padding: "8px 14px",
              cursor: "pointer", fontSize: 13, fontWeight: 700, color: T.ink,
              display: "flex", alignItems: "center", gap: 6,
              boxShadow: `0 2px 8px ${T.shadow}`,
            }}>
            📌 {savedRecipes.length > 0 && <span style={{ background: T.coral, color: "#fff", borderRadius: 100, padding: "1px 7px", fontSize: 11 }}>{savedRecipes.length}</span>}
          </motion.button>
          <div style={{
            background: `linear-gradient(135deg, ${T.amber}22, ${T.coral}14)`,
            border: `1.5px solid ${T.amber}40`,
            borderRadius: 13, padding: "8px 12px",
            display: "flex", alignItems: "center", gap: 5,
          }}>
            <span style={{ fontSize: 14 }}>🔥</span>
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, fontWeight: 800, color: T.amber }}>{streak}</span>
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 20px calc(100px + env(safe-area-inset-bottom, 0px))" }}>
        {/* ── STREAK BANNER ── */}
        <StreakBanner streak={streak} xp={xp} />

        {/* ── HERO HEADER ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          style={{ marginBottom: 24, textAlign: "center" }}
        >
          <div style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: 30, fontWeight: 800,
            color: T.ink, letterSpacing: "-0.04em",
            lineHeight: 1.1, marginBottom: 6,
          }}>
            What's in your<br />
            <span style={{ color: T.coral }}>fridge</span> today?
          </div>
          <div style={{ fontSize: 13, color: T.muted, fontWeight: 500 }}>
            Add ingredients · pick a mood · get recipes
          </div>
        </motion.div>

        {/* ── INGREDIENT INPUT ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{ marginBottom: 16 }}
        >
          <div style={{
            display: "flex", gap: 10,
            background: T.cardBg,
            border: `2px solid ${T.border}`,
            borderRadius: 18, padding: "10px 10px 10px 18px",
            boxShadow: `0 4px 20px ${T.shadow}`,
            transition: "border-color 0.2s",
          }}>
            <input
              ref={inputRef}
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Type an ingredient..."
              style={{
                flex: 1, border: "none", outline: "none", background: "transparent",
                fontSize: 15, color: T.ink,
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontWeight: 500,
              }}
            />
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.92 }}
              onClick={() => addIngredient(inputVal, "🥄")}
              style={{
                background: `linear-gradient(135deg, ${T.coral}, ${T.amber})`,
                border: "none", borderRadius: 13,
                padding: "10px 18px",
                color: "#fff", fontWeight: 800, fontSize: 14,
                cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif",
                boxShadow: `0 3px 12px ${T.coral}50`,
              }}
            >+ Add</motion.button>
          </div>
        </motion.div>

        {/* ── QUICK ADD CHIPS ── */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
          style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: T.mutedLight, marginBottom: 8, textTransform: "uppercase" }}>
            Quick Add
          </div>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {QUICK_INGREDIENTS.filter(q => !ingredients.find(i => i.name === q.name)).slice(0, 10).map(q => (
              <motion.button key={q.name}
                whileHover={{ scale: 1.05, y: -1 }} whileTap={{ scale: 0.92 }}
                onClick={() => addIngredient(q.name, q.emoji)}
                style={{
                  background: T.warmWhite, border: `1.5px solid ${T.border}`,
                  borderRadius: 100, padding: "6px 12px",
                  fontSize: 12, fontWeight: 600, color: T.inkLight,
                  cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif",
                  display: "inline-flex", alignItems: "center", gap: 5,
                }}
              >
                <span>{q.emoji}</span> {q.name}
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* ── SELECTED INGREDIENTS ── */}
        <AnimatePresence>
          {ingredients.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              style={{ marginBottom: 16 }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: T.mutedLight, marginBottom: 8, textTransform: "uppercase", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>Your fridge ({ingredients.length})</span>
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => setIngredients([])}
                  style={{ background: "none", border: "none", color: T.coral, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  Clear all
                </motion.button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <AnimatePresence>
                  {ingredients.map(ing => (
                    <IngredientChip key={ing.name} name={ing.name} emoji={ing.emoji} onRemove={() => removeIngredient(ing.name)} />
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── MOOD SELECTOR ── */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: T.mutedLight, marginBottom: 10, textTransform: "uppercase" }}>
            Cooking Mood
          </div>
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
            {MOODS.map(mood => (
              <motion.button key={mood.id}
                whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.94 }}
                onClick={() => setSelectedMood(mood.id)}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                  minWidth: 72, flexShrink: 0,
                  background: selectedMood === mood.id ? mood.bg : T.warmWhite,
                  border: `${selectedMood === mood.id ? 2 : 1.5}px solid ${selectedMood === mood.id ? mood.color : T.border}`,
                  borderRadius: 18, padding: "12px 8px 10px",
                  cursor: "pointer",
                  boxShadow: selectedMood === mood.id ? `0 4px 20px ${mood.color}40` : `0 2px 8px ${T.shadow}`,
                  transition: "all 0.18s",
                }}
              >
                <span style={{ fontSize: 24 }}>{mood.emoji}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: selectedMood === mood.id ? mood.color : T.ink }}>{mood.label}</span>
                {selectedMood === mood.id && (
                  <motion.span initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                    style={{ fontSize: 9, color: mood.color, textAlign: "center", lineHeight: 1.2, fontWeight: 600 }}>
                    {mood.desc}
                  </motion.span>
                )}
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* ── FILTERS ── */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}
          style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: T.mutedLight, marginBottom: 8, textTransform: "uppercase" }}>
            Filters
          </div>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {FILTERS.map(f => (
              <motion.button key={f.id}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.93 }}
                onClick={() => toggleFilter(f.id)}
                style={{
                  background: filters.includes(f.id) ? T.ink : T.warmWhite,
                  border: `1.5px solid ${filters.includes(f.id) ? T.ink : T.border}`,
                  borderRadius: 100, padding: "7px 14px",
                  fontSize: 12, fontWeight: 700,
                  color: filters.includes(f.id) ? "#fff" : T.inkLight,
                  cursor: "pointer", fontFamily: "'Plus Jakarta Sans', sans-serif",
                  transition: "all 0.18s",
                }}
              >{f.label}</motion.button>
            ))}
          </div>
        </motion.div>

        {/* ── ERROR ── */}
        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              style={{
                background: "#FEF2F2", border: "1.5px solid #FECACA", borderRadius: 14,
                padding: "12px 16px", marginBottom: 16, fontSize: 13, color: "#DC2626",
                fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 600,
              }}>
              ⚠️ {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── GENERATE BUTTON ── */}
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleGenerate}
          disabled={loading}
          style={{
            width: "100%",
            background: loading ? T.sand : `linear-gradient(135deg, ${moodObj.color || T.coral}, ${T.amber})`,
            border: "none", borderRadius: 20, padding: "18px",
            color: loading ? T.muted : "#fff",
            fontFamily: "'Syne', sans-serif",
            fontWeight: 800, fontSize: 17, letterSpacing: "-0.01em",
            cursor: loading ? "not-allowed" : "pointer",
            boxShadow: loading ? "none" : `0 6px 28px ${(moodObj.color || T.coral)}55`,
            transition: "all 0.25s",
            marginBottom: 28,
          }}
        >
          {loading ? "🍳 Cooking up ideas..." : `${moodObj.emoji} Generate ${moodObj.label} Recipes`}
        </motion.button>

        {/* ── LOADING ── */}
        <AnimatePresence>
          {loading && <LoadingState />}
        </AnimatePresence>

        {/* ── CHEF QUIP ── */}
        <AnimatePresence>
          {chefQuip && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              style={{
                background: `linear-gradient(135deg, ${moodObj.bg}, ${moodObj.color}18)`,
                border: `1.5px solid ${moodObj.color}35`,
                borderRadius: 18, padding: "14px 18px",
                display: "flex", alignItems: "center", gap: 12,
                marginBottom: 20,
              }}
            >
              <span style={{ fontSize: 28, flexShrink: 0 }}>👨‍🍳</span>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: moodObj.color, letterSpacing: "0.08em", marginBottom: 3, textTransform: "uppercase" }}>Chef FridgeAI</div>
                <div style={{ fontSize: 13, color: T.inkLight, fontFamily: "'Plus Jakarta Sans', sans-serif", fontStyle: "italic", lineHeight: 1.5 }}>
                  "{chefQuip}"
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── RECIPES ── */}
        <AnimatePresence>
          {!loading && recipes.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: T.ink }}>
                  {recipes.length} Recipes Generated
                </div>
                <div style={{
                  background: `${T.amber}20`, border: `1px solid ${T.amber}40`,
                  borderRadius: 100, padding: "4px 12px",
                  fontSize: 11, fontWeight: 700, color: T.amber,
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}>+50 XP earned 🏆</div>
              </div>
              {recipes.map((recipe, i) => (
                <RecipeCard
                  key={recipe.title + i}
                  recipe={recipe}
                  index={i}
                  onSave={handleSave}
                  saved={!!savedRecipes.find(r => r.title === recipe.title)}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── EMPTY STATE ── */}
        {!loading && recipes.length === 0 && hasGenerated === false && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ textAlign: "center", paddingTop: 20 }}>
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              style={{ fontSize: 80, marginBottom: 16 }}
            >🧊</motion.div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 20, fontWeight: 800, color: T.ink, marginBottom: 8 }}>
              Your fridge awaits
            </div>
            <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.6, maxWidth: 280, margin: "0 auto" }}>
              Add ingredients above, pick your mood, and let the AI create something delicious.
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
