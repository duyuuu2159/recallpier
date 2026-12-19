/* Original flat-cut illustration, drawn in a 900 × 250 coordinate system. */
function pierArt() {
  "use strict";
  function mark() {
    return `<svg aria-hidden="true" viewBox="0 0 44 44" fill="none">
      <rect width="44" height="44" rx="13" fill="#135953"/>
      <circle cx="27" cy="14" r="8" fill="#ff9763"/>
      <path d="M21 6 7 25l14-3zM23 13v9l11 3zM6 27h31l-5 5H12z" fill="#fff8df"/>
      <path d="M8 35q5-2 10 0t10 0 8 0" stroke="#8fdbbd" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }
  function panorama(variant = 0) {
    const [sky, air, sun, far, sea, blue, shadow, glint] = [
      ["#a5d6db","#ffe6bc","#ff8052","#72adb1","#53b9b4","#18888b","#125468","#fff1be"],
      ["#88c3d9","#fff3c6","#ffb850","#73a1b0","#78ccc1","#2f999f","#155b72","#fffad7"],
      ["#9aaacc","#ffca9d","#ff7048","#898caf","#7bb5bd","#447f99","#1f4669","#ffe4a1"],
      ["#759abb","#ffdec1","#ff9e64","#7197ac","#6db5b7","#327e92","#154563","#ffecc4"]
    ][variant % 4];
    const pines = [[609,149,0.43],[618,147,0.51],[629,148,0.36],[776,139,0.76],[788,139,0.6],
      [797,134,1.1],[815,131,0.65],[829,134,1.3],[847,126,1.7],[866,131,1.1],[886,125,1.9],
      [29,186,0.9],[43,185,0.54],[12,181,1.2],[63,196,0.5]];
    const waters = Array.from({length:81}, (_, i) => {
      const x = i * 109 % 762, y = 151 + i * 37 % 102, len = 4 + i * 13 % 61;
      return `M${x} ${y}h${len}`;
    }).join("");
    return `<svg class="vista" viewBox="0 0 900 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${air}"/></linearGradient>
        <linearGradient id="water" x2="0" y2="1"><stop stop-color="${sea}"/><stop offset="1" stop-color="${blue}"/></linearGradient>
        <linearGradient id="sun" x2="0" y2="1"><stop stop-color="${sun}"/><stop offset="1" stop-color="#ffb367"/></linearGradient>
        <filter id="grain"><feTurbulence baseFrequency=".6" numOctaves="3" stitchTiles="stitch"/></filter>
        <g id="pine"><path d="M0-62-6-44l3-2-6 12 4-1-8 17 5-2-9 17L-2-5v6h4v-6L15-2 8-18l5 2-9-20 4 2-6-13 3 2z" fill="#143f42"/></g>
        <g id="bird"><path d="M-12-4Q-4-4 0 1 4-6 14-7 3-2 .7 4h-2Q-4-1-12-4" fill="#123d4a"/></g>
      </defs>
      <path fill="url(#sky)" d="M0 0h900v155H0z"/>
      <circle cx="241" cy="123" r="79" fill="#fff0ca" opacity=".38"/>
      <circle cx="241" cy="123" r="68" fill="url(#sun)"/>
      <g fill="#fffae4" opacity=".86">
        <path d="M0 52q18-3 29 2 24-19 43-3 12-4 21 5l44 3 23 3H0zM26 69h159l-20 3H20z"/>
        <path d="M342 93l59-5q7-7 20-5c12-16 26-18 39-8q11-7 26 2 4-3 15 7l23 3 51 8zM472 101l114-4 32 5z"/>
        <path d="M776 48l28-4q9-9 19-7 25-22 43-2 15-4 34 6v10zM193 109l-104 2-21-6 116 1z"/>
        <path d="M526 34q21-4 46-4 30-6 42-1l18 5zM489 38h74l-32 2h-57z"/>
      </g>
      <path d="M0 91l29 5 34 11 19-2 49 15 30 1 30 8 36 4 11 6 62 6H0zM900 99l-98 13-48-8-25 6-56 8-46-7-43 12-13-3-28 6-18 8-28 1-21 5-50 6H900z" fill="${far}" opacity=".58"/>
      <path d="M0 102l37 14 42-1 17 9 47 7 26 11 45 4H0zM900 121l-160-7-74 17-36-2-61 10-41 7h372z" fill="${far}"/>
      <path fill="url(#water)" d="M0 146h900v104H0z"/>
      <path d="M0 147h612M139 151h200m-40 4h92m-199 7h90m-38 5h79m-111 5h74m-121 10h106m-75 8h87m-81 18h74m-87 2h36m17 6h53m-97 21h36" fill="none" stroke="${glint}" stroke-width="2.5" opacity=".93"/>
      <path d="M171 146l18 8 30 2-44 3 39 3h43l34-3-21-2 44-10zm35 30 29-2 56 4-68 3zm19 19 50-3 18 4-63 2zm-15 32 7-2 46 3-7 2z" fill="${glint}" opacity=".79"/>
      <path d="${waters}" stroke="#fff8e0" stroke-width="1.3" opacity=".46"/>
      <path d="M0 125l28 3 30 9 15 18 21-1 11 7 37 4-63 4-79-1z" fill="${shadow}"/>
      <path d="m0 182 45 5 25 7 26-2 34 13 54 3-47 5H0zM407 192l51-6 54 2 48-6 36 3 42 3-8 4-158 4zm-170 58 82-10 21 2 40-6 98 2 228-21 22 33z" fill="${shadow}" opacity=".55"/>
      <g transform="translate(400,182)">
        <path d="M-26 0H24l-8 8h-35z" fill="#143d4a"/>
        <path d="M0-53v55" stroke="#163c49" stroke-width="2"/>
        <path d="M-2-48-22-4h20z" fill="#fffde6"/>
        <path d="M3-38 5-4h14z" fill="#ffbb82"/>
        <path d="M-1-53h-12l12 6z" fill="#df482f"/>
        <path d="M-35 9h54m-37 4H7m-14 4h22" stroke="#ffe7b4" stroke-width="1.8"/>
      </g>
      <g fill="#153e48">
        <use href="#bird" transform="translate(325 68) rotate(5) scale(1.1)"/>
        <use href="#bird" transform="translate(357 49) rotate(-8) scale(.76)"/>
        <use href="#bird" transform="translate(372 75) rotate(7) scale(.66)"/>
        <use href="#bird" transform="translate(579 66) rotate(10) scale(.53)"/>
        <use href="#bird" transform="translate(604 73) rotate(-3) scale(.34)"/>
      </g>
      <path fill="${shadow}" d="M460 180l52-10 19-9 52-9 61-6 19-13 73-2 81-16 83-17v152H642l33-22-5-24-24-11-83 1-11-11z"/>
      <path d="M477 179l31-6 15-9 34-8 17 1 34-16 44 1-18 10-26 1-12 11-18-2-19 10-21 2z" fill="#eda76e"/>
      <path d="M519 163l43-11 42-18 125-11 47 9-8 14-137 6-39-5-39 10z" fill="#477661"/>
      <path d="M526 164l88-24 25 2-43 3-25 11z" fill="#b4af65"/>
      ${pines.map(([x,y,s])=>`<use href="#pine" transform="translate(${x} ${y}) scale(${s})"/>`).join("")}
      <g transform="translate(695,0)">
        <path d="M-16 68h32l10 81h-52z" fill="#fff9dd"/>
        <path d="M-17 76h34l3 23h-40zM-22 121h44l3 24h-50z" fill="#f55b37"/>
        <path d="M5 68h11l10 81H7z" fill="#153e4b" opacity=".25"/>
        <path d="M-17 52h34v15h-34zM-23 65h46l-5 6h-36zM-19 47l19-13 19 13v3h-38z" fill="#11374a"/>
        <path d="M0 22v17" stroke="#12364a" stroke-width="2"/>
        <path d="M-10 50h20v14h-20z" fill="#ffba46"/>
        <path d="M-5 50v14m10-14v14" stroke="#ffefd6" stroke-width="2"/>
        <path d="M-22 66v-9h44v9m-4 0v-9m-36 0v-9" stroke="#163748" stroke-width="1.5" fill="none"/>
        <path d="M-8 81h6v11h-6zM-10 104h6v11h-6zM-9 132a6 6 0 0 1 12 0v14H-9z" fill="#1c4451"/>
        <path d="M-30 145h60v4h-60z" fill="#112f3d"/>
        <path d="M-11 43l10-8 4 3-5 5z" fill="#fb6544"/>
      </g>
      <g transform="translate(718 146)">
        <path d="M-6-18 6-31 19-18V0H-6z" fill="#ffe9b9"/>
        <path d="M19-18h37V0H19z" fill="#deb485"/>
        <path d="M-10-17 5-33h38l16 16H18L6-28-5-17z" fill="#c5462e"/>
        <path d="M5-33h38l6 6H12z" fill="#ff6940"/>
        <path d="M0-11h6V0H0zm27-1h6v7h-6zm15 0h6v7h-6zm-8-28h6v10h-6z" fill="#173c48"/>
      </g>
      <path fill="#173f47" d="M563 193l15-14 17-3 7-15 22-5 12-10 71 4 25-8 50-6 31-11 87-5v130H570l47-9 15-12 13-32z"/>
      <path fill="#d99465" d="M579 184l20-10 7-12 24-9 6-5 32 4-16 4-11 17-6 3-11 14-10 1 10-23-9 3-6 9-7-1-15 9zM642 217l14-44 26-14 43-6 4 7-19 6-8 31-9-24-8 4-12 25-13 2zM655 237l32-26 35-4-8 16-24 2-19 12z"/>
      <path fill="#ffc57e" d="M597 176l10-17 26-10 18 3-34 9zm60 0 8-18 43-5-27 10zm-39 9 11-18 7-2-9 18zm74 31 22-11 9-1-1 4z"/>
      <path fill="#325e48" d="M578 164l39-20 56-4 30 5 62-4 37-7 47-17 51-8v63l-54 5-71-2-32-15-78-5-30-5z"/>
      <path d="M598 156l40-13 56 5 25-2 39 1-56 4-55-2-22 1zM681 152l41-4 34 6 3 3-18-2z" fill="#dfa55d"/>
      <path d="M672 194l8-15 6-4-3 15zm20 3-1-15 6 9 6 28-14-7zm31-32 21-3 12 18-9 6 1 17-9 2-3-17z" fill="#876150"/>
      <path d="M0 159l29 16 30 3 18 12 18 3 26 9-21 4-100-6zM0 218l25 8 55-1 10 6 34 3 11 8 33-1 8 9H0zM475 250l24-13 40-7 10-8 41 3 34 21v4z" fill="#133f47"/>
      <path d="M17 231l42-9 34 8 45 7-60-4-27 4zM503 237l31-9 12-9 24 3-18 4-14 7z" fill="#ae7557"/>
      <path d="M624 250l68-16 13-16 38-18 28-39 55-20 74-10v119z" fill="#103540"/>
      <path d="M746 205l9-32 30-17 23-4 8-12 39-9 45 3v25l-65 9-27 17-42 4z" fill="#2e5847"/>
      <path d="M44 211h90m-52 5h73m53 8h51m70 10h80m-13-31h135m-49 5h91m-33-12h94m-48 9h34m-74 33h48" fill="none" stroke="#d2f3db" stroke-width="2" opacity=".79"/>
      <path d="M0 0h900v250H0z" filter="url(#grain)" opacity=".12" style="mix-blend-mode:multiply"/>
    </svg>`;
  }
  return {mark, panorama};
}
if (typeof module !== "undefined" && module.exports) module.exports = pierArt();
