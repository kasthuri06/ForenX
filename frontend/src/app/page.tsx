'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FolderOpen, Upload, Brain, Search, Clock,
  AlertTriangle, Shield, CheckCircle, ChevronRight,
  Menu, X, FileText, Microscope, Users
} from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { ForenXLogo } from '@/components/brand/forenx-logo';
import { Button } from '@/components/ui/button';

// ─── Fade-in animation wrapper ────────────────────────────────────────────────
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ─── Background doodles (same system as dashboard) ────────────────────────────
function LandingBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none">
      {/* Top-left: Magnifying glass */}
      <svg style={{ position: 'absolute', top: -10, left: -10, opacity: 0.07 }}
        width="200" height="200" viewBox="0 0 160 160" fill="none">
        <circle cx="62" cy="62" r="48" stroke="#7dd3fc" strokeWidth="2.5"/>
        <circle cx="62" cy="62" r="34" stroke="#7dd3fc" strokeWidth="1.5"/>
        <circle cx="62" cy="62" r="20" stroke="#7dd3fc" strokeWidth="1"/>
        <line x1="62" y1="14" x2="62" y2="110" stroke="#7dd3fc" strokeWidth="0.8"/>
        <line x1="14" y1="62" x2="110" y2="62" stroke="#7dd3fc" strokeWidth="0.8"/>
        <line x1="100" y1="100" x2="148" y2="148" stroke="#7dd3fc" strokeWidth="8" strokeLinecap="round"/>
      </svg>
      {/* Top-right: DNA */}
      <svg style={{ position: 'absolute', top: 0, right: 100, opacity: 0.07 }}
        width="70" height="240" viewBox="0 0 60 200" fill="none">
        <path d="M30 0C10 20 10 40 30 60 50 80 50 100 30 120 10 140 10 160 30 180" stroke="#7dd3fc" strokeWidth="2" fill="none"/>
        <path d="M30 0C50 20 50 40 30 60 10 80 10 100 30 120 50 140 50 160 30 180" stroke="#7dd3fc" strokeWidth="2" fill="none"/>
        {[12,25,38,51,64,77,90,103,116,129,142,155,168].map((y, i) => (
          <line key={i} x1={30 + Math.sin((y/30)*Math.PI)*19} y1={y}
            x2={30 - Math.sin((y/30)*Math.PI)*19} y2={y} stroke="#93c5fd" strokeWidth="1.2"/>
        ))}
      </svg>
      {/* Bottom-right: Neural nodes */}
      <svg style={{ position: 'absolute', bottom: 40, right: 0, opacity: 0.07 }}
        width="220" height="160" viewBox="0 0 220 160" fill="none">
        {(() => {
          const nodes = [[20,85],[70,35],[70,135],[120,60],[120,15],[120,110],[175,85],[175,35],[175,135]];
          return <>
            {nodes.flatMap(([x1,y1],i) => nodes.slice(i+1).map(([x2,y2],j) => {
              const d = Math.hypot(x2-x1,y2-y1);
              return d < 90 ? <line key={`${i}${j}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7dd3fc" strokeWidth="1" opacity="0.7"/> : null;
            }))}
            {nodes.map(([cx,cy],i) => <circle key={i} cx={cx} cy={cy} r={i===0?6:4} fill="none" stroke="#7dd3fc" strokeWidth="1.5"/>)}
          </>;
        })()}
      </svg>
      {/* Left: Fingerprint */}
      <svg style={{ position: 'absolute', top: '40%', left: -20, opacity: 0.06 }}
        width="160" height="180" viewBox="0 0 100 110" fill="none">
        <path d="M50 98C18 98 4 76 4 55 4 29 24 6 50 6c26 0 46 23 46 49 0 21-14 43-46 43z" stroke="#7dd3fc" strokeWidth="2"/>
        <path d="M50 87C28 87 14 70 14 55c0-21 15-38 36-38s36 17 36 38c0 15-14 32-36 32z" stroke="#7dd3fc" strokeWidth="1.8"/>
        <path d="M50 76C34 76 24 64 24 55c0-15 11-27 26-27s26 12 26 27c0 9-10 21-26 21z" stroke="#7dd3fc" strokeWidth="1.5"/>
        <path d="M50 65C40 65 34 58 34 55c0-9 7-16 16-16s16 7 16 16c0 3-6 10-16 10z" stroke="#7dd3fc" strokeWidth="1.2"/>
      </svg>
      {/* Bottom: Ruler */}
      <svg style={{ position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)', opacity: 0.06 }}
        width="520" height="28" viewBox="0 0 520 28" fill="none">
        <line x1="0" y1="14" x2="520" y2="14" stroke="#7dd3fc" strokeWidth="1.2"/>
        {Array.from({length:53},(_,i) => {
          const x=i*10; const major=i%5===0;
          return <line key={i} x1={x} y1={major?4:9} x2={x} y2={24} stroke="#7dd3fc" strokeWidth={major?1.4:0.8}/>;
        })}
      </svg>
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar({ authenticated }: { authenticated: boolean }) {
  const [open, setOpen] = useState(false);
  const navLinks = [
    { label: 'What is ForenX?', href: '#what' },
    { label: 'How It Works',    href: '#how' },
    { label: 'Capabilities',    href: '#capabilities' },
    { label: 'Get Started',     href: '#start' },
  ];
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <ForenXLogo size={30} showText />
        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map(l => (
            <a key={l.href} href={l.href}
              className="text-sm text-slate-400 hover:text-white transition-colors">{l.label}</a>
          ))}
        </nav>
        <div className="hidden md:flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-slate-300 hover:text-white">Sign In</Button>
          </Link>
          <Link href={authenticated ? '/dashboard' : '/register'}>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white">Get Started</Button>
          </Link>
        </div>
        {/* Mobile */}
        <button className="md:hidden text-slate-400 hover:text-white" onClick={() => setOpen(o => !o)}>
          {open ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}
        </button>
      </div>
      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-slate-950 border-t border-white/5 px-4 py-4 space-y-3">
          {navLinks.map(l => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}
              className="block text-sm text-slate-400 hover:text-white py-1">{l.label}</a>
          ))}
          <div className="flex gap-2 pt-2">
            <Link href="/login" className="flex-1">
              <Button variant="outline" size="sm" className="w-full border-slate-700 text-slate-300">Sign In</Button>
            </Link>
            <Link href={authenticated ? '/dashboard' : '/register'} className="flex-1">
              <Button size="sm" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white">Get Started</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

// ─── Hero forensic illustration ───────────────────────────────────────────────
function HeroIllustration() {
  return (
    <svg viewBox="0 0 380 320" fill="none" xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-lg opacity-90" aria-hidden="true">
      <defs>
        <linearGradient id="card-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b"/>
          <stop offset="100%" stopColor="#0f172a"/>
        </linearGradient>
        <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#38bdf8"/>
          <stop offset="100%" stopColor="#818cf8"/>
        </linearGradient>
        <linearGradient id="bar1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6366f1"/>
          <stop offset="100%" stopColor="#38bdf8"/>
        </linearGradient>
        <filter id="glow2">
          <feGaussianBlur stdDeviation="2" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* ── Main dashboard card ── */}
      <rect x="30" y="20" width="230" height="280" rx="10"
        fill="url(#card-bg)" stroke="#334155" strokeWidth="1.5"/>

      {/* Header bar */}
      <rect x="30" y="20" width="230" height="36" rx="10" fill="#1e293b"/>
      <rect x="30" y="44" width="230" height="12" fill="#1e293b"/>
      <circle cx="50" cy="38" r="5" fill="#ef4444" opacity="0.7"/>
      <circle cx="66" cy="38" r="5" fill="#f59e0b" opacity="0.7"/>
      <circle cx="82" cy="38" r="5" fill="#22c55e" opacity="0.7"/>
      <text x="145" y="43" textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="monospace">CASE-2026-00003</text>

      {/* Tab strip */}
      <rect x="30" y="56" width="230" height="22" fill="#0f172a"/>
      {['Overview','Evidence','Analysis','Timeline'].map((t,i) => (
        <g key={t}>
          <rect x={38 + i*55} y="59" width={t.length*5.2+8} height="16" rx="3"
            fill={i===2 ? '#6366f1' : 'none'}
            stroke={i===2 ? 'none' : '#1e293b'} strokeWidth="1"/>
          <text x={42 + i*55} y="71" fontSize="7.5" fill={i===2 ? '#fff' : '#64748b'} fontFamily="sans-serif">{t}</text>
        </g>
      ))}

      {/* Case title */}
      <text x="44" y="98" fontSize="9.5" fontWeight="bold" fill="#e2e8f0" fontFamily="sans-serif">Suspicious Death — Sharp Force</text>
      <rect x="44" y="104" width="42" height="11" rx="3" fill="#f59e0b22"/>
      <text x="46" y="113" fontSize="7" fill="#f59e0b" fontFamily="monospace" fontWeight="bold">PENDING</text>
      <rect x="91" y="104" width="28" height="11" rx="3" fill="#f9731622"/>
      <text x="93" y="113" fontSize="7" fill="#f97316" fontFamily="monospace" fontWeight="bold">HIGH</text>

      {/* Divider */}
      <line x1="44" y1="122" x2="246" y2="122" stroke="#1e3a5f" strokeWidth="1"/>

      {/* AI Analysis section */}
      <text x="44" y="135" fontSize="7.5" fill="#6366f1" fontFamily="monospace" fontWeight="bold" letterSpacing="1">AI ANALYSIS</text>
      <rect x="44" y="140" width="196" height="52" rx="5" fill="#0f172a" stroke="#1e3a5f" strokeWidth="1"/>
      <text x="52" y="154" fontSize="7" fill="#94a3b8" fontFamily="sans-serif">Cause of death:</text>
      <text x="52" y="165" fontSize="7.5" fill="#e2e8f0" fontFamily="sans-serif">Traumatic intracranial hemorrhage</text>
      <text x="52" y="176" fontSize="7" fill="#94a3b8" fontFamily="sans-serif">Manner: </text>
      <text x="82" y="176" fontSize="7.5" fill="#f87171" fontFamily="sans-serif">Homicide</text>
      <text x="52" y="186" fontSize="6.5" fill="#f59e0b80" fontFamily="sans-serif">⚠ Verify with licensed pathologist</text>

      {/* Confidence bar */}
      <text x="44" y="204" fontSize="7" fill="#64748b" fontFamily="sans-serif">AI Confidence</text>
      <rect x="44" y="208" width="140" height="6" rx="3" fill="#1e293b"/>
      <rect x="44" y="208" width="112" height="6" rx="3" fill="url(#bar1)" filter="url(#glow2)"/>
      <text x="190" y="215" fontSize="7" fill="#38bdf8" fontFamily="monospace">80%</text>

      {/* Risk score */}
      <text x="44" y="228" fontSize="7" fill="#64748b" fontFamily="sans-serif">Risk Score</text>
      <rect x="44" y="232" width="100" height="6" rx="3" fill="#1e293b"/>
      <rect x="44" y="232" width="72" height="6" rx="3" fill="#f97316" opacity="0.8"/>
      <text x="150" y="239" fontSize="7" fill="#f97316" fontFamily="monospace">72 / 100</text>

      {/* Mini timeline */}
      <text x="44" y="254" fontSize="7.5" fill="#6366f1" fontFamily="monospace" fontWeight="bold" letterSpacing="1">TIMELINE</text>
      <line x1="44" y1="264" x2="240" y2="264" stroke="#1e3a5f" strokeWidth="1.2"/>
      {[56,96,136,176,216].map((x,i) => (
        <g key={i}>
          <circle cx={x} cy="264" r={i===2?5:3.5} fill={i===2?"#6366f1":"none"}
            stroke={i===2?"#6366f1":"#38bdf8"} strokeWidth="1.3" filter={i===2?"url(#glow2)":undefined}/>
          <line x1={x} y1="268" x2={x} y2="276" stroke="#1e3a5f" strokeWidth="0.8"/>
          <text x={x} y="284" textAnchor="middle" fontSize="5.5" fill="#475569" fontFamily="monospace">
            {['Case','Upload','Exam','TOD','Report'][i]}
          </text>
        </g>
      ))}

      {/* Evidence count badges */}
      <rect x="44" y="292" width="48" height="14" rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1"/>
      <text x="68" y="302" textAnchor="middle" fontSize="6.5" fill="#94a3b8" fontFamily="sans-serif">3 Evidence</text>
      <rect x="98" y="292" width="52" height="14" rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1"/>
      <text x="124" y="302" textAnchor="middle" fontSize="6.5" fill="#94a3b8" fontFamily="sans-serif">2 Anomalies</text>
      <rect x="156" y="292" width="46" height="14" rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1"/>
      <text x="179" y="302" textAnchor="middle" fontSize="6.5" fill="#94a3b8" fontFamily="sans-serif">1 Report</text>

      {/* ── Floating fingerprint card (top-right) ── */}
      <rect x="250" y="18" width="110" height="110" rx="8"
        fill="#0f172a" stroke="#1e3a5f" strokeWidth="1.2"/>
      <text x="305" y="38" textAnchor="middle" fontSize="7" fill="#6366f1" fontFamily="monospace" fontWeight="bold" letterSpacing="1">BIOMETRIC</text>
      {/* Fingerprint rings */}
      {[32,26,20,14,9,5].map((r,i) => (
        <ellipse key={i} cx="305" cy="82" rx={r*1.1} ry={r}
          fill="none" stroke="#38bdf8" strokeWidth="1"
          opacity={0.9 - i*0.1}/>
      ))}
      <circle cx="305" cy="82" r="2" fill="#38bdf8" opacity="0.8" filter="url(#glow2)"/>
      {/* X overlay on fingerprint */}
      <line x1="282" y1="60" x2="328" y2="104" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
      <line x1="328" y1="60" x2="282" y2="104" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
      <text x="305" y="118" textAnchor="middle" fontSize="6.5" fill="#475569" fontFamily="monospace">ID VERIFIED</text>

      {/* ── Floating risk card (right middle) ── */}
      <rect x="262" y="145" width="100" height="80" rx="8"
        fill="#0f172a" stroke="#1e3a5f" strokeWidth="1.2"/>
      <text x="312" y="162" textAnchor="middle" fontSize="7" fill="#6366f1" fontFamily="monospace" fontWeight="bold" letterSpacing="0.5">RISK LEVEL</text>
      {/* Arc gauge */}
      <path d="M 287 200 A 25 25 0 0 1 337 200" stroke="#1e293b" strokeWidth="6" fill="none"/>
      <path d="M 287 200 A 25 25 0 0 1 322 175" stroke="#f97316" strokeWidth="6" fill="none" strokeLinecap="round" filter="url(#glow2)"/>
      <text x="312" y="196" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#f97316" fontFamily="monospace">72</text>
      <text x="312" y="207" textAnchor="middle" fontSize="6" fill="#94a3b8" fontFamily="sans-serif">HIGH RISK</text>
      <text x="312" y="218" textAnchor="middle" fontSize="5.5" fill="#475569" fontFamily="sans-serif">/ 100</text>

      {/* ── Floating anomaly card (bottom-right) ── */}
      <rect x="252" y="242" width="118" height="72" rx="8"
        fill="#0f172a" stroke="#f59e0b30" strokeWidth="1.2"/>
      <text x="311" y="258" textAnchor="middle" fontSize="7" fill="#f59e0b" fontFamily="monospace" fontWeight="bold" letterSpacing="0.5">ANOMALIES</text>
      {[
        { sev:'HIGH',   label:'Timestamp conflict',  c:'#f87171' },
        { sev:'MED',    label:'Missing interval',    c:'#f59e0b' },
        { sev:'LOW',    label:'Duplicate evidence',  c:'#22c55e' },
      ].map((a,i) => (
        <g key={i}>
          <circle cx="264" cy={270+i*13} r="3" fill={a.c} opacity="0.8"/>
          <text x="271" cy={270+i*13} y={274+i*13} fontSize="6.5" fill="#94a3b8" fontFamily="sans-serif">{a.label}</text>
          <text x="354" y={274+i*13} textAnchor="end" fontSize="6" fill={a.c} fontFamily="monospace">{a.sev}</text>
        </g>
      ))}

      {/* ── Connecting glow lines ── */}
      <line x1="260" y1="70"  x2="250" y2="70"  stroke="#6366f130" strokeWidth="1" strokeDasharray="3 2"/>
      <line x1="260" y1="185" x2="262" y2="185" stroke="#6366f130" strokeWidth="1" strokeDasharray="3 2"/>
      <line x1="260" y1="270" x2="252" y2="270" stroke="#f59e0b30" strokeWidth="1" strokeDasharray="3 2"/>
    </svg>
  );
}

// ─── Steps data ───────────────────────────────────────────────────────────────
const STEPS = [
  { n:'01', icon: FolderOpen,  title:'Create a Case',
    desc:'Create a new forensic investigation case manually or provide the relevant case information to begin.' },
  { n:'02', icon: Upload,      title:'Upload Reports & Evidence',
    desc:'Upload forensic reports, autopsy reports, evidence records, and other supported case documents.' },
  { n:'03', icon: Brain,       title:'AI Analyzes the Information',
    desc:'AI extracts relevant forensic findings from the uploaded material and organizes them into structured information.' },
  { n:'04', icon: Search,      title:'Review Findings',
    desc:'Investigators review structured findings instead of manually searching through long documents.' },
  { n:'05', icon: Clock,       title:'Investigate Connections',
    desc:'Explore the generated timeline, risk assessment, and detected anomalies for information requiring further attention.' },
  { n:'06', icon: CheckCircle, title:'Forensic Officer Verification',
    desc:'Authorized forensic officers review and verify AI-assisted findings before any official determination is made.' },
];

// ─── Feature cards ────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: FolderOpen,    title:'Case Management',
    desc:'Create and manage forensic investigation cases in one structured workspace.' },
  { icon: FileText,      title:'Report Analysis',
    desc:'Upload forensic and autopsy reports. AI extracts relevant information for structured review.' },
  { icon: Search,        title:'Evidence Management',
    desc:'Organize evidence associated with each case and maintain its verification records.' },
  { icon: Clock,         title:'Case Timeline',
    desc:'Bring important events and timestamps together into a case timeline for investigative review.' },
  { icon: Shield,        title:'Risk Assessment',
    desc:'Highlight cases or findings that may require greater investigative attention.' },
  { icon: AlertTriangle, title:'Anomaly Detection',
    desc:'Identify unusual or inconsistent information that may deserve further investigation.' },
  { icon: CheckCircle,   title:'Forensic Officer Review',
    desc:'Authorized forensic officers review and verify AI-assisted findings and case submissions.' },
];

// ─── Main Landing Page ────────────────────────────────────────────────────────
export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-slate-950 text-white overflow-x-hidden">
      <LandingBackground />
      <Navbar authenticated={isAuthenticated} />

      {/* ── HERO ── */}
      <section className="relative z-10 pt-32 pb-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Text */}
            <div>
              <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6 }}>
                <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-indigo-400 uppercase bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-full mb-6">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"/>
                  AI-Powered Forensic Case Intelligence
                </span>
              </motion.div>
              <motion.h1
                initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6, delay:0.1 }}
                className="text-4xl sm:text-5xl font-bold leading-tight mb-6"
              >
                <span style={{
                  background:'linear-gradient(90deg,#e0f2fe,#38bdf8,#818cf8)',
                  WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text'
                }}>ForenX</span>
                <br/>
                <span className="text-white">Forensic Intelligence</span>
              </motion.h1>
              <motion.p
                initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6, delay:0.2 }}
                className="text-lg text-slate-300 mb-4 leading-relaxed"
              >
                Turn complex forensic case information into structured investigative insight.
              </motion.p>
              <motion.p
                initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6, delay:0.3 }}
                className="text-sm text-slate-400 mb-10 leading-relaxed"
              >
                ForenX helps investigators organize cases, analyze forensic reports and evidence, 
                connect important findings, build timelines, identify anomalies, and support 
                forensic review — all in one secure workspace.
              </motion.p>
              <motion.div
                initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5, delay:0.4 }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <Link href={isAuthenticated ? '/dashboard' : '/register'}>
                  <Button className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 text-base font-semibold w-full sm:w-auto">
                    Get Started <ChevronRight className="w-4 h-4 ml-1"/>
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800 px-8 py-3 text-base w-full sm:w-auto">
                    Sign In
                  </Button>
                </Link>
              </motion.div>
              <motion.p
                initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.6 }}
                className="text-xs text-slate-500 mt-4"
              >
                For authorized forensic investigators and forensic officers only.
              </motion.p>
            </div>
            {/* Visual */}
            <motion.div
              initial={{ opacity:0, x:30 }} animate={{ opacity:1, x:0 }} transition={{ duration:0.7, delay:0.3 }}
              className="flex justify-center lg:justify-end"
            >
              <HeroIllustration />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── WHAT IS FORENX ── */}
      <section id="what" className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5">
        <div className="max-w-4xl mx-auto text-center">
          <FadeIn>
            <span className="text-xs font-semibold tracking-widest text-indigo-400 uppercase">About</span>
            <h2 className="text-3xl font-bold mt-3 mb-6">What is ForenX?</h2>
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-slate-300 text-lg leading-relaxed mb-6">
              ForenX is a forensic case intelligence platform designed to help investigators 
              organize case information and work with forensic reports and evidence more efficiently.
            </p>
          </FadeIn>
          <FadeIn delay={0.2}>
            <p className="text-slate-400 leading-relaxed">
              Instead of keeping important information scattered across documents, reports, and 
              evidence records, ForenX brings them together into a structured case workspace — 
              making it easier to review, connect, and track forensic information.
            </p>
          </FadeIn>
          {/* Three pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-12">
            {[
              { icon: FolderOpen,  label:'Organize',   desc:'Structure all case information in one workspace' },
              { icon: Brain,       label:'Analyze',    desc:'AI-assisted extraction of forensic findings' },
              { icon: CheckCircle, label:'Verify',     desc:'Expert review and verification by forensic officers' },
            ].map((p, i) => (
              <FadeIn key={i} delay={0.1 * i}>
                <div className="p-5 rounded-xl border border-white/8 bg-slate-900/50 hover:border-indigo-500/30 transition-colors">
                  <p.icon className="w-7 h-7 text-indigo-400 mx-auto mb-3"/>
                  <p className="font-semibold text-white mb-1">{p.label}</p>
                  <p className="text-xs text-slate-400">{p.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5 bg-slate-900/30">
        <div className="max-w-5xl mx-auto">
          <FadeIn className="text-center mb-14">
            <span className="text-xs font-semibold tracking-widest text-indigo-400 uppercase">Workflow</span>
            <h2 className="text-3xl font-bold mt-3">How ForenX Works</h2>
          </FadeIn>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {STEPS.map((s, i) => (
              <FadeIn key={i} delay={i * 0.07}>
                <div className="relative p-5 rounded-xl border border-white/8 bg-slate-900/60 hover:border-indigo-500/30 transition-colors group h-full">
                  <div className="flex items-start gap-3 mb-3">
                    <span className="text-2xl font-bold text-indigo-500/40 font-mono leading-none mt-0.5">{s.n}</span>
                    <s.icon className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5"/>
                  </div>
                  <h3 className="font-semibold text-white mb-2">{s.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{s.desc}</p>
                  {i < STEPS.length - 1 && (
                    <ChevronRight className="absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-500/30 hidden lg:block"/>
                  )}
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── CAPABILITIES ── */}
      <section id="capabilities" className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5">
        <div className="max-w-5xl mx-auto">
          <FadeIn className="text-center mb-14">
            <span className="text-xs font-semibold tracking-widest text-indigo-400 uppercase">Features</span>
            <h2 className="text-3xl font-bold mt-3">Built for Forensic Investigation</h2>
            <p className="text-slate-400 mt-3 max-w-xl mx-auto text-sm">
              Every feature in ForenX is designed around the actual needs of forensic investigation workflows.
            </p>
          </FadeIn>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => (
              <FadeIn key={i} delay={i * 0.06}>
                <div className="p-5 rounded-xl border border-white/8 bg-slate-900/50 hover:border-indigo-500/30 hover:bg-slate-900/80 transition-all group h-full">
                  <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4 group-hover:bg-indigo-500/20 transition-colors">
                    <f.icon className="w-4 h-4 text-indigo-400"/>
                  </div>
                  <h3 className="font-semibold text-white mb-1.5">{f.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── CASE WORKSPACE ── */}
      <section className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5 bg-slate-900/30">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <FadeIn>
              <span className="text-xs font-semibold tracking-widest text-indigo-400 uppercase">Case Workspace</span>
              <h2 className="text-3xl font-bold mt-3 mb-4">Everything About a Case, In One Place</h2>
              <p className="text-slate-400 leading-relaxed mb-6">
                Each case brings together the information an investigator needs — case details, 
                reports, evidence, AI-assisted analysis, timeline, risk assessment, and anomalies 
                — all accessible within the same case workspace.
              </p>
              <ul className="space-y-2">
                {['Overview & Case Details','Evidence Files','Forensic Reports','AI-Assisted Analysis','Case Timeline','Risk Assessment','Anomaly Detection'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
                    <ChevronRight className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0"/>
                    {item}
                  </li>
                ))}
              </ul>
            </FadeIn>
            {/* Case workspace mockup */}
            <FadeIn delay={0.2}>
              <div className="rounded-xl border border-white/10 bg-slate-900 overflow-hidden shadow-2xl">
                {/* Mock tabs */}
                <div className="border-b border-white/8 bg-slate-800/50 px-4 py-3 flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-slate-500 font-mono mr-2">CASE-2026-00001</span>
                  {['Overview','Evidence','Reports','Analysis','Timeline','Risk','Anomalies'].map((t,i) => (
                    <span key={i} className={`text-xs px-2.5 py-1 rounded font-medium transition-colors ${
                      i===0 ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30' 
                             : 'text-slate-500 hover:text-slate-300'}`}>{t}</span>
                  ))}
                </div>
                {/* Mock content */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-white">Suspicious Death — Sharp Force Trauma</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">PENDING</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 border border-orange-500/30">HIGH</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[['Investigator','J. Rahman'],['Incident Date','Jul 30, 2026'],['Location','KK Nagar'],['Evidence','3 items']].map(([k,v],i) => (
                      <div key={i} className="text-xs">
                        <span className="text-slate-500">{k}: </span>
                        <span className="text-slate-300">{v}</span>
                      </div>
                    ))}
                  </div>
                  <div className="h-px bg-white/5"/>
                  {/* Mock analysis result */}
                  <div className="bg-slate-800/60 rounded-lg p-3 border border-white/5">
                    <p className="text-[10px] font-semibold text-indigo-400 mb-1.5">AI SUMMARY</p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Cause of death: Traumatic intracranial hemorrhage from blunt force trauma. 
                      Manner: Homicide. Confidence: 80%.
                    </p>
                    <p className="text-[10px] text-amber-400/70 mt-1.5">⚠ AI-generated — verify with licensed forensic pathologist</p>
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ── ROLES ── */}
      <section className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5">
        <div className="max-w-4xl mx-auto text-center">
          <FadeIn>
            <span className="text-xs font-semibold tracking-widest text-indigo-400 uppercase">Roles</span>
            <h2 className="text-3xl font-bold mt-3 mb-4">Designed for Collaborative Review</h2>
            <p className="text-slate-400 mb-12 text-sm">ForenX supports both investigators and forensic officers in a structured review workflow.</p>
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { role:'Investigator', icon: Users, color:'indigo', items:['Create forensic investigation cases','Upload forensic reports and evidence','Review AI-assisted findings','Explore case timeline, risk, and anomalies','Submit cases for forensic officer review'] },
              { role:'Forensic Officer', icon: Shield, color:'sky', items:['Review submitted cases and findings','Examine reports, evidence, and analysis','Review AI-generated forensic information','Verify relevant information against case facts','Approve or reject case submissions'] },
            ].map((r, i) => (
              <FadeIn key={i} delay={i * 0.1}>
                <div className={`p-6 rounded-xl border ${i===0 ? 'border-indigo-500/20 bg-indigo-500/5' : 'border-sky-500/20 bg-sky-500/5'} text-left h-full`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${i===0?'bg-indigo-600/20':'bg-sky-600/20'}`}>
                      <r.icon className={`w-5 h-5 ${i===0?'text-indigo-400':'text-sky-400'}`}/>
                    </div>
                    <h3 className="font-semibold text-white">{r.role}</h3>
                  </div>
                  <ul className="space-y-2">
                    {r.items.map((item, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-slate-400">
                        <span className={`w-1 h-1 rounded-full mt-2 flex-shrink-0 ${i===0?'bg-indigo-400':'bg-sky-400'}`}/>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHO IS IT FOR ── */}
      <section className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <FadeIn>
            <span className="text-xs font-semibold tracking-widest text-indigo-400 uppercase">Users</span>
            <h2 className="text-3xl font-bold mt-3 mb-12">Who Can Use ForenX?</h2>
          </FadeIn>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              { icon: Users,       title:'Investigators',      desc:'Organize cases and review forensic information in a structured workspace.' },
              { icon: Shield,      title:'Forensic Officers',  desc:'Review and verify submitted case information and AI-assisted findings.' },
              { icon: Microscope,  title:'Forensic Teams',     desc:'Maintain structured case information, reports, and evidence records.' },
            ].map((u, i) => (
              <FadeIn key={i} delay={i * 0.08}>
                <div className="p-6 rounded-xl border border-white/8 bg-slate-900/50 hover:border-indigo-500/20 transition-colors">
                  <u.icon className="w-8 h-8 text-indigo-400 mx-auto mb-3"/>
                  <h3 className="font-semibold text-white mb-2">{u.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{u.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── RESPONSIBLE AI ── */}
      <section className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5">
        <div className="max-w-3xl mx-auto text-center">
          <FadeIn>
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 mb-5">
              <Shield className="w-6 h-6 text-amber-400"/>
            </div>
            <h2 className="text-3xl font-bold mb-4">AI-Assisted. Expert-Verified.</h2>
            <p className="text-slate-300 text-lg leading-relaxed mb-4">
              ForenX is designed to support forensic investigation, not replace professional judgment.
            </p>
            <p className="text-slate-400 leading-relaxed mb-6">
              AI-generated findings are intended to assist investigators in organizing and reviewing 
              information. They must be verified by qualified forensic professionals before being 
              used for any official forensic determination.
            </p>
            <div className="inline-block p-4 rounded-xl bg-amber-500/5 border border-amber-500/15 text-sm text-amber-300/80 leading-relaxed">
              ⚠ All AI outputs in ForenX require expert human review before official forensic use.
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ── GET STARTED ── */}
      <section id="start" className="relative z-10 py-20 px-4 sm:px-6 border-t border-white/5 bg-slate-900/30">
        <div className="max-w-3xl mx-auto text-center">
          <FadeIn>
            <span className="text-xs font-semibold tracking-widest text-indigo-400 uppercase">Getting Started</span>
            <h2 className="text-3xl font-bold mt-3 mb-12">Start Using ForenX</h2>
          </FadeIn>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
            {[
              { n:'1', text:'Create an authorized account' },
              { n:'2', text:'Sign in with your assigned role' },
              { n:'3', text:'Create or open a case' },
              { n:'4', text:'Upload reports and evidence' },
              { n:'5', text:'Review AI-assisted analysis' },
              { n:'6', text:'Submit for forensic officer review' },
            ].map((s, i) => (
              <FadeIn key={i} delay={i * 0.06}>
                <div className="flex items-center gap-3 p-4 rounded-lg border border-white/8 bg-slate-900/60 text-left">
                  <span className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">{s.n}</span>
                  <span className="text-sm text-slate-300">{s.text}</span>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="relative z-10 py-24 px-4 sm:px-6 border-t border-white/5">
        <div className="max-w-3xl mx-auto text-center">
          <FadeIn>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Ready to organize your forensic investigations?
            </h2>
            <p className="text-slate-400 mb-10">Start with ForenX — structured forensic case intelligence.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href={isAuthenticated ? '/dashboard' : '/register'}>
                <Button className="bg-indigo-600 hover:bg-indigo-500 text-white px-10 py-3 text-base font-semibold w-full sm:w-auto">
                  Get Started <ChevronRight className="w-4 h-4 ml-1"/>
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800 px-10 py-3 text-base w-full sm:w-auto">
                  Sign In
                </Button>
              </Link>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="relative z-10 border-t border-white/5 bg-slate-950 py-12 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-10">
            <div>
              <ForenXLogo size={28} showText className="mb-3"/>
              <p className="text-xs text-slate-500 leading-relaxed mt-2">
                AI-assisted forensic case intelligence for structured investigation and expert review.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Navigation</p>
              <ul className="space-y-2">
                {[['Home','#'],['How It Works','#how'],['Capabilities','#capabilities'],['Get Started','#start']].map(([l,h]) => (
                  <li key={l}><a href={h} className="text-xs text-slate-500 hover:text-slate-300 transition-colors">{l}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Account</p>
              <ul className="space-y-2">
                <li><Link href="/login"    className="text-xs text-slate-500 hover:text-slate-300 transition-colors">Sign In</Link></li>
                <li><Link href="/register" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">Create Account</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row justify-between gap-3">
            <p className="text-xs text-slate-600">© 2026 ForenX. Forensic Intelligence Platform.</p>
            <p className="text-xs text-slate-600 max-w-sm">
              AI-generated findings require professional verification before official forensic determination.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
