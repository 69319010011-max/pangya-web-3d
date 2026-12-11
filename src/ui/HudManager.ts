import { CHARACTERS } from '../data/characters';
import { BotState, CharacterDef, Club } from '../types';

export interface HudCallbacks {
  onHitClick: () => void;
  onClubChange: (delta: number) => void;
  onAimDelta: (deltaRad: number) => void;
  onToggleZoom: () => void;
  onToggleTomahawk: () => void;
  onSpinChange: (sx: number, sy: number) => void;
  onSelectCharacter: (charId: string) => void;
  onBuyCharacter: (charId: string) => void;
  onToggleBots: () => void;
  onRestartHole: () => void;
}

export class HudManager {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private distEl!: HTMLElement;
  private strokeEl!: HTMLElement;
  private coinsEl!: HTMLElement;
  private charNameEl!: HTMLElement;
  private clubBadgeEl!: HTMLElement;
  private pangyaZoneEl!: HTMLElement;
  private powerFillEl!: HTMLElement;
  private cursorEl!: HTMLElement;
  private swingStatusEl!: HTMLElement;
  private windArrowEl!: HTMLElement;
  private windSpeedEl!: HTMLElement;
  private bannerEl!: HTMLElement;
  private tomahawkBtn!: HTMLButtonElement;
  private botToggleBtn!: HTMLButtonElement;
  private shopModal!: HTMLElement;
  private shopGrid!: HTMLElement;
  private scoreModal!: HTMLElement;
  private scoreBody!: HTMLElement;
  private spinDotEl!: HTMLElement;

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;
    this.render();
  }

  private render(): void {
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="player-card hud-interactive">
          <div class="player-avatar" id="hud-avatar" style="background:#d9385a">P</div>
          <div class="player-meta">
            <div class="player-name" id="hud-char-name">นักกอล์ฟสาว (ฮานะ)</div>
            <div class="hole-info">Blue Lagoon • Hole 1 / Par 4 • <span id="hud-strokes">Stroke 1</span></div>
            <div class="coins-badge" id="hud-coins">🪙 500 เหรียญ</div>
          </div>
        </div>

        <div class="top-center-pin">
          <div class="pin-dist" id="hud-dist">210.00y</div>
          <div class="pin-sub">ระยะถึงธง • ลากเมาส์เพื่อหมุนมุมกล้อง</div>
        </div>

        <div class="top-right-actions hud-interactive">
          <button class="btn-pill" id="btn-bots">🤖 บอท: เปิด</button>
          <button class="btn-pill gold" id="btn-shop">🛒 ร้านค้าตัวละคร</button>
          <button class="btn-pill" id="btn-reset">🔄 เริ่มหลุมใหม่</button>
        </div>
      </div>

      <div class="hud-middle">
        <div class="left-controls hud-interactive">
          <div class="club-row">
            <button class="btn-circle-green" id="btn-club-prev">◀ ไม้</button>
            <button class="btn-circle-green" id="btn-club-next">ไม้ ▶</button>
          </div>
          <div class="aim-grid">
            <button class="btn-square" id="btn-aim-left">◀</button>
            <button class="btn-square" id="btn-aim-right">▶</button>
            <button class="btn-square white" id="btn-zoom">🔍 ซูม</button>
          </div>
        </div>

        <div class="right-controls hud-interactive">
          <div class="special-row">
            <button class="btn-special" id="btn-tomahawk">⚡ โทมาฮอว์ก</button>
          </div>
          <button class="btn-hit-big" id="btn-hit">ตี</button>
        </div>
      </div>

      <div class="hud-bottom">
        <div class="spin-club-box hud-interactive">
          <div class="spin-ball" id="spin-ball" title="คลิกเพื่อตั้งจุดสปิน">
            <div class="spin-dot" id="spin-dot"></div>
          </div>
          <div class="club-badge" id="hud-club">1W</div>
        </div>

        <div class="swing-bar-wrap">
          <div class="swing-bar">
            <div class="swing-pangya-zone" id="swing-pangya-zone"></div>
            <div class="swing-power-fill" id="swing-power-fill"></div>
            <div class="swing-cursor" id="swing-cursor"></div>
          </div>
          <div class="swing-status" id="swing-status">กดปุ่ม "ตี" เพื่อเริ่ม</div>
        </div>

        <div class="wind-box">
          <div class="wind-arrow" id="wind-arrow">↑</div>
          <div class="wind-speed" id="wind-speed">3m</div>
        </div>
      </div>

      <div class="pangya-banner" id="pangya-banner">PANGYA!</div>

      <div class="modal-backdrop" id="shop-modal">
        <div class="modal-card">
          <div class="modal-header">
            <h2 style="margin:0">🛒 ร้านค้าตัวละครอนิเมะ</h2>
            <button class="btn-pill" id="btn-close-shop">ปิด</button>
          </div>
          <div class="shop-grid" id="shop-grid"></div>
        </div>
      </div>

      <div class="modal-backdrop" id="score-modal">
        <div class="modal-card">
          <div class="modal-header">
            <h2 style="margin:0" id="score-title">🏆 จบหลุม!</h2>
            <button class="btn-pill gold" id="btn-play-again">เล่นอีกครั้ง</button>
          </div>
          <table class="bot-table">
            <thead>
              <tr><th>ผู้เล่น</th><th>ตัวละคร</th><th>สโตรก</th><th>ผลลัพธ์</th></tr>
            </thead>
            <tbody id="score-body"></tbody>
          </table>
        </div>
      </div>
    `;

    this.distEl = document.getElementById('hud-dist')!;
    this.strokeEl = document.getElementById('hud-strokes')!;
    this.coinsEl = document.getElementById('hud-coins')!;
    this.charNameEl = document.getElementById('hud-char-name')!;
    this.clubBadgeEl = document.getElementById('hud-club')!;
    this.pangyaZoneEl = document.getElementById('swing-pangya-zone')!;
    this.powerFillEl = document.getElementById('swing-power-fill')!;
    this.cursorEl = document.getElementById('swing-cursor')!;
    this.swingStatusEl = document.getElementById('swing-status')!;
    this.windArrowEl = document.getElementById('wind-arrow')!;
    this.windSpeedEl = document.getElementById('wind-speed')!;
    this.bannerEl = document.getElementById('pangya-banner')!;
    this.tomahawkBtn = document.getElementById('btn-tomahawk') as HTMLButtonElement;
    this.botToggleBtn = document.getElementById('btn-bots') as HTMLButtonElement;
    this.shopModal = document.getElementById('shop-modal')!;
    this.shopGrid = document.getElementById('shop-grid')!;
    this.scoreModal = document.getElementById('score-modal')!;
    this.scoreBody = document.getElementById('score-body')!;
    this.spinDotEl = document.getElementById('spin-dot')!;

    document.getElementById('btn-hit')!.onclick = () => this.cb.onHitClick();
    document.getElementById('btn-club-prev')!.onclick = () => this.cb.onClubChange(-1);
    document.getElementById('btn-club-next')!.onclick = () => this.cb.onClubChange(1);
    document.getElementById('btn-aim-left')!.onclick = () => this.cb.onAimDelta(0.06);
    document.getElementById('btn-aim-right')!.onclick = () => this.cb.onAimDelta(-0.06);
    document.getElementById('btn-zoom')!.onclick = () => this.cb.onToggleZoom();
    this.tomahawkBtn.onclick = () => this.cb.onToggleTomahawk();
    this.botToggleBtn.onclick = () => this.cb.onToggleBots();
    document.getElementById('btn-reset')!.onclick = () => this.cb.onRestartHole();
    document.getElementById('btn-shop')!.onclick = () => this.shopModal.classList.add('open');
    document.getElementById('btn-close-shop')!.onclick = () => this.shopModal.classList.remove('open');
    document.getElementById('btn-play-again')!.onclick = () => {
      this.scoreModal.classList.remove('open');
      this.cb.onRestartHole();
    };

    const spinBall = document.getElementById('spin-ball')!;
    spinBall.onclick = (e) => {
      const rect = spinBall.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const clampedX = Math.max(-0.8, Math.min(0.8, nx));
      const clampedY = Math.max(-0.8, Math.min(0.8, ny));
      this.spinDotEl.style.left = `${50 + clampedX * 35}%`;
      this.spinDotEl.style.top = `${50 + clampedY * 35}%`;
      this.cb.onSpinChange(clampedX, -clampedY);
    };
  }

  public updateInfo(
    distYards: number,
    strokes: number,
    coins: number,
    charDef: CharacterDef,
    club: Club,
    windDirRad: number,
    windSpeed: number,
    botsEnabled: boolean,
    tomahawkActive: boolean
  ): void {
    this.distEl.textContent = `${distYards.toFixed(2)}y`;
    this.strokeEl.textContent = `Stroke ${strokes}`;
    this.coinsEl.textContent = `🪙 ${coins} เหรียญ`;
    this.charNameEl.textContent = charDef.name;
    this.clubBadgeEl.textContent = club.id;
    this.windArrowEl.style.transform = `rotate(${(windDirRad * 180) / Math.PI}deg)`;
    this.windSpeedEl.textContent = `${windSpeed.toFixed(0)}m`;
    this.botToggleBtn.textContent = botsEnabled ? '🤖 บอท: เปิด' : '🤖 บอท: ปิด';
    this.tomahawkBtn.classList.toggle('active', tomahawkActive);

    const pzScale = charDef.buff.pangyaZoneScale ?? 1;
    this.pangyaZoneEl.style.width = `${7 * pzScale}%`;
  }

  public updateSwingBar(cursorPct: number, powerPct: number, statusText: string): void {
    this.cursorEl.style.left = `${10 + cursorPct * 88}%`;
    this.powerFillEl.style.width = `${powerPct * 88}%`;
    this.swingStatusEl.textContent = statusText;
  }

  public showBanner(text: string): void {
    this.bannerEl.textContent = text;
    this.bannerEl.classList.add('show');
    setTimeout(() => this.bannerEl.classList.remove('show'), 1400);
  }

  public refreshShop(coins: number, unlockedIds: string[], activeId: string): void {
    this.shopGrid.innerHTML = '';
    for (const c of CHARACTERS) {
      const unlocked = unlockedIds.includes(c.id);
      const selected = c.id === activeId;
      const card = document.createElement('div');
      card.className = `char-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div>
          <div class="char-title">${c.name}</div>
          <div class="char-anime">${c.anime}</div>
          <div class="char-buff">✨ <b>${c.buffTitle}:</b> ${c.buffDesc}</div>
        </div>
        <button class="btn-pill ${unlocked ? '' : 'gold'}" style="width:100%">
          ${selected ? '✔ กำลังใช้งาน' : unlocked ? 'เลือกใช้' : `ซื้อ (${c.price} 🪙)`}
        </button>
      `;
      const btn = card.querySelector('button')!;
      btn.onclick = () => {
        if (unlocked) {
          this.cb.onSelectCharacter(c.id);
        } else if (coins >= c.price) {
          this.cb.onBuyCharacter(c.id);
        } else {
          this.showBanner('เหรียญไม่พอ!');
        }
      };
      this.shopGrid.appendChild(card);
    }
  }

  public showScoreboard(playerStrokes: number, playerChar: string, bots: BotState[], rewardCoins: number): void {
    const title = document.getElementById('score-title')!;
    const parDiff = playerStrokes - 4;
    const label =
      playerStrokes === 1
        ? 'HOLE IN ONE!'
        : parDiff <= -2
        ? 'EAGLE!'
        : parDiff === -1
        ? 'BIRDIE!'
        : parDiff === 0
        ? 'PAR'
        : `+${parDiff}`;
    title.textContent = `🏆 จบหลุม! (${label}) +${rewardCoins} 🪙`;

    const rows = [
      `<tr><td><b>คุณ</b></td><td>${playerChar}</td><td>${playerStrokes}</td><td>${label}</td></tr>`,
      ...bots.map(
        (b) =>
          `<tr><td>${b.name}</td><td>${
            CHARACTERS.find((c) => c.id === b.characterId)?.name ?? ''
          }</td><td>${b.strokes}</td><td>${b.strokes <= 4 ? 'PAR/BIRDIE' : `+${b.strokes - 4}`}</td></tr>`
      ),
    ];
    this.scoreBody.innerHTML = rows.join('');
    this.scoreModal.classList.add('open');
  }
}
