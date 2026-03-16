import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Graph,
  UserCircle,
  Cube,
  Tag,
  Database,
  Lightning,
  PuzzlePiece,
  Scales,
  Brain,
  MagnifyingGlass,
  Star,
  ShoppingCart,
  Eye,
  Heart,
  ThumbsUp,
  Sparkle,
  VectorThree,
  ArrowRight,
  TerminalWindow,
  Atom,
  ChartLineUp,
  Cpu,
} from "@phosphor-icons/react";
import Nav from "../components/Nav";
import GridMotion from "../components/GridMotion";

const FEATURES = [
  {
    Icon: Database,
    title: "Zero schema migrations",
    desc: "Map your existing tables with a JSON config file. RecVector adds two small aggregate tables - everything else stays as-is.",
  },
  {
    Icon: Graph,
    title: "Visual studio editor",
    desc: "Run `npx recvector studio` to open a React Flow drag-and-drop UI that introspects your DB and builds the schema config visually.",
  },
  {
    Icon: PuzzlePiece,
    title: "Pluggable adapters",
    desc: "Swap embedding models (OpenAI, Gemini, HuggingFace) and vector databases (Chroma today, Pinecone/Milvus soon) without touching application code.",
  },
  {
    Icon: Lightning,
    title: "No LLM at query time",
    desc: "Profiles are pre-aggregated - `recommend()` reads one row then queries HNSW. Recommendations are vector math, not inference.",
  },
  {
    Icon: Scales,
    title: "MMR + exploration",
    desc: "Built-in Maximal Marginal Relevance reduces redundancy. Vector perturbation adds controlled randomness for daily feed variation.",
  },
  {
    Icon: ChartLineUp,
    title: "Two update strategies",
    desc: "`full_recompute` for accuracy with time decay. `incremental` for O(D) hot-path updates at high interaction frequency.",
  },
];


/* ── GridMotion card items ── */
function GridCard({
  children,
  bg = "var(--bg-3)",
  border = "var(--border)",
}: {
  children: React.ReactNode;
  bg?: string;
  border?: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: "12px",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "18px",
        gap: "8px",
        overflow: "hidden",
      }}
    >
      {children}
    </div>
  );
}

const GRID_ITEMS: React.ReactNode[] = [
  // User profile card
  <GridCard bg="rgba(96,165,250,0.07)" border="rgba(96,165,250,0.2)">
    <UserCircle size={22} color="#60a5fa" weight="duotone" />
    <div
      style={{
        fontSize: "11px",
        fontFamily: "var(--font-mono)",
        color: "#60a5fa",
      }}
    >
      user:u_8821
    </div>
    <div style={{ fontSize: "10px", color: "var(--text-3)", lineHeight: 1.4 }}>
      768-dim profile
      <br />
      last updated 2m ago
    </div>
  </GridCard>,

  // Entity score card
  <GridCard bg="rgba(74,222,128,0.07)" border="rgba(74,222,128,0.2)">
    <Cube size={22} color="#4ade80" weight="duotone" />
    <div
      style={{
        fontSize: "11px",
        fontFamily: "var(--font-mono)",
        color: "#4ade80",
      }}
    >
      product:p_4521
    </div>
    <div
      style={{
        fontSize: "12px",
        fontWeight: 700,
        color: "var(--text)",
        fontFamily: "var(--font-mono)",
      }}
    >
      score: 0.94
    </div>
  </GridCard>,

  // Interaction card - purchase
  <GridCard bg="rgba(196,181,253,0.07)" border="rgba(196,181,253,0.2)">
    <ShoppingCart size={22} color="#c4b5fd" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      purchase event
    </div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      weight: 1.0
    </div>
  </GridCard>,

  // Vector coordinates
  <GridCard>
    <VectorThree size={20} color="var(--amber)" weight="duotone" />
    <div
      style={{
        fontSize: "9px",
        fontFamily: "var(--font-mono)",
        color: "var(--amber)",
        lineHeight: 1.6,
        wordBreak: "break-all",
      }}
    >
      [0.31, -0.82, 0.44,
      <br />
      0.17, 0.63, -0.29…]
    </div>
  </GridCard>,

  // Feature tags
  <GridCard bg="rgba(245,158,11,0.07)" border="rgba(245,158,11,0.2)">
    <Tag size={22} color="var(--amber)" weight="duotone" />
    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
      {["sci-fi", "action", "thriller"].map((t) => (
        <span
          key={t}
          style={{
            fontSize: "9px",
            background: "rgba(245,158,11,0.15)",
            color: "var(--amber)",
            padding: "2px 6px",
            borderRadius: "4px",
            fontFamily: "var(--font-mono)",
          }}
        >
          {t}
        </span>
      ))}
    </div>
  </GridCard>,

  // HNSW query
  <GridCard>
    <MagnifyingGlass size={22} color="var(--text-2)" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>HNSW lookup</div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      topK=10 · O(log N)
    </div>
  </GridCard>,

  // Like interaction
  <GridCard bg="rgba(251,113,133,0.07)" border="rgba(251,113,133,0.2)">
    <Heart size={22} color="#fb7185" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>like event</div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      weight: 0.8
    </div>
  </GridCard>,

  // Star rating
  <GridCard>
    <Star size={22} color="var(--amber)" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      rating: 4.5 / 5
    </div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      weight: 0.9
    </div>
  </GridCard>,

  // Brain / embedding
  <GridCard bg="rgba(52,211,153,0.07)" border="rgba(52,211,153,0.2)">
    <Brain size={22} color="#34d399" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>embed once</div>
    <div style={{ fontSize: "10px", color: "var(--text-3)", lineHeight: 1.4 }}>
      reused at every
      <br />
      recommendation
    </div>
  </GridCard>,

  // Similarity score
  <GridCard>
    <Atom size={22} color="#818cf8" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      cosine similarity
    </div>
    <div
      style={{
        fontSize: "14px",
        fontWeight: 700,
        fontFamily: "var(--font-mono)",
        color: "#818cf8",
      }}
    >
      0.87
    </div>
  </GridCard>,

  // View interaction
  <GridCard bg="rgba(251,191,36,0.07)" border="rgba(251,191,36,0.2)">
    <Eye size={22} color="#fbbf24" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>view event</div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      weight: 0.3
    </div>
  </GridCard>,

  // CLI terminal
  <GridCard>
    <TerminalWindow size={22} color="var(--text-2)" weight="duotone" />
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--green)",
        lineHeight: 1.6,
      }}
    >
      $ npx recvector
      <br /> studio
    </div>
  </GridCard>,

  // Profile vector card
  <GridCard bg="rgba(96,165,250,0.07)" border="rgba(96,165,250,0.2)">
    <Cpu size={22} color="#60a5fa" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      profile vector
    </div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      Σ(wᵢ · vᵢ) / Σwᵢ
    </div>
  </GridCard>,

  // Recommendation result
  <GridCard bg="rgba(74,222,128,0.07)" border="rgba(74,222,128,0.2)">
    <Sparkle size={22} color="#4ade80" weight="duotone" />
    <div style={{ fontSize: "11px", color: "#4ade80", fontWeight: 600 }}>
      Top recommendation
    </div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      entity:e_2201 · 0.96
    </div>
  </GridCard>,

  // Graph connection
  <GridCard>
    <Graph size={22} color="var(--amber)" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>vector space</div>
    <div style={{ fontSize: "10px", color: "var(--text-3)" }}>
      geometry = similarity
    </div>
  </GridCard>,

  // ThumbsUp interaction
  <GridCard bg="rgba(196,181,253,0.07)" border="rgba(196,181,253,0.2)">
    <ThumbsUp size={22} color="#c4b5fd" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>upvote event</div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      weight: 0.7
    </div>
  </GridCard>,

  // Scored entity 2
  <GridCard>
    <Cube size={22} color="#4ade80" weight="duotone" />
    <div
      style={{
        fontSize: "11px",
        fontFamily: "var(--font-mono)",
        color: "#4ade80",
      }}
    >
      article:a_0934
    </div>
    <div
      style={{
        fontSize: "12px",
        fontWeight: 700,
        color: "var(--text)",
        fontFamily: "var(--font-mono)",
      }}
    >
      score: 0.91
    </div>
  </GridCard>,

  // User profile 2
  <GridCard bg="rgba(96,165,250,0.07)" border="rgba(96,165,250,0.2)">
    <UserCircle size={22} color="#60a5fa" weight="duotone" />
    <div
      style={{
        fontSize: "11px",
        fontFamily: "var(--font-mono)",
        color: "#60a5fa",
      }}
    >
      user:u_3314
    </div>
    <div style={{ fontSize: "10px", color: "var(--text-3)", lineHeight: 1.4 }}>
      1024 interactions
      <br />
      incremental mode
    </div>
  </GridCard>,

  // Time decay
  <GridCard>
    <ChartLineUp size={22} color="var(--amber)" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>time decay</div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      0.95^age_days
    </div>
  </GridCard>,

  // Category feature
  <GridCard bg="rgba(245,158,11,0.07)" border="rgba(245,158,11,0.2)">
    <Tag size={22} color="var(--amber)" weight="duotone" />
    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
      {["drama", "indie", "2024"].map((t) => (
        <span
          key={t}
          style={{
            fontSize: "9px",
            background: "rgba(245,158,11,0.15)",
            color: "var(--amber)",
            padding: "2px 6px",
            borderRadius: "4px",
            fontFamily: "var(--font-mono)",
          }}
        >
          {t}
        </span>
      ))}
    </div>
  </GridCard>,

  // MMR diversity
  <GridCard>
    <Scales size={22} color="#818cf8" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      MMR diversity
    </div>
    <div style={{ fontSize: "10px", color: "var(--text-3)" }}>
      λ=0.7 relevance
      <br />
      0.3 diversity
    </div>
  </GridCard>,

  // Embedding model
  <GridCard bg="rgba(52,211,153,0.07)" border="rgba(52,211,153,0.2)">
    <Brain size={22} color="#34d399" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>OpenAI embed</div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      text-embedding-3-small
    </div>
  </GridCard>,

  // Similarity 2
  <GridCard>
    <Atom size={22} color="#818cf8" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      cosine similarity
    </div>
    <div
      style={{
        fontSize: "14px",
        fontWeight: 700,
        fontFamily: "var(--font-mono)",
        color: "#818cf8",
      }}
    >
      0.79
    </div>
  </GridCard>,

  // Popular entity
  <GridCard bg="rgba(251,113,133,0.07)" border="rgba(251,113,133,0.2)">
    <Star size={22} color="#fb7185" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      popularity boost
    </div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      β · log(1 + pop)
    </div>
  </GridCard>,

  // View 2
  <GridCard bg="rgba(251,191,36,0.07)" border="rgba(251,191,36,0.2)">
    <Eye size={22} color="#fbbf24" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      scroll depth 80%
    </div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      weight: 0.5
    </div>
  </GridCard>,

  // Arrow / flow
  <GridCard>
    <ArrowRight size={22} color="var(--text-2)" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      logInteraction()
    </div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--text-3)",
      }}
    >
      → profile update
    </div>
  </GridCard>,

  // Scored entity 3
  <GridCard bg="rgba(74,222,128,0.07)" border="rgba(74,222,128,0.2)">
    <Cube size={22} color="#4ade80" weight="duotone" />
    <div
      style={{
        fontSize: "11px",
        fontFamily: "var(--font-mono)",
        color: "#4ade80",
      }}
    >
      video:v_7712
    </div>
    <div
      style={{
        fontSize: "12px",
        fontWeight: 700,
        color: "var(--text)",
        fontFamily: "var(--font-mono)",
      }}
    >
      score: 0.88
    </div>
  </GridCard>,

  // Chroma DB
  <GridCard>
    <Database size={22} color="var(--text-2)" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>
      Chroma vector DB
    </div>
    <div style={{ fontSize: "10px", color: "var(--text-3)" }}>
      HNSW · cosine · 1M+
    </div>
  </GridCard>,

  // Lightning fast
  <GridCard>
    <Lightning size={22} color="var(--amber)" weight="duotone" />
    <div style={{ fontSize: "11px", color: "var(--text-2)" }}>recommend()</div>
    <div
      style={{
        fontSize: "10px",
        fontFamily: "var(--font-mono)",
        color: "var(--amber)",
      }}
    >
      &lt;100ms p95
    </div>
  </GridCard>,
];

export default function HomePage({ onSearch }: { onSearch?: () => void }) {
  return (
    <div style={{ minHeight: "100vh", overflowX: "hidden" }}>
      <Nav onSearch={onSearch} />

      {/* ── HERO ── */}
      <section
        style={{
          position: "relative",
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "120px 24px 80px",
          overflow: "hidden",
        }}
      >
        {/* GridMotion background */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
          }}
        >
          <GridMotion items={GRID_ITEMS} gradientColor="rgba(10,10,11,0.88)" />
        </div>

        {/* Amber orb glow */}
        <div
          style={{
            position: "absolute",
            top: "30%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "600px",
            height: "400px",
            background:
              "radial-gradient(ellipse, rgba(245,158,11,0.07) 0%, transparent 70%)",
            pointerEvents: "none",
            zIndex: 1,
            animation: "drift 8s ease-in-out infinite",
          }}
        />

        {/* Hero content */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {/* Badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "6px 14px",
              background: "var(--bg-3)",
              border: "1px solid var(--border-strong)",
              borderRadius: "100px",
              fontSize: "12px",
              color: "var(--text-2)",
              marginBottom: "32px",
              animation: "fadeUp 0.5s ease both",
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.04em",
            }}
          >
            <span
              style={{
                width: "6px",
                height: "6px",
                background: "var(--green)",
                borderRadius: "50%",
                boxShadow: "0 0 8px var(--green)",
                flexShrink: 0,
                animation: "blink 2s ease infinite",
              }}
            />
            open source · MIT · v0.1.6
          </div>

          {/* Headline */}
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(42px, 7vw, 80px)",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              textAlign: "center",
              maxWidth: "780px",
              marginBottom: "24px",
              animation: "fadeUp 0.55s 0.05s ease both",
              opacity: 0,
            }}
          >
            AI recommendations
            <br />
            <span
              style={{
                background:
                  "linear-gradient(135deg, var(--amber) 0%, #fb923c 50%, var(--amber-2) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                fontSize: "clamp(30px, 5vw, 58px)",
              }}
            >
              without the headache.
            </span>
          </h1>

          {/* Subheadline */}
          <p
            style={{
              fontSize: "clamp(16px, 2vw, 19px)",
              color: "var(--text)",
              textAlign: "center",
              maxWidth: "520px",
              lineHeight: 1.6,
              marginBottom: "44px",
              animation: "fadeUp 0.55s 0.12s ease both",
              opacity: 0,
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              background: "rgba(10,10,11,0.18)",
              borderRadius: "10px",
              padding: "10px 18px",
              textShadow: "0 1px 8px rgba(0,0,0,0.7)",
            }}
          >
            Drop-in SDK that maps your existing database schema to vector-based
            similarity search. Zero migrations. No LLM at query time. Plug in
            OpenAI, Gemini, or any embedding model.
          </p>

          {/* CTAs */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              flexWrap: "wrap",
              justifyContent: "center",
              marginBottom: "72px",
              animation: "fadeUp 0.55s 0.18s ease both",
              opacity: 0,
            }}
          >
            <Link
              to="/docs"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 28px",
                background: "var(--amber)",
                color: "#0a0a0b",
                borderRadius: "var(--radius)",
                fontWeight: 600,
                fontSize: "15px",
                fontFamily: "var(--font-display)",
                transition: "all 0.15s",
                boxShadow: "0 0 0 0 rgba(245,158,11,0)",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.background = "var(--amber-2)";
                el.style.boxShadow = "0 0 30px rgba(245,158,11,0.3)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.background = "var(--amber)";
                el.style.boxShadow = "0 0 0 0 rgba(245,158,11,0)";
              }}
            >
              Read the docs →
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 28px",
                background: "var(--bg-3)",
                color: "var(--text)",
                border: "1px solid var(--border-strong)",
                borderRadius: "var(--radius)",
                fontWeight: 500,
                fontSize: "15px",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor =
                  "var(--border-strong)";
                (e.currentTarget as HTMLElement).style.background =
                  "var(--bg-4)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background =
                  "var(--bg-3)";
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              View on GitHub
            </a>
          </div>

          {/* Quick install strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "12px 20px",
              background: "var(--bg-2)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)",
              fontFamily: "var(--font-mono)",
              fontSize: "13px",
              color: "var(--text-2)",
              animation: "fadeUp 0.55s 0.24s ease both",
              opacity: 0,
            }}
          >
            <span style={{ color: "var(--text-3)" }}>$</span>
            <span style={{ color: "var(--text)" }}>npm install</span>
            <span style={{ color: "var(--green)" }}>
              @recvector/sdk @recvector/adapters
            </span>
            <CopyInline code="npm install @recvector/sdk @recvector/adapters" />
          </div>
        </div>

        {/* Scroll indicator */}
        <div
          style={{
            position: "absolute",
            bottom: "32px",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "6px",
            opacity: 0.4,
            animation: "fadeIn 1s 1s ease both",
            zIndex: 2,
          }}
        >
          <span
            style={{
              fontSize: "11px",
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.08em",
              color: "var(--text-3)",
            }}
          >
            SCROLL
          </span>
          <svg width="12" height="20" viewBox="0 0 12 20" fill="none">
            <rect
              x="1"
              y="1"
              width="10"
              height="18"
              rx="5"
              stroke="var(--text-3)"
              strokeWidth="1"
            />
            <circle
              cx="6"
              cy="6"
              r="1.5"
              fill="var(--text-3)"
              style={{ animation: "float-up 1.5s ease infinite" }}
            />
          </svg>
        </div>
      </section>

      {/* ── FEATURES GRID ── */}
      <section
        style={{
          padding: "96px 24px",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <Label text="FEATURES" />
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 4vw, 42px)",
              fontWeight: 700,
              letterSpacing: "-0.025em",
              marginBottom: "12px",
              marginTop: "12px",
            }}
          >
            Built for production from day one.
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "1px",
              background: "var(--border)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)",
              overflow: "hidden",
            }}
          >
            {FEATURES.map((f) => (
              <div
                key={f.title}
                style={{
                  padding: "32px",
                  background: "var(--bg)",
                  transition: "background 0.2s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background =
                    "var(--bg-2)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background =
                    "var(--bg)";
                }}
              >
                <div
                  style={{
                    marginBottom: "14px",
                    color: "var(--amber)",
                    lineHeight: 1,
                  }}
                >
                  <f.Icon size={22} weight="duotone" />
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "16px",
                    fontWeight: 600,
                    marginBottom: "8px",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {f.title}
                </div>
                <div
                  style={{
                    fontSize: "13px",
                    color: "var(--text-2)",
                    lineHeight: 1.65,
                  }}
                >
                  {f.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS (flow diagram) ── */}
      <section
        style={{
          padding: "96px 24px",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div style={{ maxWidth: "860px", margin: "0 auto" }}>
          <Label text="ARCHITECTURE" />
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 4vw, 42px)",
              fontWeight: 700,
              letterSpacing: "-0.025em",
              marginBottom: "12px",
              marginTop: "12px",
            }}
          >
            How recommendations actually work.
          </h2>
          <p
            style={{
              color: "var(--text-2)",
              fontSize: "16px",
              marginBottom: "56px",
              maxWidth: "480px",
            }}
          >
            A compressed user taste profile lives in the same vector space as
            all your entities. Recommendation is just geometry.
          </p>

          <FlowDiagram />

          <div style={{ marginTop: "32px", textAlign: "center" }}>
            <Link
              to="/docs"
              style={{
                fontSize: "13px",
                color: "var(--text-2)",
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--amber)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--text-2)";
              }}
            >
              Deep dive: How recommendations work →
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section
        style={{
          padding: "96px 24px",
          borderTop: "1px solid var(--border)",
          background: "var(--bg-2)",
          textAlign: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Glow */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 60% 80% at 50% 100%, rgba(245,158,11,0.07) 0%, transparent 60%)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{ position: "relative", maxWidth: "560px", margin: "0 auto" }}
        >
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(32px, 5vw, 52px)",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.1,
              marginBottom: "20px",
            }}
          >
            Ready to add recommendations?
          </h2>
          <p
            style={{
              color: "var(--text-2)",
              fontSize: "16px",
              marginBottom: "40px",
              lineHeight: 1.65,
            }}
          >
            Read the docs to understand the full schema config, API surface, CLI
            commands, and production best practices.
          </p>
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link
              to="/docs"
              style={{
                padding: "13px 32px",
                background: "var(--amber)",
                color: "#0a0a0b",
                borderRadius: "var(--radius)",
                fontWeight: 600,
                fontSize: "15px",
                fontFamily: "var(--font-display)",
                transition: "all 0.15s",
                boxShadow: "0 4px 32px rgba(245,158,11,0.2)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background =
                  "var(--amber-2)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background =
                  "var(--amber)";
              }}
            >
              Read the docs →
            </Link>
            <Link
              to="/docs#api-reference"
              style={{
                padding: "13px 32px",
                background: "transparent",
                color: "var(--text)",
                border: "1px solid var(--border-strong)",
                borderRadius: "var(--radius)",
                fontWeight: 500,
                fontSize: "15px",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor =
                  "rgba(255,255,255,0.25)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor =
                  "var(--border-strong)";
              }}
            >
              API Reference
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer
        style={{
          borderTop: "1px solid var(--border)",
          padding: "32px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          maxWidth: "1200px",
          margin: "0 auto",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: "13px",
              color: "var(--text-3)",
            }}
          >
            RecVector
          </span>
          <span style={{ color: "var(--text-3)", fontSize: "12px" }}>·</span>
          <span
            style={{
              color: "var(--text-3)",
              fontSize: "12px",
              fontFamily: "var(--font-mono)",
            }}
          >
            MIT License
          </span>
        </div>
        <div style={{ display: "flex", gap: "24px" }}>
          {["Docs", "GitHub", "npm"].map((l) => (
            <a
              key={l}
              href={l === "Docs" ? "/docs" : "#"}
              style={{
                fontSize: "13px",
                color: "var(--text-3)",
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--text-2)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--text-3)";
              }}
            >
              {l}
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
}

/* ── Sub-components ── */

function Label({ text }: { text: string }) {
  return (
    <div
      style={{
        fontFamily: "var(--font-mono)",
        fontSize: "11px",
        letterSpacing: "0.1em",
        color: "var(--amber)",
        textTransform: "uppercase",
        display: "flex",
        alignItems: "center",
        gap: "8px",
      }}
    >
      <span
        style={{
          width: "20px",
          height: "1px",
          background: "var(--amber)",
          opacity: 0.5,
          display: "inline-block",
        }}
      />
      {text}
    </div>
  );
}

function FlowDiagram() {
  const nodes = [
    {
      id: "user-action",
      label: "User Action",
      sub: "like, view, purchase",
      color: "#60a5fa",
      Icon: UserCircle,
    },
    {
      id: "log",
      label: "logInteraction()",
      sub: "increments counter",
      color: "#f59e0b",
      Icon: ArrowRight,
    },
    {
      id: "profile",
      label: "Profile Update",
      sub: "weighted avg of entity vectors",
      color: "#4ade80",
      Icon: Brain,
    },
    {
      id: "recommend",
      label: "recommend()",
      sub: "HNSW search + scoring",
      color: "#c4b5fd",
      Icon: MagnifyingGlass,
    },
    {
      id: "results",
      label: "Top-K Results",
      sub: "ranked by α·sim + β·pop",
      color: "#f59e0b",
      Icon: Sparkle,
    },
  ];

  return (
    <div
      style={{
        background: "var(--bg-2)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        padding: "32px 24px",
        overflowX: "auto",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0",
          minWidth: "600px",
        }}
      >
        {nodes.map((n, i) => (
          <div
            key={n.id}
            style={{ display: "flex", alignItems: "center", flex: 1 }}
          >
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "12px",
                  background: `${n.color}15`,
                  border: `1px solid ${n.color}40`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <n.Icon size={20} color={n.color} weight="duotone" />
              </div>
              <div
                style={{
                  textAlign: "center",
                  fontSize: "12px",
                  fontWeight: 600,
                  fontFamily: "var(--font-mono)",
                  color: n.color,
                  whiteSpace: "nowrap",
                }}
              >
                {n.label}
              </div>
              <div
                style={{
                  textAlign: "center",
                  fontSize: "11px",
                  color: "var(--text-3)",
                  maxWidth: "100px",
                  lineHeight: 1.4,
                  whiteSpace: "nowrap",
                }}
              >
                {n.sub}
              </div>
            </div>
            {i < nodes.length - 1 && (
              <svg
                width="32"
                height="16"
                viewBox="0 0 32 16"
                style={{ flexShrink: 0 }}
              >
                <line
                  x1="0"
                  y1="8"
                  x2="24"
                  y2="8"
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <polygon points="24,4 32,8 24,12" fill="var(--border-strong)" />
              </svg>
            )}
          </div>
        ))}
      </div>

      {/* Vector math note */}
      <div
        style={{
          marginTop: "28px",
          paddingTop: "20px",
          borderTop: "1px solid var(--border)",
          display: "flex",
          gap: "24px",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {[
          {
            label: "Profile vector",
            val: "Σ(wᵢ · vᵢ) / Σwᵢ",
            note: "weighted avg",
          },
          {
            label: "Interaction weight",
            val: "base_weight × 0.95^age_days",
            note: "time decay",
          },
          {
            label: "Final score",
            val: "0.8 × similarity + 0.2 × log(1+pop)",
            note: "tunable",
          },
        ].map((f) => (
          <div key={f.label} style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "11px",
                color: "var(--text-3)",
                marginBottom: "4px",
              }}
            >
              {f.label}
            </div>
            <code
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "12px",
                color: "var(--amber)",
                display: "block",
                marginBottom: "2px",
              }}
            >
              {f.val}
            </code>
            <div
              style={{
                fontSize: "11px",
                color: "var(--text-3)",
                fontStyle: "italic",
              }}
            >
              {f.note}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CopyInline({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      style={{
        background: "none",
        border: "none",
        cursor: "pointer",
        color: copied ? "var(--green)" : "var(--text-3)",
        padding: "2px 4px",
        marginLeft: "4px",
        transition: "color 0.15s",
        fontSize: "13px",
      }}
      title="Copy"
    >
      {copied ? (
        "✓"
      ) : (
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
      )}
    </button>
  );
}
