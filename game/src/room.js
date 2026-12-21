// room.js — the one room, drawn as a single SVG frame. Every lock, clue
// and hiding place is visible at once; state changes redraw the frame.
// Hotspots are <g> elements the player clicks, tabs to, or presses Enter on.

function hotspot(id, label, x, y, w, h, inner) {
  return `<g class="hotspot" data-hotspot="${id}" tabindex="0" role="button" aria-label="${label}">
    ${inner}
    <rect class="halo" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>
    <g class="tag"><rect x="${x + w / 2 - 62}" y="${y - 30}" width="124" height="24" rx="6" fill="#0d171b" stroke="#c9a959"/>
    <text x="${x + w / 2}" y="${y - 13}" text-anchor="middle" font-size="13.5" fill="#f4e7c3" font-family="Georgia,serif">${label}</text></g>
  </g>`;
}

function plate(x, y, text) {
  return `<g><rect x="${x - 52}" y="${y}" width="104" height="19" rx="4" fill="#241a0e" stroke="#977c46"/>
    <text x="${x}" y="${y + 14}" text-anchor="middle" font-size="11" letter-spacing="2" fill="#e8cf8f" font-family="Georgia,serif">${text}</text></g>`;
}

function paintingArt(x, y, w, h, big = false) {
  // The clue in plain sight: 3 gulls, 7 waves, 1 moon — countable.
  const gulls = [[0.24, 0.24], [0.46, 0.16], [0.66, 0.28]]
    .map(([gx, gy]) => `<path d="M${x + gx * w - 13} ${y + gy * h} q13 -11 26 0 q13 -11 26 0" fill="none" stroke="#eef3ee" stroke-width="${big ? 4 : 3}" stroke-linecap="round"/>`)
    .join('');
  let waves = '';
  for (let i = 0; i < 7; i++) {
    const wy = y + h * (0.52 + i * 0.065);
    waves += `<path d="M${x + 8} ${wy} q ${w * 0.12} ${-h * 0.045} ${w * 0.24} 0 t ${w * 0.24} 0 t ${w * 0.24} 0 t ${w * 0.2} 0" fill="none" stroke="${i % 2 ? '#7fb3a8' : '#a8d3c4'}" stroke-width="${big ? 4 : 3}" stroke-linecap="round"/>`;
  }
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#17303e"/>
    <circle cx="${x + w * 0.82}" cy="${y + h * 0.2}" r="${h * 0.11}" fill="#f2e3ae"/>
    <circle cx="${x + w * 0.82 + h * 0.05}" cy="${y + h * 0.17}" r="${h * 0.095}" fill="#17303e"/>
    ${gulls}${waves}`;
}

export function inspectArt(id) {
  if (id === 'painting') {
    return `<svg viewBox="0 0 300 190">${paintingArt(6, 6, 288, 178, true)}</svg>`;
  }
  if (id === 'clock') {
    return `<svg viewBox="0 0 300 190"><rect width="300" height="190" fill="#1d2b30"/>
      <circle cx="150" cy="95" r="74" fill="#e8ddc4" stroke="#6d5426" stroke-width="8"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<circle cx="${150 + Math.sin(a) * 60}" cy="${95 - Math.cos(a) * 60}" r="3.4" fill="#3a2c14"/>`;
      }).join('')}
      <path d="M150 95 L150 48M150 95 L186 112" stroke="#3a2c14" stroke-width="6" stroke-linecap="round"/>
      <circle cx="150" cy="95" r="7" fill="#6d5426"/></svg>`;
  }
  return `<svg viewBox="0 0 300 190"><rect width="300" height="190" fill="#e3d5b2"/>
    <text x="150" y="34" text-anchor="middle" font-size="17" letter-spacing="3" fill="#3a2c14" font-family="Georgia,serif">TIDE TABLE</text>
    ${['HIGH  22:10', 'LOW  — — : — —', 'HIGH  10:40'].map((row, i) =>
      `<text x="150" y="${76 + i * 38}" text-anchor="middle" font-size="19" fill="#57431d" font-family="Courier New,monospace">${row}</text>`).join('')}
    <path d="M40 158 q30 -14 60 0 t60 0 t60 0 t40 0" fill="none" stroke="#31556b" stroke-width="3"/></svg>`;
}

export const INSPECT_TEXT = {
  painting: {
    title: 'The painting — “Low Water”',
    body: 'A keeper\u2019s seascape, signed with a wave. Three gulls. Seven waves. One moon. ' +
      'Somebody counted very carefully when they painted this, and hung it where a dial can see it.',
  },
  clock: {
    title: 'The stopped clock',
    body: 'Stopped at 4:25, or is that 8:20 read backwards? The pendulum hangs still. ' +
      'Under the face, scratched small: \u201Cthe sea lets go at the hour I stopped.\u201D',
  },
  tidechart: {
    title: 'The tide table',
    body: 'High water 22:10, high water 10:40 — and low water rubbed out with a thumb, ' +
      'as if the keeper wanted that hour kept somewhere safer than paper.',
  },
};

export function renderRoom(s) {
  const shutterY = s.shutterRaised ? 34 : 96;
  const shutterH = s.shutterRaised ? 66 : 330;
  const slats = Array.from({ length: 9 }, (_, i) =>
    `<rect x="1052" y="${shutterY + 8 + i * (shutterH / 9)}" width="168" height="${shutterH / 9 - 5}" rx="3" fill="${i % 2 ? '#4a5a5e' : '#57686c'}" stroke="#2c3a3e"/>`).join('');
  const keypadDots = Array.from({ length: 12 }, (_, i) =>
    `<rect x="${806 + (i % 3) * 26}" y="${356 + Math.floor(i / 3) * 24}" width="19" height="17" rx="3" fill="${s.powered ? '#2e5c46' : '#232d30'}" stroke="#101a1e"/>`).join('');
  const dialWheels = [0, 1, 2].map((i) =>
    `<circle cx="${518 + i * 52}" cy="398" r="21" fill="url(#brass)" stroke="#5d4718" stroke-width="3"/>
     <text x="${518 + i * 52}" y="406" text-anchor="middle" font-size="21" font-weight="700" fill="#2a1e0e" font-family="Courier New,monospace">${s.dial[i]}</text>`).join('');
  const books = ['#7a3b2e', '#31556b', '#5c6b35', '#6d5426', '#4a3a5c', '#7a3b2e', '#31556b', '#5c6b35']
    .map((c, i) => `<rect x="${722 + i * 21}" y="${150 + (i % 3) * 5}" width="17" height="${74 - (i % 3) * 5}" fill="${c}" stroke="#141d20"/>`).join('');
  const rain = Array.from({ length: 26 }, (_, i) =>
    `<path d="M${52 + (i * 37) % 190} ${70 + (i * 53) % 210} l-7 20" stroke="#9fc4bd" stroke-width="2" opacity=".45"/>`).join('');

  return `<svg viewBox="0 0 1280 582" preserveAspectRatio="xMidYMid slice" role="img"
      aria-label="One locked keeper's room: painting, desk with a dial lock, keypad safe, padlocked door">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b4148"/><stop offset=".72" stop-color="#1e3138"/><stop offset="1" stop-color="#16262c"/>
    </linearGradient>
    <radialGradient id="brass" cx=".35" cy=".3" r=".9">
      <stop offset="0" stop-color="#f4d98c"/><stop offset=".7" stop-color="#b98f3e"/><stop offset="1" stop-color="#8a682a"/>
    </radialGradient>
    <radialGradient id="lampGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffd98a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="doorLight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0d1a20"/><stop offset="1" stop-color="#ffe9b0"/>
    </linearGradient>
  </defs>

  <rect width="1280" height="470" fill="url(#wall)"/>
  ${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 92} 0 V470" stroke="#14242a" stroke-width="3" opacity=".55"/>`).join('')}
  <rect y="452" width="1280" height="20" fill="#101d21"/>
  <rect y="470" width="1280" height="112" fill="#3a2a1c"/>
  ${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${484 + i * 14} H1280" stroke="#2a1e12" stroke-width="3"/>`).join('')}
  ${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 118 + 40} 470 l-26 112" stroke="#2a1e12" stroke-width="3"/>`).join('')}
  <ellipse cx="640" cy="300" rx="700" ry="330" fill="url(#lampGlow)" opacity="${s.powered ? 0.55 : 0.22}"/>

  ${hotspot('window', 'storm window', 38, 52, 218, 262, `
    <rect x="46" y="60" width="202" height="246" rx="8" fill="#0e2233" stroke="#5d4718" stroke-width="9"/>
    <circle cx="205" cy="105" r="24" fill="#f2e3ae"/><circle cx="216" cy="98" r="20" fill="#0e2233"/>
    ${rain}
    <path d="M46 268 q34 -26 68 0 t68 0 t66 0 V306 H46 Z" fill="#173f4d"/>
    <path d="M46 268 q34 -26 68 0 t68 0 t66 0" fill="none" stroke="#a8d3c4" stroke-width="4"/>
    <path d="M147 60 V306M46 183 H248" stroke="#5d4718" stroke-width="7"/>`)}

  ${hotspot('painting', 'the painting', 292, 66, 252, 176, `
    <rect x="300" y="74" width="236" height="160" fill="#6d5426" stroke="#3a2c14" stroke-width="4"/>
    ${paintingArt(310, 84, 216, 140)}
    <rect x="386" y="240" width="64" height="15" rx="3" fill="#241a0e" stroke="#977c46"/>
    <text x="418" y="252" text-anchor="middle" font-size="10.5" letter-spacing="1.5" fill="#e8cf8f" font-family="Georgia,serif">LOW WATER</text>`)}

  ${hotspot('clock', 'stopped clock', 574, 56, 104, 150, `
    <rect x="590" y="62" width="72" height="138" rx="10" fill="#4a3520" stroke="#2a1e12" stroke-width="4"/>
    <circle cx="626" cy="104" r="31" fill="#e8ddc4" stroke="#6d5426" stroke-width="5"/>
    <path d="M626 104 L626 84M626 104 L642 112" stroke="#3a2c14" stroke-width="4" stroke-linecap="round"/>
    <path d="M626 140 V178" stroke="#977c46" stroke-width="3"/><circle cx="626" cy="184" r="10" fill="url(#brass)"/>`)}

  ${hotspot('books', 'logbooks', 706, 128, 196, 118, `
    <rect x="712" y="224" width="184" height="12" fill="#4a3520"/>
    ${books}`)}

  ${hotspot('tidechart', 'tide table', 922, 62, 112, 150, `
    <rect x="930" y="70" width="96" height="134" fill="#e3d5b2" stroke="#977c46" stroke-width="3"/>
    <text x="978" y="94" text-anchor="middle" font-size="12.5" letter-spacing="2" fill="#3a2c14" font-family="Georgia,serif">TIDES</text>
    <text x="978" y="122" text-anchor="middle" font-size="13" fill="#57431d" font-family="Courier New,monospace">22:10</text>
    <text x="978" y="148" text-anchor="middle" font-size="13" fill="#9a8a68" font-family="Courier New,monospace">— —:— —</text>
    <text x="978" y="174" text-anchor="middle" font-size="13" fill="#57431d" font-family="Courier New,monospace">10:40</text>
    <path d="M942 190 q12 -8 24 0 t24 0 t24 0" fill="none" stroke="#31556b" stroke-width="2.5"/>`)}

  ${hotspot('lamp', 'oil lamp', 742, 8, 90, 104, `
    <path d="M787 0 V34" stroke="#101a1e" stroke-width="4"/>
    <circle cx="787" cy="72" r="52" fill="url(#lampGlow)" opacity="${s.powered ? 1 : 0.25}"/>
    <path d="M766 96 h42 l-7 -34 h-28 Z" fill="${s.powered ? '#ffd98a' : '#5c6b6e'}" stroke="#2a1e12" stroke-width="3"/>
    <rect x="760" y="96" width="54" height="9" rx="3" fill="#4a3520"/>`)}

  ${hotspot('cabinet', 'brass-lock cabinet', 300, 286, 128, 128, `
    <rect x="308" y="294" width="112" height="112" rx="6" fill="${s.cabinetOpen ? '#241a10' : '#4a5a52'}" stroke="#22302a" stroke-width="5"/>
    ${s.cabinetOpen
      ? '<rect x="322" y="330" width="20" height="52" fill="#7a3b2e"/><rect x="350" y="330" width="20" height="52" fill="#31556b"/><path d="M308 294 L268 316 V428 L308 406 Z" fill="#3c4c44" stroke="#22302a" stroke-width="4"/>'
      : `<path d="M364 294 V406" stroke="#22302a" stroke-width="4"/>
         <circle cx="364" cy="356" r="14" fill="url(#brass)" stroke="#5d4718" stroke-width="3"/>
         <circle cx="364" cy="352" r="4.5" fill="#2a1e0e"/><path d="M364 356 v8" stroke="#2a1e0e" stroke-width="4"/>`}
    ${plate(364, 416, 'CABINET')}`)}

  ${hotspot('desk', 'dial-lock desk', 444, 330, 252, 150, `
    <rect x="452" y="338" width="236" height="18" fill="#5d4226"/>
    <rect x="464" y="356" width="212" height="76" fill="${s.drawerOpen ? '#2a1e12' : '#4a3520'}" stroke="#2a1e12" stroke-width="4"/>
    ${s.drawerOpen ? '<rect x="464" y="356" width="212" height="18" fill="#6d5426"/><text x="570" y="370" text-anchor="middle" font-size="13.5" font-style="italic" fill="#241a0e" font-family="Georgia,serif">open — the key is yours</text>' : ''}
    ${dialWheels}
    <path d="M470 432 v44M670 432 v44" stroke="#3a2a1c" stroke-width="13"/>
    <rect x="486" y="312" width="52" height="26" fill="#31556b" stroke="#141d20"/>
    <circle cx="640" cy="324" r="13" fill="#e8ddc4" stroke="#6d5426" stroke-width="3"/>
    ${plate(570, 440, 'DIAL LOCK')}`)}

  ${hotspot('fusebox', 'fuse box', 716, 292, 76, 104, `
    <rect x="724" y="300" width="60" height="88" rx="6" fill="#3c4c44" stroke="#1d2b30" stroke-width="4"/>
    <rect x="742" y="322" width="24" height="34" rx="4" fill="${s.powered ? '#e6ddc8' : '#141d20'}" stroke="#977c46" stroke-width="3"/>
    <circle cx="754" cy="312" r="5" fill="${s.powered ? '#9fe8c0' : '#5c6b6e'}"/>
    ${plate(754, 396, 'FUSE')}`)}

  ${hotspot('safe', 'keypad safe', 796, 300, 150, 176, `
    <rect x="804" y="308" width="134" height="158" rx="10" fill="${s.safeOpen ? '#1d2b30' : '#33454c'}" stroke="#101a1e" stroke-width="6"/>
    ${s.safeOpen
      ? '<rect x="820" y="330" width="78" height="104" fill="#0d171b"/><text x="859" y="386" text-anchor="middle" font-size="14" font-style="italic" fill="#ffd98a" font-family="Georgia,serif">shutter first</text><path d="M804 308 L764 334 V440 L804 466 Z" fill="#2b3b41" stroke="#101a1e" stroke-width="5"/>'
      : `<rect x="806" y="318" width="76" height="28" rx="4" fill="${s.powered ? '#07120d' : '#141d20'}" stroke="#33523f" stroke-width="2"/>
         <text x="844" y="339" text-anchor="middle" font-size="16" letter-spacing="3" fill="${s.powered ? '#9fe8c0' : '#42565c'}" font-family="Courier New,monospace">${s.powered ? '····' : 'dark'}</text>
         ${keypadDots}
         <circle cx="912" cy="392" r="17" fill="none" stroke="#a8b2b8" stroke-width="6"/>
         <path d="M912 375 V352M912 409 V432M895 392 H872M929 392 H938" stroke="#a8b2b8" stroke-width="6" stroke-linecap="round"/>`}
    ${plate(871, 472, 'KEYPAD SAFE')}`)}

  ${hotspot('vent', 'screwed vent', 66, 348, 150, 104, `
    <rect x="74" y="356" width="134" height="88" rx="6" fill="${s.ventOpen ? '#0d171b' : '#42565c'}" stroke="#1d2b30" stroke-width="5"/>
    ${s.ventOpen ? '<path d="M74 356 L40 380 V468 L74 444 Z" fill="#33454c" stroke="#1d2b30" stroke-width="4"/>' :
      Array.from({ length: 5 }, (_, i) => `<path d="M86 ${372 + i * 15} H196" stroke="#1d2b30" stroke-width="7" stroke-linecap="round"/>`).join('')}
    ${[[84, 366], [198, 366], [84, 434], [198, 434]].map(([cx, cy]) =>
      `<circle cx="${cx}" cy="${cy}" r="6" fill="#a8b2b8"/><path d="M${cx - 4} ${cy} h8" stroke="#33454c" stroke-width="2.4"/>`).join('')}
    ${plate(141, 450, 'VENT')}`)}

  ${hotspot('rug', 'the rug', 252, 486, 430, 66, `
    <path d="M262 552 L322 ${s.rugLifted ? 470 : 496} H640 L692 552 Z" fill="#6e2f2a" stroke="#451d1a" stroke-width="4"/>
    <path d="M292 540 L340 ${s.rugLifted ? 486 : 508} H616 L656 540 Z" fill="none" stroke="#c9a959" stroke-width="3" opacity=".75"/>
    ${s.rugLifted ? '<path d="M262 552 L322 470 L356 486 L306 552 Z" fill="#8a4038"/>' :
      '<ellipse cx="470" cy="522" rx="52" ry="11" fill="#000" opacity=".28"/>'}`)}

  ${hotspot('winch', 'shutter winch', 956, 330, 88, 120, `
    <circle cx="1000" cy="386" r="34" fill="none" stroke="#7d9298" stroke-width="9"/>
    <path d="M1000 352 V420M966 386 H1034M976 362 L1024 410M1024 362 L976 410" stroke="#7d9298" stroke-width="6"/>
    <circle cx="1000" cy="386" r="11" fill="${s.shutterRaised ? '#b98f3e' : '#141d20'}" stroke="#977c46" stroke-width="3"/>
    <path d="M1000 352 V${shutterY + shutterH}" stroke="#a8b2b8" stroke-width="3" stroke-dasharray="6 5"/>
    ${plate(1000, 452, 'WINCH')}`)}

  ${hotspot('door', 'padlocked door', 1044, 40, 196, 452, `
    <rect x="1052" y="48" width="176" height="428" fill="${s.doorOpen ? 'url(#doorLight)' : '#4a3520'}" stroke="#241a0e" stroke-width="8"/>
    ${s.doorOpen ? '<path d="M1052 48 L990 92 V476 L1052 476 Z" fill="#5d4226" stroke="#241a0e" stroke-width="6"/>' :
      `<path d="M1096 48 V476M1140 48 V476M1184 48 V476" stroke="#33240f" stroke-width="5"/>
       ${slats}
       <rect x="1092" y="300" width="96" height="20" rx="6" fill="#2b3b41" stroke="#101a1e" stroke-width="3"/>
       <path d="M1118 302 v-22 a22 22 0 0 1 44 0 v22" fill="none" stroke="#a8b2b8" stroke-width="10"/>
       <rect x="1106" y="300" width="68" height="58" rx="10" fill="url(#brass)" stroke="#5d4718" stroke-width="4"/>
       <circle cx="1140" cy="324" r="9" fill="#2a1e0e"/><path d="M1140 330 v16" stroke="#2a1e0e" stroke-width="8" stroke-linecap="round"/>`}
    ${plate(1140, 486, s.doorOpen ? 'OUT' : 'PADLOCK')}`)}
  </svg>`;
}
