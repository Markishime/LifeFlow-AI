"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Check,
  FileText,
  GitBranch,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { useSession } from "../lib/use-session";
import { Brand } from "../components/brand";

const WebGLBackdrop = dynamic(() => import("../components/cinematic/webgl-backdrop"), { ssr: false });
const MotionOrchestrator = dynamic(() => import("../components/cinematic/motion-orchestrator"), { ssr: false });
const FramerHighlights = dynamic(() => import("../components/cinematic/framer-highlights"), { ssr: false });

const capabilities = [
  { title: "Workflow automation", body: "Trigger and observe autonomous background jobs with one-click requeue on failure.", icon: GitBranch, note: "01 / Orchestrate" },
  { title: "Document intelligence", body: "AI extraction pipelines that turn raw uploads into structured, queryable records.", icon: FileText, note: "02 / Understand" },
  { title: "Live telemetry", body: "Auto-refreshing metrics on users, documents, tasks and AI token economy.", icon: Radio, note: "03 / Observe" },
  { title: "Audited by default", body: "Every privileged action lands in a chronological, tamper-evident audit trail.", icon: ShieldCheck, note: "04 / Trace" },
];
const process = [
  { number: "01", title: "Capture", description: "Raw documents become structured records.", icon: FileText },
  { number: "02", title: "Orchestrate", description: "Background jobs carry the work forward.", icon: GitBranch },
  { number: "03", title: "Observe", description: "Metrics and an audit trail keep it visible.", icon: Radio },
];

export default function LandingPage() {
  const { session } = useSession();
  const story = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = story.current;
      if (!element) return;
      const progress = media.matches
        ? Math.max(0, Math.min(1, -element.getBoundingClientRect().top / (element.offsetHeight - window.innerHeight)))
        : 1;
      element.style.setProperty("--progress", String(progress));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
    };
  }, []);

  const destination = session ? "/console" : "/signup";
  return (
    <div className="site">
      <WebGLBackdrop />
      <div className="site-vignette" aria-hidden="true" />
      <MotionOrchestrator />
      <FramerHighlights />
      <header className="site-header wrap">
        <Brand />
        <nav className="chapter-nav" aria-label="Main navigation">
          <a href="#workflow">The workflow</a>
          <a href="#capabilities">Capabilities</a>
        </nav>
        <div className="header-actions">
          <Link href="/login" className="sign-in">Sign in</Link>
          <Link href={destination} className="button button-small" data-magnetic="true">
            {session ? "Open console" : "Get started"}
            <ArrowRight size={16} />
          </Link>
        </div>
      </header>
      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" /> Operations console for autonomous work</p>
            <h1 id="hero-title">Automate the<br />busywork.<br /><em>Observe everything.</em></h1>
            <p className="hero-intro">Answer to no dashboard again.</p>
            <p className="hero-description">LifeFlow AI runs your document, task and notification workflows in the background — then hands you a cinematic console to watch it happen.</p>
            <div className="hero-actions">
              <Link href={destination} className="button" data-magnetic="true">
                {session ? "Open your console" : "Create your access ID"}
                <ArrowRight size={18} />
              </Link>
              <a className="text-link" href="#workflow">Follow the flow <ArrowDown size={16} /></a>
            </div>
            <div className="hero-footnote">
              <span>Documents.</span><span>Tasks.</span><span>Notifications.</span><strong>One clear picture.</strong>
            </div>
          </div>
          <div className="flow-plate" aria-label="Illustration of a document moving through a LifeFlow workflow">
            <div className="plate-heading"><span>LifeFlow / Process study</span><span>Fig. 01</span></div>
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <svg className="flow-thread" viewBox="0 0 500 590" fill="none" aria-hidden="true">
              <path d="M135 100C410 80 425 230 252 290S55 460 364 492" stroke="currentColor" strokeWidth="1.5" />
              <path d="M135 100C410 80 425 230 252 290S55 460 364 492" stroke="currentColor" strokeWidth="12" opacity=".06" />
            </svg>
            <div className="paper-slip slip-input">
              <span className="slip-index">01 / Input</span>
              <FileText size={26} strokeWidth={1.3} />
              <strong>A document arrives.</strong>
              <span>Raw upload → structured record</span>
              <div className="paper-lines"><i /><i /><i /></div>
            </div>
            <div className="flow-seal"><GitBranch size={32} strokeWidth={1.2} /><span>LifeFlow</span></div>
            <div className="paper-slip slip-output">
              <span className="slip-index">02 / Outcome</span>
              <div className="slip-result"><span className="check-stamp"><Check size={22} /></span><strong>The work moves forward.</strong></div>
              <span>Extract. Organize. Notify.</span>
              <div className="slip-rule" />
              <small>Every step leaves a trace.</small>
            </div>
            <div className="plate-caption"><span className="status-dot" /> An illustrated workflow, not live data</div>
          </div>
        </section>

        <div className="principles wrap">
          <span>A quieter way to run operations.</span>
          <span><ShieldCheck size={17} /> Zero-trust authentication</span>
          <span><Radio size={17} /> Live operational telemetry</span>
          <span><GitBranch size={17} /> Full audit trail</span>
        </div>

        <section className="workflow-story" id="workflow" ref={story} aria-labelledby="workflow-title">
          <div className="story-stage wrap">
            <div className="story-copy">
              <p className="eyebrow">01 / The workflow</p>
              <h2 id="workflow-title">From scattered work<br />to a <em>single thread.</em></h2>
              <p>Document intelligence, workflow automation and live telemetry. Connected in one operations console.</p>
              <a href="#capabilities" className="text-link">Explore the capabilities <ArrowRight size={17} /></a>
              <span className="story-note">Scroll to connect the process <ArrowDown size={15} /></span>
            </div>
            <div className="story-diagram">
              <div className="diagram-label"><span>One workflow. End to end.</span><span>01—03</span></div>
              <div className="diagram-track"><span /></div>
              {process.map(({ number, title, description, icon: Icon }) => (
                <div className={`process-row process-${number}`} key={number}>
                  <span className="process-number">{number}</span>
                  <Icon size={23} strokeWidth={1.3} />
                  <div><h3>{title}</h3><p>{description}</p></div>
                  <Check className="process-check" size={18} />
                </div>
              ))}
              <p className="diagram-caption">A connected process, with room for human oversight.</p>
            </div>
          </div>
        </section>

        <section id="capabilities" className="capabilities wrap" aria-labelledby="capabilities-title">
          <div className="section-heading">
            <p className="eyebrow">02 / Capabilities</p>
            <h2 id="capabilities-title">The details handled.<br /><em>The bigger picture, yours.</em></h2>
          </div>
          <div className="capability-grid">
            {capabilities.map(({ title, body, icon: Icon, note }) => (
              <article className="capability" key={title}>
                <p className="eyebrow">{note}</p>
                <Icon size={30} strokeWidth={1.2} />
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="onboarding wrap" aria-labelledby="onboarding-title">
          <div>
            <p className="eyebrow">03 / Getting started</p>
            <h2 id="onboarding-title">Three steps<br /><em>to the console.</em></h2>
            <Link className="text-link" href={destination}>Start step one <ArrowRight size={18} /></Link>
          </div>
          <ol className="steps">
            <li><span>01</span><div><h3>Request access</h3><p>Provision a new operator identity with an email and access code. No credit card, no sales call.</p></div></li>
            <li><span>02</span><div><h3>Verify transmission</h3><p>Confirm your inbox. The verification link arms your identity and opens the encrypted channel.</p></div></li>
            <li><span>03</span><div><h3>Enter the console</h3><p>Sign in and land in the cinematic operations hub: live metrics, job matrix, audit trail and templates.</p></div></li>
          </ol>
        </section>

        <section className="closing">
          <div className="wrap closing-inner">
            <p className="eyebrow">Ready to initialize?</p>
            <h2>Your console is<br /><em>one access ID away.</em></h2>
            <p>Create an account, verify your inbox, and the operations hub opens immediately.</p>
            <Link href={destination} className="button button-light" data-magnetic="true">{session ? "Enter console" : "Create account"} <ArrowRight size={18} /></Link>
          </div>
          <div className="closing-word" aria-hidden="true">LifeFlow</div>
        </section>
      </main>
      <footer className="site-footer wrap">
        <Brand />
        <p>LifeFlow AI — Operations, in order.</p>
        <nav aria-label="Footer">
          <Link href="/login">Sign in</Link>
          <Link href="/signup">Create account</Link>
          <Link href="/forgot-password">Recover access</Link>
        </nav>
      </footer>
    </div>
  );
}
