import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

// =====================================================================
//  AgentVideo — data-driven marketing video for a Sheetgo AI agent.
//  A video is a list of SCENES, one per voice line, picked from a scene library:
//    hook · chat · intro · statement · steps · beforeafter · proof · cta   (+ automatic end card)
//  Any story (agent intro, feature spotlight, use case, campaign episode...) is
//  built by choosing and ordering scenes in props.scenes (see video.example.json
//  and references/scene-library.md). Works in 9:16 (AgentVideoVertical, default) and 16:9 (AgentVideo).
// =====================================================================

type Tone = 'red' | 'amber' | 'green' | 'blue' | 'grey';
type BgKind = 'paper' | 'dark' | 'blue' | 'pink' | 'warm' | 'green';
type Cue = number; // seconds from the start of the scene's voice line

type HookS = {type: 'hook'; bg?: BgKind; words: {text: string; at: Cue}[]; counterLabel?: string; counterFrom?: number; counterTo?: number; chips: [string, string][]; focusIndex?: number; focus?: {kicker: string; title: string; label: string; labelAt: Cue}};
type ChatCard =
  | {kind: 'rows'; title?: string; rows: {tone: Tone; text: string; tag?: string; at: Cue}[]}
  | {kind: 'permissions'; title?: string; rows: {k: string; v: string; ok: boolean; at: Cue}[]; footer?: {text: string; at: Cue}}
  | {kind: 'bullets'; intro?: string; rows: {tone: Tone; text: string}[]};
type ChatS = {type: 'chat'; bg?: BgKind; headline?: string; headlineMuted?: string; divider?: string; messages: {from: 'user' | 'agent'; text?: string; time: string; at: Cue; typed?: boolean; card?: ChatCard}[]};
type IntroS = {type: 'intro'; bg?: BgKind; greeting: string; subtitle: string; chips?: string[]; labels?: string[]};
type StatementS = {type: 'statement'; bg?: BgKind; label?: string; lines: {text: string; at: Cue; accent?: boolean}[]};
type StepsS = {type: 'steps'; bg?: BgKind; headline: string; steps: {icon: string; title: string; text: string; at: Cue}[]};
type BeforeAfterS = {type: 'beforeafter'; bg?: BgKind; before: {title: string; items: string[]}; after: {title: string; items: string[]}; switchAt: Cue};
type ProofS = {type: 'proof'; headline: string; headlineAccent: string; sub: string; chart: {label: string; bars: number[]; from: string; to: string}; statA: {label: string; value: string; sub: string}; sources: {label: string; items: string[]}; statB: {label: string; value: string; sub: string}};
type CtaS = {type: 'cta'; bg?: BgKind; headline: string; button: string; buttonAt: Cue};
export type SceneSpec = HookS | ChatS | IntroS | StatementS | StepsS | BeforeAfterS | ProofS | CtaS;

export type VideoProps = {
  voice: boolean;
  agent: {name: string; firstName: string; role: string; photo: string; site: string; byline: string};
  workspace: {name: string; user: {name: string; initials: string}};
  lines: {text: string; file: string; dur: number; hold?: number}[]; // one per scene, same order
  scenes: SceneSpec[];
  end: {disclaimer: string};
};

export const AD_FPS = 30;
const LEAD = 0.3;
const GAP = 0.45;
const TAIL = 2.8;

export const timeline = (p: VideoProps) => {
  const n = p.lines.length;
  const DUR = p.lines.map((l) => l.dur);
  const HOLD = p.lines.map((l) => l.hold ?? 0);
  const STARTS = DUR.reduce<number[]>((acc, d, i) => {
    acc.push(i === 0 ? LEAD : acc[i - 1] + DUR[i - 1] + GAP + HOLD[i - 1]);
    return acc;
  }, []);
  const END_AT = STARTS[n - 1] + DUR[n - 1] + 0.2 + HOLD[n - 1];
  const total = Math.round((END_AT + TAIL - 0.2) * AD_FPS);
  return {DUR, STARTS, END_AT, total};
};

// props + timeline for the frame being rendered (set once at the top of AgentVideo)
let P: VideoProps;
let DUR: number[] = [];
let STARTS: number[] = [];
let END_AT = 0;

const TONE: Record<Tone, {dot: string; bg: string; tag: string}> = {
  red: {dot: '#F80046', bg: '#FFF0F4', tag: '#F80046'},
  amber: {dot: '#FFAB00', bg: '#FFF6E5', tag: '#B26B00'},
  green: {dot: '#00CC3E', bg: '#E8FAEE', tag: '#0A8F31'},
  blue: {dot: '#2979FF', bg: '#EAF1FF', tag: '#1F62D6'},
  grey: {dot: '#C9CDD2', bg: '', tag: '#9AA0A6'},
};

// ---------- look ----------
const C = {
  paper: '#F5F3F0',
  ink: '#16191C',
  ink2: '#5B6168',
  ink3: '#9AA0A6',
  line: '#E4E0DA',
  blue: '#2979FF',
  pink: '#F80046',
  yellow: '#FFAB00',
  green: '#00CC3E',
};
const SANS = "Mulish, 'Proxima Nova', 'Segoe UI', Inter, Arial, sans-serif";
const BODY = "Roboto, 'Segoe UI', Inter, Arial, sans-serif";
const MONO = "'Roboto Mono', 'JetBrains Mono', Consolas, 'Courier New', monospace";

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const r = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
const useT = () => useCurrentFrame() / AD_FPS;
const useStage = () => {
  const {width, height} = useVideoConfig();
  const V = height > width;
  return {V, u: V ? width / 1080 : height / 1080, W: width, H: height};
};
const rise = (t: number, at: number, dist = 24) => {
  const p = r(t, at, at + 0.6);
  return {opacity: p, transform: `translateY(${(1 - p) * dist}px)`, filter: `blur(${(1 - p) * 6}px)`};
};

// ---------- backgrounds ----------
const Paper: React.FC = () => {
  const {u} = useStage();
  const s = 120 * u;
  return (
    <AbsoluteFill style={{background: C.paper}}>
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity: 0.55}}>
        <defs>
          <pattern id="tiles" width={s} height={s} patternUnits="userSpaceOnUse">
            <rect x={s * 0.12} y={s * 0.12} width={s * 0.76} height={s * 0.76} rx={s * 0.22} fill="none" stroke={C.line} strokeWidth={1.4} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tiles)" />
      </svg>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, ${C.paper}00 0%, ${C.paper} 75%)`}} />
    </AbsoluteFill>
  );
};

const MESHES: Record<string, string[]> = {
  blue: ['#3B5BDB', '#9DB4FF', '#C9D6E8', '#6E4AA8'],
  pink: ['#C2185B', '#F48FB1', '#F3E5EC', '#7B1FA2'],
  warm: ['#8FB0FF', '#FF9DB8', '#FFF3E4', '#FFCF70'],
  green: ['#0E9F6E', '#9BE7C4', '#E6F6EE', '#2979FF'],
};
const Mesh: React.FC<{tone: keyof typeof MESHES}> = ({tone}) => {
  const t = useT();
  const c = MESHES[tone];
  const blob = (i: number, x: number, y: number, size: number) => (
    <div
      key={i}
      style={{
        position: 'absolute',
        left: `${x + Math.sin(t * 0.35 + i) * 6}%`,
        top: `${y + Math.cos(t * 0.3 + i * 1.7) * 6}%`,
        width: `${size}%`,
        height: `${size}%`,
        transform: 'translate(-50%, -50%)',
        borderRadius: '50%',
        background: c[i],
        filter: 'blur(120px)',
        opacity: 0.85,
      }}
    />
  );
  return (
    <AbsoluteFill style={{background: c[2], overflow: 'hidden'}}>
      {blob(0, 20, 30, 70)}
      {blob(1, 80, 25, 60)}
      {blob(3, 65, 85, 70)}
      {blob(2, 35, 80, 55)}
    </AbsoluteFill>
  );
};

const Dark: React.FC = () => {
  const t = useT();
  const {u} = useStage();
  const s = 150 * u;
  return (
    <AbsoluteFill style={{background: '#111315'}}>
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, transform: `translateY(${-t * 12}px)`}}>
        <defs>
          <pattern id="dtiles" width={s} height={s} patternUnits="userSpaceOnUse">
            <rect x={s * 0.1} y={s * 0.1} width={s * 0.8} height={s * 0.8} rx={s * 0.12} fill="#1A1D20" stroke="#24282C" />
          </pattern>
        </defs>
        <rect width="100%" height="120%" fill="url(#dtiles)" />
      </svg>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, #11131500 20%, #111315 80%)'}} />
    </AbsoluteFill>
  );
};

// ---------- small parts ----------
const Mono: React.FC<{children: React.ReactNode; color?: string; style?: React.CSSProperties}> = ({children, color = C.ink2, style}) => {
  const {u} = useStage();
  return (
    <div style={{fontFamily: MONO, fontSize: 20 * u, letterSpacing: '0.08em', textTransform: 'uppercase', color, display: 'flex', alignItems: 'center', gap: 8 * u, whiteSpace: 'nowrap', ...style}}>
      <span style={{width: 6 * u, height: 12 * u, background: color, display: 'inline-block'}} />
      {children}
    </div>
  );
};

const Cursor: React.FC<{x: number; y: number; press?: number}> = ({x, y, press = 0}) => {
  const {u} = useStage();
  const sc = 1 - 0.18 * press;
  return (
    <svg width={34 * u} height={40 * u} viewBox="0 0 34 40" style={{position: 'absolute', left: x, top: y, transform: `scale(${sc})`, transformOrigin: 'top left', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.25))', zIndex: 10}}>
      <path d="M2 2 L2 32 L10 25 L16 38 L22 35 L16 22 L28 22 Z" fill="#111" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
    </svg>
  );
};

const Photo: React.FC<{photo: string; size: number; ring?: boolean}> = ({photo, size, ring = true}) => {
  const t = useT();
  return (
    <div style={{position: 'relative', width: size, height: size, flexShrink: 0}}>
      {ring && <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(from ${t * 50}deg, ${C.pink}, ${C.blue}, ${C.green}, ${C.yellow}, ${C.pink})`}} />}
      <div style={{position: 'absolute', inset: ring ? size * 0.045 : 0, borderRadius: '50%', overflow: 'hidden', border: ring ? `${size * 0.03}px solid #fff` : undefined, background: '#ddd'}}>
        <Img src={staticFile(photo)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
    </div>
  );
};

const Card: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => {
  const {u} = useStage();
  return (
    <div style={{background: 'rgba(255,255,255,0.96)', borderRadius: 22 * u, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(20,24,28,.16), 0 ${4 * u}px ${12 * u}px rgba(20,24,28,.06)`, ...style}}>{children}</div>
  );
};

// Scene wrapper: soft zoom-through transitions
const Scene: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const t = useT();
  if (t < from - 0.01 || t > to + 0.35) return null;
  const inP = from <= 0.01 ? 1 : r(t, from, from + 0.45);
  const outP = r(t, to, to + 0.35);
  const scale = 1.04 - 0.04 * inP + 0.06 * outP;
  return <AbsoluteFill style={{opacity: Math.min(inP, 1 - outP), transform: `scale(${scale})`}}>{children}</AbsoluteFill>;
};

// minimal caption pill (for muted autoplay)
const Caption: React.FC = () => {
  const t = useT();
  const {u, V} = useStage();
  const i = STARTS.findIndex((s, k) => t >= s && t <= s + DUR[k] + 0.2);
  if (i < 0) return null;
  const o = Math.min(r(t, STARTS[i], STARTS[i] + 0.25), 1 - r(t, STARTS[i] + DUR[i], STARTS[i] + DUR[i] + 0.2));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: (V ? 150 : 48) * u, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{maxWidth: V ? 920 * u : 1400 * u, textAlign: 'center', fontFamily: BODY, fontWeight: 500, fontSize: (V ? 34 : 28) * u, lineHeight: 1.35, color: '#fff', background: 'rgba(17,19,21,0.78)', padding: `${10 * u}px ${22 * u}px`, borderRadius: 12 * u}}>
        {P.lines[i].text}
      </div>
    </div>
  );
};


// =====================================================================
//  hook — the problem: flood of chips, phrases, one focus card
// =====================================================================
// chip positions (left, top) in 1080-unit space
const POS_H: [number, number][] = [
  [90, 110], [560, 130], [1000, 100], [1460, 120], [230, 250], [760, 270], [1240, 250],
  [80, 690], [540, 670], [1000, 700], [1430, 680], [200, 830], [640, 850], [1080, 830], [1460, 850],
];
const POS_V: [number, number][] = [
  [50, 170], [560, 200], [60, 300], [540, 330], [50, 430], [580, 460], [70, 560],
  [40, 900], [560, 930], [60, 1030], [520, 1060], [50, 1160], [560, 1190], [70, 1290], [540, 1320],
];
const HookScene: React.FC<{i: number; s: HookS}> = ({i: idx, s}) => {
  const t = useT() - STARTS[idx];
  const {u, V, W, H} = useStage();
  const hw = s.words;
  const words = hw.map((w, i) => ({at: w.at, out: i < hw.length - 1 ? hw[i + 1].at - 0.1 : 99, text: w.text}));
  const fAt = hw[hw.length - 1].at;
  const focus = s.focus ? r(t, fAt, fAt + 0.68) : 0;
  const count = Math.round(interpolate(t, [hw[Math.min(1, hw.length - 1)].at, Math.max(fAt - 0.25, hw[0].at + 0.5)], [s.counterFrom ?? 0, s.counterTo ?? 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <AbsoluteFill>
      <Bg bg={s.bg ?? 'paper'} />
      {s.chips.slice(0, 15).map(([icon, h], i) => {
        const at = 0.25 + i * 0.2;
        const p = r(t, at, at + 0.5);
        const [px, py] = (V ? POS_V : POS_H)[i];
        const bx = px * u;
        const by = py * u + Math.sin((t + i) * 1.3) * 6 * u;
        const isFocus = s.focus != null && i === s.focusIndex;
        const fade = isFocus ? 0 : focus;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: bx,
              top: by,
              transform: `scale(${0.85 + 0.15 * p}) rotate(${(i % 2 ? 1 : -1) * 2}deg)`,
              opacity: p * (1 - fade * 0.92),
              filter: `blur(${fade * 5}px)`,
              background: '#fff',
              borderRadius: 12 * u,
              padding: `${16 * u}px ${24 * u}px`,
              boxShadow: `0 ${10 * u}px ${30 * u}px rgba(28,39,44,.10), 0 ${4 * u}px ${8 * u}px rgba(28,39,44,.05)`,
              fontFamily: BODY,
              fontSize: 30 * u,
              color: C.ink,
              whiteSpace: 'nowrap',
              display: isFocus && focus > 0 ? 'none' : 'flex',
              alignItems: 'center',
              gap: 12 * u,
            }}
          >
            <span>{icon}</span>
            {h}
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 60 * u, top: 60 * u, opacity: r(t, hw[Math.min(1, hw.length - 1)].at, hw[Math.min(1, hw.length - 1)].at + 0.4) * (1 - focus)}}>
        {s.counterLabel ? <Mono>{s.counterLabel}: {count}</Mono> : null}
      </div>
      {/* the one that mattered */}
      {s.focus && (
      <div style={{position: 'absolute', left: '50%', top: V ? '62%' : '66%', transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * focus})`, opacity: focus}}>
        <Card style={{padding: `${22 * u}px ${30 * u}px`, minWidth: 560 * u}}>
          <div style={{fontFamily: MONO, fontSize: 15 * u, color: C.ink3, letterSpacing: '0.08em'}}>{s.focus!.kicker}</div>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 34 * u, color: C.ink, marginTop: 6 * u}}>{s.focus!.title}</div>
          <div style={{marginTop: 14 * u, opacity: r(t, s.focus!.labelAt, s.focus!.labelAt + 0.4)}}>
            <Mono color={C.pink}>{s.focus!.label}</Mono>
          </div>
        </Card>
      </div>
      )}
      {words.map((w, i) => {
        if (t < w.at - 0.05 || t > w.out + 0.3) return null;
        const o = Math.min(r(t, w.at, w.at + 0.5), 1 - r(t, w.out, w.out + 0.3));
        return (
          <div key={i} style={{position: 'absolute', left: 0, right: 0, top: V ? '36%' : i === 2 ? '30%' : '44%', textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * 20}px)`, filter: `blur(${(1 - o) * 8}px)`}}>
            <span style={{fontFamily: SANS, fontWeight: 600, fontSize: (V ? 104 : 112) * u, letterSpacing: '-0.035em', color: C.ink, background: i < 2 ? 'rgba(245,243,240,0.9)' : 'transparent', padding: `0 ${24 * u}px`, borderRadius: 20 * u}}>
              {w.text}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};


// =====================================================================
//  Slack-style team-chat window
// =====================================================================
type ChatMsg = {at: number; who: 'you' | 'agent'; text?: string; time: string; body?: (t: number) => React.ReactNode; workFrom?: number};

const ChatWin: React.FC<{photo: string; t: number; msgs: ChatMsg[]; draft?: string; divider?: string; w: number; h: number; tilt?: number}> = ({photo, t, msgs, draft = '', divider, w, h, tilt = 0}) => {
  const {u, V} = useStage();
  const side = !V;
  const avatar = (who: 'you' | 'agent', size: number) =>
    who === 'agent' ? (
      <div style={{width: size, height: size, borderRadius: size * 0.22, overflow: 'hidden', flexShrink: 0}}>
        <Img src={staticFile(photo)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
    ) : (
      <div style={{width: size, height: size, borderRadius: size * 0.22, background: '#F59E0B', color: '#fff', display: 'grid', placeItems: 'center', fontFamily: BODY, fontWeight: 700, fontSize: size * 0.4, flexShrink: 0}}>{P.workspace.user.initials}</div>
    );
  return (
    <div style={{width: w, height: h, borderRadius: 20 * u, overflow: 'hidden', background: '#fff', display: 'flex', flexDirection: 'column', boxShadow: `0 ${40 * u}px ${100 * u}px rgba(20,24,28,.22), 0 ${6 * u}px ${16 * u}px rgba(20,24,28,.08)`, transform: `perspective(${2400 * u}px) rotateX(${tilt}deg)`}}>
      <div style={{height: 44 * u, background: '#F4F5F7', borderBottom: '1px solid #E6E8EB', display: 'flex', alignItems: 'center', gap: 8 * u, padding: `0 ${18 * u}px`, flexShrink: 0}}>
        {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{width: 13 * u, height: 13 * u, borderRadius: '50%', background: c}} />)}
        <span style={{marginLeft: 12 * u, fontFamily: BODY, fontSize: 16 * u, color: '#8A9096'}}>Slack · {P.workspace.name}</span>
      </div>
      <div style={{flex: 1, display: 'flex', minHeight: 0}}>
        {side && (
          <div style={{width: 230 * u, background: '#1C272C', padding: `${20 * u}px 0`, fontFamily: BODY, color: '#C9D1D6', flexShrink: 0}}>
            <div style={{padding: `0 ${22 * u}px ${18 * u}px`, color: '#fff', fontWeight: 700, fontSize: 21 * u}}>{P.workspace.name}</div>
            <div style={{padding: `${4 * u}px ${22 * u}px`, fontSize: 13 * u, letterSpacing: '0.1em', color: '#8C99A1'}}>CHANNELS</div>
            {['general', 'portfolio', 'research'].map((c) => <div key={c} style={{padding: `${6 * u}px ${22 * u}px`, fontSize: 18 * u}}># {c}</div>)}
            <div style={{padding: `${18 * u}px ${22 * u}px ${4 * u}px`, fontSize: 13 * u, letterSpacing: '0.1em', color: '#8C99A1'}}>DIRECT MESSAGES</div>
            <div style={{margin: `0 ${10 * u}px`, padding: `${7 * u}px ${12 * u}px`, borderRadius: 6 * u, background: C.blue, color: '#fff', display: 'flex', alignItems: 'center', gap: 10 * u, fontSize: 18 * u}}>
              {avatar('agent', 24 * u)} {P.agent.name} <span style={{width: 9 * u, height: 9 * u, borderRadius: '50%', background: C.green}} />
            </div>
          </div>
        )}
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0}}>
          <div style={{height: 60 * u, borderBottom: '1px solid #E6E8EB', display: 'flex', alignItems: 'center', gap: 12 * u, padding: `0 ${24 * u}px`, fontFamily: BODY, fontWeight: 700, fontSize: 23 * u, color: C.ink, flexShrink: 0}}>
            {avatar('agent', 30 * u)} {P.agent.name}
            <span style={{fontSize: 12 * u, fontWeight: 700, color: C.ink2, background: '#EEF0F2', borderRadius: 4 * u, padding: `${2 * u}px ${6 * u}px`}}>AGENT</span>
          </div>
          <div style={{flex: 1, position: 'relative', overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: 24 * u, right: 24 * u, top: 0, bottom: 8 * u, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end'}}>
              {divider && (
                <div style={{flexShrink: 0, display: 'flex', alignItems: 'center', gap: 14 * u, margin: `${6 * u}px 0`, fontFamily: BODY, fontWeight: 700, fontSize: 16 * u, color: C.ink3}}>
                  <div style={{flex: 1, height: 1, background: '#E6E8EB'}} />
                  {divider}
                  <div style={{flex: 1, height: 1, background: '#E6E8EB'}} />
                </div>
              )}
              {msgs.map((m, i) => {
                const isA = m.who === 'agent';
                const show = isA ? (m.workFrom ?? m.at - 0.8) : m.at;
                if (t < show) return null;
                const done = t >= m.at;
                const g = r(t, show, show + 0.4);
                const b = isA ? r(t, m.at, m.at + 0.45) : 1;
                return (
                  <div key={i} style={{flexShrink: 0, opacity: g, maxHeight: g * 120 * u + (done ? b * 900 * u : 0), overflow: 'hidden', display: 'flex', gap: 14 * u, padding: `${10 * u}px 0`}}>
                    {avatar(m.who, 46 * u)}
                    <div style={{flex: 1, minWidth: 0}}>
                      <div style={{display: 'flex', alignItems: 'center', gap: 10 * u, fontFamily: BODY}}>
                        <b style={{fontSize: 21 * u, color: C.ink}}>{isA ? P.agent.name : P.workspace.user.name}</b>
                        {isA && <span style={{fontSize: 12 * u, fontWeight: 700, color: C.ink2, background: '#EEF0F2', borderRadius: 4 * u, padding: `${2 * u}px ${6 * u}px`}}>AGENT</span>}
                        <span style={{fontSize: 16 * u, color: C.ink3}}>{m.time}</span>
                      </div>
                      {isA && (
                        <div style={{fontFamily: BODY, fontSize: 16 * u, color: C.ink3, display: 'flex', alignItems: 'center', gap: 6 * u, marginTop: 2 * u}}>
                          {done ? (
                            <><span style={{color: C.green}}>✓</span> Completed ›</>
                          ) : (
                            <><span style={{display: 'inline-block', width: 13 * u, height: 13 * u, borderRadius: '50%', border: `${2 * u}px solid #D5D9DD`, borderTopColor: C.blue, transform: `rotate(${t * 420}deg)`}} /> Working ›</>
                          )}
                        </div>
                      )}
                      {done && m.text && <div style={{fontFamily: BODY, fontSize: 24 * u, lineHeight: 1.4, color: C.ink, marginTop: 4 * u}}>{m.text}</div>}
                      {done && m.body && m.body(t)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{padding: `${6 * u}px ${24 * u}px ${20 * u}px`, flexShrink: 0}}>
            <div style={{height: 60 * u, border: `${1.5 * u}px solid ${draft ? C.blue : '#D5D9DD'}`, borderRadius: 10 * u, display: 'flex', alignItems: 'center', padding: `0 ${10 * u}px 0 ${18 * u}px`, fontFamily: BODY, fontSize: 22 * u, color: draft ? C.ink : C.ink3}}>
              <div style={{flex: 1, whiteSpace: 'nowrap', overflow: 'hidden'}}>
                {draft || `Message ${P.agent.name}`}
                {draft && <span style={{opacity: Math.floor(t * 2.4) % 2 ? 1 : 0, color: C.blue}}>|</span>}
              </div>
              <div data-send style={{width: 42 * u, height: 42 * u, borderRadius: 8 * u, background: draft ? C.blue : '#EEF0F2', color: draft ? '#fff' : C.ink3, display: 'grid', placeItems: 'center', fontSize: 20 * u}}>➤</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const winSize = (u: number, V: boolean) => (V ? {w: 800 * u, h: 660 * u, S: 1.2} : {w: 1240 * u, h: 720 * u, S: 1});

const Bg: React.FC<{bg: BgKind}> = ({bg}) => (bg === 'paper' ? <Paper /> : bg === 'dark' ? <Dark /> : <Mesh tone={bg} />);
const isDarkBg = (bg?: BgKind) => bg === 'dark';

// =====================================================================
//  chat — any conversation in the Slack-style window
// =====================================================================
const CardView: React.FC<{c: ChatCard; tt: number; msgAt: number}> = ({c, tt, msgAt}) => {
  const {u, V} = useStage();
  if (c.kind === 'bullets')
    return (
      <div style={{fontFamily: BODY, fontSize: 24 * u, lineHeight: 1.45, color: C.ink, marginTop: 4 * u}}>
        {c.intro && <div>{c.intro}</div>}
        {c.rows.map((row, i) => (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 12 * u, marginTop: 6 * u, opacity: r(tt, msgAt + 0.2 + i * 0.3, msgAt + 0.6 + i * 0.3), color: row.tone === 'grey' ? C.ink2 : C.ink}}>
            <span style={{width: 12 * u, height: 12 * u, borderRadius: '50%', background: TONE[row.tone].dot, flexShrink: 0}} />
            {row.text}
          </div>
        ))}
      </div>
    );
  if (c.kind === 'permissions')
    return (
      <div style={{marginTop: 12 * u, border: '1px solid #E6E8EB', borderRadius: 12 * u, padding: `${14 * u}px ${20 * u}px`, maxWidth: 720 * u}}>
        {c.title && <div style={{fontFamily: BODY, fontStyle: 'italic', fontSize: 20 * u, color: C.ink2}}>{c.title}</div>}
        {c.rows.map((row) => {
          const p = r(tt, row.at, row.at + 0.45);
          return (
            <div key={row.k} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: `${12 * u}px 0`, borderTop: '1px solid #EEF0F2', marginTop: 8 * u, fontFamily: BODY, fontSize: 26 * u}}>
              <span style={{color: !row.ok && p > 0.5 ? C.ink3 : C.ink, textDecoration: !row.ok && p > 0.5 ? 'line-through' : 'none'}}>{row.k}</span>
              <span style={{opacity: p, transform: `scale(${0.8 + 0.2 * p})`, fontWeight: 700, fontSize: 20 * u, color: row.ok ? '#0A8F31' : C.pink, background: row.ok ? '#E3F8E9' : '#FFE3EB', borderRadius: 999, padding: `${5 * u}px ${14 * u}px`}}>
                {row.ok ? '✓ ' : '✕ '}
                {row.v}
              </span>
            </div>
          );
        })}
        {c.footer && <div style={{opacity: r(tt, c.footer.at, c.footer.at + 0.4), fontFamily: BODY, fontWeight: 700, fontSize: 22 * u, color: C.ink, marginTop: 8 * u}}>{c.footer.text}</div>}
      </div>
    );
  const active = c.rows.reduce((a, row, i) => (tt >= row.at ? i : a), -1);
  return (
    <div>
      {c.title && <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 24 * u, color: C.ink, marginTop: 4 * u}}>{c.title}</div>}
      <div style={{marginTop: 10 * u, border: '1px solid #E6E8EB', borderRadius: 12 * u, padding: `${8 * u}px ${12 * u}px`}}>
        {c.rows.map((row, i) => {
          const p = r(tt, row.at, row.at + 0.45);
          const tn = TONE[row.tone];
          return (
            <div key={i} style={{opacity: p, transform: `translateX(${(1 - p) * 24}px)`, display: 'flex', alignItems: 'center', gap: 14 * u, padding: `${13 * u}px ${12 * u}px`, borderRadius: 10 * u, background: i === active && tn.bg ? tn.bg : 'transparent', fontFamily: BODY, fontSize: (V ? 25 : 26) * u, color: row.tone === 'grey' ? C.ink2 : C.ink}}>
              <span style={{width: 14 * u, height: 14 * u, borderRadius: '50%', background: tn.dot, flexShrink: 0}} />
              <span style={{flex: 1}}>{row.text}</span>
              {row.tag && <span style={{fontFamily: MONO, fontSize: 13 * u, color: tn.tag, letterSpacing: '0.08em'}}>{row.tag}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ChatScene: React.FC<{i: number; s: ChatS; photo: string}> = ({i: idx, s, photo}) => {
  const t = useT() - STARTS[idx];
  const {u, V, W, H} = useStage();
  const hasHead = !!s.headline;
  const S = V ? 1.2 : 1;
  const w = V ? 800 * u : 1240 * u;
  const h = V ? (hasHead ? 700 : 660) * u : (hasHead ? 640 : 720) * u;
  const left = (W - w * S) / 2;
  const top = hasHead ? (V ? 400 : 190) * u : (H - h * S) / 2 - (V ? 40 * u : 0);
  // the user's typed message (if any) drives the composer and cursor
  const typedMsg = s.messages.find((m) => m.from === 'user' && m.typed && m.text);
  const sendAt = typedMsg ? typedMsg.at : -99;
  const typeFrom = Math.max(0.15, sendAt - 1.6);
  const draft = typedMsg && t < sendAt && t > typeFrom - 0.05 ? typedMsg.text!.slice(0, Math.floor(interpolate(t, [typeFrom, sendAt - 0.25], [0, typedMsg.text!.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))) : '';
  const sendX = left + (w - 60 * u) * S;
  const sendY = top + (h - 54 * u) * S;
  const cp = r(t, sendAt - 0.9, sendAt - 0.15);
  const press = r(t, sendAt - 0.1, sendAt) * (1 - r(t, sendAt + 0.05, sendAt + 0.25));
  const msgs: ChatMsg[] = s.messages.map((m, k) => {
    const prevUser = s.messages.slice(0, k).reverse().find((x) => x.from === 'user');
    return {
      at: m.at,
      who: m.from === 'agent' ? 'agent' : 'you',
      text: m.text,
      time: m.time,
      workFrom: m.from === 'agent' ? Math.max(m.at - 0.8, prevUser ? prevUser.at + 0.2 : -99) : undefined,
      body: m.card ? (tt: number) => <CardView c={m.card!} tt={tt} msgAt={m.at} /> : undefined,
    };
  });
  return (
    <AbsoluteFill>
      <Bg bg={s.bg ?? 'blue'} />
      {hasHead && (
        <div style={{position: 'absolute', left: 0, right: 0, top: (V ? 170 : 56) * u, textAlign: 'center', ...rise(t, 0.2)}}>
          <div style={{fontFamily: SANS, fontWeight: 600, fontSize: (V ? 80 : 66) * u, letterSpacing: '-0.03em', color: isDarkBg(s.bg) ? '#fff' : C.ink, lineHeight: 1.08}}>
            {s.headline}
            {s.headlineMuted ? (V ? <br /> : ' ') : null}
            {s.headlineMuted && <span style={{color: C.ink3}}>{s.headlineMuted}</span>}
          </div>
        </div>
      )}
      <div style={{position: 'absolute', left, top, transformOrigin: 'top left', transform: `scale(${S * (1 + 0.025 * r(t, 0, 5))})`, ...rise(t, 0, 40)}}>
        <ChatWin photo={photo} t={t} msgs={msgs} draft={draft} divider={s.divider} w={w} h={h} tilt={hasHead ? 0 : 4 * (1 - r(t, 0, 1))} />
      </div>
      {typedMsg && <Cursor x={interpolate(cp, [0, 1], [sendX + 200 * u, sendX])} y={interpolate(cp, [0, 1], [sendY + 180 * u, sendY])} press={press} />}
    </AbsoluteFill>
  );
};

// =====================================================================
//  intro — "Hi, I'm (photo) <agent>"
// =====================================================================
const IntroScene: React.FC<{i: number; s: IntroS; photo: string}> = ({i: idx, s, photo}) => {
  const t = useT() - STARTS[idx];
  const {u, V} = useStage();
  const orb = r(t, 0.25, 0.9);
  const spots = [
    {at: 1.9, x: V ? '8%' : '12%', y: V ? '22%' : '20%'},
    {at: 2.3, x: V ? '56%' : '70%', y: V ? '26%' : '24%'},
    {at: 2.7, x: V ? '10%' : '14%', y: V ? '74%' : '78%'},
    {at: 3.1, x: V ? '54%' : '68%', y: V ? '78%' : '74%'},
  ];
  const ink = isDarkBg(s.bg) ? '#fff' : C.ink;
  return (
    <AbsoluteFill>
      <Bg bg={s.bg ?? 'paper'} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', textAlign: 'center'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 28 * u, fontFamily: SANS, fontWeight: 600, fontSize: (V ? 120 : 132) * u, letterSpacing: '-0.035em', color: ink}}>
          <span style={rise(t, 0)}>{s.greeting}</span>
          <div style={{transform: `scale(${orb})`, opacity: orb}}>
            <Photo photo={photo} size={(V ? 190 : 200) * u} />
          </div>
          <span style={rise(t, 0.7)}>{P.agent.firstName}</span>
        </div>
        <div style={{...rise(t, 0.9), fontFamily: BODY, fontSize: (V ? 40 : 38) * u, color: isDarkBg(s.bg) ? '#AEB6BD' : C.ink2, marginTop: 18 * u}}>{s.subtitle}</div>
        {s.chips && s.chips.length > 0 && (
          <div style={{...rise(t, 1.4), marginTop: 26 * u, display: 'flex', gap: 12 * u, flexWrap: 'wrap', justifyContent: 'center'}}>
            {s.chips.map((x) => (
              <span key={x} style={{fontFamily: BODY, fontSize: 22 * u, color: C.ink, border: `1.5px solid ${C.line}`, background: '#fff', borderRadius: 999, padding: `${8 * u}px ${18 * u}px`}}>{x}</span>
            ))}
          </div>
        )}
      </AbsoluteFill>
      {(s.labels ?? []).slice(0, 4).map((text, k) => (
        <div key={text} style={{position: 'absolute', left: spots[k].x, top: spots[k].y, ...rise(t, spots[k].at, 12)}}>
          <Mono color={isDarkBg(s.bg) ? '#AEB6BD' : C.ink2}>{text}</Mono>
        </div>
      ))}
    </AbsoluteFill>
  );
};

// =====================================================================
//  statement — big kinetic text, one phrase after another
// =====================================================================
const StatementScene: React.FC<{i: number; s: StatementS}> = ({i: idx, s}) => {
  const t = useT() - STARTS[idx];
  const {u, V} = useStage();
  const dark = isDarkBg(s.bg);
  return (
    <AbsoluteFill>
      <Bg bg={s.bg ?? 'paper'} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', textAlign: 'center', padding: `0 ${(V ? 70 : 160) * u}px ${(V ? 160 : 40) * u}px`}}>
        {s.label && <div style={{...rise(t, 0, 10), marginBottom: 30 * u}}><Mono color={dark ? '#AEB6BD' : C.ink2}>{s.label}</Mono></div>}
        {s.lines.map((ln, k) => (
          <div key={k} style={{...rise(t, ln.at), fontFamily: SANS, fontWeight: 600, fontSize: (V ? 92 : 100) * u, letterSpacing: '-0.035em', lineHeight: 1.08, color: ln.accent ? (dark ? '#8FB6FF' : C.blue) : dark ? '#fff' : C.ink, textWrap: 'balance'} as React.CSSProperties}>
            {ln.text}
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =====================================================================
//  steps — how it works, 2-4 numbered cards
// =====================================================================
const StepsScene: React.FC<{i: number; s: StepsS}> = ({i: idx, s}) => {
  const t = useT() - STARTS[idx];
  const {u, V} = useStage();
  const dark = isDarkBg(s.bg);
  return (
    <AbsoluteFill>
      <Bg bg={s.bg ?? 'paper'} />
      <div style={{position: 'absolute', left: 0, right: 0, top: (V ? 200 : 90) * u, textAlign: 'center', padding: `0 ${60 * u}px`, ...rise(t, 0.1)}}>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: (V ? 80 : 70) * u, letterSpacing: '-0.03em', color: dark ? '#fff' : C.ink, lineHeight: 1.08, textWrap: 'balance'} as React.CSSProperties}>{s.headline}</div>
      </div>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingTop: (V ? 160 : 150) * u}}>
        <div style={{display: 'flex', flexDirection: V ? 'column' : 'row', gap: (V ? 26 : 30) * u, alignItems: 'stretch'}}>
          {s.steps.slice(0, 4).map((st, k) => {
            const p = r(t, st.at, st.at + 0.5);
            return (
              <div key={k} style={{opacity: p, transform: `translateY(${(1 - p) * 30}px) scale(${0.96 + 0.04 * p})`}}>
                <Card style={{width: (V ? 880 : 400) * u, padding: `${26 * u}px ${28 * u}px`, display: 'flex', flexDirection: V ? 'row' : 'column', gap: 18 * u, alignItems: V ? 'center' : 'flex-start'}}>
                  <div style={{width: 64 * u, height: 64 * u, borderRadius: 16 * u, background: '#F1F4F8', display: 'grid', placeItems: 'center', fontSize: 34 * u, flexShrink: 0}}>{st.icon}</div>
                  <div>
                    <Mono color={C.ink3}>Step {k + 1}</Mono>
                    <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 32 * u, color: C.ink, marginTop: 6 * u}}>{st.title}</div>
                    <div style={{fontFamily: BODY, fontSize: 23 * u, color: C.ink2, marginTop: 6 * u, lineHeight: 1.4}}>{st.text}</div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =====================================================================
//  beforeafter — the old way vs. with the agent
// =====================================================================
const BeforeAfterScene: React.FC<{i: number; s: BeforeAfterS}> = ({i: idx, s}) => {
  const t = useT() - STARTS[idx];
  const {u, V} = useStage();
  const sw = r(t, s.switchAt, s.switchAt + 0.6);
  const col = (title: string, items: string[], good: boolean, at: number, dim: number) => (
    <div style={{opacity: r(t, at, at + 0.5) * (1 - 0.55 * dim), transform: `scale(${1 - 0.04 * dim})`, filter: `grayscale(${dim})`}}>
      <Card style={{width: (V ? 880 : 640) * u, padding: `${26 * u}px ${30 * u}px`, borderTop: `${6 * u}px solid ${good ? C.green : C.pink}`}}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 36 * u, color: C.ink}}>{title}</div>
        {items.slice(0, 4).map((it, k) => (
          <div key={k} style={{display: 'flex', gap: 14 * u, alignItems: 'center', marginTop: 16 * u, fontFamily: BODY, fontSize: 26 * u, color: C.ink, opacity: r(t, at + 0.3 + k * 0.25, at + 0.7 + k * 0.25)}}>
            <span style={{fontWeight: 700, color: good ? '#0A8F31' : C.pink}}>{good ? '✓' : '✕'}</span>
            {it}
          </div>
        ))}
      </Card>
    </div>
  );
  return (
    <AbsoluteFill>
      <Bg bg={s.bg ?? 'paper'} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: V ? 'column' : 'row', gap: 40 * u, paddingBottom: (V ? 120 : 40) * u}}>
        {col(s.before.title, s.before.items, false, 0.1, sw)}
        {col(s.after.title, s.after.items, true, s.switchAt, 0)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =====================================================================
//  proof — dark data scene
// =====================================================================
const ProofScene: React.FC<{i: number; s: ProofS}> = ({i: idx, s}) => {
  const t = useT() - STARTS[idx];
  const {u, V} = useStage();
  const bars = s.chart.bars.slice(0, 5);
  const pf = s;
  const tiles = [
    {at: 0.3, x: V ? '6%' : '8%', y: V ? '14%' : '12%', el: <><Mono color="#8A939B">{pf.chart.label}</Mono><div style={{display: 'flex', alignItems: 'flex-end', gap: 10 * u, height: 110 * u, marginTop: 14 * u}}>{bars.map((b, i) => <div key={i} style={{width: 30 * u, height: `${b * r(t, 0.5 + i * 0.1, 1 + i * 0.1)}%`, background: i === bars.length - 1 ? C.blue : '#3A4250', borderRadius: 4 * u}} />)}</div><div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 12 * u, color: '#6B747C', marginTop: 6 * u}}><span>{pf.chart.from}</span><span>{pf.chart.to}</span></div></>},
    {at: 0.6, x: V ? '56%' : '70%', y: V ? '16%' : '14%', el: <><Mono color="#8A939B">{pf.statA.label}</Mono><div style={{fontFamily: SANS, fontWeight: 600, fontSize: 52 * u, color: '#fff', marginTop: 8 * u}}>{pf.statA.value}</div><div style={{fontFamily: BODY, fontSize: 18 * u, color: '#8A939B'}}>{pf.statA.sub}</div></>},
    {at: 0.9, x: V ? '6%' : '9%', y: V ? '70%' : '66%', el: <><Mono color="#8A939B">{pf.sources.label}</Mono>{pf.sources.items.slice(0, 3).map((s) => <div key={s} style={{fontFamily: BODY, fontSize: 20 * u, color: '#DDE2E6', marginTop: 10 * u}}>↗ {s}</div>)}</>},
    {at: 1.2, x: V ? '56%' : '72%', y: V ? '72%' : '64%', el: <><Mono color="#8A939B">{pf.statB.label}</Mono><div style={{fontFamily: SANS, fontWeight: 600, fontSize: 52 * u, color: '#fff', marginTop: 8 * u}}>{pf.statB.value}</div><div style={{fontFamily: BODY, fontSize: 18 * u, color: '#5EE38A'}}>{pf.statB.sub}</div></>},
  ];
  return (
    <AbsoluteFill>
      <Dark />
      {tiles.map((tile, i) => (
        <div key={i} style={{position: 'absolute', left: tile.x, top: tile.y, ...rise(t, tile.at, 30)}}>
          <div style={{background: '#1B1F23', border: '1px solid #2A3036', borderRadius: 18 * u, padding: `${20 * u}px ${24 * u}px`, minWidth: 250 * u}}>{tile.el}</div>
        </div>
      ))}
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
        <div style={{...rise(t, 0.1), fontFamily: SANS, fontWeight: 600, fontSize: (V ? 92 : 96) * u, letterSpacing: '-0.035em', color: '#fff', lineHeight: 1.05}}>
          {pf.headline}
          <br />
          <span style={{color: '#8FB6FF'}}>{pf.headlineAccent}</span>
        </div>
        <div style={{...rise(t, 0.7), marginTop: 22 * u}}>
          <Mono color="#AEB6BD">{pf.sub}</Mono>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =====================================================================
//  cta + end card
// =====================================================================
const CtaScene: React.FC<{i: number; s: CtaS; site: string}> = ({i: idx, s, site}) => {
  const t = useT() - STARTS[idx];
  const {u, V, W, H} = useStage();
  const k = DUR[6] / 5.4;
  const btnAt = s.buttonAt;
  const cp = r(t, btnAt + 0.4, btnAt + 1.4);
  const pressAt = btnAt + 1.5;
  const press = r(t, pressAt, pressAt + 0.1) * (1 - r(t, pressAt + 0.15, pressAt + 0.35));
  const pressed = t > pressAt;
  const bx = W / 2 + 150 * u;
  const by = H * (V ? 0.53 : 0.56) + 10 * u;
  return (
    <AbsoluteFill>
      <Bg bg={s.bg ?? 'warm'} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', paddingBottom: V ? 120 * u : 30 * u}}>
        <div style={{...rise(t, 0), fontFamily: SANS, fontWeight: 600, fontSize: (V ? 92 : 100) * u, letterSpacing: '-0.035em', color: C.ink, textAlign: 'center', lineHeight: 1.05, maxWidth: (V ? 940 : 1600) * u, textWrap: 'balance'} as React.CSSProperties}>
          {s.headline}
        </div>
        <div style={{...rise(t, btnAt), marginTop: 46 * u}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14 * u, background: pressed ? C.blue : C.ink, color: '#fff', borderRadius: 999, padding: `${22 * u}px ${40 * u}px`, fontFamily: BODY, fontWeight: 700, fontSize: 34 * u, boxShadow: '0 20px 50px rgba(20,24,28,.25)', transform: `scale(${1 - press * 0.06})`}}>
            {s.button}
          </div>
        </div>
        <div style={{...rise(t, btnAt + 0.3), marginTop: 26 * u, fontFamily: SANS, fontWeight: 700, fontSize: 40 * u, color: C.ink}}>{site}</div>
      </AbsoluteFill>
      <Cursor x={interpolate(cp, [0, 1], [W * 0.85, bx])} y={interpolate(cp, [0, 1], [H * 0.95, by])} press={press} />
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{photo: string; site: string}> = ({photo, site}) => {
  const t = useT() - END_AT;
  const {u, V} = useStage();
  return (
    <AbsoluteFill>
      <Paper />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22 * u, ...rise(t, 0.1)}}>
          <Photo photo={photo} size={150 * u} />
          <div>
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 84 * u, color: C.ink, letterSpacing: '-0.03em'}}>{P.agent.name}</div>
            <div style={{fontFamily: BODY, fontSize: 32 * u, color: C.ink2}}>{P.agent.byline}</div>
          </div>
        </div>
        <div style={{...rise(t, 0.5), marginTop: 34 * u, fontFamily: SANS, fontWeight: 700, fontSize: 56 * u, color: C.blue}}>{site}</div>
        <div style={{...rise(t, 0.9), position: 'absolute', bottom: (V ? 140 : 60) * u}}>
          <Mono color={C.ink3}>{P.end.disclaimer}</Mono>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =====================================================================
const renderScene = (s: SceneSpec, i: number, photo: string, site: string) => {
  switch (s.type) {
    case 'hook': return <HookScene i={i} s={s} />;
    case 'chat': return <ChatScene i={i} s={s} photo={photo} />;
    case 'intro': return <IntroScene i={i} s={s} photo={photo} />;
    case 'statement': return <StatementScene i={i} s={s} />;
    case 'steps': return <StepsScene i={i} s={s} />;
    case 'beforeafter': return <BeforeAfterScene i={i} s={s} />;
    case 'proof': return <ProofScene i={i} s={s} />;
    case 'cta': return <CtaScene i={i} s={s} site={site} />;
    default: return null;
  }
};

export const AgentVideo: React.FC<VideoProps> = (props) => {
  P = props;
  ({DUR, STARTS, END_AT} = timeline(props));
  const photo = props.agent.photo;
  const site = props.agent.site;
  const n = props.scenes.length;
  const sEnd = (i: number) => (i < n - 1 ? STARTS[i + 1] - 0.25 : END_AT);
  return (
    <AbsoluteFill style={{background: C.paper}}>
      {props.scenes.map((s, i) => (
        <Scene key={i} from={i === 0 ? 0 : sEnd(i - 1)} to={sEnd(i)}>
          {renderScene(s, i, photo, site)}
        </Scene>
      ))}
      <Scene from={END_AT} to={999}><EndCard photo={photo} site={site} /></Scene>
      <Caption />
      {props.voice &&
        props.lines.map((l, i) => (
          <Sequence key={i} from={Math.round(STARTS[i] * AD_FPS)} durationInFrames={Math.round((l.dur + 0.3) * AD_FPS)}>
            <Audio src={staticFile(l.file)} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
