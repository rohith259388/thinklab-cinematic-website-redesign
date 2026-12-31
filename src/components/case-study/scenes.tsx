import type { ReactNode } from 'react';
import { logoMark, markShape } from '@/lib/logo-marks';

/**
 * A drawing for each piece of work, with the client's own logo in it: a website, a search result, a
 * post, a parcel… They are sketches of the kind of work, so they carry no figures and no made-up copy.
 */
type Client = { name: string; image: string };
type Scene = (c: Client) => ReactNode;

const PAPER = '#fcfcf7', LILAC = '#c5b0ff', VIOLET = '#644be2', INK = '#20211f', SOFT = '#dedaea', PALE = '#efecf7';

/** The logo on a tile of its own colour. */
function Logo({ image, x, y, w, h, r = 12, pad = 0.14 }: Client & { x: number; y: number; w: number; h: number; r?: number; pad?: number }) {
  const mark = logoMark(image);
  const [l, t, rt, b] = mark?.box ?? [0, 0, 1, 1], W = mark?.w ?? 100, H = mark?.h ?? 100, shape = mark ? markShape(mark) : 1;
  const room = Math.min(w, h) * pad * 2, iw = Math.min(w - room, (h - room) * shape), ih = iw / shape;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={mark?.bg ?? '#fff'} stroke={mark?.bg ? 'none' : SOFT} />
      <svg x={x + (w - iw) / 2} y={y + (h - ih) / 2} width={iw} height={ih} viewBox={`${l * W} ${t * H} ${(rt - l) * W} ${(b - t) * H}`}>
        <image href={image} width={W} height={H} />
      </svg>
    </g>
  );
}
const Card = ({ x, y, w, h, r = 18, fill = PAPER }: { x: number; y: number; w: number; h: number; r?: number; fill?: string }) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />;
const Line = ({ x, y, w, h = 9, fill = SOFT }: { x: number; y: number; w: number; h?: number; fill?: string }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />;
const Tick = ({ x, y, r = 17 }: { x: number; y: number; r?: number }) => (
  <g><circle cx={x} cy={y} r={r} fill={VIOLET} /><path d={`M${x - r * 0.42} ${y}l${r * 0.3} ${r * 0.32} ${r * 0.56}-${r * 0.62}`} fill="none" stroke="#fff" strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" /></g>
);
const Heart = ({ x, y, s = 1, fill = LILAC }: { x: number; y: number; s?: number; fill?: string }) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 9C-12-2-9-13 0-7 9-13 12-2 0 9Z" fill={fill} />;
const Dots = ({ x, y }: { x: number; y: number }) => <g fill={SOFT}><circle cx={x} cy={y} r="5" /><circle cx={x + 16} cy={y} r="5" /><circle cx={x + 32} cy={y} r="5" /></g>;
const Name = ({ x, y, size = 20, children, fill = INK }: { x: number; y: number; size?: number; children: string; fill?: string }) => <text x={x} y={y} fontSize={size} fill={fill} letterSpacing="-.02em">{children}</text>;
const short = (s: string) => (s.length > 24 ? `${s.slice(0, 23)}…` : s);

const SCENES = {
  site: (c) => (
    <>
      <g data-f="1"><Card x={50} y={36} w={440} h={326} /><Dots x={76} y={60} /><Line x={170} y={51} w={210} h={18} fill={PALE} /><Logo {...c} x={66} y={84} w={408} h={150} pad={0.16} /><Line x={66} y={254} w={190} h={14} fill={INK} /><Line x={66} y={280} w={150} /><Line x={66} y={296} w={116} /><Line x={66} y={322} w={92} h={24} fill={VIOLET} /><rect x={286} y={254} width={88} height={92} rx={10} fill={PALE} /><rect x={386} y={254} width={88} height={92} rx={10} fill={LILAC} /></g>
      <path data-f="2" d="M440 300l46 18-19 9-9 20Z" fill={INK} stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
  devices: (c) => (
    <>
      <g data-f="1"><rect x={40} y={52} width={400} height={256} rx={18} fill="#2b2440" /><Card x={52} y={64} w={376} h={232} r={8} /><Logo {...c} x={66} y={78} w={348} h={134} r={8} /><Line x={66} y={228} w={150} h={12} fill={INK} /><Line x={66} y={252} w={210} /><Line x={66} y={270} w={170} /><path d="M12 308h456l-22 24H34Z" fill="#3b3355" /></g>
      <g data-f="2"><rect x={398} y={128} width={126} height={242} rx={24} fill="#0c0918" stroke={LILAC} strokeWidth="3" /><Card x={407} y={138} w={108} h={222} r={16} /><Logo {...c} x={415} y={152} w={92} h={74} r={8} /><Line x={417} y={242} w={70} h={10} fill={INK} /><Line x={417} y={262} w={86} h={7} /><Line x={417} y={276} w={64} h={7} /><Line x={417} y={300} w={88} h={24} fill={VIOLET} /></g>
    </>
  ),
  search: (c) => (
    <>
      <g data-f="1"><Card x={56} y={50} w={448} h={64} r={32} /><circle cx={92} cy={80} r={10} fill="none" stroke={VIOLET} strokeWidth="4" /><path d="m99 88 8 8" stroke={VIOLET} strokeWidth="4" strokeLinecap="round" /><Name x={122} y={89} size={23}>{short(c.name)}</Name><circle cx={472} cy={82} r={19} fill={LILAC} /></g>
      <g data-f="2"><Card x={56} y={136} w={448} h={126} /><Logo {...c} x={76} y={154} w={90} h={90} pad={0.1} /><Name x={186} y={182} size={24} fill={VIOLET}>{short(c.name)}</Name><Line x={186} y={200} w={276} /><Line x={186} y={218} w={230} /><Line x={186} y={236} w={150} /></g>
      <g data-f="3" opacity=".42"><Card x={56} y={282} w={448} h={78} /><Line x={80} y={304} w={170} h={12} /><Line x={80} y={328} w={330} /></g>
    </>
  ),
  ads: (c) => (
    <>
      <g data-f="1"><path d="M150 268v104M390 268v104" stroke="#3b3355" strokeWidth="14" /><path d="M160 62V34M270 62V34M380 62V34" stroke="#3b3355" strokeWidth="6" /><path d="M140 28h40l-6 14h-28ZM250 28h40l-6 14h-28ZM360 28h40l-6 14h-28Z" fill={LILAC} /><rect x={48} y={58} width={444} height={216} rx={18} fill={VIOLET} /><Logo {...c} x={62} y={72} w={416} h={188} pad={0.18} /></g>
      <g data-f="2"><Card x={350} y={238} w={176} h={128} /><rect x={364} y={252} width={40} height={24} rx={8} fill={LILAC} /><Name x={372} y={270} size={16}>Ad</Name><Line x={414} y={260} w={90} h={9} fill={INK} /><Line x={364} y={290} w={146} h={8} /><Line x={364} y={306} w={110} h={8} /><Line x={364} y={328} w={74} h={22} fill={VIOLET} /></g>
    </>
  ),
  social: (c) => (
    <>
      <g data-f="1"><rect x={176} y={14} width={208} height={392} rx={36} fill="#0c0918" stroke={LILAC} strokeWidth="3" /><Card x={187} y={25} w={186} h={370} r={27} /><Logo {...c} x={202} y={46} w={38} h={38} r={19} pad={0.16} /><Name x={250} y={71} size={16}>{c.name.length > 14 ? `${c.name.slice(0, 13)}…` : c.name}</Name><Logo {...c} x={187} y={98} w={186} h={186} r={0} pad={0.12} /><Heart x={214} y={312} s={1.2} fill={VIOLET} /><path d="M240 303h22a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-12l-8 7v-7a6 6 0 0 1-6-6v-8a6 6 0 0 1 4-6Z" fill="none" stroke={INK} strokeWidth="3" /><Line x={204} y={344} w={140} /><Line x={204} y={360} w={104} /></g>
      <g data-f="2"><Card x={40} y={112} w={118} h={62} r={31} /><circle cx={72} cy={143} r={18} fill={LILAC} /><Line x={98} y={132} w={42} h={8} /><Line x={98} y={146} w={30} h={8} /></g>
      <g data-f="3"><Heart x={440} y={134} s={3.2} /><Heart x={482} y={214} s={2} fill={VIOLET} /><Card x={404} y={272} w={118} h={62} r={31} fill={VIOLET} /><circle cx={436} cy={303} r={18} fill={PAPER} /><Line x={462} y={292} w={42} h={8} fill={LILAC} /><Line x={462} y={306} w={30} h={8} fill={LILAC} /></g>
    </>
  ),
  reel: (c) => (
    <>
      <g data-f="3" opacity=".5"><Card x={42} y={90} w={150} h={236} fill="#3b3355" /><Card x={368} y={90} w={150} h={236} fill="#3b3355" /></g>
      <g data-f="1"><rect x={164} y={26} width={232} height={368} rx={28} fill={VIOLET} /><Logo {...c} x={176} y={38} w={208} h={344} r={18} pad={0.12} /><circle cx={280} cy={316} r={34} fill={INK} /><path d="M270 298v36l30-18Z" fill="#fff" /></g>
      <g data-f="2"><Card x={74} y={346} w={412} h={46} r={23} /><Line x={98} y={365} w={364} h={8} /><Line x={98} y={365} w={150} h={8} fill={VIOLET} /><circle cx={248} cy={369} r={10} fill={VIOLET} /></g>
    </>
  ),
  brand: (c) => (
    <>
      <g data-f="3"><Card x={226} y={26} w={206} h={280} r={8} /><Logo {...c} x={246} y={46} w={96} h={56} r={4} pad={0.08} /><Line x={246} y={128} w={160} /><Line x={246} y={146} w={140} /><Line x={246} y={164} w={156} /><Line x={246} y={182} w={98} /><Line x={246} y={268} w={60} fill={VIOLET} /></g>
      <g data-f="1"><path d="M104 128c0-62 84-62 84 0" fill="none" stroke={LILAC} strokeWidth="8" /><path d="M44 122h204l14 240H30Z" fill={VIOLET} /><Logo {...c} x={60} y={176} w={172} h={128} pad={0.14} /></g>
      <g data-f="2"><g transform="rotate(-7 410 320)"><Logo {...c} x={306} y={248} w={214} h={126} pad={0.2} /><rect x={306} y={362} width={214} height={12} rx={6} fill={LILAC} /></g></g>
    </>
  ),
  shop: (c) => (
    <>
      <g data-f="1"><Card x={50} y={30} w={420} h={346} /><Logo {...c} x={68} y={46} w={120} h={54} r={8} pad={0.1} /><Line x={330} y={66} w={50} /><Line x={394} y={66} w={50} />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${68 + i * 130} 118)`}><rect width={120} height={136} rx={12} fill={i === 1 ? LILAC : PALE} /><path d="m60 34 34 17v38l-34 17-34-17V51Z" fill={PAPER} /><path d="m26 51 34 17 34-17M60 68v38" fill="none" stroke={VIOLET} strokeWidth="3" strokeLinejoin="round" /><Line x={8} y={148} w={84} h={10} fill={INK} /><Line x={8} y={168} w={52} /><Line x={8} y={196} w={76} h={26} fill={i === 1 ? VIOLET : SOFT} /></g>)}</g>
      <g data-f="2"><circle cx={474} cy={92} r={46} fill={VIOLET} /><path d="M452 74h8l7 30h24l6-22h-34" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><circle cx={470} cy={114} r={4.5} fill="#fff" /><circle cx={488} cy={114} r={4.5} fill="#fff" /></g>
    </>
  ),
  pay: (c) => (
    <>
      <g data-f="1"><path d="M276 28h200v344l-20-14-20 14-20-14-20 14-20-14-20 14-20-14-20 14-20-14-20 14Z" fill={PAPER} /><Logo {...c} x={296} y={48} w={160} h={82} r={8} /><Line x={296} y={152} w={96} /><Line x={426} y={152} w={30} /><Line x={296} y={176} w={76} /><Line x={426} y={176} w={30} /><Line x={296} y={200} w={110} /><Line x={426} y={200} w={30} /><path d="M296 228h160" stroke={SOFT} strokeWidth="2" strokeDasharray="6 6" /><Line x={296} y={246} w={60} h={13} fill={INK} /><Line x={410} y={246} w={46} h={13} fill={INK} /><Line x={296} y={284} w={160} h={34} fill={VIOLET} /></g>
      <g data-f="2"><g transform="rotate(-9 180 220)"><rect x={44} y={138} width={270} height={168} rx={20} fill={LILAC} /><rect x={44} y={168} width={270} height={30} fill={INK} /><rect x={66} y={224} width={46} height={34} rx={7} fill={PAPER} /><Line x={66} y={274} w={130} fill={VIOLET} /></g></g>
      <g data-f="3"><Tick x={474} y={330} r={30} /></g>
    </>
  ),
  parcel: (c) => (
    <>
      <path d="M60 350C150 390 190 300 280 340s150 20 216-250" fill="none" stroke={LILAC} strokeWidth="5" strokeDasharray="3 15" strokeLinecap="round" />
      <g data-f="1"><path d="m250 60 176 62v182l-176 70L74 304V122Z" fill="#a98cf5" /><path d="m74 122 176 66v186L74 304Z" fill={LILAC} /><path d="m426 122-176 66v186l176-70Z" fill="#8f74e6" /><path d="m162 91 176 66v44l-34 13v-44L128 104Z" fill={PAPER} opacity=".85" /><g transform="matrix(1 .375 0 1 0 0)"><Logo {...c} x={96} y={124} w={132} h={106} r={8} /></g></g>
      <g data-f="2"><path d="M496 26c30 0 48 22 48 47 0 34-48 77-48 77s-48-43-48-77c0-25 18-47 48-47Z" fill={VIOLET} /><circle cx={496} cy={73} r={18} fill={PAPER} /></g>
    </>
  ),
  photo: (c) => (
    <>
      <g data-f="1"><Card x={70} y={52} w={420} h={300} /><path d="M70 280h420v54a18 18 0 0 1-18 18H88a18 18 0 0 1-18-18Z" fill={PALE} /><ellipse cx={280} cy={304} rx={120} ry={13} fill={SOFT} /><Logo {...c} x={176} y={104} w={208} h={196} r={14} /></g>
      <g data-f="2" fill="none" stroke={VIOLET} strokeWidth="7" strokeLinecap="round"><path d="M40 76V32h46M474 32h46v44M520 328v44h-46M86 372H40v-44" /><circle cx={280} cy={202} r={14} stroke={LILAC} strokeWidth="4" /><path d="M280 176v12M280 216v12M254 202h12M294 202h12" stroke={LILAC} strokeWidth="4" /></g>
      <circle data-f="3" cx={456} cy={86} r={9} fill={VIOLET} />
    </>
  ),
  edit: (c) => (
    <>
      <defs><pattern id="cs-check" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#fff" /><path d="M0 0h12v12H0zM12 12h12v12H12z" fill={SOFT} /></pattern></defs>
      <g data-f="1"><Card x={60} y={40} w={440} h={322} /><rect x={76} y={56} width={204} height={290} rx={10} fill={LILAC} /><rect x={280} y={56} width={204} height={290} rx={10} fill="url(#cs-check)" /><Logo {...c} x={172} y={104} w={216} h={194} r={14} /><path d="M280 40v322" stroke={VIOLET} strokeWidth="5" /><circle cx={280} cy={326} r={22} fill={VIOLET} /><path d="m273 317-9 9 9 9M287 317l9 9-9 9" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></g>
      <g data-f="2"><Card x={428} y={96} w={58} h={176} r={29} fill={INK} /><circle cx={457} cy={128} r={12} fill={LILAC} /><circle cx={457} cy={164} r={12} fill={VIOLET} /><circle cx={457} cy={200} r={12} fill={PAPER} /><path d="M449 236h16M457 228v16" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g>
    </>
  ),
  plan: (c) => (
    <>
      <g data-f="3" fill="none" stroke={LILAC} strokeWidth="3"><circle cx={280} cy={208} r={186} opacity=".35" /><circle cx={280} cy={208} r={136} opacity=".6" strokeDasharray="4 12" strokeLinecap="round" /></g>
      <g data-f="1"><circle cx={280} cy={208} r={98} fill={VIOLET} /><Logo {...c} x={196} y={124} w={168} h={168} r={84} pad={0.2} /></g>
      <g data-f="2"><Card x={34} y={66} w={138} h={62} r={31} /><Tick x={66} y={97} /><Line x={94} y={86} w={56} h={8} /><Line x={94} y={100} w={38} h={8} /><Card x={394} y={52} w={138} h={62} r={31} /><Tick x={426} y={83} /><Line x={454} y={72} w={56} h={8} /><Line x={454} y={86} w={38} h={8} /><Card x={392} y={300} w={138} h={62} r={31} fill={LILAC} /><Tick x={424} y={331} /><Line x={452} y={320} w={56} h={8} fill={PAPER} /><Line x={452} y={334} w={38} h={8} fill={PAPER} /></g>
    </>
  ),
  lead: (c) => (
    <>
      <g data-f="1"><Card x={70} y={26} w={270} h={362} /><Logo {...c} x={90} y={46} w={230} h={92} r={10} /><Line x={90} y={160} w={70} h={8} fill={INK} /><rect x={90} y={176} width={230} height={34} rx={9} fill={PALE} /><Line x={90} y={226} w={56} h={8} fill={INK} /><rect x={90} y={242} width={230} height={34} rx={9} fill={PALE} /><rect x={90} y={296} width={230} height={62} rx={9} fill={PALE} /></g>
      <path d="M348 270c60 10 70-60 84-96" fill="none" stroke={LILAC} strokeWidth="5" strokeDasharray="3 14" strokeLinecap="round" />
      <g data-f="2"><rect x={356} y={76} width={164} height={112} rx={16} fill={VIOLET} /><path d="m364 90 74 52 74-52" fill="none" stroke={PAPER} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><circle cx={512} cy={80} r={17} fill={LILAC} /></g>
      <g data-f="3"><Line x={250} y={338} w={132} h={48} fill={INK} /><path d="m304 362 9 9 17-19" fill="none" stroke={LILAC} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></g>
    </>
  ),
  chat: (c) => (
    <>
      <g data-f="1"><Card x={50} y={36} w={300} h={128} r={28} /><Line x={78} y={68} w={200} h={12} fill={INK} /><Line x={78} y={94} w={236} /><Line x={78} y={114} w={150} /></g>
      <g data-f="2"><Card x={196} y={186} w={316} h={150} r={28} fill={VIOLET} /><Line x={226} y={218} w={220} h={12} fill={PAPER} /><Line x={226} y={244} w={252} fill={LILAC} /><Line x={226} y={264} w={190} fill={LILAC} /><Line x={226} y={292} w={96} h={24} fill={LILAC} /></g>
      <g data-f="3"><Logo {...c} x={56} y={226} w={120} h={120} r={60} pad={0.14} /><path d="M452 60c4 30 12 38 42 42-30 4-38 12-42 42-4-30-12-38-42-42 30-4 38-12 42-42Z" fill={LILAC} /></g>
    </>
  ),
  loop: (c) => (
    <>
      <g data-f="1" fill="none" strokeWidth="16" strokeLinecap="round"><path d="M280 46a162 162 0 0 1 140 243" stroke={LILAC} /><path d="M396 322a162 162 0 0 1-256-32" stroke={VIOLET} /><path d="M125 256a162 162 0 0 1 118-206" stroke="#3b3355" /><path d="m444 262-24 32-34-20" stroke={LILAC} strokeWidth="10" strokeLinejoin="round" /></g>
      <Logo {...c} x={196} y={124} w={168} h={168} r={84} pad={0.2} />
      <g data-f="2"><Tick x={280} y={46} r={28} /><Tick x={140} y={292} r={28} /></g>
      <g data-f="3"><Card x={398} y={110} w={122} h={62} r={16} /><path d="m414 152 22-18 18 10 32-24" fill="none" stroke={VIOLET} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></g>
    </>
  ),
  doc: (c) => (
    <>
      <g data-f="3"><Card x={286} y={64} w={210} h={290} r={14} fill={LILAC} /><Line x={312} y={96} w={150} h={12} fill={PAPER} /><Line x={312} y={124} w={160} fill={PAPER} /><Line x={312} y={144} w={130} fill={PAPER} /></g>
      <g data-f="1"><Card x={80} y={28} w={270} h={362} r={14} /><Logo {...c} x={98} y={46} w={234} h={124} r={8} /><Line x={98} y={192} w={210} h={15} fill={INK} /><Line x={98} y={217} w={150} h={15} fill={INK} /><Line x={98} y={256} w={234} /><Line x={98} y={274} w={220} /><Line x={98} y={292} w={234} /><Line x={98} y={310} w={170} /><Line x={98} y={346} w={80} fill={VIOLET} /></g>
      <g data-f="2"><g transform="rotate(38 420 270)"><rect x={404} y={150} width={34} height={186} rx={6} fill={VIOLET} /><path d="M404 336h34l-17 40Z" fill={PAPER} /><path d="m415 361 6 15 6-15Z" fill={INK} /><rect x={404} y={150} width={34} height={26} rx={6} fill={LILAC} /></g></g>
    </>
  ),
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;

/** Drawings that suit a piece of work, by the words in its title, best first. */
const SUITS: [RegExp, SceneName[]][] = [
  [/hoarding|banner/i, ['ads']],
  [/photograph|shoot/i, ['photo']],
  [/image edit|retouch/i, ['edit']],
  [/production|video|reel/i, ['reel']],
  [/payment|checkout/i, ['pay']],
  [/shipping|delivery/i, ['parcel']],
  [/inventory/i, ['parcel', 'shop']],
  [/catalogue|equipment|\bproducts?\b/i, ['shop', 'doc']],
  [/responsive|mobile|device/i, ['devices']],
  [/social|\bmeta\b|awareness/i, ['social', 'ads']],
  [/\bads?\b|advert|campaign/i, ['ads', 'plan']],
  [/lead|enquir|conversion|application/i, ['lead']],
  [/ongoing|performance|monitor|fast/i, ['loop', 'site']],
  [/seo|search/i, ['search', 'loop']],
  [/logo|brand|identity|merchandis|creative/i, ['brand', 'doc']],
  [/assistant|assistance|buddy|chat/i, ['chat', 'loop', 'plan']],
  [/content|story|resume|copy/i, ['doc']],
  [/shopify|commerce|store|cart/i, ['shop', 'site', 'lead']],
  [/strateg|planning|position|marketing/i, ['plan', 'loop', 'lead']],
];

/** One drawing per title. The titles with the least choice pick first, so few drawings repeat. */
export function scenesFor(titles: string[]): SceneName[] {
  const suits = titles.map((title) => {
    const names = SUITS.flatMap(([words, scenes]) => (words.test(title) ? scenes : []));
    return names.length ? names : (['site', 'devices', 'doc', 'plan'] as SceneName[]);
  });
  const picks: SceneName[] = [];
  const free = (i: number) => new Set(suits[i].filter((s) => !picks.includes(s))).size;
  const left = titles.map((_, i) => i);
  while (left.length) {
    left.sort((a, b) => (free(a) || 99) - (free(b) || 99) || a - b);
    const i = left.shift()!;
    picks[i] = suits[i].find((s) => !picks.includes(s)) ?? suits[i][0];
  }
  return picks;
}

export default function CaseScene({ scene, client }: { scene: SceneName; client: Client }) {
  return <svg className="cs-scene" viewBox="0 0 560 420" aria-hidden="true">{SCENES[scene](client)}</svg>;
}
