import {
  CSSProperties,
  FormEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';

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

const PROFILE = {
  name: 'Fasya Tri Nugroho',
  alias: 'Dioscuri222',
  role: 'Software Engineer',
  location: 'Remote-ready · Indonesia',
  email: 'fasyanovember@gmail.com',
  githubUrl: 'https://github.com/Dioscuri222',
  githubLabel: 'github.com/Dioscuri222',
  linkedinUrl: 'https://www.linkedin.com/in/fasya-tri-nugroho-48743537a/',
  linkedinLabel: 'linkedin.com/in/fasya-tri-nugroho-48743537a',
};

const PORTFOLIO_PROJECTS: ProjectItem[] = [
  {
    id: 'local-genai-llm-infrastructure',
    index: '01',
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
    image: '/src/assets/images/project_local_ai_infra_1795188550548.jpg',
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'distributed-event-engine',
    index: '02',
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
    image: '/src/assets/images/project_distributed_engine_1794588879854.jpg',
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'telemetry-health-console',
    index: '03',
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
    image: '/src/assets/images/project_observability_suite_1794588879851.jpg',
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'schema-codegen-cli',
    index: '04',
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
    image: '/src/assets/images/project_compiler_toolchain_1794588882253.jpg',
    repoUrl: PROFILE.githubUrl,
  },
  {
    id: 'cloud-lab-workbench',
    index: '05',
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
    image: '/src/assets/images/hero_engineer_workspace_1794588878180.jpg',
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
  { num: '03', label: 'Work', target: 'works', isContact: false },
  { num: '04', label: 'Certificates', target: 'credentials', isContact: false },
  { num: '05', label: 'Services', target: 'services', isContact: false },
  { num: '06', label: 'Contact', target: 'contact', isContact: true },
];

/* ============================================================================
   SVG ICONS
   ============================================================================ */
function LogoMark() {
  return (
    <svg viewBox="0 0 48 48" width="1em" height="1em" fill="currentColor" aria-hidden="true">
      <path d="M24 2c2.2 13.8 7.9 19.6 22 22-14.1 2.4-19.8 8.2-22 22-2.2-13.8-7.9-19.6-22-22 14.1-2.4 19.8-8.2 22-22Z" />
    </svg>
  );
}

function ArrowRightIcon() {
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
      <path d="M5 12h14M13 6l6 6-6 6" />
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

function GlobeIcon() {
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
      <path d="M12 2.75c2.6 2.3 4 5.8 4 9.25s-1.4 6.95-4 9.25c-2.6-2.3-4-5.8-4-9.25s1.4-6.95 4-9.25zM2.75 12h18.5" />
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
  y = 22,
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
  stagger = 110,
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
            style={{ '--word-delay': `${i * 35}ms` } as CSSProperties}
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
                  '--word-delay': `${(primaryWords.length + i) * 35}ms`,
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

/* ============================================================================
   MAIN APPLICATION
   ============================================================================ */
export default function App() {
  const [loaderProgress, setLoaderProgress] = useState(0);
  const [loaderExiting, setLoaderExiting] = useState(false);
  const [loaderMounted, setLoaderMounted] = useState(true);
  const [ready, setReady] = useState(false);

  const [clock, setClock] = useState(() => formatClock(new Date()));
  const [navOpen, setNavOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const [credCategory, setCredCategory] = useState<CredentialCategory>('tech');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [activeCredModal, setActiveCredModal] = useState<CredentialItem | null>(
    null
  );

  // Contact form state
  const [scope, setScope] = useState<InquiryScope>('Full-Time Role');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderMsg, setSenderMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Scroll-driven stats values
  const [statCounts, setStatCounts] = useState<Record<string, number>>({
    certs: 0,
    hours: 0,
    rank: 0,
    pillars: 0,
  });

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroNameStageRef = useRef<HTMLDivElement | null>(null);
  const statsPanelRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // 1. Adaptive rem grid scale-up above 1920px
  useEffect(() => {
    const applyAdaptiveGrid = () => {
      const FONT_BASE = 16;
      const baseWidth = 1920;
      const coef = 0.6666;
      const w = window.innerWidth;
      const widthReduction = ((baseWidth - w) / baseWidth) * 100;
      const size = FONT_BASE - (FONT_BASE * (widthReduction * coef)) / 100;
      if (size > FONT_BASE) {
        document.documentElement.style.fontSize = `${size}px`;
      } else {
        document.documentElement.style.removeProperty('font-size');
      }
    };
    applyAdaptiveGrid();
    window.addEventListener('resize', applyAdaptiveGrid);
    return () => {
      window.removeEventListener('resize', applyAdaptiveGrid);
      document.documentElement.style.removeProperty('font-size');
    };
  }, []);

  // 2. Lenis smooth scroll + 2D Hero WebGL2 canvas
  useEffect(() => {
    window.scrollTo(0, 0);
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHero = initHeroCanvas(heroCanvasRef.current);

    let curMx = 50;
    let curMy = 50;
    let tgtMx = 50;
    let tgtMy = 50;
    let curAlpha = 0.35;
    let tgtAlpha = 0.35;

    const onHeroPointerMove = (e: PointerEvent) => {
      const stage = heroNameStageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tgtMx = ((e.clientX - rect.left) / rect.width) * 100;
      tgtMy = ((e.clientY - rect.top) / rect.height) * 100;
      tgtAlpha = 1;
    };

    const onHeroPointerLeave = () => {
      tgtAlpha = 0.35;
    };

    let lenis: Lenis | null = null;
    let rafId = 0;
    if (!prefersReduced) {
      window.addEventListener('pointermove', onHeroPointerMove, {
        passive: true,
      });
      document.addEventListener('pointerleave', onHeroPointerLeave);
      lenis = new Lenis({ smoothWheel: true });
      lenisRef.current = lenis;
      const raf = (t: number) => {
        lenis?.raf(t);
        const stage = heroNameStageRef.current;
        if (stage) {
          curMx += (tgtMx - curMx) * 0.1;
          curMy += (tgtMy - curMy) * 0.1;
          curAlpha += (tgtAlpha - curAlpha) * 0.08;
          stage.style.setProperty('--mx', `${curMx.toFixed(2)}%`);
          stage.style.setProperty('--my', `${curMy.toFixed(2)}%`);
          stage.style.setProperty('--spot-alpha', curAlpha.toFixed(3));
        }
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    return () => {
      cleanupHero();
      window.removeEventListener('pointermove', onHeroPointerMove);
      document.removeEventListener('pointerleave', onHeroPointerLeave);
      cancelAnimationFrame(rafId);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  // 3. PageLoader 000 -> 100 curtain animation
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

    const FILL_MS = 1300;
    const start = performance.now();
    let rafId = 0;
    let exitTimer = 0;

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / FILL_MS);
      const val = Math.round(easeInOutCubic(t) * 100);
      setLoaderProgress(val);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setLoaderExiting(true);
        exitTimer = window.setTimeout(() => {
          setReady(true);
          setLoaderMounted(false);
        }, 680);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
    };
  }, []);

  // 4. Unified Scroll Lock (Loader OR any overlay)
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
      html.style.position = 'relative';
      html.style.overflow = 'hidden';
      html.style.height = '100%';
    } else {
      lenisRef.current?.start();
      html.style.removeProperty('position');
      html.style.removeProperty('overflow');
      html.style.removeProperty('height');
    }

    return () => {
      html.style.removeProperty('position');
      html.style.removeProperty('overflow');
      html.style.removeProperty('height');
    };
  }, [loaderMounted, navOpen, contactOpen, activeProject, activeCredModal]);

  // 5. Live 1-second Clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatClock(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // 6. Escape key handler for overlays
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
  }, [navOpen, contactOpen, activeProject, activeCredModal]);

  // 7. Stats Scroll-Driven Count-Up (top bottom -> center center)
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
      // progress 0 when panel top hits viewport bottom, 1 when panel center reaches viewport center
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
    }, 50);
  };

  const handleOpenContact = (presetScope?: InquiryScope) => {
    if (presetScope) setScope(presetScope);
    setContactOpen(true);
  };

  const handleCloseContact = () => {
    setContactOpen(false);
    window.setTimeout(() => {
      setSubmitted(false);
      setSubmitting(false);
      setSenderName('');
      setSenderEmail('');
      setSenderMsg('');
    }, 300);
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 380);
  };

  const handleCopyEmail = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(PROFILE.email).catch(() => {});
    }
    setCopiedEmail(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedEmail(false);
    }, 2200);
  };

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      `[${scope}] ${senderName.trim() || 'Collaboration Inquiry'}`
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

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {/* =====================================================================
          PAGE LOADER (000 -> 100 Curtain)
         ===================================================================== */}
      {loaderMounted && (
        <div
          className={`page-loader${loaderExiting ? ' is-exiting' : ''}`}
          role="status"
          aria-live="polite"
          aria-label="Loading portfolio"
        >
          <div className="loader-center">
            <div className="loader-brand">
              <span className="loader-mark">
                <LogoMark />
              </span>
              <span>{PROFILE.name}</span>
            </div>
            <p className="loader-tagline">
              Software systems, shipped with quiet precision.
            </p>
          </div>

          <div className="loader-progress-wrap">
            <div className="loader-track">
              <div
                className="loader-fill"
                style={{ width: `${loaderProgress}%` }}
              />
            </div>
            <div className="loader-meta">
              <span>Loading</span>
              <span className="loader-count tabular-nums">
                {String(loaderProgress).padStart(3, '0')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          OVERLAID HEADER
         ===================================================================== */}
      <header className={`site-header${ready ? ' is-ready' : ''}`}>
        <div className="shell header-row">
          <button
            type="button"
            className="brand-btn"
            onClick={() => scrollToSection('home')}
          >
            <span className="brand-btn-mark">
              <LogoMark />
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
          </nav>

          <div className="header-right">
            <div className="clock-chip" aria-label="Local time">
              <span className="clock-label">Local time</span>
              <span className="clock-time tabular-nums">{clock.time}</span>
              <span className="clock-dot" aria-hidden="true">
                •
              </span>
              <span className="clock-date">{clock.date}</span>
            </div>

            <button
              type="button"
              className="menu-btn"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon />
              <span className="menu-btn-label">Menu</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ===================================================================
            SECTION 1: HERO (#home) — Interactive 2D Shader + Centered Name ONLY
           =================================================================== */}
        <section id="home" className="hero">
          <canvas
            ref={heroCanvasRef}
            className="hero-canvas"
            aria-hidden="true"
          />
          <div className="hero-vignette" aria-hidden="true" />

          <div className="hero-center-stage" ref={heroNameStageRef}>
            <LineReveal
              as="h1"
              lines={['Fasya.T.N']}
              className="hero-center-name"
              delay={200}
              stagger={120}
              gate={ready}
            />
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
              <span>Scroll to explore</span>
              <ArrowDownIcon />
            </button>
          </div>
        </section>

        {/* ===================================================================
            SECTION 2: ABOUT (#about)
           =================================================================== */}
        <section id="about" className="about-section">
          <div className="shell about-grid">
            <div className="about-globe-col">
              <span className="about-bg-globe" aria-hidden="true">
                <GlobeIcon />
              </span>

              <div className="eyebrow" style={{ position: 'relative' }}>
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>The Engineer</span>
              </div>

              <RevealBlock y={12}>
                <div className="about-caption-row">
                  <span className="about-caption-icon">
                    <GlobeIcon />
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

              <RevealBlock y={12} delay={180}>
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
                        {copiedEmail ? '✓' : '@'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="pill-btn is-outline has-arrow"
                    onClick={() => scrollToSection('credentials')}
                  >
                    <span>View Certificates</span>
                    <span className="pill-arrow-badge">
                      <span className="pill-arrow-icon dir-right">
                        <ArrowRightIcon />
                      </span>
                    </span>
                  </button>
                </div>
              </RevealBlock>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3: PRINCIPLE BAND (Lumora CreateBand)
           =================================================================== */}
        <section className="principle-section" aria-label="Engineering ethos">
          <ul className="shell principle-list">
            {[
              { label: 'Systems', variant: 'is-light', arrow: false },
              { label: 'Built', variant: 'is-accent', arrow: false },
              { label: 'To', variant: 'is-dark', arrow: true },
              { label: 'Endure', variant: 'is-ghost', arrow: false },
            ].map((tile, idx) => (
              <li key={tile.label} className="principle-item">
                <RevealBlock y={28} delay={idx * 110}>
                  <div className={`principle-tile ${tile.variant}`}>
                    {tile.arrow ? <ArrowRightIcon /> : tile.label}
                  </div>
                </RevealBlock>
              </li>
            ))}
          </ul>
        </section>

        {/* ===================================================================
            SECTION 4: SELECTED WORK (#works)
           =================================================================== */}
        <section id="works" className="works-section">
          <div className="shell">
            <div className="section-center-head">
              <RevealBlock y={12}>
                <div className="eyebrow is-bordered">
                  <span className="eyebrow-dot" aria-hidden="true" />
                  <span>Portfolio</span>
                </div>
              </RevealBlock>

              <LineReveal
                as="h2"
                lines={['Selected Work']}
                className="section-heading"
                delay={100}
              />
            </div>

            <ul className="works-grid">
              {PORTFOLIO_PROJECTS.map((project, idx) => (
                <li key={project.id}>
                  <RevealBlock y={40} delay={idx * 90}>
                    <button
                      type="button"
                      className="work-card"
                      onClick={() => setActiveProject(project)}
                    >
                      <img
                        src={project.image}
                        alt={project.title}
                        className="work-card-bg"
                        referrerPolicy="no-referrer"
                      />
                      <div className="work-card-scrim" aria-hidden="true" />

                      <div className="work-card-top">
                        <span className="tabular-nums">
                          {project.index} · {project.category} · {project.year}
                        </span>
                        <span className="work-card-badge" aria-hidden="true">
                          <ArrowUpRightIcon />
                        </span>
                      </div>

                      <div className="work-card-bottom">
                        <h3 className="work-card-title">{project.title}</h3>
                        <p className="work-card-desc">{project.summary}</p>
                        <div className="work-card-meta">
                          {project.stack.map((tech, sIdx) => (
                            <span key={tech}>
                              {tech}
                              {sIdx < project.stack.length - 1 ? ' · ' : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  </RevealBlock>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ===================================================================
            SECTION 5: CERTIFICATES & ACHIEVEMENTS (#credentials) — Zero 3D
           =================================================================== */}
        <section id="credentials" className="credentials-section">
          <div className="shell">
            <div className="section-split-head">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" aria-hidden="true" />
                  <span>Credentials</span>
                </div>
                <div style={{ marginTop: '0.75rem' }}>
                  <LineReveal
                    as="h2"
                    lines={['Badges & Certificates']}
                    className="section-heading"
                    delay={80}
                  />
                </div>
                <p className="section-subcopy">
                  Five verified credentials spanning AWS Generative AI, Cisco
                  Networking systems, and national esports championship execution.
                  Select any card to inspect the original document.
                </p>
              </div>

              <div
                className="filter-tabs"
                role="tablist"
                aria-label="Filter certificates by category"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={credCategory === 'tech'}
                  className={`filter-tab-btn${
                    credCategory === 'tech' ? ' is-active' : ''
                  }`}
                  onClick={() => setCredCategory('tech')}
                >
                  Technical (AWS & Cisco)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={credCategory === 'esports'}
                  className={`filter-tab-btn${
                    credCategory === 'esports' ? ' is-active' : ''
                  }`}
                  onClick={() => setCredCategory('esports')}
                >
                  Competitive Esports
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={credCategory === 'all'}
                  className={`filter-tab-btn${
                    credCategory === 'all' ? ' is-active' : ''
                  }`}
                  onClick={() => setCredCategory('all')}
                >
                  All ({CREDENTIAL_ITEMS.length})
                </button>
              </div>
            </div>

            <div className="credentials-grid">
              {filteredCredentials.map((cred, idx) => (
                <RevealBlock key={cred.id} y={28} delay={idx * 75}>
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
                            <span className="cred-pdf-title">{cred.title}</span>
                            <span className="cred-pdf-hint">
                              Click to view verified PDF certificate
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
                        className="pill-btn is-dark has-arrow"
                        onClick={() => setActiveCredModal(cred)}
                      >
                        <span>
                          {cred.fileType === 'pdf'
                            ? 'Open PDF Lightbox'
                            : 'Inspect Certificate'}
                        </span>
                        <span className="pill-arrow-badge">
                          <span className="pill-arrow-icon dir-up-right">
                            <ArrowUpRightIcon />
                          </span>
                        </span>
                      </button>

                      {cred.verifyUrl && (
                        <a
                          href={cred.verifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cred-verify-link"
                        >
                          Verify on Credly ↗
                        </a>
                      )}
                    </div>
                  </article>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 6: SERVICES / CAPABILITIES (#services) — Hover-Fill Rows
           =================================================================== */}
        <section id="services" className="services-section">
          <div className="shell">
            <RevealBlock y={12}>
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>Capabilities</span>
              </div>
            </RevealBlock>

            <LineReveal
              as="h2"
              lines={['What I build best']}
              className="section-heading services-heading"
              delay={100}
            />

            <ul>
              {SERVICES_LIST.map((srv, idx) => (
                <li key={srv.index} className="service-item">
                  <RevealBlock y={24} delay={idx * 80}>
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

        {/* ===================================================================
            SECTION 7: STATS (#stats) — Deep Sky Ink Panel + Scroll Count-Up
           =================================================================== */}
        <section id="stats" className="stats-section">
          <div className="shell">
            <RevealBlock y={36} scale={0.99}>
              <div ref={statsPanelRef} className="stats-panel">
                <div className="eyebrow is-light">
                  <span className="eyebrow-dot" aria-hidden="true" />
                  <span>By the numbers</span>
                </div>

                <LineReveal
                  as="h2"
                  lines={['Proof in the work, not the words.']}
                  className="stats-heading"
                  delay={100}
                />

                <ul className="stats-grid">
                  {STATS_LIST.map((st, idx) => (
                    <li key={st.id}>
                      <RevealBlock y={20} delay={idx * 90}>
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
          FOOTER
         ===================================================================== */}
      <footer className="site-footer">
        <div className="shell footer-inner">
          <div className="footer-cta-row">
            <LineReveal
              as="h2"
              lines={['Have a project in mind?', "Let's get to work."]}
              className="footer-cta-title"
              stagger={100}
            />

            <button
              type="button"
              className="pill-btn is-light has-arrow"
              onClick={() => handleOpenContact()}
            >
              <span>Let's Talk</span>
              <span className="pill-arrow-badge">
                <span className="pill-arrow-icon dir-up-right">
                  <ArrowUpRightIcon />
                </span>
              </span>
            </button>
          </div>

          <div className="footer-columns">
            <div>
              <div className="footer-brand">
                <span className="footer-brand-mark">
                  <LogoMark />
                </span>
                <span>{PROFILE.name}</span>
              </div>
              <p className="footer-tagline">
                Software Engineer ({PROFILE.alias}) building backend systems,
                modern web interfaces, and cloud-ready architectures.
              </p>
            </div>

            <div>
              <h3 className="footer-col-title">Navigation</h3>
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
                    onClick={() => scrollToSection('works')}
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
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">Capabilities</h3>
              <ul className="footer-link-list">
                {SERVICES_LIST.map((srv) => (
                  <li key={srv.index}>
                    <button
                      type="button"
                      className="animated-link"
                      onClick={() => handleOpenContact(srv.scope)}
                    >
                      {srv.scope}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">Connect</h3>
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
                <LogoMark />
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
                        '--nav-delay': `${idx * 45 + 70}ms`,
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
              Local time · <strong className="tabular-nums">{clock.time}</strong>
            </span>
            <button
              type="button"
              className="nav-overlay-cta"
              onClick={() => {
                setNavOpen(false);
                handleOpenContact();
              }}
            >
              Start a conversation →
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          CONTACT / REQUEST MODAL
         ===================================================================== */}
      {contactOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Contact Fasya Tri Nugroho"
          onClick={handleCloseContact}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={handleCloseContact}
              aria-label="Close modal"
            >
              <CloseIcon />
            </button>

            {!submitted ? (
              <>
                <div className="modal-heading-block">
                  <div className="eyebrow">
                    <span className="eyebrow-dot" aria-hidden="true" />
                    <span>Start a conversation</span>
                  </div>
                  <h2 className="modal-title">Tell me what you're building.</h2>
                </div>

                <form className="modal-form" onSubmit={handleContactSubmit}>
                  <div>
                    <span className="field-caption">Topic</span>
                    <div
                      className="filter-tabs"
                      style={{ marginTop: '0.4rem', width: '100%' }}
                      role="group"
                      aria-label="Inquiry scope"
                    >
                      {(
                        [
                          'Full-Time Role',
                          'Backend Systems',
                          'Full-Stack Web',
                          'Cloud & AI',
                        ] as InquiryScope[]
                      ).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`filter-tab-btn${
                            scope === opt ? ' is-active' : ''
                          }`}
                          onClick={() => setScope(opt)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="field-label">
                    <span className="field-caption">Name</span>
                    <input
                      type="text"
                      required
                      className="field-input"
                      placeholder="Your name"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                    />
                  </label>

                  <label className="field-label">
                    <span className="field-caption">Email</span>
                    <input
                      type="email"
                      required
                      className="field-input"
                      placeholder="you@company.com"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                    />
                  </label>

                  <label className="field-label">
                    <span className="field-caption">Project or Role Details</span>
                    <textarea
                      rows={4}
                      required
                      className="field-textarea"
                      placeholder="Share context about your team, system goals, or timeline."
                      value={senderMsg}
                      onChange={(e) => setSenderMsg(e.target.value)}
                    />
                  </label>

                  <div className="modal-form-footer">
                    <button
                      type="button"
                      className="modal-note"
                      onClick={handleCopyEmail}
                      style={{ textDecoration: 'underline' }}
                    >
                      {copiedEmail
                        ? `Copied ${PROFILE.email}`
                        : `Copy ${PROFILE.email}`}
                    </button>

                    <button
                      type="submit"
                      className="pill-btn is-dark has-arrow"
                      disabled={submitting}
                    >
                      <span>{submitting ? 'Sending…' : 'Send request'}</span>
                      <span className="pill-arrow-badge">
                        <span className="pill-arrow-icon dir-up-right">
                          <ArrowUpRightIcon />
                        </span>
                      </span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="modal-success">
                <div className="modal-success-badge">
                  <LogoMark />
                </div>
                <h2 className="modal-title">Message prepared</h2>
                <p className="modal-note" style={{ maxWidth: '34ch' }}>
                  Thanks for reaching out. You can also send this directly via
                  your email client to {PROFILE.email}.
                </p>
                <div className="lightbox-actions">
                  <a href={buildMailtoHref()} className="pill-btn is-accent">
                    Open in Email App ↗
                  </a>
                  <button
                    type="button"
                    className="pill-btn is-dark"
                    onClick={handleCloseContact}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          PROJECT DETAIL MODAL
         ===================================================================== */}
      {activeProject && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.title}
          onClick={() => setActiveProject(null)}
        >
          <div
            className="modal-panel is-wide"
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
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>
                  {activeProject.index} · {activeProject.category} ·{' '}
                  {activeProject.year}
                </span>
              </div>
              <h2 className="modal-title">{activeProject.title}</h2>
            </div>

            <div className="lightbox-viewer">
              <img
                src={activeProject.image}
                alt={activeProject.title}
                className="lightbox-img"
                style={{ padding: 0, objectFit: 'cover', maxHeight: '42vh' }}
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="lightbox-details">
              <p className="cred-meaning">
                <strong>Summary:</strong> {activeProject.summary}
              </p>
              <p className="cred-meaning">
                <strong>Architecture:</strong> {activeProject.architectureNote}
              </p>
              <p className="cred-meaning">
                <strong>Outcome:</strong> {activeProject.outcome}
              </p>
              <div className="lightbox-actions">
                <a
                  href={activeProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill-btn is-dark has-arrow"
                >
                  <span>Browse GitHub ({PROFILE.alias})</span>
                  <span className="pill-arrow-badge">
                    <span className="pill-arrow-icon dir-up-right">
                      <ArrowUpRightIcon />
                    </span>
                  </span>
                </a>
                <button
                  type="button"
                  className="pill-btn is-outline"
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
          CERTIFICATE & BADGE LIGHTBOX MODAL (PDF & PNG Preview)
         ===================================================================== */}
      {activeCredModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeCredModal.title}
          onClick={() => setActiveCredModal(null)}
        >
          <div
            className="modal-panel is-wide"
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
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>
                  {activeCredModal.categoryLabel} · {activeCredModal.date}
                </span>
              </div>
              <h2 className="modal-title">{activeCredModal.title}</h2>
              <p className="cred-issuer">{activeCredModal.issuer}</p>
            </div>

            <div className="lightbox-viewer">
              {activeCredModal.fileType === 'image' ? (
                <img
                  src={activeCredModal.fileUrl}
                  alt={activeCredModal.title}
                  className="lightbox-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <iframe
                  src={activeCredModal.fileUrl}
                  title={activeCredModal.title}
                  className="lightbox-pdf"
                />
              )}
            </div>

            <div className="lightbox-details">
              <p className="cred-meaning">“{activeCredModal.meaningQuote}”</p>
              <div className="cred-meta-line">
                <span>Focus:</span>
                <span>{activeCredModal.skillsSummary}</span>
              </div>

              <div className="lightbox-actions">
                <a
                  href={activeCredModal.fileUrl}
                  download
                  className="pill-btn is-dark"
                >
                  Download Original ({activeCredModal.fileType.toUpperCase()})
                </a>

                {activeCredModal.verifyUrl && (
                  <a
                    href={activeCredModal.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pill-btn is-accent"
                  >
                    Verify on Credly ↗
                  </a>
                )}

                {activeCredModal.pairedCredentialId && (
                  <button
                    type="button"
                    className="pill-btn is-outline"
                    onClick={() => {
                      const paired = CREDENTIAL_ITEMS.find(
                        (c) => c.id === activeCredModal.pairedCredentialId
                      );
                      if (paired) setActiveCredModal(paired);
                    }}
                  >
                    {activeCredModal.pairedLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
