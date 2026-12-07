// 쓰는 법: node whale-extension/tools/make-icons.js whale-extension/icons
// 에듀플레이 아이콘: 파란 타일 + 흰 게임패드 + 노란 학사모. full(48~128) / small(16~32) 두 가지 그림
const N = '#0b1b4d';
function full() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f8bff"/><stop offset="1" stop-color="#2457e6"/></linearGradient></defs>
<rect x="8" y="8" width="112" height="112" rx="28" fill="url(#bg)"/>
<rect x="8" y="8" width="112" height="112" rx="28" fill="none" stroke="${N}" stroke-width="4"/>
<path d="M14 96 Q64 120 114 96 L114 92 Q114 116 92 116 H36 Q14 116 14 92Z" fill="#1d47c4" opacity=".45"/>
<g stroke="${N}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
<path d="M26 66 Q27 54 40 54 H88 Q101 54 102 66 L107 90 Q109 103 97 103 Q89 103 85 95 L81 88 H47 L43 95 Q39 103 31 103 Q19 103 21 90 Z" fill="#fff"/>
<path d="M38 70 h6 v-6 h6 v6 h6 v6 h-6 v6 h-6 v-6 h-6 z" fill="#2457e6" stroke-width="3"/>
<circle cx="82" cy="68" r="5.5" fill="#ffcf1a" stroke-width="3"/>
<circle cx="92" cy="78" r="5.5" fill="#ff5f8f" stroke-width="3"/>
<path d="M46 42 V52 Q64 60 82 52 V42" fill="#1a2a66"/>
<path d="M64 18 L102 34 L64 50 L26 34 Z" fill="#ffd21f"/>
</g>
<path d="M64 34 L94 39 V52" fill="none" stroke="${N}" stroke-width="3" stroke-linecap="round"/>
<circle cx="94" cy="54" r="4" fill="#ffd21f" stroke="${N}" stroke-width="2.5"/>
<path d="M44 28 L64 20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
</svg>`; }
function tiny() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="geometricPrecision">
<rect x="0" y="0" width="16" height="16" rx="3.5" fill="#2560f5"/>
<path d="M8 0.8 L14.2 3.6 L8 6.4 L1.8 3.6 Z" fill="#ffd21f"/>
<path d="M2.6 9 Q2.6 7.4 4.2 7.4 H11.8 Q13.4 7.4 13.4 9 L14.1 12.4 Q14.3 14.2 12.8 14.2 Q11.9 14.2 11.5 13.3 L11.1 12.4 H4.9 L4.5 13.3 Q4.1 14.2 3.2 14.2 Q1.7 14.2 1.9 12.4 Z" fill="#fff"/>
<path d="M4.2 9.6 h1.1 v-1.1 h1.2 v1.1 h1.1 v1.2 h-1.1 v1.1 h-1.2 v-1.1 h-1.1 z" fill="#2560f5"/>
<circle cx="11" cy="9.7" r="1.05" fill="#ff4f86"/>
</svg>`; }
function small() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
<rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#2f6bff" stroke="${N}" stroke-width="1"/>
<path d="M5 17 Q5 13.5 9 13.5 H23 Q27 13.5 27 17 L28.3 24 Q28.6 27.5 25.5 27.5 Q23.6 27.5 22.6 25.6 L21.6 23.7 H10.4 L9.4 25.6 Q8.4 27.5 6.5 27.5 Q3.4 27.5 3.7 24 Z" fill="#fff" stroke="${N}" stroke-width="1.3" stroke-linejoin="round"/>
<path d="M8.6 18.2 h2 v-2 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 z" fill="#2457e6"/>
<circle cx="21.5" cy="17.8" r="1.7" fill="#ffb800"/>
<circle cx="24.2" cy="20.8" r="1.7" fill="#ff4f86"/>
<path d="M16 3.5 L27 8.2 L16 12.9 L5 8.2 Z" fill="#ffd21f" stroke="${N}" stroke-width="1.3" stroke-linejoin="round"/>
</svg>`; }
module.exports = { full, small, tiny };
if (require.main === module) {
  const { chromium } = require('playwright');
  const fs = require('fs');
  (async () => {
    const b = await chromium.launch();
    const out = process.argv[2] || '.';
    for (const [size, kind] of [[128, 'full'], [48, 'full'], [32, 'small'], [16, 'tiny']]) {
      const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
      const svg = ({ full, small, tiny })[kind]();
      await p.setContent(`<html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${size}" height="${size}" style="display:block"></body></html>`);
      await p.waitForTimeout(100);
      await p.screenshot({ path: `${out}/${size}.png`, omitBackground: true });
      await p.close();
    }
    await b.close();
  })();
}
