import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  Database,
  Graph,
  Lightning,
  PuzzlePiece,
  Info,
  Warning,
  CheckCircle,
  UserCircle,
  Cube,
  Tag,
  ArrowsLeftRight,
} from "@phosphor-icons/react";
import Nav from "../components/Nav";
import CodeBlock from "../components/CodeBlock";

/* ─── NAV STRUCTURE ─── */
const NAV_SECTIONS = [
  {
    group: "Getting Started",
    items: [
      { id: "introduction", label: "Introduction" },
      { id: "installation", label: "Installation" },
      { id: "quickstart", label: "Quickstart" },
      { id: "configuration", label: "Configuration" },
    ],
  },
  {
    group: "Core Concepts",
    items: [
      { id: "four-entities", label: "Four Entities" },
      { id: "schema-json", label: "Schema JSON" },
      { id: "how-it-works", label: "How It Works" },
      { id: "profile-strategies", label: "Profile Strategies" },
    ],
  },
  {
    group: "API Reference",
    items: [
      { id: "create-rec-engine", label: "createRecEngine()" },
      { id: "log-interaction", label: "logInteraction()" },
      { id: "recommend", label: "recommend()" },
      { id: "upsert-entity", label: "upsertEntity()" },
      { id: "sync-entities", label: "syncEntities()" },
      { id: "update-user-profile", label: "updateUserProfile()" },
      { id: "bootstrap-profiles", label: "bootstrapProfiles()" },
      { id: "destroy", label: "destroy()" },
    ],
  },
  {
    group: "CLI Reference",
    items: [
      { id: "cli-studio", label: "studio" },
      { id: "cli-bootstrap", label: "bootstrap" },
      { id: "cli-reset", label: "reset" },
    ],
  },
  {
    group: "Advanced",
    items: [
      { id: "mmr-diversity", label: "MMR & Diversity" },
      { id: "exploration", label: "Exploration" },
      { id: "embedding-models", label: "Embedding Models" },
      { id: "vector-db", label: "Vector DB Adapters" },
      { id: "error-handling", label: "Error Handling" },
      { id: "performance", label: "Performance Guide" },
    ],
  },
  {
    group: "Examples",
    items: [
      { id: "example-ecommerce", label: "E-Commerce" },
      { id: "example-video", label: "Video Platform" },
      { id: "example-nextjs", label: "Next.js Integration" },
    ],
  },
];

export default function DocsPage({ onSearch }: { onSearch?: () => void }) {
  const [activeSection, setActiveSection] = useState("introduction");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const contentRef = useRef<HTMLDivElement>(null);

  // Handle hash navigation
  useEffect(() => {
    const hash = location.hash.replace("#", "");
    if (hash) {
      setActiveSection(hash);
      setTimeout(() => {
        document
          .getElementById(hash)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [location.hash]);

  // Intersection observer for active section tracking
  useEffect(() => {
    const allIds = NAV_SECTIONS.flatMap((g) => g.items.map((i) => i.id));
    const observers: IntersectionObserver[] = [];

    allIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveSection(id);
        },
        { rootMargin: "-60px 0px -60% 0px", threshold: 0 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const scrollTo = (id: string) => {
    setActiveSection(id);
    setSidebarOpen(false);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
    >
      <Nav onSearch={onSearch} />

      <div
        style={{
          display: "flex",
          flex: 1,
          paddingTop: "56px",
          width: "100%",
        }}
      >
        {/* Sidebar toggle (mobile) */}
        <button
          onClick={() => setSidebarOpen((o) => !o)}
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            zIndex: 50,
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: "var(--amber)",
            border: "none",
            cursor: "pointer",
            display: "none",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 20px rgba(245,158,11,0.4)",
            color: "#0a0a0b",
          }}
          className="sidebar-toggle"
          aria-label="Toggle navigation"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* ── LEFT SIDEBAR ── */}
        <aside
          style={{
            width: "240px",
            flexShrink: 0,
            position: "sticky",
            top: "56px",
            height: "calc(100vh - 56px)",
            overflowY: "auto",
            borderRight: "1px solid var(--border)",
            padding: "24px 0 40px",
            scrollbarWidth: "thin",
          }}
          className={`docs-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
        >
          <button
            onClick={onSearch}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: "0 16px 8px",
              padding: "8px 12px",
              background: "var(--bg-3)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              cursor: "pointer",
              color: "var(--text-3)",
              fontSize: "12.5px",
              fontFamily: "var(--font-body)",
              width: "calc(100% - 32px)",
              textAlign: "left",
              transition: "border-color 0.15s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor =
                "var(--border-strong)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor =
                "var(--border)";
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ flexShrink: 0 }}
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <span style={{ flex: 1 }}>Search…</span>
            <kbd
              style={{
                padding: "1px 5px",
                fontSize: "10px",
                fontFamily: "var(--font-mono)",
                background: "var(--bg-4)",
                border: "1px solid var(--border)",
                borderRadius: "3px",
              }}
            >
              ⌘K
            </kbd>
          </button>

          {NAV_SECTIONS.map((section) => (
            <div key={section.group} style={{ marginBottom: "8px" }}>
              <div
                style={{
                  fontSize: "10px",
                  fontFamily: "var(--font-mono)",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--text-3)",
                  padding: "8px 20px 4px",
                  fontWeight: 500,
                }}
              >
                {section.group}
              </div>
              {section.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    padding: "6px 20px",
                    fontSize: "13px",
                    cursor: "pointer",
                    border: "none",
                    background:
                      activeSection === item.id
                        ? "var(--amber-dim)"
                        : "transparent",
                    color:
                      activeSection === item.id
                        ? "var(--amber)"
                        : "var(--text-2)",
                    borderRight:
                      activeSection === item.id
                        ? "2px solid var(--amber)"
                        : "2px solid transparent",
                    fontFamily:
                      item.id.startsWith("cli-") ||
                      [
                        "create-rec-engine",
                        "log-interaction",
                        "recommend",
                        "upsert-entity",
                        "sync-entities",
                        "update-user-profile",
                        "bootstrap-profiles",
                        "destroy",
                      ].includes(item.id)
                        ? "var(--font-mono)"
                        : "var(--font-body)",
                    fontWeight: activeSection === item.id ? 500 : 400,
                    transition: "all 0.15s",
                    lineHeight: 1.5,
                  }}
                  onMouseEnter={(e) => {
                    if (activeSection !== item.id)
                      (e.currentTarget as HTMLElement).style.color =
                        "var(--text)";
                  }}
                  onMouseLeave={(e) => {
                    if (activeSection !== item.id)
                      (e.currentTarget as HTMLElement).style.color =
                        "var(--text-2)";
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main
          ref={contentRef}
          style={{
            flex: 1,
            minWidth: 0,
            padding: "48px 48px 120px",
          }}
        >
          <DocContent />
        </main>

        {/* ── RIGHT: On this page ── */}
        <aside
          style={{
            width: "200px",
            flexShrink: 0,
            position: "sticky",
            top: "56px",
            height: "calc(100vh - 56px)",
            padding: "32px 20px",
            borderLeft: "1px solid var(--border)",
            fontSize: "12px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
          className="docs-toc"
        >
          <div
            style={{
              fontSize: "10px",
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--text-3)",
              marginBottom: "8px",
            }}
          >
            On this page
          </div>
          {NAV_SECTIONS.flatMap((g) => g.items).map((item) => (
            <button
              key={item.id}
              onClick={() => scrollTo(item.id)}
              style={{
                display: "block",
                textAlign: "left",
                padding: "4px 0",
                fontSize: "12px",
                cursor: "pointer",
                border: "none",
                background: "transparent",
                color:
                  activeSection === item.id ? "var(--amber)" : "var(--text-3)",
                transition: "color 0.15s",
                lineHeight: 1.5,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = "var(--text-2)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color =
                  activeSection === item.id ? "var(--amber)" : "var(--text-3)";
              }}
            >
              {item.label}
            </button>
          ))}
        </aside>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .docs-toc { display: none !important; }
        }
        @media (max-width: 768px) {
          .docs-sidebar {
            position: fixed !important;
            left: 0; top: 56px; bottom: 0;
            transform: translateX(-100%);
            z-index: 40;
            background: var(--bg);
            transition: transform 0.25s ease;
            border-right: 1px solid var(--border-strong) !important;
          }
          .docs-sidebar.sidebar-open { transform: translateX(0); }
          .sidebar-toggle { display: flex !important; }
          main { padding: 32px 20px 80px !important; }
        }
      `}</style>
    </div>
  );
}

/* ─── ALL DOC CONTENT ─── */
function DocContent() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "80px" }}>
      <IntroSection />
      <InstallSection />
      <QuickstartSection />
      <ConfigSection />
      <FourEntitiesSection />
      <SchemaJsonSection />
      <HowItWorksSection />
      <ProfileStrategiesSection />
      <ApiCreateSection />
      <ApiLogInteractionSection />
      <ApiRecommendSection />
      <ApiUpsertEntitySection />
      <ApiSyncEntitiesSection />
      <ApiUpdateUserProfileSection />
      <ApiBootstrapProfilesSection />
      <ApiDestroySection />
      <CliStudioSection />
      <CliBootstrapSection />
      <CliResetSection />
      <MmrSection />
      <ExplorationSection />
      <EmbeddingModelsSection />
      <VectorDbSection />
      <ErrorHandlingSection />
      <PerformanceSection />
      <ExampleEcommerceSection />
      <ExampleVideoSection />
      <ExampleNextjsSection />
    </div>
  );
}

/* ─── SHARED COMPONENTS ─── */

function DocSection({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} style={{ scrollMarginTop: "72px" }}>
      {children}
    </section>
  );
}

function H1({ children }: { children: React.ReactNode }) {
  return (
    <h1
      style={{
        fontFamily: "var(--font-display)",
        fontSize: "clamp(28px, 4vw, 38px)",
        fontWeight: 800,
        letterSpacing: "-0.03em",
        lineHeight: 1.1,
        marginBottom: "16px",
        color: "var(--text)",
      }}
    >
      {children}
    </h1>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2
      style={{
        fontFamily: "var(--font-display)",
        fontSize: "22px",
        fontWeight: 700,
        letterSpacing: "-0.02em",
        marginBottom: "12px",
        marginTop: "40px",
        color: "var(--text)",
      }}
    >
      {children}
    </h2>
  );
}

function Lead({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: "16px",
        color: "var(--text-2)",
        lineHeight: 1.7,
        marginBottom: "28px",
        maxWidth: "600px",
      }}
    >
      {children}
    </p>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: "14px",
        color: "var(--text-2)",
        lineHeight: 1.75,
        marginBottom: "16px",
      }}
    >
      {children}
    </p>
  );
}

function InlineCode({ children }: { children: React.ReactNode }) {
  return (
    <code
      style={{
        fontFamily: "var(--font-mono)",
        fontSize: "12.5px",
        background: "var(--bg-3)",
        border: "1px solid var(--border)",
        borderRadius: "4px",
        padding: "1px 6px",
        color: "var(--amber)",
      }}
    >
      {children}
    </code>
  );
}

function Callout({
  type = "note",
  children,
}: {
  type?: "note" | "warning" | "tip";
  children: React.ReactNode;
}) {
  const styles = {
    note: {
      bg: "rgba(96,165,250,0.07)",
      border: "rgba(96,165,250,0.25)",
      Icon: Info,
      color: "var(--blue)",
    },
    warning: {
      bg: "rgba(251,191,36,0.07)",
      border: "rgba(251,191,36,0.25)",
      Icon: Warning,
      color: "var(--amber)",
    },
    tip: {
      bg: "rgba(74,222,128,0.07)",
      border: "rgba(74,222,128,0.25)",
      Icon: CheckCircle,
      color: "var(--green)",
    },
  };
  const s = styles[type];
  return (
    <div
      style={{
        display: "flex",
        gap: "12px",
        padding: "16px",
        background: s.bg,
        border: `1px solid ${s.border}`,
        borderRadius: "var(--radius)",
        marginBottom: "16px",
      }}
    >
      <s.Icon
        size={16}
        weight="duotone"
        color={s.color}
        style={{ flexShrink: 0, marginTop: "2px" }}
      />
      <div
        style={{ fontSize: "13px", color: "var(--text-2)", lineHeight: 1.7 }}
      >
        {children}
      </div>
    </div>
  );
}

function PropTable({
  rows,
}: {
  rows: Array<{
    name: string;
    type: string;
    required?: boolean;
    default?: string;
    desc: string;
  }>;
}) {
  return (
    <div
      style={{
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        overflow: "hidden",
        marginBottom: "24px",
        fontSize: "13px",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "180px 100px 90px 1fr",
          padding: "8px 16px",
          background: "var(--bg-3)",
          borderBottom: "1px solid var(--border)",
          gap: "12px",
        }}
      >
        {["Parameter", "Type", "Required", "Description"].map((h) => (
          <div
            key={h}
            style={{
              fontSize: "11px",
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--text-3)",
            }}
          >
            {h}
          </div>
        ))}
      </div>
      {rows.map((r, i) => (
        <div
          key={r.name}
          style={{
            display: "grid",
            gridTemplateColumns: "180px 100px 90px 1fr",
            padding: "12px 16px",
            gap: "12px",
            borderBottom:
              i < rows.length - 1 ? "1px solid var(--border)" : "none",
            alignItems: "start",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "var(--amber)",
            }}
          >
            {r.name}
          </div>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "var(--blue)",
            }}
          >
            {r.type}
          </div>
          <div
            style={{
              fontSize: "11px",
              padding: "2px 6px",
              borderRadius: "3px",
              background: r.required ? "rgba(248,113,113,0.1)" : "var(--bg-4)",
              color: r.required ? "var(--red)" : "var(--text-3)",
              alignSelf: "flex-start",
              whiteSpace: "nowrap",
            }}
          >
            {r.required
              ? "required"
              : r.default
              ? `= ${r.default}`
              : "optional"}
          </div>
          <div
            style={{
              color: "var(--text-2)",
              lineHeight: 1.55,
              fontSize: "12.5px",
            }}
          >
            {r.desc}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── SECTIONS ─── */

function IntroSection() {
  return (
    <DocSection id="introduction">
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          fontSize: "11px",
          fontFamily: "var(--font-mono)",
          letterSpacing: "0.08em",
          color: "var(--amber)",
          textTransform: "uppercase",
          marginBottom: "12px",
        }}
      >
        <span
          style={{
            width: "16px",
            height: "1px",
            background: "var(--amber)",
            opacity: 0.5,
            display: "inline-block",
          }}
        />
        Getting Started
      </div>
      <H1>RecVector</H1>
      <Lead>
        Open-source recommendation engine SDK for TypeScript/Node.js. Add
        AI-powered content-based recommendations to any existing application
        without changing your database schema.
      </Lead>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "12px",
          marginBottom: "32px",
        }}
      >
        {[
          {
            Icon: Database,
            title: "Zero schema changes",
            desc: "JSON mapping over your existing tables",
          },
          {
            Icon: Graph,
            title: "Visual editor",
            desc: "Drag-and-drop schema builder GUI",
          },
          {
            Icon: Lightning,
            title: "No LLM at query time",
            desc: "Recommendations are vector math - no tokens burned per request",
          },
          {
            Icon: PuzzlePiece,
            title: "Pluggable",
            desc: "Swap embedding models and vector DBs",
          },
        ].map((f) => (
          <div
            key={f.title}
            style={{
              padding: "16px",
              background: "var(--bg-2)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
            }}
          >
            <div
              style={{
                color: "var(--amber)",
                marginBottom: "8px",
                lineHeight: 1,
              }}
            >
              <f.Icon size={20} weight="duotone" />
            </div>
            <div
              style={{ fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}
            >
              {f.title}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-3)" }}>
              {f.desc}
            </div>
          </div>
        ))}
      </div>

      <P>
        RecVector works by mapping your existing users, content, and
        interactions through a JSON schema file. It embeds your content into a
        vector space once, then computes lightweight user profiles as a weighted
        average of the vectors they've interacted with. Recommendations are pure
        geometry: find the entity vectors geometrically closest to the user's
        profile.
      </P>
      <P>
        Supported databases: PostgreSQL, MySQL, SQLite. Supported embedding
        models: OpenAI, Gemini, HuggingFace. Vector database: Chroma (v1), with
        Pinecone and Milvus on the roadmap.
      </P>
    </DocSection>
  );
}

function PkgTabs() {
  const [active, setActive] = useState(0);
  const tabs = [
    {
      label: "npm",
      code: "npm install @recvector/sdk @recvector/adapters",
      color: "#f87171",
    },
    {
      label: "yarn",
      code: "yarn add @recvector/sdk @recvector/adapters",
      color: "#60a5fa",
    },
    {
      label: "pnpm",
      code: "pnpm add @recvector/sdk @recvector/adapters",
      color: "#4ade80",
    },
  ];
  const tab = tabs[active]!;
  return (
    <div
      style={{
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        overflow: "hidden",
        marginBottom: "24px",
      }}
    >
      {/* Tab strip */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid var(--border)",
          background: "var(--bg-3)",
        }}
      >
        {tabs.map((t, i) => {
          const isActive = i === active;
          return (
            <button
              key={t.label}
              onClick={() => setActive(i)}
              style={{
                padding: "8px 18px",
                background: "none",
                border: "none",
                borderBottom: isActive
                  ? `2px solid ${t.color}`
                  : "2px solid transparent",
                cursor: "pointer",
                fontSize: "13px",
                fontFamily: "var(--font-mono)",
                fontWeight: isActive ? 600 : 400,
                color: isActive ? t.color : "var(--text-3)",
                transition: "color 0.15s, border-color 0.15s",
                marginBottom: "-1px",
              }}
              onMouseEnter={(ev) => {
                if (!isActive)
                  (ev.currentTarget as HTMLElement).style.color =
                    "var(--text-2)";
              }}
              onMouseLeave={(ev) => {
                if (!isActive)
                  (ev.currentTarget as HTMLElement).style.color =
                    "var(--text-3)";
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {/* Active code */}
      <div
        style={{
          background: "var(--bg-2)",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <code
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "13px",
            color: "var(--text)",
          }}
        >
          <span style={{ color: tab.color }}>{tab.label}</span>{" "}
          {tab.code.slice(tab.label.length)}
        </code>
        <CopyBtn code={tab.code} />
      </div>
    </div>
  );
}

function CopyBtn({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      style={{
        background: "var(--bg-4)",
        border: "1px solid var(--border)",
        borderRadius: "4px",
        cursor: "pointer",
        color: copied ? "var(--green)" : "var(--text-3)",
        fontSize: "11px",
        fontFamily: "var(--font-mono)",
        padding: "4px 10px",
        flexShrink: 0,
        transition: "color 0.15s",
      }}
    >
      {copied ? "copied" : "copy"}
    </button>
  );
}

function InstallSection() {
  return (
    <DocSection id="installation">
      <H1>Installation</H1>
      <Lead>Install the SDK and adapters package. Requires Node.js 18+.</Lead>

      <PkgTabs />

      <H2>Database drivers</H2>
      <P>Install the driver for your database:</P>
      <CodeBlock
        code={`# PostgreSQL
npm install pg

# MySQL
npm install mysql2

# SQLite
npm install better-sqlite3`}
        lang="bash"
      />
    </DocSection>
  );
}

function QuickstartSection() {
  return (
    <DocSection id="quickstart">
      <H1>Quickstart</H1>
      <Lead>
        Get recommendations running in your application in under 10 minutes.
      </Lead>

      <H2>1. Start the visual editor</H2>
      <P>
        The easiest way to configure RecVector is the Studio — a React Flow
        drag-and-drop UI that introspects your database and lets you map tables
        visually. It generates and saves{" "}
        <InlineCode>rec_schema.json</InlineCode> for you.
      </P>
      <CodeBlock code={`npx recvector studio`} lang="bash" />
      <P>
        This opens <InlineCode>http://localhost:4242</InlineCode> in your
        browser. Connect your database, drag nodes to map your User, Entity, and
        Interaction tables, configure Feature mappings, then save the schema.
      </P>

      {/* Studio preview */}
      <div
        style={{
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          border: "1px solid var(--border)",
          marginBottom: "28px",
          background: "var(--bg-2)",
        }}
      >
        <div
          style={{
            padding: "8px 14px",
            borderBottom: "1px solid var(--border)",
            background: "var(--bg-3)",
            fontSize: "11px",
            fontFamily: "var(--font-mono)",
            color: "var(--text-3)",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "var(--amber)",
              display: "inline-block",
            }}
          />
          RecVector Studio — schema editor
        </div>
        <img
          src="/studio-preview.png"
          alt="RecVector Studio interface showing the visual schema editor with User, Entity, and Feature nodes"
          style={{ width: "100%", display: "block" }}
        />
      </div>

      {/* Video guide */}
      <div
        style={{
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          border: "1px solid var(--border)",
          marginBottom: "28px",
          background: "#000",
          aspectRatio: "16/9",
          position: "relative",
        }}
      >
        <iframe
          src="https://www.youtube.com/embed/dQw4w9WgXcQ"
          title="RecVector Studio walkthrough"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            border: "none",
          }}
        />
      </div>

      <H2>2. Bootstrap</H2>
      <P>
        Embed all existing entities and build profiles from historical
        interaction data:
      </P>
      <CodeBlock
        code={`npx recvector bootstrap --concurrency 10 --batch-size 500`}
        lang="bash"
      />

      <H2>3. Integrate in your app</H2>
      <CodeBlock
        code={`import { createRecEngine } from '@recvector/sdk'

const rec = await createRecEngine()

// Log interactions as they happen
await rec.logInteraction({
  userId: req.user.id,
  entityId: product.id,
  type: 'purchase',
})

// Fetch recommendations
const recs = await rec.recommend({
  userId: req.user.id,
  topK: 10,
})

// → [{ entityId: 'p_abc', score: 0.94 }, { entityId: 'p_def', score: 0.91 }, ...]`}
        lang="typescript"
        filename="server.ts"
      />

      <Callout type="note">
        <InlineCode>createRecEngine()</InlineCode> automatically loads{" "}
        <InlineCode>recvector.config.ts</InlineCode> from your project root
        using <InlineCode>find-up</InlineCode>. No import required.
      </Callout>
    </DocSection>
  );
}

function ConfigSection() {
  return (
    <DocSection id="configuration">
      <H1>Configuration</H1>
      <Lead>
        All configuration lives in <InlineCode>recvector.config.ts</InlineCode>{" "}
        at your project root. No build step required - loaded via{" "}
        <InlineCode>jiti</InlineCode>.
      </Lead>

      <CodeBlock
        code={`import { defineConfig } from '@recvector/sdk'

export default defineConfig({
  // Required: your application database
  db: {
    client: 'postgresql',  // 'mysql2' | 'sqlite3' | 'better-sqlite3'
    connection: process.env.DATABASE_URL,
    // or full object:
    // connection: { host: 'localhost', port: 5432, user: 'app', password: '...', database: 'mydb' }
  },

  // Path to your schema JSON (generated by Studio or hand-crafted)
  schemaPath: './rec_schema.json',

  // Studio dev server port (optional, default: 4242)
  port: 4242,

  // Vector database
  vectorDb: {
    type: 'chroma',
    url: process.env.CHROMA_URL ?? 'http://localhost:8000',
    collection: 'my-app',
    index: {
      metric: 'cosine',  // 'dot' | 'l2'
      dimensions: 1536,  // must match your embedding model output
    },
    namespace: 'optional',  // for multi-tenant sharding (future)
  },

  // Embedding model
  embeddingModel: {
    provider: 'openai',  // 'gemini' | 'huggingface'
    model: 'text-embedding-3-small',
    dimensions: 1536,
    apiKey: process.env.OPENAI_API_KEY,
  },
})`}
        lang="typescript"
        filename="recvector.config.ts"
      />

      <PropTable
        rows={[
          {
            name: "db",
            type: "KnexConfig",
            required: true,
            desc: "Knex.js database configuration. Supports pg, mysql2, sqlite3, better-sqlite3.",
          },
          {
            name: "schemaPath",
            type: "string",
            required: true,
            desc: "Relative path to rec_schema.json from project root.",
          },
          {
            name: "port",
            type: "number",
            default: "4242",
            desc: "Port for the Studio dev server.",
          },
          {
            name: "vectorDb",
            type: "VectorDbConfig",
            default: "undefined",
            desc: "Vector database connection. Required to use recommend().",
          },
          {
            name: "embeddingModel",
            type: "EmbeddingConfig",
            default: "undefined",
            desc: "Embedding model config. Required to use upsertEntity() and syncEntities().",
          },
        ]}
      />
    </DocSection>
  );
}

const ENTITY_DATA = [
  {
    name: "User",
    idx: "01",
    color: "#60a5fa",
    Icon: UserCircle,
    tagline: "Who receives recommendations",
    desc: "The entity receiving recommendations. Typically your existing users or accounts table - RecVector adds no new columns to it.",
    example: { table: "users", id: "user_id" },
    note: "RecVector maintains one profile row per user in rec_user_profiles. The profile is a single embedding vector computed from interaction history.",
    fields: [
      { key: "table", val: "users", hint: "your existing table" },
      { key: "id_column", val: "id", hint: "primary key" },
    ],
    pill: "profile → rec_user_profiles",
  },
  {
    name: "Entity",
    idx: "02",
    color: "#4ade80",
    Icon: Cube,
    tagline: "What gets recommended",
    desc: "Items to be recommended. Can be products, videos, articles, courses - anything. Maps to any table in your DB.",
    example: { table: "products", id: "id" },
    note: "Each entity is embedded once at upsertEntity() time and stored in the vector DB. The stored vector is reused for every recommendation - no re-embedding needed.",
    fields: [
      { key: "table", val: "products", hint: "your existing table" },
      { key: "id_column", val: "id", hint: "primary key" },
    ],
    pill: "vector → ChromaDB / Pinecone",
  },
  {
    name: "Feature",
    idx: "03",
    color: "#f59e0b",
    Icon: Tag,
    tagline: "What makes entities similar",
    desc: "Attributes of entities used to compute similarity. Defines the semantic space. Can be direct columns or values from a join table.",
    example: { table: "products", id: "genre · tags · description" },
    note: "Features are concatenated into a text string and passed to the embedding model at upsert time only. Without features there are no vectors to compare.",
    fields: [
      { key: "mode", val: "column / join", hint: "source type" },
      { key: "type", val: "categorical / text / numeric", hint: "value type" },
    ],
    pill: "text → embedding → float[]",
  },
  {
    name: "Interaction",
    idx: "04",
    color: "#c4b5fd",
    Icon: ArrowsLeftRight,
    tagline: "Signals that shape profiles",
    desc: "User–entity actions that train the recommendation profile. Each type carries a base_weight controlling its influence.",
    example: { table: "material_likes", id: "view 0.3 · like 1.0" },
    note: "base_weight × time_decay_factor determines how much each signal contributes. Higher weight = stronger preference signal.",
    fields: [
      { key: "user_fk", val: "user_id", hint: "FK → users" },
      { key: "entity_fk", val: "material_id", hint: "FK → entity" },
      { key: "base_weight", val: "0.3 – 1.0", hint: "signal strength" },
    ],
    pill: "weighted avg → profile vector",
  },
];

function FourEntitiesSection() {
  const [active, setActive] = useState(0);
  const entity = ENTITY_DATA[active]!;

  return (
    <DocSection id="four-entities">
      <H1>Four Entities</H1>
      <Lead>
        RecVector operates on four core concepts. You map each to an existing
        table in your database - no new tables or columns needed in your
        application schema.
      </Lead>

      {/* Tab strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          border: "1px solid var(--border)",
          borderBottom: "none",
          borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
          overflow: "hidden",
        }}
      >
        {ENTITY_DATA.map((e, i) => {
          const isActive = i === active;
          return (
            <button
              key={e.name}
              onClick={() => setActive(i)}
              style={{
                padding: "14px 12px",
                background: isActive ? `${e.color}0f` : "transparent",
                border: "none",
                borderRight: i < 3 ? "1px solid var(--border)" : "none",
                borderBottom: isActive
                  ? `2px solid ${e.color}`
                  : "2px solid transparent",
                cursor: "pointer",
                transition: "background 0.15s, border-color 0.15s",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 4,
                textAlign: "left",
              }}
              onMouseEnter={(ev) => {
                if (!isActive)
                  (ev.currentTarget as HTMLElement).style.background =
                    "var(--bg-2)";
              }}
              onMouseLeave={(ev) => {
                if (!isActive)
                  (ev.currentTarget as HTMLElement).style.background =
                    "transparent";
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <e.Icon size={14} weight="duotone" color={e.color} />
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: isActive ? e.color : "var(--text-2)",
                    letterSpacing: "-0.01em",
                    transition: "color 0.15s",
                  }}
                >
                  {e.name}
                </span>
              </div>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  color: isActive ? e.color : "var(--text-3)",
                  opacity: isActive ? 0.7 : 0.5,
                  letterSpacing: "0.02em",
                }}
              >
                {e.idx}
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel */}
      <div
        style={{
          border: "1px solid var(--border)",
          borderTop: `1px solid ${entity.color}33`,
          borderRadius: "0 0 var(--radius-lg) var(--radius-lg)",
          background: `${entity.color}05`,
          marginBottom: 24,
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 24px 16px",
            borderBottom: "1px solid var(--border)",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: `${entity.color}18`,
                border: `1px solid ${entity.color}33`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <entity.Icon size={18} weight="duotone" color={entity.color} />
            </span>
            <div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: entity.color,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.2,
                }}
              >
                {entity.name}
              </div>
              <div
                style={{ fontSize: 12, color: "var(--text-3)", marginTop: 2 }}
              >
                {entity.tagline}
              </div>
            </div>
          </div>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              color: entity.color,
              background: `${entity.color}15`,
              border: `1px solid ${entity.color}30`,
              borderRadius: 4,
              padding: "3px 8px",
              letterSpacing: "0.04em",
              whiteSpace: "nowrap",
            }}
          >
            {entity.pill}
          </span>
        </div>

        {/* Body */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 220px" }}>
          <div
            style={{
              padding: "20px 24px",
              borderRight: "1px solid var(--border)",
            }}
          >
            <p
              style={{
                fontSize: 14,
                color: "var(--text)",
                lineHeight: 1.65,
                margin: "0 0 14px",
              }}
            >
              {entity.desc}
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                padding: "10px 12px",
                background: "var(--bg-3)",
                borderRadius: 6,
                border: "1px solid var(--border)",
              }}
            >
              <span
                style={{
                  color: entity.color,
                  fontSize: 11,
                  marginTop: 1,
                  flexShrink: 0,
                }}
              >
                ℹ
              </span>
              <p
                style={{
                  fontSize: 12,
                  color: "var(--text-3)",
                  lineHeight: 1.6,
                  margin: 0,
                }}
              >
                {entity.note}
              </p>
            </div>
          </div>

          <div style={{ padding: "20px 20px" }}>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                color: "var(--text-3)",
                letterSpacing: "0.08em",
                textTransform: "uppercase" as const,
                marginBottom: 12,
              }}
            >
              Schema fields
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column" as const,
                gap: 8,
              }}
            >
              {entity.fields.map((f) => (
                <div
                  key={f.key}
                  style={{
                    background: "var(--bg-3)",
                    border: "1px solid var(--border)",
                    borderRadius: 6,
                    padding: "8px 12px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      color: entity.color,
                      marginBottom: 3,
                    }}
                  >
                    {f.key}
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12,
                      color: "var(--text-2)",
                    }}
                  >
                    {f.val}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text-3)",
                      marginTop: 2,
                    }}
                  >
                    {f.hint}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            borderTop: "1px solid var(--border)",
            padding: "12px 24px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "var(--bg-2)",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              color: "var(--text-3)",
              letterSpacing: "0.06em",
            }}
          >
            EXAMPLE
          </span>
          <span style={{ color: "var(--border)", fontSize: 12 }}>·</span>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              color: "var(--text-2)",
            }}
          >
            <span style={{ color: entity.color }}>{entity.example.table}</span>
            <span style={{ color: "var(--text-3)" }}> → </span>
            <span>{entity.example.id}</span>
          </span>
        </div>
      </div>
    </DocSection>
  );
}
function SchemaJsonSection() {
  return (
    <DocSection id="schema-json">
      <H1>Schema JSON</H1>
      <Lead>
        The schema JSON is the bridge between your database and RecVector's
        logical model. Generate it with the Studio or write it by hand.
      </Lead>

      <CodeBlock
        code={`{
  "version": "1.0.0",

  "connections": {
    "user": {
      "table": "users",
      "id_column": "id"
    },
    "entity": {
      "table": "products",
      "id_column": "id"
    },
    "interactions": [
      {
        "name": "view",
        "table": "product_views",
        "user_fk": "user_id",
        "entity_fk": "product_id",
        "timestamp_column": "created_at",
        "base_weight": 0.3
      },
      {
        "name": "purchase",
        "table": "orders",
        "user_fk": "user_id",
        "entity_fk": "product_id",
        "timestamp_column": "purchased_at",
        "base_weight": 1.0
      }
    ]
  },

  "features": {
    "from_entity_table": "products",
    "mappings": [
      {
        "name": "category",
        "type": "categorical",
        "source": { "mode": "column", "column": "category" }
      },
      {
        "name": "tags",
        "type": "multi_categorical",
        "source": {
          "mode": "join",
          "join_table": "product_tags",
          "entity_fk": "product_id",
          "feature_fk": "tag_id",
          "feature_table": "tags",
          "feature_value_column": "name"
        }
      },
      {
        "name": "description",
        "type": "text",
        "source": { "mode": "column", "column": "description" }
      }
    ]
  },

  "global_feedback": [
    {
      "name": "purchases",
      "table": "orders",
      "entity_fk": "product_id",
      "aggregation": "count"
    }
  ],

  "aggregation": {
    "batch_thresholds": { "view": 50, "purchase": 5 },
    "time_fallback_hours": 24,
    "profile_update_strategy": "full_recompute"
  },

  "ranking": {
    "similarity_weight": 0.8,
    "popularity_weight": 0.2,
    "time_decay_factor": 0.95
  }
}`}
        lang="json"
        filename="rec_schema.json"
      />

      <H2>Feature types</H2>
      <PropTable
        rows={[
          {
            name: "categorical",
            type: "string",
            desc: "Single category value from a column. e.g. genre, brand, tier.",
          },
          {
            name: "multi_categorical",
            type: "string[]",
            desc: "Multiple values from a join table. e.g. tags, genres, topics.",
          },
          {
            name: "numeric",
            type: "number",
            desc: "Numeric value that contributes to embedding context. e.g. price_tier, rating.",
          },
          {
            name: "text",
            type: "string",
            desc: "Free-form text field. Embedded directly via the embedding model.",
          },
        ]}
      />

      <H2>Feature source modes</H2>
      <PropTable
        rows={[
          {
            name: "column",
            type: '"column"',
            desc: "Direct read from a column on the entity table. Requires column field.",
          },
          {
            name: "join",
            type: '"join"',
            desc: "Join through a linking table. Requires join_table, entity_fk, feature_fk, feature_table, feature_value_column.",
          },
        ]}
      />

      <Callout type="warning">
        Features are required. At least one feature mapping must exist - without
        entity vectors, there is nothing for the profile to average and nothing
        for the vector DB to index. See the <em>How It Works</em> section for
        why.
      </Callout>
    </DocSection>
  );
}

function HowItWorksSection() {
  return (
    <DocSection id="how-it-works">
      <H1>How It Works</H1>
      <Lead>
        RecVector compresses a user's entire interaction history into a single
        vector - a point in the same geometric space as all entity vectors.
        Recommendation is then geometry: find the entity points closest to the
        user's point.
      </Lead>

      <Callout type="tip">
        The embedding model is only called when content changes - at{" "}
        <InlineCode>upsertEntity()</InlineCode>
        and <InlineCode>updateUserProfile()</InlineCode> time. Serving a
        recommendation burns zero tokens: it's a database read followed by
        dot-product math.
      </Callout>

      <H2>Entity vectors (computed once)</H2>
      <P>
        When you call <InlineCode>upsertEntity()</InlineCode>:
      </P>
      <CodeBlock
        code={`entity features → buildFeatureText() → "sci-fi space action thriller"
              → embedding model API → [0.9, 0.1, 0.3, ...]
              → stored in vector DB permanently`}
        lang="bash"
      />
      <P>
        The vector is computed once and stored. It never changes unless the
        entity's features change. Profile computation reuses these exact stored
        vectors - re-embedding from SQL features at query time would produce
        subtly different values and place the profile in a shifted coordinate
        space where similarity is meaningless.
      </P>

      <H2>Profile vector (weighted average)</H2>
      <P>
        When <InlineCode>updateUserProfile()</InlineCode> runs (full_recompute
        strategy):
      </P>
      <CodeBlock
        code={`1. Fetch last 100 interactions for the user

2. fetchByIds() → retrieve stored vectors from vector DB (no embedding API call)

3. Compute per-interaction weight:
   weight = base_weight × time_decay_factor ^ age_in_days

   like (yesterday):  1.0 × 0.95^1 = 0.950
   view (2 days ago): 0.3 × 0.95^2 = 0.271
   like (9 days ago): 1.0 × 0.95^9 = 0.630

4. Weighted average - pure arithmetic, no API calls:
   profile = (0.950×v1 + 0.271×v2 + 0.630×v3) / (0.950 + 0.271 + 0.630)
           = [0.31, -0.12, 0.88, ...]

5. Upsert to rec_user_profiles - interaction IDs are gone, only the vector remains`}
        lang="bash"
      />

      <H2>Recommendation query</H2>
      <P>
        At query time, no embedding model is involved. The entire path is reads
        and arithmetic:
      </P>
      <CodeBlock
        code={`recommend({ userId, topK: 10 })

1. Read one row: SELECT embedding FROM rec_user_profiles WHERE user_id = $1

2. Vector search - pure math inside the vector DB:
   vectorDb.query({ vector: profile, topK: 10, filter: exclusions })
   → HNSW graph traversal: O(log N) dot products over N entities

3. Score each candidate (still just arithmetic):
   score = 0.8 × similarity + 0.2 × log(1 + total_interactions)

4. Return sorted top K`}
        lang="bash"
      />

      <Callout type="tip">
        Query cost scales with the number of entities, not the number of users
        or interactions. HNSW is efficient because it only visits a small
        fraction of the graph - logarithmic in entity count. Adding more users
        or recording more interactions does not slow down retrieval.
      </Callout>
    </DocSection>
  );
}

function ProfileStrategiesSection() {
  return (
    <DocSection id="profile-strategies">
      <H1>Profile Update Strategies</H1>
      <Lead>
        Choose between two strategies in your schema JSON. Configure via{" "}
        <InlineCode>aggregation.profile_update_strategy</InlineCode>.
      </Lead>

      <H2>full_recompute (default)</H2>
      <P>
        <InlineCode>logInteraction()</InlineCode> increments a counter. When the
        counter exceeds the batch threshold for that interaction type, or when{" "}
        <InlineCode>time_fallback_hours</InlineCode> has passed, an async
        profile rebuild is triggered.
      </P>
      <P>
        The rebuild fetches the last 100 interactions, retrieves stored entity
        vectors, and computes a fresh weighted average with full time decay
        applied.
      </P>
      <CodeBlock
        code={`"aggregation": {
  "profile_update_strategy": "full_recompute",
  "batch_thresholds": { "view": 50, "purchase": 5 },
  "time_fallback_hours": 24
}`}
        lang="json"
      />

      <H2>incremental</H2>
      <P>
        On every <InlineCode>logInteraction()</InlineCode> call: fetches the
        single interacted entity's stored vector, then nudges the existing
        profile using a weighted moving average. O(D) - no history read, no
        batch fetch.
      </P>
      <CodeBlock
        code={`// Incremental blend formula:
new_profile = (old_embedding × accumulated_weight + entity_vector × base_weight)
              ─────────────────────────────────────────────────────────────────────
                              (accumulated_weight + base_weight)`}
        lang="bash"
      />

      <Callout type="warning">
        Incremental mode does NOT apply time decay on the hot path. Old
        interactions never fade - a user who liked 50 horror movies 3 years ago
        still has that signal at full weight. Run periodic{" "}
        <InlineCode>updateUserProfile()</InlineCode> calls (e.g. nightly cron)
        to re-apply decay and correct historical anchoring.
      </Callout>

      <H2>Comparison</H2>
      <div
        style={{
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          overflow: "hidden",
          fontSize: "13px",
          marginBottom: "16px",
        }}
      >
        {[
          ["", "full_recompute", "incremental"],
          ["Per-interaction latency", "~5ms", "~15ms"],
          [
            "Profile update cost",
            "Batch (100 rows)",
            "O(D) - single vector op",
          ],
          [
            "Time decay",
            "Applied on every rebuild",
            "Only on periodic rebuild",
          ],
          ["Profile freshness", "After threshold / fallback", "Immediately"],
          [
            "Best for",
            "Default - most apps",
            "High-frequency streams (>1K/sec)",
          ],
        ].map((row, i) => (
          <div
            key={i}
            style={{
              display: "grid",
              gridTemplateColumns: "1.5fr 1fr 1fr",
              borderBottom: i < 5 ? "1px solid var(--border)" : "none",
              background: i === 0 ? "var(--bg-3)" : "transparent",
            }}
          >
            {row.map((cell, j) => (
              <div
                key={j}
                style={{
                  padding: "10px 16px",
                  fontFamily:
                    i === 0 || j === 0
                      ? "var(--font-mono)"
                      : "var(--font-body)",
                  fontSize: i === 0 || j === 0 ? "11px" : "13px",
                  color:
                    i === 0
                      ? "var(--text-3)"
                      : j === 0
                      ? "var(--text-2)"
                      : "var(--text)",
                  fontWeight: i === 0 ? 500 : 400,
                  letterSpacing: i === 0 ? "0.08em" : "normal",
                  textTransform: i === 0 ? "uppercase" : "none",
                  borderRight: j < 2 ? "1px solid var(--border)" : "none",
                }}
              >
                {cell}
              </div>
            ))}
          </div>
        ))}
      </div>

      <Callout type="tip">
        Production best practice: use <InlineCode>incremental</InlineCode> for
        the hot path and schedule <InlineCode>updateUserProfile()</InlineCode>{" "}
        nightly for decay correction. This is how Netflix-scale systems handle
        recency vs accuracy.
      </Callout>
    </DocSection>
  );
}

function ApiCreateSection() {
  return (
    <DocSection id="create-rec-engine">
      <H1>createRecEngine()</H1>
      <Lead>
        Initialize the recommendation engine. Loads config automatically from
        <InlineCode>recvector.config.ts</InlineCode>, or accept overrides.
      </Lead>
      <CodeBlock
        code={`import { createRecEngine } from '@recvector/sdk'

// Automatic config loading
const rec = await createRecEngine()

// Or pass overrides
const rec = await createRecEngine({
  db: { client: 'postgresql', connection: process.env.DATABASE_URL },
  schema: recSchemaJson,   // imported JSON object
  vectorDb: { type: 'chroma', url: 'http://localhost:8000', collection: 'app' },
  embeddingModel: {
    provider: 'openai',
    model: 'text-embedding-3-small',
    dimensions: 1536,
    apiKey: process.env.OPENAI_API_KEY,
  },
})`}
        lang="typescript"
      />
      <PropTable
        rows={[
          {
            name: "db",
            type: "KnexConfig",
            desc: "Database connection config. Overrides recvector.config.ts.",
          },
          {
            name: "schema",
            type: "RecSchema",
            desc: "Schema JSON object. Overrides schemaPath in config.",
          },
          {
            name: "vectorDb",
            type: "VectorDbConfig",
            desc: "Vector database config.",
          },
          {
            name: "embeddingModel",
            type: "EmbeddingConfig",
            desc: "Embedding model config.",
          },
        ]}
      />
      <Callout type="note">
        Call <InlineCode>await rec.destroy()</InlineCode> on application
        shutdown to release database connections.
      </Callout>
    </DocSection>
  );
}

function ApiLogInteractionSection() {
  return (
    <DocSection id="log-interaction">
      <H1>logInteraction()</H1>
      <Lead>
        Record that a user interacted with an entity. The interaction type must
        match a name defined in your schema's interactions array.
      </Lead>
      <CodeBlock
        code={`await rec.logInteraction({
  userId: 'u_123',
  entityId: 'product_456',
  type: 'purchase',          // must match schema interaction name
  timestamp: new Date(),     // optional - defaults to now
})`}
        lang="typescript"
      />
      <PropTable
        rows={[
          {
            name: "userId",
            type: "string",
            required: true,
            desc: "ID of the user (must match user.id_column in schema).",
          },
          {
            name: "entityId",
            type: "string",
            required: true,
            desc: "ID of the entity (must match entity.id_column in schema).",
          },
          {
            name: "type",
            type: "string",
            required: true,
            desc: "Interaction type - must match one of the interaction names in the schema.",
          },
          {
            name: "timestamp",
            type: "Date",
            default: "new Date()",
            desc: "When the interaction occurred. Used for time decay calculation.",
          },
        ]}
      />
      <P>
        In <InlineCode>full_recompute</InlineCode> mode: increments the counter
        in <InlineCode>rec_user_profiles</InlineCode>. Triggers async profile
        rebuild when the batch threshold is reached. In{" "}
        <InlineCode>incremental</InlineCode> mode: immediately fetches the
        entity vector and nudges the profile.
      </P>
    </DocSection>
  );
}

function ApiRecommendSection() {
  return (
    <DocSection id="recommend">
      <H1>recommend()</H1>
      <Lead>
        Return personalised entity recommendations for a user, ranked by
        similarity and optional popularity boost.
      </Lead>
      <CodeBlock
        code={`const recs = await rec.recommend({
  userId: 'u_123',
  topK: 10,
  filters: {
    excludeEntityIds: ['already-seen-1', 'already-seen-2'],
  },
  lambda: 0.7,       // MMR diversity (optional, 1.0 = off)
  exploration: 0.1,  // vector perturbation (optional, 0 = off)
})

// Returns:
// [
//   { entityId: 'product_789', score: 0.94 },
//   { entityId: 'product_101', score: 0.91 },
//   ...
// ]`}
        lang="typescript"
      />
      <PropTable
        rows={[
          {
            name: "userId",
            type: "string",
            required: true,
            desc: "User to compute recommendations for.",
          },
          {
            name: "topK",
            type: "number",
            required: true,
            desc: "Number of results to return.",
          },
          {
            name: "filters.excludeEntityIds",
            type: "string[]",
            desc: "Entity IDs to exclude. Pushed into HNSW - no over-fetching needed.",
          },
          {
            name: "lambda",
            type: "number",
            default: "1.0",
            desc: "MMR diversity parameter. 1.0 = pure relevance, 0.0 = pure diversity.",
          },
          {
            name: "exploration",
            type: "number",
            default: "0",
            desc: "Vector perturbation magnitude. 0 = deterministic, 0.1 = subtle variation.",
          },
        ]}
      />
      <Callout type="note">
        Returns an empty array if the user has no profile yet (cold start).
        Serve popularity-ranked fallback content in that case.
      </Callout>
    </DocSection>
  );
}

function ApiUpsertEntitySection() {
  return (
    <DocSection id="upsert-entity">
      <H1>upsertEntity()</H1>
      <Lead>
        Add or update an entity's vector embedding. Call this whenever an
        entity's features change.
      </Lead>
      <CodeBlock
        code={`await rec.upsertEntity({
  entityId: 'product_456',
  features: {
    category: 'electronics',
    tags: ['wireless', 'headphones', 'noise-cancelling'],
    description: 'Premium wireless noise-cancelling over-ear headphones',
    price_tier: 'premium',
  },
})`}
        lang="typescript"
      />
      <PropTable
        rows={[
          {
            name: "entityId",
            type: "string",
            required: true,
            desc: "Entity identifier (must match entity.id_column in schema).",
          },
          {
            name: "features",
            type: "Record<string, unknown>",
            required: true,
            desc: "Feature values keyed by feature name from schema mappings.",
          },
        ]}
      />
      <P>
        Internally: converts features to a text representation → sends to
        embedding model → stores vector in Chroma. Subsequent calls with the
        same entityId overwrite the existing vector.
      </P>
    </DocSection>
  );
}

function ApiSyncEntitiesSection() {
  return (
    <DocSection id="sync-entities">
      <H1>syncEntities()</H1>
      <Lead>
        Batch embed all entities from the database. Reads features via the
        schema mappings.
      </Lead>
      <CodeBlock
        code={`await rec.syncEntities({
  batchSize: 100,
  concurrency: 5,
  force: false,        // re-process already-synced entities
  onProgress: (done, total) => {
    console.log(\`\${done}/\${total} entities synced\`)
  },
})`}
        lang="typescript"
      />
      <PropTable
        rows={[
          {
            name: "batchSize",
            type: "number",
            default: "100",
            desc: "Entities per DB read batch.",
          },
          {
            name: "concurrency",
            type: "number",
            default: "5",
            desc: "Parallel embedding workers.",
          },
          {
            name: "force",
            type: "boolean",
            default: "false",
            desc: "Re-embed entities that already have vectors.",
          },
          {
            name: "onProgress",
            type: "(done, total) => void",
            desc: "Progress callback invoked after each batch.",
          },
        ]}
      />
    </DocSection>
  );
}

function ApiUpdateUserProfileSection() {
  return (
    <DocSection id="update-user-profile">
      <H1>updateUserProfile()</H1>
      <Lead>
        Manually trigger a profile rebuild for a single user. Useful for testing
        or nightly decay correction jobs.
      </Lead>
      <CodeBlock
        code={`await rec.updateUserProfile('u_123')

// For incremental mode decay correction - run nightly:
const users = await db('users').select('id')
for (const { id } of users) {
  await rec.updateUserProfile(id)
}`}
        lang="typescript"
      />
      <P>
        Forces a full_recompute regardless of the configured strategy. Fetches
        last 100 interactions, reuses stored vectors, applies time decay,
        upserts the profile.
      </P>
    </DocSection>
  );
}

function ApiBootstrapProfilesSection() {
  return (
    <DocSection id="bootstrap-profiles">
      <H1>bootstrapProfiles()</H1>
      <Lead>
        Build user profiles from historical interaction data. Run once after
        initial setup or when migrating from another system.
      </Lead>
      <CodeBlock
        code={`await rec.bootstrapProfiles({
  concurrency: 5,
  force: false,
  onProgress: (done, total) => {
    console.log(\`\${done}/\${total} profiles built\`)
  },
})`}
        lang="typescript"
      />
      <PropTable
        rows={[
          {
            name: "concurrency",
            type: "number",
            default: "5",
            desc: "Parallel profile computation workers.",
          },
          {
            name: "force",
            type: "boolean",
            default: "false",
            desc: "Rebuild profiles that already exist.",
          },
          {
            name: "onProgress",
            type: "(done, total) => void",
            desc: "Progress callback.",
          },
        ]}
      />
    </DocSection>
  );
}

function ApiDestroySection() {
  return (
    <DocSection id="destroy">
      <H1>destroy()</H1>
      <Lead>
        Release database connection pool. Call on application shutdown.
      </Lead>
      <CodeBlock
        code={`// Express shutdown hook
process.on('SIGTERM', async () => {
  await rec.destroy()
  process.exit(0)
})

// Fastify
fastify.addHook('onClose', async () => {
  await rec.destroy()
})`}
        lang="typescript"
      />
    </DocSection>
  );
}

function CliStudioSection() {
  return (
    <DocSection id="cli-studio">
      <H1>recvector studio</H1>
      <Lead>
        Start the visual schema editor. Opens a React Flow drag-and-drop UI in
        your browser that introspects your database and generates
        rec_schema.json.
      </Lead>
      <CodeBlock
        code={`npx recvector studio
npx recvector studio --port 8080
npx recvector studio --no-open   # don't auto-open browser`}
        lang="bash"
      />
      <PropTable
        rows={[
          {
            name: "--port",
            type: "number",
            default: "4242",
            desc: "Port to bind the dev server.",
          },
          {
            name: "--no-open",
            type: "flag",
            desc: "Don't auto-open the browser.",
          },
        ]}
      />
      <P>The Studio exposes three endpoints consumed by the GUI:</P>
      <CodeBlock
        code={`POST /introspect   → reads DB schema (tables, columns, FKs)
GET  /schema       → returns current rec_schema.json
POST /schema       → writes updated schema to disk
POST /validate     → validates schema against current DB`}
        lang="bash"
      />
    </DocSection>
  );
}

function CliBootstrapSection() {
  return (
    <DocSection id="cli-bootstrap">
      <H1>recvector bootstrap</H1>
      <Lead>
        Embed all entities from the database and build user profiles from
        historical interactions. Run once after initial setup.
      </Lead>
      <CodeBlock
        code={`# Full bootstrap (entities + profiles)
npx recvector bootstrap

# Tune performance
npx recvector bootstrap --concurrency 20 --batch-size 500

# Only embed entities (skip profile building)
npx recvector bootstrap --entities-only

# Only build profiles (entities already embedded)
npx recvector bootstrap --profiles-only

# Re-process everything, even already-synced items
npx recvector bootstrap --force`}
        lang="bash"
      />
      <PropTable
        rows={[
          {
            name: "--concurrency",
            type: "number",
            default: "5",
            desc: "Parallel workers for embedding and profile computation.",
          },
          {
            name: "--batch-size",
            type: "number",
            default: "100",
            desc: "Entities per database read batch.",
          },
          {
            name: "--entities-only",
            type: "flag",
            desc: "Skip profile building, only embed entities.",
          },
          {
            name: "--profiles-only",
            type: "flag",
            desc: "Skip entity embedding, only build profiles.",
          },
          {
            name: "--force",
            type: "flag",
            desc: "Re-process items that already have vectors/profiles.",
          },
        ]}
      />
    </DocSection>
  );
}

function CliResetSection() {
  return (
    <DocSection id="cli-reset">
      <H1>recvector reset</H1>
      <Lead>
        Delete RecVector data. Useful for a clean re-bootstrap or when testing
        schema changes.
      </Lead>
      <CodeBlock
        code={`# Delete everything (vectors + profiles)
npx recvector reset --all --yes

# Delete only entity vectors from Chroma
npx recvector reset --entities --yes

# Delete only user profiles from rec_user_profiles
npx recvector reset --profiles --yes

# Full clean re-bootstrap
npx recvector reset --all --yes && npx recvector bootstrap`}
        lang="bash"
      />
      <PropTable
        rows={[
          {
            name: "--all",
            type: "flag",
            desc: "Delete both entity vectors and user profiles.",
          },
          {
            name: "--entities",
            type: "flag",
            desc: "Delete entity vectors from the vector DB.",
          },
          {
            name: "--profiles",
            type: "flag",
            desc: "Delete user profiles from rec_user_profiles.",
          },
          {
            name: "--namespace",
            type: "string",
            desc: "Limit deletion to a specific vector namespace.",
          },
          { name: "--yes", type: "flag", desc: "Skip confirmation prompt." },
        ]}
      />
      <Callout type="warning">
        Reset is irreversible. Entity vectors and user profiles must be rebuilt
        from scratch via bootstrap. Your application data (users, products,
        interactions) is never touched.
      </Callout>
    </DocSection>
  );
}

function MmrSection() {
  return (
    <DocSection id="mmr-diversity">
      <H1>MMR & Diversity</H1>
      <Lead>
        Maximal Marginal Relevance (MMR) re-ranks results to reduce redundancy.
        Pass <InlineCode>lambda</InlineCode> to{" "}
        <InlineCode>recommend()</InlineCode>.
      </Lead>
      <CodeBlock
        code={`const recs = await rec.recommend({
  userId,
  topK: 10,
  lambda: 0.7,  // 1.0 = pure relevance, 0.0 = pure diversity
})`}
        lang="typescript"
      />
      <P>MMR greedily selects items by maximising:</P>
      <CodeBlock
        code={`MMR(i) = λ × similarity(profile, item_i)
       - (1 - λ) × max_j similarity(item_i, already_selected_j)`}
        lang="bash"
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: "8px",
          margin: "16px 0",
        }}
      >
        {[
          { lambda: "1.0", label: "Off", desc: "Pure relevance, fastest" },
          { lambda: "0.7", label: "Light", desc: "Recommended default" },
          { lambda: "0.5", label: "Balanced", desc: "Relevance + diversity" },
          {
            lambda: "0.0",
            label: "Max diversity",
            desc: "Maximally spread results",
          },
        ].map((r) => (
          <div
            key={r.lambda}
            style={{
              padding: "14px",
              background: "var(--bg-2)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "18px",
                fontWeight: 600,
                color: "var(--amber)",
                marginBottom: "4px",
              }}
            >
              λ={r.lambda}
            </div>
            <div
              style={{ fontSize: "12px", fontWeight: 600, marginBottom: "2px" }}
            >
              {r.label}
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-3)" }}>
              {r.desc}
            </div>
          </div>
        ))}
      </div>

      <P>
        Internally, MMR fetches a candidate pool of{" "}
        <InlineCode>max(topK×3, topK+20)</InlineCode> results from Chroma,
        retrieves their full vectors via <InlineCode>fetchByIds</InlineCode>,
        then runs the greedy selection loop. Cost: one extra round-trip +
        O(topK² × D) dot products. Negligible for topK ≤ 50.
      </P>
      <Callout type="note">
        MMR does not add randomness - the same user gets the same MMR results
        every time. For session-to-session variation, use{" "}
        <InlineCode>exploration</InlineCode>.
      </Callout>
    </DocSection>
  );
}

function ExplorationSection() {
  return (
    <DocSection id="exploration">
      <H1>Exploration</H1>
      <Lead>
        Add controlled randomness to recommendations. Pass{" "}
        <InlineCode>exploration</InlineCode> to
        <InlineCode>recommend()</InlineCode> to vary results between sessions
        for the same user.
      </Lead>
      <CodeBlock
        code={`const recs = await rec.recommend({
  userId,
  topK: 10,
  exploration: 0.1,  // 0 = deterministic, 0.1 = subtle daily variation
})`}
        lang="typescript"
      />
      <P>
        Internally adds a scaled random unit vector to the profile before
        querying:
      </P>
      <CodeBlock
        code={`query_vector = normalize(profile_embedding + ε × random_unit_vector)`}
        lang="bash"
      />
      <P>
        In 768+ dimensional spaces, a 0.1 perturbation shifts the query
        direction by ~3–6 degrees. Results stay firmly in the user's interest
        neighbourhood - different rankings, not random noise.
      </P>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
          gap: "8px",
          margin: "16px 0",
        }}
      >
        {[
          { val: "0", label: "Deterministic", desc: "Identical each call" },
          { val: "0.1", label: "Subtle", desc: "Daily feed variation" },
          { val: "0.2", label: "Noticeable", desc: "Surfaces new items" },
          { val: "0.5+", label: "Avoid", desc: "Leaves interest zone" },
        ].map((r) => (
          <div
            key={r.val}
            style={{
              padding: "14px",
              background: "var(--bg-2)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "17px",
                fontWeight: 600,
                color: "var(--purple)",
                marginBottom: "4px",
              }}
            >
              {r.val}
            </div>
            <div
              style={{ fontSize: "12px", fontWeight: 600, marginBottom: "2px" }}
            >
              {r.label}
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-3)" }}>
              {r.desc}
            </div>
          </div>
        ))}
      </div>
    </DocSection>
  );
}

function EmbeddingModelsSection() {
  return (
    <DocSection id="embedding-models">
      <H1>Embedding Models</H1>
      <Lead>
        RecVector supports OpenAI, Gemini, and HuggingFace out of the box.
        Implement the EmbeddingModel interface for custom models.
      </Lead>

      <H2>OpenAI</H2>
      <CodeBlock
        code={`embeddingModel: {
  provider: 'openai',
  model: 'text-embedding-3-small',  // or 'text-embedding-3-large'
  dimensions: 1536,
  apiKey: process.env.OPENAI_API_KEY,
}`}
        lang="typescript"
      />

      <H2>Gemini</H2>
      <CodeBlock
        code={`embeddingModel: {
  provider: 'gemini',
  model: 'models/gemini-embedding-001',
  dimensions: 768,   // or 3072 for the large variant
  apiKey: process.env.GEMINI_API_KEY,
}`}
        lang="typescript"
      />

      <H2>HuggingFace</H2>
      <CodeBlock
        code={`embeddingModel: {
  provider: 'huggingface',
  model: 'BAAI/bge-small-en-v1.5',
  dimensions: 384,
  apiKey: process.env.HF_API_KEY,
}`}
        lang="typescript"
      />

      <H2>Custom model</H2>
      <CodeBlock
        code={`import type { EmbeddingModel } from '@recvector/adapters'

class MyCustomEmbedder implements EmbeddingModel {
  async embed(text: string): Promise<number[]> {
    // your implementation
  }
  async embedBatch(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map(t => this.embed(t)))
  }
}

const rec = await createRecEngine({
  embeddingModel: new MyCustomEmbedder(),
})`}
        lang="typescript"
      />

      <Callout type="warning">
        Once you choose an embedding model and bootstrap, do not change it
        without a full
        <InlineCode>recvector reset --all</InlineCode> and re-bootstrap. Entity
        and profile vectors must live in the same coordinate space - mixing
        models corrupts similarity results.
      </Callout>
    </DocSection>
  );
}

function VectorDbSection() {
  return (
    <DocSection id="vector-db">
      <H1>Vector DB Adapters</H1>
      <Lead>
        v1 ships with Chroma. Pinecone, Weaviate, and Milvus adapters are on the
        roadmap. All core logic talks to a{" "}
        <InlineCode>VectorDbClient</InlineCode> interface, making adapter swaps
        transparent.
      </Lead>

      <H2>Chroma</H2>
      <CodeBlock
        code={`vectorDb: {
  type: 'chroma',
  url: process.env.CHROMA_URL ?? 'http://localhost:8000',
  collection: 'my-app',
  index: {
    metric: 'cosine',  // 'dot' | 'l2'
    dimensions: 1536,
  },
  namespace: 'optional',
}`}
        lang="typescript"
      />

      <H2>VectorDbClient interface</H2>
      <CodeBlock
        code={`interface VectorDbClient {
  upsertVectors(args: {
    ids: string[]
    vectors: number[][]
    metadata?: Record<string, any>[]
    namespace?: string
  }): Promise<void>

  query(args: {
    vector: number[]
    topK: number
    filter?: Record<string, any>
    namespace?: string
  }): Promise<Array<{ id: string; score: number; metadata?: any }>>

  // Returns stored vectors - used during profile computation
  fetchByIds(args: {
    ids: string[]
    namespace?: string
  }): Promise<Array<{ id: string; vector: number[] }>>

  delete(args: { ids: string[]; namespace?: string }): Promise<void>

  deleteAll(args?: { namespace?: string }): Promise<void>
}`}
        lang="typescript"
      />

      <Callout type="tip">
        To implement a custom adapter (e.g. Pinecone), implement this interface
        and pass the instance directly to{" "}
        <InlineCode>createRecEngine()</InlineCode>. Never use vector-DB-specific
        filter DSLs in your application code - translate generic filter objects
        inside the adapter.
      </Callout>
    </DocSection>
  );
}

function ErrorHandlingSection() {
  return (
    <DocSection id="error-handling">
      <H1>Error Handling</H1>
      <Lead>
        RecVector throws domain-specific typed errors that extend a base{" "}
        <InlineCode>RecVectorError</InlineCode>.
      </Lead>
      <CodeBlock
        code={`import {
  RecVectorError,
  SchemaValidationError,
  DbAdapterError,
  VectorDbError,
  EmbeddingError,
} from '@recvector/sdk'

try {
  const recs = await rec.recommend({ userId, topK: 10 })
} catch (err) {
  if (err instanceof SchemaValidationError) {
    // Schema JSON is invalid or missing required fields
    console.error('Schema error:', err.message)
  } else if (err instanceof DbAdapterError) {
    // Database connection or query failure
    console.error('DB error:', err.message)
  } else if (err instanceof VectorDbError) {
    // Chroma connectivity or query issue
    console.error('Vector DB error:', err.message)
  } else if (err instanceof EmbeddingError) {
    // Embedding API failure (rate limit, auth, etc.)
    console.error('Embedding error:', err.message)
  } else {
    throw err
  }
}`}
        lang="typescript"
      />
    </DocSection>
  );
}

function PerformanceSection() {
  return (
    <DocSection id="performance">
      <H1>Performance Guide</H1>
      <Lead>
        Recommendations are fast because retrieval is vector math, not
        inference. Here's how the architecture keeps query latency low and how
        to tune for production.
      </Lead>

      <H2>Bootstrap tuning</H2>
      <CodeBlock
        code={`# Large dataset (100K+ entities)
npx recvector bootstrap --concurrency 20 --batch-size 500

# Very large (1M+ entities) - increase DB pool size too
npx recvector bootstrap --concurrency 50 --batch-size 1000`}
        lang="bash"
      />

      <H2>Profile storage at scale</H2>
      <P>Each user profile is a 1536-float vector (~6KB). Storage estimates:</P>
      <CodeBlock
        code={`100K users  → ~600MB
1M users    → ~6GB
10M users   → ~60GB`}
        lang="bash"
      />

      <Callout type="tip">
        Query latency is entirely determined by entity count (N), not user
        count. Adding 10M more users doesn't slow down{" "}
        <InlineCode>recommend()</InlineCode> - it's still one row read + HNSW
        O(log N).
      </Callout>
    </DocSection>
  );
}

function ExampleEcommerceSection() {
  return (
    <DocSection id="example-ecommerce">
      <H1>Example: E-Commerce</H1>
      <Lead>
        Product recommendations based on views, wishlist adds, and purchases.
      </Lead>

      <H2>Schema</H2>
      <CodeBlock
        code={`{
  "version": "1.0.0",
  "connections": {
    "user":   { "table": "users",    "id_column": "id" },
    "entity": { "table": "products", "id_column": "id" },
    "interactions": [
      { "name": "view",     "table": "product_views",    "user_fk": "user_id", "entity_fk": "product_id", "timestamp_column": "created_at", "base_weight": 0.3 },
      { "name": "wishlist", "table": "wishlists",        "user_fk": "user_id", "entity_fk": "product_id", "timestamp_column": "added_at",   "base_weight": 0.7 },
      { "name": "purchase", "table": "order_items",      "user_fk": "user_id", "entity_fk": "product_id", "timestamp_column": "created_at", "base_weight": 1.0 }
    ]
  },
  "features": {
    "from_entity_table": "products",
    "mappings": [
      { "name": "category",    "type": "categorical",       "source": { "mode": "column", "column": "category" } },
      { "name": "brand",       "type": "categorical",       "source": { "mode": "column", "column": "brand" } },
      { "name": "tags",        "type": "multi_categorical", "source": { "mode": "join", "join_table": "product_tags", "entity_fk": "product_id", "feature_fk": "tag_id", "feature_table": "tags", "feature_value_column": "name" } },
      { "name": "description", "type": "text",              "source": { "mode": "column", "column": "description" } }
    ]
  },
  "ranking": { "similarity_weight": 0.75, "popularity_weight": 0.25 }
}`}
        lang="json"
        filename="rec_schema.json"
      />

      <H2>Integration</H2>
      <CodeBlock
        code={`const rec = await createRecEngine()

// Track all meaningful interactions
app.post('/products/:id/view', async (req, res) => {
  await rec.logInteraction({ userId: req.user.id, entityId: req.params.id, type: 'view' })
  res.sendStatus(200)
})

app.post('/wishlist/:id', async (req, res) => {
  await rec.logInteraction({ userId: req.user.id, entityId: req.params.id, type: 'wishlist' })
  res.sendStatus(200)
})

// "Customers also bought" widget
app.get('/products/:id/recommendations', async (req, res) => {
  const recs = await rec.recommend({
    userId: req.user.id,
    topK: 6,
    lambda: 0.7,
    filters: { excludeEntityIds: [req.params.id] },
  })
  res.json(recs)
})`}
        lang="typescript"
        filename="routes.ts"
      />
    </DocSection>
  );
}

function ExampleVideoSection() {
  return (
    <DocSection id="example-video">
      <H1>Example: Video Platform</H1>
      <Lead>
        Personalised video feed based on watch history and engagement signals.
      </Lead>

      <H2>Schema</H2>
      <CodeBlock
        code={`{
  "connections": {
    "user":   { "table": "users",  "id_column": "id" },
    "entity": { "table": "videos", "id_column": "id" },
    "interactions": [
      { "name": "watch",  "table": "watch_history", "user_fk": "user_id", "entity_fk": "video_id", "timestamp_column": "watched_at", "base_weight": 0.4 },
      { "name": "like",   "table": "video_likes",   "user_fk": "user_id", "entity_fk": "video_id", "timestamp_column": "created_at", "base_weight": 1.0 },
      { "name": "save",   "table": "saved_videos",  "user_fk": "user_id", "entity_fk": "video_id", "timestamp_column": "created_at", "base_weight": 0.8 }
    ]
  },
  "features": {
    "from_entity_table": "videos",
    "mappings": [
      { "name": "genre",       "type": "categorical",       "source": { "mode": "column", "column": "genre" } },
      { "name": "tags",        "type": "multi_categorical", "source": { "mode": "join", "join_table": "video_tags", "entity_fk": "video_id", "feature_fk": "tag_id", "feature_table": "tags", "feature_value_column": "name" } },
      { "name": "description", "type": "text",              "source": { "mode": "column", "column": "description" } }
    ]
  },
  "aggregation": {
    "profile_update_strategy": "incremental",
    "batch_thresholds": { "watch": 20, "like": 5 }
  }
}`}
        lang="json"
        filename="rec_schema.json"
      />

      <H2>For You feed</H2>
      <CodeBlock
        code={`// High-diversity "For You" feed with session variation
app.get('/feed', async (req, res) => {
  const recs = await rec.recommend({
    userId: req.user.id,
    topK: 30,
    lambda: 0.65,       // moderate diversity - avoid 5 consecutive EDM tracks
    exploration: 0.08,  // subtle session-to-session variation
    filters: {
      excludeEntityIds: req.user.recentlyWatched,
    },
  })
  res.json(recs)
})`}
        lang="typescript"
        filename="feed.ts"
      />
    </DocSection>
  );
}

function ExampleNextjsSection() {
  return (
    <DocSection id="example-nextjs">
      <H1>Example: Next.js Integration</H1>
      <Lead>Using RecVector in a Next.js app with a singleton pattern.</Lead>

      <H2>Singleton client</H2>
      <CodeBlock
        code={`// lib/rec.ts
import { createRecEngine } from '@recvector/sdk'
import type { RecEngine } from '@recvector/sdk'

let _rec: RecEngine | null = null

export async function getRec(): Promise<RecEngine> {
  if (!_rec) {
    _rec = await createRecEngine()
  }
  return _rec
}`}
        lang="typescript"
        filename="lib/rec.ts"
      />

      <H2>API route</H2>
      <CodeBlock
        code={`// app/api/recommendations/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getRec } from '@/lib/rec'
import { auth } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const rec = await getRec()
  const recs = await rec.recommend({
    userId: session.user.id,
    topK: 10,
    lambda: 0.7,
  })

  return NextResponse.json(recs)
}`}
        lang="typescript"
        filename="app/api/recommendations/route.ts"
      />

      <H2>React component</H2>
      <CodeBlock
        code={`// components/RecommendedProducts.tsx
'use client'

import { useEffect, useState } from 'react'

interface Recommendation {
  entityId: string
  score: number
}

export function RecommendedProducts() {
  const [recs, setRecs] = useState<Recommendation[]>([])

  useEffect(() => {
    fetch('/api/recommendations')
      .then(r => r.json())
      .then(setRecs)
  }, [])

  return (
    <section>
      <h2>Recommended for you</h2>
      <ul>
        {recs.map(r => (
          <li key={r.entityId}>
            <ProductCard id={r.entityId} />
          </li>
        ))}
      </ul>
    </section>
  )
}`}
        lang="typescript"
        filename="components/RecommendedProducts.tsx"
      />

      <Callout type="tip">
        Log interactions server-side in Next.js Server Actions or API routes,
        never from the client, to avoid exposing your database connection.
      </Callout>
    </DocSection>
  );
}
