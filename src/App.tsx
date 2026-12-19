import {
  CSSProperties,
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  HeroCanvasController,
  initHeroCanvas,
  OceanTheme,
} from './webgl/heroCanvas';
import {
  initTidalWashCanvas,
  TidalWashController,
  TidalWashVariant,
} from './webgl/tidalWashCanvas';
import CardSwap, { Card, type CardSwapHandle } from './components/CardSwap';
import HeroMantaOverlay from './components/HeroMantaOverlay';

gsap.registerPlugin(ScrollTrigger);
import imgLocalAi from './assets/images/project_local_ai_infra_1795188550548.jpg';
import imgDistributed from './assets/images/project_distributed_engine_1794588879854.jpg';
import imgTelemetry from './assets/images/project_observability_suite_1794588879851.jpg';
import imgCompiler from './assets/images/project_compiler_toolchain_1794588882253.jpg';
import imgWorkbench from './assets/images/hero_engineer_workspace_1794588878180.jpg';

type CredentialCategory = 'tech' | 'esports' | 'all';
type InquiryScope =
  | 'Full-Time Role'
  | 'Backend Systems'
  | 'Full-Stack Web'
  | 'Cloud & AI';

interface ProjectItem {
  id: string;
  index: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  architectureNote: string;
  outcome: string;
  stack: string[];
  image: string;
  repoUrl: string;
  demoUrl?: string;
  demoLabel?: string;
}

interface CredentialItem {
  id: string;
  index: string;
  title: string;
  issuer: string;
  date: string;
  category: 'tech' | 'esports';
  categoryLabel: string;
  fileType: 'image' | 'pdf';
  fileUrl: string;
  thumbImage?: string;
  pdfCode?: string;
  meaningQuote: string;
  skillsSummary: string;
  verifyUrl?: string;
  pairedCredentialId?: string;
  pairedLabel?: string;
}

interface StatItem {
  id: string;
  target: number;
  suffix: string;
  label: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

const PROFILE = {
  name: 'Fasya Tri Nugroho',
  alias: 'Dioscuri222',
  role: 'Software Engineer',
  location: 'Remote-ready · Indonesia',
  email: 'fasyanovember@gmail.com',
  githubUrl: 'https://github.com/Dioscuri222',
  githubLabel: 'github.com/Dioscuri222',
  huggingfaceUrl: 'https://huggingface.co/Dioscuri222',
  huggingfaceLabel: 'huggingface.co/Dioscuri222',
  linkedinUrl: 'https://www.linkedin.com/in/fasya-tri-nugroho-48743537a/',
  linkedinLabel: 'linkedin.com/in/fasya-tri-nugroho-48743537a',
};

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const WEB3FORMS_ACCESS_KEY =
  import.meta.env.VITE_WEB3FORMS_ACCESS_KEY ||
  'f09fe707-12ef-46b6-8230-13b8c084ef1d';
const CONTACT_COOLDOWN_MS = 60_000;
const CONTACT_COOLDOWN_KEY = 'portfolio-contact-cooldown-until';
const MAX_NAME_LEN = 80;
const MAX_EMAIL_LEN = 120;
const MAX_MSG_LEN = 2000;

function readRemainingCooldownSec(): number {
  try {
    const raw = localStorage.getItem(CONTACT_COOLDOWN_KEY);
    if (!raw) return 0;
    const until = Number(raw);
    if (!Number.isFinite(until)) return 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

const PORTFOLIO_PROJECTS: ProjectItem[] = [
  {
    id: 'local-folio',
    index: '01',
    title: 'Local-Folio — Offline Document & PDF Studio',
    category: 'Full-Stack & Local AI',
    year: '2026',
    summary:
      '100% local, privacy-first web suite for unlimited document-to-Markdown conversion, offline batch OCR for rotated photos and scanned PDFs, and a 29-tool PDF Studio with zero cloud uploads.',
    architectureNote:
      'FastAPI and Uvicorn backend integrating Microsoft MarkItDown, RapidOCR (ONNX) with auto-orientation, PyMuPDF, pikepdf, and Office/HTML-to-PDF pipelines behind a single-file frontend with Ctrl+K global search and live per-page job progress.',
    outcome:
      'Eliminates online batch limits and privacy risks with one-click Windows offline deployment plus a browser-only Hugging Face Static Space demo.',
    stack: [
      'Python',
      'FastAPI',
      'RapidOCR',
      'MarkItDown',
      'PyMuPDF',
      'HTML/JS',
    ],
    image: imgWorkbench,
    repoUrl: 'https://github.com/Dioscuri222/Local-Folio',
    demoUrl: 'https://huggingface.co/spaces/Dioscuri222/local-folio',
    demoLabel: 'Try Online Demo',
  },
  {
    id: 'local-rag',
    index: '02',
    title: 'Local Multimodal RAG — Hybrid Code & Document Explorer',
    category: 'AI & Developer Tooling',
    year: '2026',
    summary:
      '100% local two-stage codebase and multimodal document RAG engine with an 8-tool MCP server and ZeroGPU Gradio demo—indexing code, PDFs, Office docs, Markdown tables, LaTeX equations, and images with zero cloud token cost.',
    architectureNote:
      'Unified SQLite v3 + FTS5 BM25 + RRF vector store with PyMuPDF/Office/Markdown parsers, zip-bomb & path-traversal security guards, optional PyO3 Rust accelerator, and strict 4GB VRAM handoff across Ollama VLM (Qwen2.5-VL 3B), Jina Code Embeddings, and Qwen3.5-4B.',
    outcome:
      'Fast, privacy-first search across code and multimodal documents with 100% deterministic coverage, Recall@k evaluation, and an interactive Hugging Face ZeroGPU Gradio 5 demo.',
    stack: [
      'Python',
      'SQLite FTS5',
      'Ollama',
      'Qwen2.5-VL',
      'Jina Embeddings',
      'PyMuPDF',
      'MCP Server',
      'Gradio',
    ],
    image: imgCompiler,
    repoUrl: 'https://github.com/Dioscuri222/local-multimodal-rag',
    demoUrl: 'https://huggingface.co/spaces/Dioscuri222/local-multimodal-rag',
    demoLabel: 'Try ZeroGPU Demo',
  },
  {
    id: 'local-genai-llm-infrastructure',
    index: '03',
    title: 'Local Generative AI & LLM Infrastructure',
    category: 'AI Infrastructure',
    year: '2026',
    summary:
      'Designed and deployed local Generative AI and Large Language Model (LLM) workflows using ComfyUI, LM Studio, and Ollama. Configured and optimized local Stable Diffusion 3.5 Medium inference focusing on modular node-based pipelines, hardware VRAM management, and offline capability with zero cloud API costs.',
    architectureNote:
      'Modular node-based ComfyUI graphs paired with local Ollama and LM Studio runtimes tuned for strict VRAM allocation and predictable hardware utilization.',
    outcome:
      'Private, fully offline Stable Diffusion 3.5 Medium and local LLM inference with zero recurring cloud API expenses.',
    stack: [
      'ComfyUI',
      'Stable Diffusion 3.5',
      'Ollama',
      'LM Studio',
      'Local LLM',
      'VRAM Optimization',
    ],
    image: imgLocalAi,
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'distributed-event-engine',
    index: '04',
    title: 'Distributed Event Orchestrator',
    category: 'Backend Systems',
    year: '2026',
    summary:
      'Asynchronous task queue orchestration and idempotent scheduling built for reliable event delivery.',
    architectureNote:
      'Transactional Outbox pattern paired with isolated worker pools and deterministic retry backoff.',
    outcome:
      'Consistent event throughput across services without synchronous request bottlenecks.',
    stack: ['TypeScript', 'Node.js', 'PostgreSQL', 'Redis'],
    image: imgDistributed,
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'telemetry-health-console',
    index: '05',
    title: 'Telemetry & Health Console',
    category: 'Full-Stack Web',
    year: '2026',
    summary:
      'Real-time latency inspection and service health console engineered for high-frequency log streams.',
    architectureNote:
      'Client-side ring buffer paired with frame-paced rendering to prevent UI stalls under burst traffic.',
    outcome:
      'Instant anomaly inspection through a calm, high-contrast operational interface.',
    stack: ['React 19', 'TypeScript', 'WebSockets'],
    image: imgTelemetry,
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'schema-codegen-cli',
    index: '06',
    title: 'Schema & API Codegen CLI',
    category: 'Developer Tooling',
    year: '2025',
    summary:
      'Deterministic AST parser generating static TypeScript contracts and typed HTTP clients from schemas.',
    architectureNote:
      'Zero-dependency AST traversal compiling shared API schemas across monorepo packages.',
    outcome:
      'Eliminated manual client drift between backend handlers and frontend consumers.',
    stack: ['TypeScript', 'AST Parser', 'Node CLI'],
    image: imgCompiler,
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'cloud-lab-workbench',
    index: '07',
    title: 'Cloud & Systems Workbench',
    category: 'Infrastructure',
    year: '2025',
    summary:
      'Reusable system templates, generative AI integration blueprints, and Linux network diagnostics.',
    architectureNote:
      'Modular service scaffolding informed by AWS cloud foundations and low-level network diagnostics.',
    outcome:
      'Repeatable engineering baselines ready for production deployment and experimentation.',
    stack: ['AWS', 'Linux', 'Docker', 'CI/CD'],
    image: imgWorkbench,
    repoUrl: PROFILE.githubUrl,
  },
];

const CREDENTIAL_ITEMS: CredentialItem[] = [
  {
    id: 'aws-genai-badge',
    index: '01',
    title: 'AWS Academy Graduate · Generative AI Foundations (Badge)',
    issuer: 'Amazon Web Services (AWS Academy)',
    date: '01 Jul 2026',
    category: 'tech',
    categoryLabel: 'Technical Certification · Cloud & AI',
    fileType: 'image',
    fileUrl:
      '/assets/aistudio/aws-academy-graduate-generative-ai-foundations-trai_e1e00fbc.png',
    thumbImage:
      '/assets/aistudio/aws-academy-graduate-generative-ai-foundations-trai_e1e00fbc.png',
    meaningQuote:
      'Translating generative model foundations into scalable cloud architectures built for practical production workloads.',
    skillsSummary: 'Generative AI · AWS Cloud Architecture · Foundation Models',
    verifyUrl:
      'https://www.credly.com/badges/054d7a62-9902-41b4-8d9a-e73f23962dd7',
    pairedCredentialId: 'aws-genai-cert',
    pairedLabel: 'View Completion Certificate (PDF)',
  },
  {
    id: 'aws-genai-cert',
    index: '02',
    title: 'Certificate of Completion · AWS Generative AI Foundations',
    issuer: 'AWS Academy · 12 Hours Completed',
    date: '01 Jul 2026',
    category: 'tech',
    categoryLabel: 'Technical Certification · Cloud & AI',
    fileType: 'pdf',
    fileUrl:
      '/assets/aistudio/AWSAcademyGenerative_AI_Foundations_-_Training_Badge_2026_498b177e.pdf',
    thumbImage:
      '/assets/aistudio/aws-academy-graduate-generative-ai-foundations-trai_e1e00fbc.png',
    pdfCode: 'AWS · 12 HOURS',
    meaningQuote:
      'Completing an intensive 12-hour curriculum so every AI integration stands on disciplined cloud engineering principles.',
    skillsSummary: 'Prompt Engineering · Cloud Deployment · AI Pipelines',
    verifyUrl:
      'https://www.credly.com/badges/054d7a62-9902-41b4-8d9a-e73f23962dd7',
    pairedCredentialId: 'aws-genai-badge',
    pairedLabel: 'View Official AWS Badge',
  },
  {
    id: 'cisco-ite-badge',
    index: '03',
    title: 'Cisco Networking Academy · IT Essentials Verified Credential',
    issuer: 'Cisco Networking Academy',
    date: '20 Feb 2025',
    category: 'tech',
    categoryLabel: 'Technical Certification · Infrastructure & Networking',
    fileType: 'pdf',
    fileUrl: '/assets/aistudio/IT_Essentials_Badge_2025_154e7173.pdf',
    pdfCode: 'CISCO · VERIFIED',
    meaningQuote:
      'Understanding systems from bare-metal hardware and network protocols up through Linux and Windows security layers.',
    skillsSummary:
      'Network Configuration · Linux & Windows OS · Host & Data Security',
    pairedCredentialId: 'cisco-ite-cert',
    pairedLabel: 'View UMY & Cisco Certificate',
  },
  {
    id: 'cisco-ite-cert',
    index: '04',
    title: 'Certificate of Course Completion · IT Essentials',
    issuer:
      'Cisco Networking Academy & Universitas Muhammadiyah Yogyakarta',
    date: '20 Feb 2025',
    category: 'tech',
    categoryLabel: 'Technical Certification · Infrastructure & Networking',
    fileType: 'pdf',
    fileUrl: '/assets/aistudio/IT_Essentials_Certificate_6a7525df.pdf',
    pdfCode: 'CISCO · UMY',
    meaningQuote:
      'Diagnosing system failures methodically down to the root cause across both physical infrastructure and network layers.',
    skillsSummary:
      'System Troubleshooting · Cloud Computing · Hardware & Network Diagnostics',
    pairedCredentialId: 'cisco-ite-badge',
    pairedLabel: 'View Verified Competency Badge',
  },
  {
    id: 'apex-champion-cert',
    index: '05',
    title: '1st Champion · Apex Legends Indonesia Showdown Series #4',
    issuer: 'Apex Legends Indonesia · Team SUP BUAH (DIOSCURI222)',
    date: '03 Mar 2024',
    category: 'esports',
    categoryLabel: 'Competitive Achievement · Esports',
    fileType: 'image',
    fileUrl: '/assets/aistudio/APEX_LEGENDS_INDONESIA_2024_883bb88a.png',
    thumbImage: '/assets/aistudio/APEX_LEGENDS_INDONESIA_2024_883bb88a.png',
    meaningQuote:
      'I can establish critical team communication under tight time windows, stay composed under pressure, and execute decisive tactical calls.',
    skillsSummary:
      'Critical Team Communication · High-Pressure Decision Making · Tactical Execution',
  },
];

const SERVICES_LIST: {
  index: string;
  title: string;
  desc: string;
  scope: InquiryScope;
}[] = [
  {
    index: '01',
    title: 'Backend & Distributed Systems',
    desc: 'Resilient APIs, relational data modeling, and asynchronous event pipelines built to endure.',
    scope: 'Backend Systems',
  },
  {
    index: '02',
    title: 'Full-Stack Web Engineering',
    desc: 'Fast, responsive React & TypeScript interfaces backed by clean modular architecture.',
    scope: 'Full-Stack Web',
  },
  {
    index: '03',
    title: 'Cloud & Local Generative AI',
    desc: 'Cloud and local AI pipelines spanning AWS foundations, ComfyUI, Stable Diffusion 3.5, Ollama, and LM Studio.',
    scope: 'Cloud & AI',
  },
  {
    index: '04',
    title: 'Full-Time & Team Roles',
    desc: 'Disciplined engineering collaboration, code review rigor, and calm execution under deadlines.',
    scope: 'Full-Time Role',
  },
];

const STATS_LIST: StatItem[] = [
  { id: 'certs', target: 5, suffix: '', label: 'Verified badges & certificates' },
  { id: 'hours', target: 12, suffix: 'h', label: 'AWS Generative AI curriculum' },
  { id: 'rank', target: 1, suffix: 'st', label: 'Champion · Apex Legends ID #4' },
  { id: 'pillars', target: 4, suffix: '', label: 'Core engineering disciplines' },
];

const NAV_ITEMS = [
  { num: '01', label: 'Home', target: 'home', isContact: false },
  { num: '02', label: 'About', target: 'about', isContact: false },
  { num: '03', label: 'Work', target: 'work', isContact: false },
  { num: '04', label: 'Certificates', target: 'credentials', isContact: false },
  { num: '05', label: 'Services', target: 'services', isContact: false },
  { num: '06', label: 'Contact', target: 'contact', isContact: true },
];

const CRED_TABS: { id: CredentialCategory; label: string }[] = [
  { id: 'tech', label: 'Technical (AWS & Cisco)' },
  { id: 'esports', label: 'Competitive Esports' },
  { id: 'all', label: `All (${CREDENTIAL_ITEMS.length})` },
];

const SCOPE_OPTIONS: InquiryScope[] = [
  'Full-Time Role',
  'Backend Systems',
  'Full-Stack Web',
  'Cloud & AI',
];

/* ============================================================================
   CUSTOM MARITIME SVG ICONS (No generic sparkle/AI icon set)
   ============================================================================ */
function OceanWaveMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      width="1em"
      height="1em"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 19.5C7 15.8 10.5 15.8 14 19.5C17.5 23.2 21 23.2 24.5 19.5C26 17.9 27.3 17 28.5 16.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M3.5 12C7 8.3 10.5 8.3 14 12C17.5 15.7 21 15.7 24.5 12C26 10.4 27.3 9.5 28.5 9"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

function NauticalCompassIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.25" />
      <polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2" />
      <path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2" />
    </svg>
  );
}

function SunSurfaceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function DeepMoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
    </svg>
  );
}

function ArrowUpRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

function ArrowDownIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 4l16 16M20 4 4 20" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1.2em"
      height="1.2em"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.59 2 12.253c0 4.53 2.865 8.372 6.839 9.728.5.095.683-.222.683-.494 0-.244-.009-.89-.014-1.747-2.782.619-3.369-1.375-3.369-1.375-.455-1.183-1.11-1.498-1.11-1.498-.908-.637.069-.624.069-.624 1.003.072 1.531 1.057 1.531 1.057.892 1.568 2.341 1.115 2.91.853.091-.663.35-1.115.636-1.371-2.221-.259-4.555-1.139-4.555-5.069 0-1.12.39-2.035 1.029-2.752-.103-.26-.446-1.304.098-2.718 0 0 .84-.276 2.75 1.051A9.36 9.36 0 0 1 12 6.844c.85.004 1.705.118 2.504.346 1.909-1.327 2.748-1.051 2.748-1.051.546 1.414.202 2.458.1 2.718.64.717 1.028 1.632 1.028 2.752 0 3.94-2.338 4.807-4.566 5.061.359.318.679.944.679 1.903 0 1.374-.012 2.482-.012 2.82 0 .275.18.594.688.493C19.138 20.62 22 16.78 22 12.253 22 6.59 17.523 2 12 2Z" />
    </svg>
  );
}

function HuggingFaceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1.25em"
      height="1.25em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="11.5" r="7.75" />
      <path d="M8.75 10.1a1.15 1.15 0 0 1 2 0M13.25 10.1a1.15 1.15 0 0 1 2 0" />
      <path d="M9.1 13.6c.75 1.35 1.75 2 2.9 2s2.15-.65 2.9-2" />
      <path d="M5.2 14.3c-.95.2-1.7.95-1.7 1.95 0 1.25 1.1 2.1 2.45 2.1 1.1 0 1.95-.55 2.45-1.3" />
      <path d="M18.8 14.3c.95.2 1.7.95 1.7 1.95 0 1.25-1.1 2.1-2.45 2.1-1.1 0-1.95-.55-2.45-1.3" />
    </svg>
  );
}

function OceanWaveHorizon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1440 72"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0,44 C220,8 420,68 720,38 C1020,8 1220,56 1440,26 L1440,72 L0,72 Z"
      />
    </svg>
  );
}

/* ============================================================================
   TRANSITIONS-DEV COMPONENTS: SLIDING TABS + ANIMATED MODAL + SUCCESS CHECK
   ============================================================================ */
function SlidingTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className = '',
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mountedRef = useRef(false);

  const syncPill = useCallback(
    (animate: boolean) => {
      const pill = pillRef.current;
      const activeTab = tabRefs.current[value];
      if (!pill || !activeTab) return;

      if (!animate) {
        const prev = pill.style.transition;
        pill.style.transition = 'none';
        pill.style.transform = `translateX(${activeTab.offsetLeft}px)`;
        pill.style.width = `${activeTab.offsetWidth}px`;
        void pill.offsetWidth;
        pill.style.transition = prev;
      } else {
        pill.style.transform = `translateX(${activeTab.offsetLeft}px)`;
        pill.style.width = `${activeTab.offsetWidth}px`;
      }
    },
    [value]
  );

  useLayoutEffect(() => {
    syncPill(mountedRef.current);
    mountedRef.current = true;
  }, [syncPill]);

  useEffect(() => {
    const onResize = () => syncPill(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [syncPill]);

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % items.length
        : (idx - 1 + items.length) % items.length;
    const nextItem = items[nextIdx];
    onChange(nextItem.id);
    tabRefs.current[nextItem.id]?.focus();
  };

  return (
    <div
      ref={barRef}
      className={`t-tabs ocean-tabs ${className}`}
      role="tablist"
      aria-label={ariaLabel}
    >
      <span ref={pillRef} className="t-tabs-pill" aria-hidden="true" />
      {items.map((item, idx) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="t-tab"
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function useAnimatedModal(isOpen: boolean) {
  const [rendered, setRendered] = useState(isOpen);
  const [phase, setPhase] = useState<'open' | 'closing' | 'idle'>(
    isOpen ? 'open' : 'idle'
  );

  useEffect(() => {
    const closeMs =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue(
          '--modal-close-dur'
        )
      ) || 150;

    if (isOpen) {
      setRendered(true);
      const id = requestAnimationFrame(() => {
        setPhase('open');
      });
      return () => cancelAnimationFrame(id);
    }

    if (rendered) {
      setPhase('closing');
      const timer = window.setTimeout(() => {
        setRendered(false);
        setPhase('idle');
      }, closeMs);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, rendered]);

  return { rendered, phase };
}

function CalibratedSuccessCheck() {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const path = pathRef.current;
    if (!wrapper || !path) return;
    const len = Math.ceil(path.getTotalLength()) + 1;
    path.style.strokeDasharray = String(len);
    path.style.strokeDashoffset = String(len);
    wrapper.setAttribute('data-state', 'out');
    void wrapper.offsetWidth;
    wrapper.setAttribute('data-state', 'in');
  }, []);

  return (
    <span
      ref={wrapperRef}
      className="t-success-check"
      data-state="out"
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" width="32" height="32" fill="none">
        <path
          ref={pathRef}
          d="M7 16.5L13.2 22.5L25 10"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* ============================================================================
   REVEAL HELPERS
   ============================================================================ */
function useInViewOnce(gate = true) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!gate || shown) return;
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [gate, shown]);

  return { ref, shown };
}

function RevealBlock({
  children,
  delay = 0,
  y = 12,
  scale = 1,
  gate = true,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  scale?: number;
  gate?: boolean;
  className?: string;
}) {
  const { ref, shown } = useInViewOnce(gate);
  const style = {
    '--reveal-delay': `${delay}ms`,
    '--reveal-y': `${y}px`,
    '--reveal-scale': scale,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={`reveal-block${shown ? ' is-visible' : ''} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

function LineReveal({
  lines,
  as: Tag = 'h2',
  className = '',
  delay = 0,
  stagger = 40,
  gate = true,
}: {
  lines: string[];
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  delay?: number;
  stagger?: number;
  gate?: boolean;
}) {
  const { ref, shown } = useInViewOnce(gate);

  return (
    <div ref={ref} className={shown ? 'is-visible' : ''}>
      <Tag className={className}>
        {lines.map((line, i) => (
          <span key={line + i} className="line-clip">
            <span
              className="line-inner"
              style={
                {
                  '--line-delay': `${delay + i * stagger}ms`,
                } as CSSProperties
              }
            >
              {line}
            </span>
          </span>
        ))}
      </Tag>
    </div>
  );
}

function WordReveal({
  primaryText,
  mutedText,
  className = '',
}: {
  primaryText: string;
  mutedText: string;
  className?: string;
}) {
  const { ref, shown } = useInViewOnce(true);
  const primaryWords = useMemo(() => primaryText.split(' '), [primaryText]);
  const mutedWords = useMemo(() => mutedText.split(' '), [mutedText]);

  return (
    <div ref={ref} className={shown ? 'is-visible' : ''}>
      <h2 className={className}>
        {primaryWords.map((w, i) => (
          <span
            key={`p-${i}`}
            className="word-unit"
            style={
              { '--word-delay': `${Math.min(i * 18, 220)}ms` } as CSSProperties
            }
          >
            {w}
          </span>
        ))}
        <span className="about-heading-muted">
          {mutedWords.map((w, i) => (
            <span
              key={`m-${i}`}
              className="word-unit"
              style={
                {
                  '--word-delay': `${Math.min(
                    (primaryWords.length + i) * 18,
                    280
                  )}ms`,
                } as CSSProperties
              }
            >
              {w}
            </span>
          ))}
        </span>
      </h2>
    </div>
  );
}

/* ============================================================================
   CLOCK HELPER
   ============================================================================ */
function formatClock(now: Date) {
  const hours24 = now.getHours();
  const meridiem = hours24 >= 12 ? 'pm' : 'am';
  const h = hours24 % 12 || 12;
  const m = String(now.getMinutes()).padStart(2, '0');
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return {
    time: `${h}:${m}${meridiem}`,
    date: `${now.getDate()} ${months[now.getMonth()]}, ${now.getFullYear()}`,
  };
}

function getInitialTheme(): OceanTheme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.theme;
    if (attr === 'dark' || attr === 'light') return attr;
  }
  return 'light';
}

/* ============================================================================
   MAIN APPLICATION
   ============================================================================ */
export default function App() {
  const [theme, setTheme] = useState<OceanTheme>(getInitialTheme);
  const [toggleInitialized, setToggleInitialized] = useState(false);

  const [loaderProgress, setLoaderProgress] = useState(0);
  const [loaderExiting, setLoaderExiting] = useState(false);
  const [loaderMounted, setLoaderMounted] = useState(true);
  const [ready, setReady] = useState(false);

  const [clock, setClock] = useState(() => formatClock(new Date()));
  const [navOpen, setNavOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const [credCategory, setCredCategory] = useState<CredentialCategory>('tech');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [activeWorkIndex, setActiveWorkIndex] = useState(0);
  const [workPaused, setWorkPaused] = useState(false);
  const workDeckRef = useRef<CardSwapHandle | null>(null);
  const [lastProject, setLastProject] = useState<ProjectItem | null>(null);
  const [activeCredModal, setActiveCredModal] = useState<CredentialItem | null>(
    null
  );
  const [lastCredModal, setLastCredModal] = useState<CredentialItem | null>(
    null
  );
  const [pdfLoaded, setPdfLoaded] = useState(false);

  // Contact form state (with explicit validation + error states per R-27)
  const [scope, setScope] = useState<InquiryScope>('Full-Time Role');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderMsg, setSenderMsg] = useState('');
  const [botcheck, setBotcheck] = useState(false);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState<number>(
    readRemainingCooldownSec
  );
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Toast feedback state
  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  // Scroll-driven stats values
  const [statCounts, setStatCounts] = useState<Record<string, number>>({
    certs: 0,
    hours: 0,
    rank: 0,
    pillars: 0,
  });

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroControllerRef = useRef<HeroCanvasController | null>(null);
  const tidalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tidalControllerRef = useRef<TidalWashController | null>(null);
  const themeRef = useRef<OceanTheme>(theme);
  const heroNameStageRef = useRef<HTMLDivElement | null>(null);
  const statsPanelRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [tidalChapter, setTidalChapter] = useState<{
    index: string;
    title: string;
    subtitle: string;
    variant: TidalWashVariant;
    opacity: number;
    yOffset: number;
  } | null>(null);

  // Preserve modal payloads while closing animation finishes
  useEffect(() => {
    if (activeProject) setLastProject(activeProject);
  }, [activeProject]);

  useEffect(() => {
    if (activeCredModal) {
      setLastCredModal(activeCredModal);
      setPdfLoaded(false);
    }
  }, [activeCredModal]);

  const contactModal = useAnimatedModal(contactOpen);
  const projectModal = useAnimatedModal(activeProject !== null);
  const credModal = useAnimatedModal(activeCredModal !== null);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    setToastOpen(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastOpen(false);
    }, 2600);
  }, []);

  // 1. Sync Ocean Theme to DOM, localStorage, theme-color meta, and WebGL canvas
  useEffect(() => {
    themeRef.current = theme;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('ocean-theme', theme);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0A2540' : '#F2F9FF');
    }
    heroControllerRef.current?.setTheme(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setToggleInitialized(true);
    setTheme((prev) => {
      const next: OceanTheme = prev === 'light' ? 'dark' : 'light';
      showToast(
        next === 'dark'
          ? 'Switched to Deep Pelagic ocean mode'
          : 'Switched to Sunlit Shallows ocean mode'
      );
      return next;
    });
  };

  // 2. Lenis smooth scroll + Interactive WebGL2 Ocean canvas
  useEffect(() => {
    window.scrollTo(0, 0);
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const controller = initHeroCanvas(heroCanvasRef.current, getInitialTheme());
    heroControllerRef.current = controller;

    let curMx = 50;
    let curMy = 50;
    let tgtMx = 50;
    let tgtMy = 50;

    const onHeroPointerMove = (e: PointerEvent) => {
      const stage = heroNameStageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tgtMx = ((e.clientX - rect.left) / rect.width) * 100;
      tgtMy = ((e.clientY - rect.top) / rect.height) * 100;
    };

    let lenis: Lenis | null = null;
    let rafId = 0;
    const tidalTriggers: ScrollTrigger[] = [];
    let tidalCtrl: TidalWashController | null = null;

    if (!prefersReduced) {
      window.addEventListener('pointermove', onHeroPointerMove, {
        passive: true,
      });
      lenis = new Lenis({ smoothWheel: true });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);

      // Initialize WebGL2 Tidal Wash scroll-transition overlay
      tidalCtrl = initTidalWashCanvas(tidalCanvasRef.current);
      tidalControllerRef.current = tidalCtrl;

      const bands = Array.from(
        document.querySelectorAll<HTMLElement>('[data-tidal-band]')
      );
      const bandProgress = new Map<HTMLElement, number>();

      const flushTidalState = () => {
        let activeEl: HTMLElement | null = null;
        let activeProg = 0;
        let bestCenterDist = 999;

        bandProgress.forEach((prog, el) => {
          if (prog > 0.002 && prog < 0.998) {
            const dist = Math.abs(prog - 0.5);
            if (dist < bestCenterDist) {
              bestCenterDist = dist;
              activeEl = el;
              activeProg = prog;
            }
          }
        });

        if (activeEl) {
          const el = activeEl as HTMLElement;
          const variant =
            (el.dataset.tidalVariant as TidalWashVariant) || 'pelagic';
          tidalCtrl?.update({
            progress: activeProg,
            variant,
            theme: themeRef.current,
          });

          // Peak chapter title visibility only while the wash covers the center (0.34..0.66)
          const titleIn = Math.max(0, Math.min(1, (activeProg - 0.34) / 0.12));
          const titleOut = Math.max(0, Math.min(1, (0.66 - activeProg) / 0.12));
          const opacity = Math.min(titleIn, titleOut);
          const yOffset = (0.5 - activeProg) * 36;

          if (opacity > 0.02) {
            setTidalChapter({
              index: el.dataset.tidalIndex || '',
              title: el.dataset.tidalTitle || '',
              subtitle: el.dataset.tidalSubtitle || '',
              variant,
              opacity,
              yOffset,
            });
          } else {
            setTidalChapter(null);
          }
        } else {
          tidalCtrl?.update({
            progress: 0,
            variant: 'pelagic',
            theme: themeRef.current,
          });
          setTidalChapter(null);
        }
      };

      bands.forEach((band) => {
        bandProgress.set(band, 0);
        const st = ScrollTrigger.create({
          trigger: band,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.35,
          onUpdate: (self) => {
            bandProgress.set(band, self.progress);
            flushTidalState();
          },
          onLeave: () => {
            bandProgress.set(band, 0);
            flushTidalState();
          },
          onLeaveBack: () => {
            bandProgress.set(band, 0);
            flushTidalState();
          },
        });
        tidalTriggers.push(st);
      });

      const raf = (t: number) => {
        lenis?.raf(t);
        const stage = heroNameStageRef.current;
        if (stage) {
          curMx += (tgtMx - curMx) * 0.1;
          curMy += (tgtMy - curMy) * 0.1;
          stage.style.setProperty('--mx', `${curMx.toFixed(2)}%`);
          stage.style.setProperty('--my', `${curMy.toFixed(2)}%`);
        }
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    return () => {
      controller.destroy();
      heroControllerRef.current = null;
      tidalTriggers.forEach((st) => st.kill());
      tidalCtrl?.destroy();
      tidalControllerRef.current = null;
      window.removeEventListener('pointermove', onHeroPointerMove);
      cancelAnimationFrame(rafId);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  // 3. PageLoader 0% -> 100% Ocean Liquid Fill + WebGL2 Tidal Wash Exit
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReduced) {
      setLoaderProgress(100);
      setLoaderMounted(false);
      setReady(true);
      return;
    }

    const FILL_MS = 1500;
    const HOLD_MS = 500;
    const EXIT_MS = 1000;
    const start = performance.now();
    let rafId = 0;

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    let holdStart = 0;
    let exitStart = 0;

    const tickExit = (now: number) => {
      const elapsed = now - exitStart;
      const t = Math.min(1, elapsed / EXIT_MS);
      const eased = easeOutCubic(t);
      const washProg = 0.5 + eased * 0.5; // 0.50 -> 1.00 sweeps upward off top

      tidalControllerRef.current?.update({
        progress: washProg,
        variant: 'pelagic',
        theme: themeRef.current,
      });

      if (t < 1) {
        rafId = requestAnimationFrame(tickExit);
      } else {
        tidalControllerRef.current?.update({
          progress: 0,
          variant: 'pelagic',
          theme: themeRef.current,
        });
        setLoaderMounted(false);
      }
    };

    const tickHold = (now: number) => {
      const elapsed = now - holdStart;
      tidalControllerRef.current?.update({
        progress: 0.5,
        variant: 'pelagic',
        theme: themeRef.current,
      });

      if (elapsed < HOLD_MS) {
        rafId = requestAnimationFrame(tickHold);
      } else {
        setLoaderExiting(true);
        setReady(true);
        exitStart = performance.now();
        rafId = requestAnimationFrame(tickExit);
      }
    };

    const tickFill = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / FILL_MS);
      const eased = easeInOutCubic(t);
      const val = Math.round(eased * 100);
      setLoaderProgress(val);

      // Rising tidal wave fills the opening viewport in sync with 0 -> 100%
      tidalControllerRef.current?.update({
        progress: eased * 0.5,
        variant: 'pelagic',
        theme: themeRef.current,
      });

      if (t < 1) {
        rafId = requestAnimationFrame(tickFill);
      } else {
        holdStart = performance.now();
        rafId = requestAnimationFrame(tickHold);
      }
    };

    rafId = requestAnimationFrame(tickFill);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  // 4. Unified Scroll Lock
  useEffect(() => {
    const locked =
      loaderMounted ||
      navOpen ||
      contactOpen ||
      activeProject !== null ||
      activeCredModal !== null;

    const html = document.documentElement;
    if (locked) {
      lenisRef.current?.stop();
      html.style.overflow = 'hidden';
    } else {
      lenisRef.current?.start();
      html.style.removeProperty('overflow');
    }

    return () => {
      html.style.removeProperty('overflow');
    };
  }, [loaderMounted, navOpen, contactOpen, activeProject, activeCredModal]);

  // 5. Live 1-second Clock + Contact Cooldown Countdown
  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatClock(new Date()));
      setCooldownLeft(readRemainingCooldownSec());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // 6. Escape key handler for all overlays
  const handleCloseContact = useCallback(() => {
    setContactOpen(false);
    window.setTimeout(() => {
      setSubmitted(false);
      setSubmitting(false);
      setFormErrors({});
      setSubmitError(null);
      setBotcheck(false);
      setSenderName('');
      setSenderEmail('');
      setSenderMsg('');
    }, 220);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (navOpen) setNavOpen(false);
      if (contactOpen) handleCloseContact();
      if (activeProject) setActiveProject(null);
      if (activeCredModal) setActiveCredModal(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [navOpen, contactOpen, activeProject, activeCredModal, handleCloseContact]);

  // 7. Stats Scroll-Driven Count-Up
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReduced) {
      const full: Record<string, number> = {};
      STATS_LIST.forEach((s) => {
        full[s.id] = s.target;
      });
      setStatCounts(full);
      return;
    }

    let lastRun = 0;
    const updateCounts = () => {
      const now = performance.now();
      if (now - lastRun < 28) return;
      lastRun = now;

      const el = statsPanelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const startTop = vh;
      const endTop = vh * 0.5 - rect.height * 0.5;
      const denom = Math.max(1, startTop - endTop);
      const progress = Math.max(0, Math.min(1, (startTop - rect.top) / denom));

      const next: Record<string, number> = {};
      STATS_LIST.forEach((s) => {
        next[s.id] = Math.round(progress * s.target);
      });
      setStatCounts(next);
    };

    updateCounts();
    window.addEventListener('scroll', updateCounts, { passive: true });
    window.addEventListener('resize', updateCounts, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateCounts);
      window.removeEventListener('resize', updateCounts);
    };
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    window.setTimeout(() => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: 'smooth' });
    }, 40);
  };

  const handleOpenContact = (presetScope?: InquiryScope) => {
    if (presetScope) setScope(presetScope);
    setFormErrors({});
    setSubmitError(null);
    setContactOpen(true);
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    // Honeypot early-exit: drop automated bot submissions before touching the API
    if (botcheck) {
      setSubmitted(true);
      return;
    }

    const remaining = readRemainingCooldownSec();
    if (remaining > 0) {
      setCooldownLeft(remaining);
      setSubmitError(
        `Please wait ${remaining}s before sending another inquiry.`
      );
      return;
    }

    const safeName = senderName.replace(/[\r\n]+/g, ' ').trim();
    const safeEmail = senderEmail.trim();
    const safeMsg = senderMsg.trim();

    const nextErrors: FormErrors = {};
    if (!safeName) {
      nextErrors.name = 'Please enter your name.';
    } else if (safeName.length > MAX_NAME_LEN) {
      nextErrors.name = `Name must be ${MAX_NAME_LEN} characters or fewer.`;
    }
    if (
      !safeEmail ||
      safeEmail.length > MAX_EMAIL_LEN ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)
    ) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (safeMsg.length < 8) {
      nextErrors.message =
        'Please share at least a brief note about the project or role.';
    } else if (safeMsg.length > MAX_MSG_LEN) {
      nextErrors.message = `Message must be ${MAX_MSG_LEN} characters or fewer.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setFormErrors({});
    setSubmitError(null);
    setSubmitting(true);

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `[Work · Portfolio] [${scope}] ${safeName}`,
          from_name: 'Portfolio Inquiry · Fasya.T.N',
          name: safeName,
          email: safeEmail,
          topic: scope,
          message: safeMsg,
          botcheck: '',
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            'Could not deliver your message automatically right now.'
        );
      }

      try {
        localStorage.setItem(
          CONTACT_COOLDOWN_KEY,
          String(Date.now() + CONTACT_COOLDOWN_MS)
        );
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
      setCooldownLeft(Math.ceil(CONTACT_COOLDOWN_MS / 1000));
      setSubmitted(true);
      showToast('Message delivered to Fasya');
    } catch (err) {
      const fallbackMsg =
        err instanceof Error && err.message
          ? err.message
          : 'Could not deliver your message automatically right now.';
      setSubmitError(
        `${fallbackMsg} You can retry or send directly via your email app.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyEmail = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(PROFILE.email).catch(() => {});
    }
    setCopiedEmail(true);
    showToast(`Copied ${PROFILE.email} to clipboard`);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedEmail(false);
    }, 2200);
  };

  const buildMailtoHref = () => {
    const safeName = senderName.replace(/[\r\n]+/g, ' ').trim();
    const subject = encodeURIComponent(
      `[Work · Portfolio] [${scope}] ${safeName || 'Collaboration Inquiry'}`
    );
    const body = encodeURIComponent(
      [
        'Hi Fasya,',
        '',
        `Topic: ${scope}`,
        senderName.trim() ? `Name: ${senderName.trim()}` : '',
        senderEmail.trim() ? `Reply-to: ${senderEmail.trim()}` : '',
        senderMsg.trim() ? `Message:\n${senderMsg.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
    return `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
  };

  const filteredCredentials =
    credCategory === 'all'
      ? CREDENTIAL_ITEMS
      : CREDENTIAL_ITEMS.filter((c) => c.category === credCategory);

  const isDark = theme === 'dark';

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {/* =====================================================================
          PAGE LOADER (Ocean Liquid Percentage + WebGL2 Tidal Wave Reveal)
         ===================================================================== */}
      {loaderMounted && (
        <>
          <div
            className={`page-loader-bg${loaderExiting ? ' is-exiting' : ''}`}
            aria-hidden="true"
          />
          <div
            className={`page-loader-content${
              loaderExiting ? ' is-exiting' : ''
            }`}
            role="status"
            aria-live="polite"
            aria-label={`Loading ${loaderProgress}%`}
          >
            <span className="loader-label">Loading</span>

            <div className="loader-ocean-pct" aria-hidden="true">
              <svg
                className="loader-pct-svg"
                viewBox="0 0 360 120"
                role="presentation"
              >
                <defs>
                  <clipPath id="loader-pct-clip">
                    <text
                      x="180"
                      y="96"
                      textAnchor="middle"
                      className="loader-pct-text tabular-nums"
                    >
                      {loaderProgress}%
                    </text>
                  </clipPath>
                </defs>

                {/* Base subtle outline / muted depth text */}
                <text
                  x="180"
                  y="96"
                  textAnchor="middle"
                  className="loader-pct-text loader-pct-ghost tabular-nums"
                >
                  {loaderProgress}%
                </text>

                {/* Rising undulating ocean waves clipped inside the 0% -> 100% digits */}
                <g clipPath="url(#loader-pct-clip)">
                  <g
                    transform={`translate(0, ${112 - loaderProgress * 1.18})`}
                  >
                    <path
                      className="loader-wave-back"
                      d="M-180 18 Q-135 2 -90 18 T0 18 T90 18 T180 18 T270 18 T360 18 T450 18 T540 18 L540 160 L-180 160 Z"
                    />
                    <path
                      className="loader-wave-front"
                      d="M-180 14 Q-135 28 -90 14 T0 14 T90 14 T180 14 T270 14 T360 14 T450 14 T540 14 L540 160 L-180 160 Z"
                    />
                  </g>
                </g>
              </svg>
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          OVERLAID HEADER (Navigation + Dual Ocean Mode Switch)
         ===================================================================== */}
      <header className={`site-header${ready ? ' is-ready' : ''}`}>
        <div className="shell header-row">
          <button
            type="button"
            className="brand-btn"
            onClick={() => scrollToSection('home')}
          >
            <span className="brand-btn-mark">
              <OceanWaveMark />
            </span>
            <span>{PROFILE.name}</span>
          </button>

          <nav className="header-nav" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="header-nav-btn"
                onClick={() =>
                  item.isContact
                    ? handleOpenContact()
                    : scrollToSection(item.target)
                }
              >
                {item.label}
              </button>
            ))}

            <span className="header-nav-divider" aria-hidden="true" />

            <div className="header-nav-socials" aria-label="External profiles">
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="header-social-link"
                aria-label={`GitHub profile (${PROFILE.alias})`}
                title={`GitHub · ${PROFILE.alias}`}
              >
                <GitHubIcon />
              </a>
              <a
                href={PROFILE.huggingfaceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="header-social-link"
                aria-label={`Hugging Face profile (${PROFILE.alias})`}
                title={`Hugging Face · ${PROFILE.alias}`}
              >
                <HuggingFaceIcon />
              </a>
            </div>
          </nav>

          <div className="header-right">
            <div className="clock-chip" aria-label="Local time">
              <span className="clock-time tabular-nums">{clock.time}</span>
              <span className="clock-dot" aria-hidden="true">
                ·
              </span>
              <span>{clock.date}</span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label={
                isDark
                  ? 'Switch to Sunlit Shallows light ocean theme'
                  : 'Switch to Deep Pelagic dark ocean theme'
              }
              className={`theme-toggle-btn t-toggle${
                toggleInitialized ? ' is-init' : ''
              }`}
              data-on={isDark ? 'true' : 'false'}
              onClick={handleToggleTheme}
            >
              <span className="theme-toggle-label">
                {isDark ? 'Deep' : 'Shallows'}
              </span>
              <span className="theme-toggle-track" aria-hidden="true">
                <span className="theme-toggle-thumb t-toggle-thumb">
                  <span
                    className="t-icon-swap"
                    data-state={isDark ? 'b' : 'a'}
                  >
                    <span className="t-icon" data-icon="a">
                      <SunSurfaceIcon />
                    </span>
                    <span className="t-icon" data-icon="b">
                      <DeepMoonIcon />
                    </span>
                  </span>
                </span>
              </span>
            </button>

            <button
              type="button"
              className="menu-btn"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ===================================================================
            SECTION 1: HERO (#home): Interactive WebGL2 Ocean Surface
           =================================================================== */}
        <section id="home" className="hero" ref={heroSectionRef}>
          <canvas
            ref={heroCanvasRef}
            className="hero-canvas"
            aria-hidden="true"
          />
          <div className="hero-vignette" aria-hidden="true" />
          <HeroMantaOverlay theme={theme} heroRef={heroSectionRef} />

          <div className="hero-center-stage" ref={heroNameStageRef}>
            <LineReveal
              as="h1"
              lines={['Fasya.T.N']}
              className="hero-center-name"
              delay={120}
              stagger={40}
              gate={ready}
            />
            <RevealBlock y={10} delay={200} gate={ready}>
              <p className="hero-lead">
                Software Engineer building backend systems, full-stack web
                applications, and local or cloud AI infrastructure.
              </p>
            </RevealBlock>
          </div>

          <div className="shell hero-status-bar">
            <span>
              {PROFILE.role} · {PROFILE.alias}
            </span>
            <span className="hero-status-mid">{PROFILE.location}</span>
            <button
              type="button"
              className="hero-scroll-btn"
              onClick={() => scrollToSection('about')}
            >
              <span>Dive into work</span>
              <ArrowDownIcon />
            </button>
          </div>

          <OceanWaveHorizon className="hero-wave-crest" />
        </section>

        {/* Scroll-Driven Tidal Wash Chapter 01 (Pelagic Wash -> About) */}
        <div
          className="tidal-interlude"
          data-tidal-band="true"
          data-tidal-variant="pelagic"
          data-tidal-index="#01"
          data-tidal-title="The Engineer"
          data-tidal-subtitle="Architecture, craft & engineering narrative"
          aria-hidden="true"
        />

        {/* ===================================================================
            SECTION 2: ABOUT (#about)
           =================================================================== */}
        <section id="about" className="about-section">
          <div className="shell about-grid">
            <div className="about-compass-col">
              <span className="about-bg-compass" aria-hidden="true">
                <NauticalCompassIcon />
              </span>

              <div className="depth-marker" style={{ position: 'relative' }}>
                <span className="depth-marker-rule" aria-hidden="true" />
                <span>01 · The Engineer</span>
              </div>

              <RevealBlock y={12}>
                <div className="about-caption-row">
                  <span className="about-caption-icon">
                    <NauticalCompassIcon />
                  </span>
                  <span className="about-caption-text">
                    Engineering across backend systems, full-stack web products,
                    and cloud AI.
                  </span>
                </div>
              </RevealBlock>
            </div>

            <div className="about-statement-col">
              <WordReveal
                primaryText="I architect resilient software systems, modern web applications,"
                mutedText="and the developer tooling that keeps teams shipping with quiet precision."
                className="about-heading"
              />

              <RevealBlock y={12} delay={120}>
                <div className="about-footer-row">
                  <div>
                    <div className="about-social-label">Find me online</div>
                    <div className="social-chips">
                      <a
                        href={PROFILE.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip is-primary"
                        aria-label="GitHub profile"
                        title="GitHub · Dioscuri222"
                      >
                        GH
                      </a>
                      <a
                        href={PROFILE.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip"
                        aria-label="LinkedIn profile"
                        title="LinkedIn · Fasya Tri Nugroho"
                      >
                        IN
                      </a>
                      <button
                        type="button"
                        className="social-chip"
                        onClick={handleCopyEmail}
                        aria-label="Copy email address"
                        title={`Copy ${PROFILE.email}`}
                      >
                        <span
                          className="t-icon-swap"
                          data-state={copiedEmail ? 'b' : 'a'}
                        >
                          <span className="t-icon" data-icon="a">
                            @
                          </span>
                          <span className="t-icon" data-icon="b">
                            ✓
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="action-btn is-outline"
                    onClick={() => scrollToSection('credentials')}
                  >
                    View Certificates
                  </button>
                </div>
              </RevealBlock>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3: PRINCIPLE BAND (Ocean Depth Strata)
           =================================================================== */}
        <section className="principle-section" aria-label="Engineering ethos">
          <ul className="shell principle-list">
            {[
              { label: 'Systems', sub: 'Surface clarity', variant: 'is-shallows' },
              { label: 'Built', sub: 'Reef structure', variant: 'is-reef' },
              { label: 'To', sub: 'Pelagic depth', variant: 'is-trench' },
              { label: 'Endure', sub: 'Steady beacon', variant: 'is-coral' },
            ].map((tile, idx) => (
              <li key={tile.label}>
                <RevealBlock y={12} delay={idx * 40}>
                  <div className={`principle-tile ${tile.variant}`}>
                    <span>{tile.label}</span>
                    <span className="principle-sub">{tile.sub}</span>
                  </div>
                </RevealBlock>
              </li>
            ))}
          </ul>
        </section>

        {/* ===================================================================
            SECTION 4: SELECTED WORK (#work)
           =================================================================== */}
        <section id="work" className="works-section">
          <div className="shell">
            <div className="section-center-head">
              <div>
                <div className="depth-marker">
                  <span className="depth-marker-rule" aria-hidden="true" />
                  <span>02 · Portfolio</span>
                </div>
                <div style={{ marginTop: '0.65rem' }}>
                  <LineReveal
                    as="h2"
                    lines={['Selected Work']}
                    className="section-heading"
                    delay={40}
                  />
                </div>
              </div>

              <p className="works-lead">
                Production infrastructure, backend engines, and web systems.
                Select any project to review architecture and outcomes.
              </p>
            </div>

            {(() => {
              const project = PORTFOLIO_PROJECTS[activeWorkIndex] ?? PORTFOLIO_PROJECTS[0];
              return (
                <div className="works-showcase">
                  <div className="work-spotlight" aria-live="polite">
                    <div className="work-counter tabular-nums"><span>{project.index}</span><span aria-hidden="true"> / </span><span>{String(PORTFOLIO_PROJECTS.length).padStart(2, '0')}</span></div>
                    <p className="work-category">{project.category} <span aria-hidden="true">·</span> {project.year}</p>
                    <h3 className="work-spotlight-title">{project.title}</h3>
                    <p className="work-spotlight-summary">{project.summary}</p>
                    <ul className="work-tech-list" aria-label="Technology stack">
                      {project.stack.map((tech) => <li key={tech}>{tech}</li>)}
                    </ul>
                    <div className="work-action-row">
                      {project.demoUrl && <a className="work-action work-action-primary" href={project.demoUrl} target="_blank" rel="noreferrer">Live Demo <ArrowUpRightIcon /></a>}
                      {project.repoUrl && <a className="work-action" href={project.repoUrl} target="_blank" rel="noreferrer">GitHub <ArrowUpRightIcon /></a>}
                      <button className="work-action" type="button" onClick={() => setActiveProject(project)}>View Details</button>
                    </div>
                    <div className="work-deck-controls" aria-label="Project deck controls">
                      <button type="button" className="work-control" onClick={() => workDeckRef.current?.prev()} aria-label="Previous project">Prev</button>
                      <button type="button" className="work-control work-pause-control" onClick={() => setWorkPaused((paused) => !paused)} aria-pressed={workPaused}>{workPaused ? 'Auto' : 'Pause'}</button>
                      <button type="button" className="work-control" onClick={() => workDeckRef.current?.next()} aria-label="Next project">Next</button>
                    </div>
                    <div className="work-selectors" role="group" aria-label="Choose a project">
                      {PORTFOLIO_PROJECTS.map((item, index) => (
                        <button key={item.id} type="button" className={'work-selector' + (index === activeWorkIndex ? ' is-active' : '')} onClick={() => workDeckRef.current?.goTo(index)} aria-label={'Show project ' + item.index + ': ' + item.title} aria-current={index === activeWorkIndex ? 'true' : undefined}><span>{item.index}</span></button>
                      ))}
                    </div>
                  </div>
                  <div className="work-deck-column">
                    <CardSwap
                      ref={workDeckRef}
                      className="work-card-swap"
                      width={440}
                      height={330}
                      cardDistance={64}
                      verticalDistance={66}
                      depth={95}
                      skewAmount={6}
                      visibleCards={4}
                      hoverSpread={0.18}
                      delay={4500}
                      autoplay={!workPaused}
                      pauseOnHover
                      draggable
                      theme={theme}
                      onChange={setActiveWorkIndex}
                      onCardClick={(index) => setActiveProject(PORTFOLIO_PROJECTS[index])}
                    >
                      {PORTFOLIO_PROJECTS.map((item) => (
                        <Card key={item.id}>
                          <article className="deck-project-card">
                            <div className="deck-project-top"><span className="deck-project-index">{item.index}</span><span className="deck-project-category">{item.category} <span aria-hidden="true">·</span> {item.year}</span><span className="deck-project-beacon" aria-hidden="true" /></div>
                            <div className="deck-project-media"><img src={item.image} alt={item.title} decoding="async" draggable={false} /></div>
                            <div className="deck-project-caption"><strong>{item.title}</strong><span>{item.demoUrl ? 'Click to inspect · Live Demo' : 'Click to inspect project'}</span></div>
                          </article>
                        </Card>
                      ))}
                    </CardSwap>
                    <p className="deck-hint">Drag front card to swap · Click any card to inspect</p>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* Scroll-Driven Tidal Wash Chapter 02 (Seafoam Wash -> Credentials) */}
        <div
          className="tidal-interlude"
          data-tidal-band="true"
          data-tidal-variant="seafoam"
          data-tidal-index="#02"
          data-tidal-title="Badges & Certificates"
          data-tidal-subtitle="Verified AWS, Cisco & competitive achievements"
          aria-hidden="true"
        />

        {/* ===================================================================
            SECTION 5: CERTIFICATES & ACHIEVEMENTS (#credentials)
           =================================================================== */}
        <section id="credentials" className="credentials-section">
          <div className="shell">
            <div className="section-split-head">
              <div>
                <div className="depth-marker">
                  <span className="depth-marker-rule" aria-hidden="true" />
                  <span>03 · Credentials</span>
                </div>
                <div style={{ marginTop: '0.65rem' }}>
                  <LineReveal
                    as="h2"
                    lines={['Badges & Certificates']}
                    className="section-heading"
                    delay={40}
                  />
                </div>
                <p className="section-subcopy">
                  Five verified credentials spanning AWS Generative AI, Cisco
                  Networking systems, and national esports championship
                  execution. Select any card to inspect the original document.
                </p>
              </div>

              <SlidingTabs
                items={CRED_TABS}
                value={credCategory}
                onChange={setCredCategory}
                ariaLabel="Filter certificates by category"
              />
            </div>

            {filteredCredentials.length === 0 ? (
              <div className="cred-empty-state" role="status">
                <p>No credentials match this filter right now.</p>
                <button
                  type="button"
                  className="action-btn is-outline"
                  onClick={() => setCredCategory('all')}
                >
                  Show all credentials
                </button>
              </div>
            ) : (
              <div className="credentials-grid">
                {filteredCredentials.map((cred, idx) => (
                  <RevealBlock
                    key={cred.id}
                    y={12}
                    delay={Math.min(idx * 40, 160)}
                  >
                    <article className="cred-card">
                      <div>
                        <button
                          type="button"
                          className="cred-preview-box"
                          onClick={() => setActiveCredModal(cred)}
                          aria-label={`Open document preview for ${cred.title}`}
                        >
                          {cred.thumbImage ? (
                            <img
                              src={cred.thumbImage}
                              alt={cred.title}
                              className="cred-preview-img"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="cred-pdf-sheet">
                              <span className="cred-pdf-code tabular-nums">
                                {cred.pdfCode || 'PDF DOCUMENT'}
                              </span>
                              <span className="cred-pdf-title">
                                {cred.title}
                              </span>
                              <span className="cred-pdf-hint">
                                Open verified PDF certificate
                              </span>
                            </div>
                          )}
                        </button>

                        <div
                          className="cred-meta-line"
                          style={{ marginTop: '1.15rem' }}
                        >
                          <span className="tabular-nums">{cred.index}</span>
                          <span aria-hidden="true">·</span>
                          <span>{cred.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{cred.date}</span>
                        </div>

                        <h3 className="cred-title">{cred.title}</h3>
                        <p className="cred-issuer">{cred.issuer}</p>
                      </div>

                      <p className="cred-meaning">“{cred.meaningQuote}”</p>

                      <div className="cred-actions">
                        <button
                          type="button"
                          className="action-btn is-primary"
                          onClick={() => setActiveCredModal(cred)}
                        >
                          {cred.fileType === 'pdf'
                            ? 'Open PDF Lightbox'
                            : 'Inspect Certificate'}
                        </button>

                        {cred.verifyUrl && (
                          <a
                            href={cred.verifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cred-verify-link"
                          >
                            <span>Verify on Credly</span>
                            <ArrowUpRightIcon />
                          </a>
                        )}
                      </div>
                    </article>
                  </RevealBlock>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ===================================================================
            SECTION 6: SERVICES / CAPABILITIES (#services)
           =================================================================== */}
        <section id="services" className="services-section">
          <div className="shell">
            <RevealBlock y={10}>
              <div className="depth-marker">
                <span className="depth-marker-rule" aria-hidden="true" />
                <span>04 · Capabilities</span>
              </div>
            </RevealBlock>

            <LineReveal
              as="h2"
              lines={['What I build best']}
              className="section-heading services-heading"
              delay={40}
            />

            <ul>
              {SERVICES_LIST.map((srv, idx) => (
                <li key={srv.index} className="service-item">
                  <RevealBlock y={12} delay={idx * 40}>
                    <button
                      type="button"
                      className="service-row"
                      onClick={() => handleOpenContact(srv.scope)}
                    >
                      <span className="service-idx tabular-nums">
                        {srv.index}
                      </span>
                      <h3 className="service-title">{srv.title}</h3>
                      <p className="service-desc">{srv.desc}</p>
                      <span className="service-badge" aria-hidden="true">
                        <ArrowUpRightIcon />
                      </span>
                    </button>
                  </RevealBlock>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Scroll-Driven Tidal Wash Chapter 03 (Pelagic Wash -> Verified Record) */}
        <div
          className="tidal-interlude"
          data-tidal-band="true"
          data-tidal-variant="pelagic"
          data-tidal-index="#03"
          data-tidal-title="Verified Record"
          data-tidal-subtitle="Proof in the work, ready for collaboration"
          aria-hidden="true"
        />

        {/* ===================================================================
            SECTION 7: STATS (#stats): Deep Pelagic Trench Panel
           =================================================================== */}
        <section id="stats" className="stats-section">
          <div className="shell">
            <RevealBlock y={14} scale={0.99}>
              <div ref={statsPanelRef} className="stats-panel">
                <div className="depth-marker is-light">
                  <span className="depth-marker-rule" aria-hidden="true" />
                  <span>05 · Verified Record</span>
                </div>

                <LineReveal
                  as="h2"
                  lines={['Proof in the work, not the words.']}
                  className="stats-heading"
                  delay={40}
                />

                <ul className="stats-grid">
                  {STATS_LIST.map((st, idx) => (
                    <li key={st.id}>
                      <RevealBlock y={12} delay={idx * 40}>
                        <div className="stat-value tabular-nums">
                          {statCounts[st.id] ?? st.target}
                          {st.suffix}
                        </div>
                        <p className="stat-label">{st.label}</p>
                      </RevealBlock>
                    </li>
                  ))}
                </ul>
              </div>
            </RevealBlock>
          </div>
        </section>
      </main>

      {/* =====================================================================
          FOOTER: Hadal Ocean Floor with Wave Crest
         ===================================================================== */}
      <div className="footer-wave-wrap" aria-hidden="true">
        <OceanWaveHorizon className="footer-wave-crest" />
      </div>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <div className="footer-cta-row">
            <LineReveal
              as="h2"
              lines={['Have a project in mind?', "Let's build it right."]}
              className="footer-cta-title"
              stagger={40}
            />

            <button
              type="button"
              className="action-btn is-on-deep"
              onClick={() => handleOpenContact()}
            >
              Start a conversation
            </button>
          </div>

          <div className="footer-columns">
            <div>
              <div className="footer-brand">
                <span className="footer-brand-mark">
                  <OceanWaveMark />
                </span>
                <span>{PROFILE.name}</span>
              </div>
              <p className="footer-tagline">
                Software Engineer ({PROFILE.alias}) building backend systems,
                modern web interfaces, and cloud-ready architectures.
              </p>
            </div>

            <div>
              <h3 className="footer-col-title">Sections</h3>
              <ul className="footer-link-list">
                <li>
                  <button
                    type="button"
                    className="animated-link"
                    onClick={() => scrollToSection('home')}
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="animated-link"
                    onClick={() => scrollToSection('about')}
                  >
                    About
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="animated-link"
                    onClick={() => scrollToSection('work')}
                  >
                    Selected Work
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="animated-link"
                    onClick={() => scrollToSection('credentials')}
                  >
                    Certificates
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="animated-link"
                    onClick={() => scrollToSection('services')}
                  >
                    Capabilities
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">Direct Channels</h3>
              <ul className="footer-link-list">
                <li>
                  <a
                    href={PROFILE.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="animated-link"
                  >
                    GitHub ({PROFILE.alias})
                  </a>
                </li>
                <li>
                  <a
                    href={PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="animated-link"
                  >
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a href={`mailto:${PROFILE.email}`} className="animated-link">
                    {PROFILE.email}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    className="animated-link"
                    onClick={() => handleOpenContact()}
                  >
                    Send an inquiry
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-legal-bar">
            <span>
              © {new Date().getFullYear()} {PROFILE.name} ({PROFILE.alias}).
              All rights reserved.
            </span>
            <div className="footer-legal-links">
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="animated-link"
              >
                GitHub
              </a>
              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="animated-link"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          FULL-SCREEN NAV OVERLAY
         ===================================================================== */}
      {navOpen && (
        <div
          className="nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
          <div className="shell nav-overlay-top">
            <div className="footer-brand">
              <span className="footer-brand-mark">
                <OceanWaveMark />
              </span>
              <span>{PROFILE.name}</span>
            </div>

            <button
              type="button"
              className="nav-close-btn"
              onClick={() => setNavOpen(false)}
            >
              <CloseIcon />
              <span>Close</span>
            </button>
          </div>

          <nav className="shell nav-overlay-body" aria-label="Full Menu">
            <ul className="nav-overlay-list">
              {NAV_ITEMS.map((item, idx) => (
                <li key={item.label}>
                  <button
                    type="button"
                    className="nav-overlay-item"
                    style={
                      {
                        '--nav-delay': `${idx * 40 + 40}ms`,
                      } as CSSProperties
                    }
                    onClick={() => {
                      setNavOpen(false);
                      if (item.isContact) {
                        handleOpenContact();
                      } else {
                        scrollToSection(item.target);
                      }
                    }}
                  >
                    <span className="nav-overlay-idx tabular-nums">
                      {item.num}
                    </span>
                    <span className="nav-overlay-label">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="shell nav-overlay-bottom">
            <span>
              Local time · <strong className="tabular-nums">{clock.time}</strong>{' '}
              · {isDark ? 'Deep Pelagic' : 'Sunlit Shallows'}
            </span>
            <button
              type="button"
              className="nav-overlay-cta"
              onClick={() => {
                setNavOpen(false);
                handleOpenContact();
              }}
            >
              Open inquiry form
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          CONTACT / REQUEST MODAL (transitions-dev .t-modal + .t-success-check)
         ===================================================================== */}
      {contactModal.rendered && (
        <div
          className={`modal-backdrop${
            contactModal.phase === 'open'
              ? ' is-open'
              : contactModal.phase === 'closing'
              ? ' is-closing'
              : ''
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Contact Fasya Tri Nugroho"
          onClick={handleCloseContact}
        >
          <div
            className={`modal-panel t-modal${
              contactModal.phase === 'open'
                ? ' is-open'
                : contactModal.phase === 'closing'
                ? ' is-closing'
                : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={handleCloseContact}
              aria-label="Close contact modal"
            >
              <CloseIcon />
            </button>

            {!submitted ? (
              <>
                <div className="modal-heading-block">
                  <div className="depth-marker">
                    <span className="depth-marker-rule" aria-hidden="true" />
                    <span>Start a conversation</span>
                  </div>
                  <h2 className="modal-title">Tell me what you're building.</h2>
                </div>

                <form
                  className="modal-form"
                  onSubmit={handleContactSubmit}
                  noValidate
                >
                  <input
                    type="checkbox"
                    name="botcheck"
                    checked={botcheck}
                    onChange={(e) => setBotcheck(e.target.checked)}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                  />

                  <div>
                    <span className="field-caption">Topic</span>
                    <div style={{ marginTop: '0.45rem' }}>
                      <SlidingTabs
                        items={SCOPE_OPTIONS.map((opt) => ({
                          id: opt,
                          label: opt,
                        }))}
                        value={scope}
                        onChange={setScope}
                        ariaLabel="Inquiry scope"
                      />
                    </div>
                  </div>

                  <label className="field-label">
                    <span className="field-caption">Name</span>
                    <input
                      type="text"
                      required
                      maxLength={MAX_NAME_LEN}
                      aria-invalid={Boolean(formErrors.name)}
                      className="field-input"
                      placeholder="Your Name"
                      value={senderName}
                      onChange={(e) => {
                        setSenderName(e.target.value);
                        if (formErrors.name) {
                          setFormErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                    />
                    {formErrors.name && (
                      <span className="field-error" role="alert">
                        {formErrors.name}
                      </span>
                    )}
                  </label>

                  <label className="field-label">
                    <span className="field-caption">Email</span>
                    <input
                      type="email"
                      required
                      maxLength={MAX_EMAIL_LEN}
                      aria-invalid={Boolean(formErrors.email)}
                      className="field-input"
                      placeholder="email@example.com"
                      value={senderEmail}
                      onChange={(e) => {
                        setSenderEmail(e.target.value);
                        if (formErrors.email) {
                          setFormErrors((prev) => ({
                            ...prev,
                            email: undefined,
                          }));
                        }
                      }}
                    />
                    {formErrors.email && (
                      <span className="field-error" role="alert">
                        {formErrors.email}
                      </span>
                    )}
                  </label>

                  <label className="field-label">
                    <span className="field-caption">
                      Project or Role Details
                    </span>
                    <textarea
                      rows={4}
                      required
                      maxLength={MAX_MSG_LEN}
                      aria-invalid={Boolean(formErrors.message)}
                      className="field-textarea"
                      placeholder="Share context about your team, system goals, or timeline."
                      value={senderMsg}
                      onChange={(e) => {
                        setSenderMsg(e.target.value);
                        if (formErrors.message) {
                          setFormErrors((prev) => ({
                            ...prev,
                            message: undefined,
                          }));
                        }
                      }}
                    />
                    {formErrors.message && (
                      <span className="field-error" role="alert">
                        {formErrors.message}
                      </span>
                    )}
                  </label>

                  {submitError && (
                    <div className="form-submit-error" role="alert">
                      <p>{submitError}</p>
                      <a
                        href={buildMailtoHref()}
                        className="modal-copy-btn"
                      >
                        Open in Email App instead
                      </a>
                    </div>
                  )}

                  <div className="modal-form-footer">
                    <button
                      type="button"
                      className="modal-copy-btn"
                      onClick={handleCopyEmail}
                    >
                      {copiedEmail
                        ? `Copied ${PROFILE.email}`
                        : `Copy ${PROFILE.email}`}
                    </button>

                    <button
                      type="submit"
                      className="action-btn is-primary"
                      disabled={submitting || cooldownLeft > 0}
                    >
                      {submitting
                        ? 'Sending message...'
                        : cooldownLeft > 0
                        ? `Wait ${cooldownLeft}s`
                        : 'Send message'}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="modal-success">
                <div className="modal-success-badge">
                  <CalibratedSuccessCheck />
                </div>
                <h2 className="modal-title">Message sent</h2>
                <p className="modal-note" style={{ maxWidth: '36ch' }}>
                  Thanks for reaching out. Your inquiry has been delivered
                  directly to {PROFILE.email} under the Work · Portfolio
                  category.
                </p>
                <div className="lightbox-actions">
                  <button
                    type="button"
                    className="action-btn is-primary"
                    onClick={handleCloseContact}
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    className="action-btn is-outline"
                    onClick={() => {
                      setSubmitted(false);
                      setSubmitError(null);
                      setSenderMsg('');
                    }}
                  >
                    Send another message
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          PROJECT DETAIL MODAL (transitions-dev .t-modal)
         ===================================================================== */}
      {projectModal.rendered && lastProject && (
        <div
          className={`modal-backdrop${
            projectModal.phase === 'open'
              ? ' is-open'
              : projectModal.phase === 'closing'
              ? ' is-closing'
              : ''
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={lastProject.title}
          onClick={() => setActiveProject(null)}
        >
          <div
            className={`modal-panel is-wide t-modal${
              projectModal.phase === 'open'
                ? ' is-open'
                : projectModal.phase === 'closing'
                ? ' is-closing'
                : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setActiveProject(null)}
              aria-label="Close project details"
            >
              <CloseIcon />
            </button>

            <div className="modal-heading-block">
              <div className="depth-marker">
                <span className="depth-marker-rule" aria-hidden="true" />
                <span>
                  {lastProject.index} · {lastProject.category} ·{' '}
                  {lastProject.year}
                </span>
              </div>
              <h2 className="modal-title">{lastProject.title}</h2>
            </div>

            <div className="lightbox-viewer">
              <img
                src={lastProject.image}
                alt={lastProject.title}
                className="lightbox-img"
                style={{ padding: 0, objectFit: 'cover', maxHeight: '42dvh' }}
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="lightbox-details">
              <p className="cred-meaning">
                <strong>Summary:</strong> {lastProject.summary}
              </p>
              <p className="cred-meaning">
                <strong>Architecture:</strong> {lastProject.architectureNote}
              </p>
              <p className="cred-meaning">
                <strong>Outcome:</strong> {lastProject.outcome}
              </p>
              <div className="lightbox-actions">
                <a
                  href={lastProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-btn is-primary"
                >
                  <span>
                    {lastProject.repoUrl === PROFILE.githubUrl
                      ? `Browse GitHub (${PROFILE.alias})`
                      : 'View Repository on GitHub'}
                  </span>
                  <span className="action-btn-icon dir-up-right">
                    <ArrowUpRightIcon />
                  </span>
                </a>
                {lastProject.demoUrl && (
                  <a
                    href={lastProject.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn is-outline"
                  >
                    <span>{lastProject.demoLabel ?? 'Live Demo'}</span>
                    <span className="action-btn-icon dir-up-right">
                      <ArrowUpRightIcon />
                    </span>
                  </a>
                )}
                <button
                  type="button"
                  className="action-btn is-outline"
                  onClick={() => {
                    setActiveProject(null);
                    handleOpenContact();
                  }}
                >
                  Discuss similar architecture
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          CERTIFICATE & BADGE LIGHTBOX MODAL (transitions-dev .t-modal)
         ===================================================================== */}
      {credModal.rendered && lastCredModal && (
        <div
          className={`modal-backdrop${
            credModal.phase === 'open'
              ? ' is-open'
              : credModal.phase === 'closing'
              ? ' is-closing'
              : ''
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={lastCredModal.title}
          onClick={() => setActiveCredModal(null)}
        >
          <div
            className={`modal-panel is-wide t-modal${
              credModal.phase === 'open'
                ? ' is-open'
                : credModal.phase === 'closing'
                ? ' is-closing'
                : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setActiveCredModal(null)}
              aria-label="Close certificate lightbox"
            >
              <CloseIcon />
            </button>

            <div className="modal-heading-block">
              <div className="depth-marker">
                <span className="depth-marker-rule" aria-hidden="true" />
                <span>
                  {lastCredModal.categoryLabel} · {lastCredModal.date}
                </span>
              </div>
              <h2 className="modal-title">{lastCredModal.title}</h2>
              <p className="cred-issuer">{lastCredModal.issuer}</p>
            </div>

            <div className="lightbox-viewer">
              {lastCredModal.fileType === 'image' ? (
                <img
                  src={lastCredModal.fileUrl}
                  alt={lastCredModal.title}
                  className="lightbox-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <>
                  {!pdfLoaded && (
                    <div className="lightbox-pdf-loading" role="status">
                      Loading verified PDF preview... If your browser blocks
                      inline PDFs, use Download Original below.
                    </div>
                  )}
                  <iframe
                    src={lastCredModal.fileUrl}
                    title={lastCredModal.title}
                    className="lightbox-pdf"
                    onLoad={() => setPdfLoaded(true)}
                  />
                </>
              )}
            </div>

            <div className="lightbox-details">
              <p className="cred-meaning">“{lastCredModal.meaningQuote}”</p>
              <div className="cred-meta-line">
                <span>Focus:</span>
                <span>{lastCredModal.skillsSummary}</span>
              </div>

              <div className="lightbox-actions">
                <a
                  href={lastCredModal.fileUrl}
                  download
                  className="action-btn is-primary"
                >
                  Download Original ({lastCredModal.fileType.toUpperCase()})
                </a>

                {lastCredModal.verifyUrl && (
                  <a
                    href={lastCredModal.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn is-ocean"
                  >
                    <span>Verify on Credly</span>
                    <span className="action-btn-icon dir-up-right">
                      <ArrowUpRightIcon />
                    </span>
                  </a>
                )}

                {lastCredModal.pairedCredentialId && (
                  <button
                    type="button"
                    className="action-btn is-outline"
                    onClick={() => {
                      const paired = CREDENTIAL_ITEMS.find(
                        (c) => c.id === lastCredModal.pairedCredentialId
                      );
                      if (paired) setActiveCredModal(paired);
                    }}
                  >
                    {lastCredModal.pairedLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SCROLL-DRIVEN TIDAL WASH OVERLAY (WebGL2 + Chapter Watermark)
         ===================================================================== */}
      <canvas
        ref={tidalCanvasRef}
        className={`tidal-wash-canvas${loaderMounted ? ' is-opening' : ''}`}
        aria-hidden="true"
      />
      {tidalChapter && (
        <div
          className={`tidal-chapter-overlay is-${tidalChapter.variant}`}
          style={{
            opacity: tidalChapter.opacity,
            transform: `translate3d(0, ${tidalChapter.yOffset.toFixed(1)}px, 0)`,
          }}
          aria-hidden="true"
        >
          <span className="tidal-chapter-index tabular-nums">
            {tidalChapter.index}
          </span>
          <span className="tidal-chapter-title">{tidalChapter.title}</span>
          <span className="tidal-chapter-sub">{tidalChapter.subtitle}</span>
        </div>
      )}

      {/* =====================================================================
          FLOATING OCEAN TOAST (transitions-dev .t-toast)
         ===================================================================== */}
      <div
        className={`ocean-toast t-toast${toastOpen ? ' is-open' : ''}`}
        role="status"
        aria-live="polite"
      >
        <span className="ocean-toast-accent" aria-hidden="true" />
        <span>{toastMsg}</span>
      </div>
    </>
  );
}
