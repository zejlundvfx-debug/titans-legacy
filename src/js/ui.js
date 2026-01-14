import { SKILL_DATA } from './systems/skills.js';

export class Menu {
    constructor(game) {
        this.game = game;
        this.uiRoot = document.getElementById('ui-root');
        this.tempKeybinds = {}; // Temporary storage for keybinds before saving
        this.renderStartScreen();
    }

    renderStartScreen() {
        this.uiRoot.innerHTML = `
            <div class="menu-panel" id="main-menu">
                <h1 class="menu-title">Titans Legacy</h1>
                <button class="btn" id="new-game-btn">New Game</button>
                <button class="btn" id="load-game-btn">Load Game</button>
                <button class="btn" id="exit-btn">Exit</button>
            </div>

            <div class="menu-panel hidden" id="new-game-prompt">
                <h2 class="menu-title" style="font-size: 1.5rem;">Hero Name</h2>
                <div class="input-prompt">
                    <input type="text" id="hero-name-input" placeholder="Enter name..." autofocus>
                    <button class="btn" id="start-game-btn">Begin Journey</button>
                    <button class="btn" id="back-btn">Back</button>
                </div>
            </div>

            <div class="menu-panel hidden" id="load-game-panel">
                <h2 class="menu-title" style="font-size: 1.5rem;">Select Save</h2>
                <div id="save-list" style="display: flex; flex-direction: column; gap: 0.5rem;"></div>
                <button class="btn" id="load-back-btn">Back</button>
            </div>

            <div class="menu-panel hidden" id="stats-panel" style="width: 500px; display: flex; flex-direction: row; gap: 20px;">
                <div id="papperdoll" style="flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
                    <!-- Gear slots will be rendered here -->
                </div>
                <div id="stats-container" style="flex: 1; height: 400px; overflow-y: auto; text-align: left; padding-right: 10px;">
                    <h2 class="menu-title" style="font-size: 1.2rem; position: sticky; top: 0; background: rgba(0,0,0,0.8);">Stats</h2>
                    <div id="stats-content" style="font-size: 0.8rem;"></div>
                </div>
                <button class="btn" style="position: absolute; top: 10px; right: 10px;" onclick="document.getElementById('stats-panel').classList.add('hidden')">X</button>
            </div>

            <div class="menu-panel hidden" id="quests-panel">
                <h2 class="menu-title" style="font-size: 1.5rem;">Quest Log</h2>
                <div id="quests-content" style="text-align: left; font-size: 0.9rem;"></div>
                <button class="btn" onclick="document.getElementById('quests-panel').classList.add('hidden')">Close</button>
            </div>

            <div class="menu-panel hidden" id="achievements-panel">
                <h2 class="menu-title" style="font-size: 1.5rem;">Achievements</h2>
                <div id="achievements-content" style="text-align: left; font-size: 0.9rem;"></div>
                <button class="btn" onclick="document.getElementById('achievements-panel').classList.add('hidden')">Close</button>
            </div>

            <div class="menu-panel hidden" id="talents-panel">
                <h2 class="menu-title" style="font-size: 1.5rem;">Talent Tree</h2>
                <div id="talents-points" style="color: #ffd700; margin-bottom: 0.5rem;">Points: 0</div>
                <div id="talents-content" style="display: flex; flex-direction: column; gap: 0.8rem;"></div>
                <button class="btn" style="margin-top: 1rem;" onclick="document.getElementById('talents-panel').classList.add('hidden')">Close</button>
            </div>

            <div class="menu-panel hidden" id="guides-panel">
                <h2 class="menu-title" style="font-size: 1.5rem;">Guide</h2>
                <div style="text-align: left; font-size: 0.8rem; height: 300px; overflow-y: auto;">
                    <p><b>Movement:</b> WASD / Arrows</p>
                    <p><b>Attack:</b> Right-click Mob / Slot 1</p>
                    <p><b>Stats:</b> C-key</p>
                    <p><b>Inventory:</b> B-key</p>
                    <p><b>Talents:</b> T-key (Rank E+)</p>
                    <p><b>Quests:</b> Q-key</p>
                    <p><b>Achievements:</b> L-key</p>
                    <hr>
                    <p>Kill mobs to gain EXP and Gold. Visit the <b>Rank-Up Trainer</b> at spawn (Rank 10 required).</p>
                </div>
                <button class="btn" onclick="document.getElementById('guides-panel').classList.add('hidden')">Close</button>
            </div>

            <div class="menu-panel hidden" id="welcome-popup" style="width: 300px; border-color: #ffd700;">
                <h2 class="menu-title">Welcome!</h2>
                <p style="font-size: 0.8rem;">WASD to move | Right-click to attack<br>C: Stats | B: Inventory | T: Talents | K: Spellbook</p>
                <button class="btn" onclick="this.parentElement.classList.add('hidden')">Let's Go!</button>
            </div>

            <div class="menu-panel hidden" id="spellbook-panel" style="width: 400px;">
                <h2 class="menu-title" style="font-size: 1.5rem;">Spellbook</h2>
                <div id="spellbook-content" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; height: 300px; overflow-y: auto; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                    <!-- Skills will be rendered here -->
                </div>
                <button class="btn" style="margin-top: 1rem;" onclick="document.getElementById('spellbook-panel').classList.add('hidden')">Close</button>
            </div>

            <!-- Pause Menu -->
            <div class="menu-panel hidden" id="pause-menu" style="z-index: 2000;">
                <h2 class="menu-title">Game Paused</h2>
                <button class="btn" id="resume-btn">Resume</button>
                <button class="btn" id="keybinds-btn">Keybind Manager</button>
                <button class="btn" id="pause-exit-btn">Exit to Menu</button>
            </div>

            <!-- Keybind Manager -->
            <div class="menu-panel hidden" id="keybinds-panel" style="z-index: 2100; width: 500px;">
                <h2 class="menu-title">Keybind Manager</h2>
                <div id="keybinds-content" style="height: 300px; overflow-y: auto; margin-bottom: 1rem; border: 1px solid #444; padding: 10px;">
                    <!-- Keybind rows go here -->
                </div>
                <div style="display: flex; gap: 10px; justify-content: center;">
                    <button class="btn" id="keybinds-reset-btn">Reset Defaults</button>
                    <button class="btn" id="save-keybinds-btn" style="background: rgba(0,255,0,0.2); border-color: #00ff00;">Save</button>
                    <button class="btn" id="keybinds-back-btn">Back</button>
                </div>
            </div>
        `;

        this.setupEventListeners();
        this.renderHUD();
    }

    renderHUD() {
        const hud = document.createElement('div');
        hud.id = 'hud';
        hud.className = 'hidden';

        const goldIcon = `<svg class="currency-icon" viewBox="0 0 8 8"><rect x="1" y="1" width="6" height="6" fill="#d4af37"/><rect x="2" y="2" width="4" height="4" fill="#ffd700"/><rect x="3" y="2" width="1" height="1" fill="#fff"/></svg>`;
        const silverIcon = `<svg class="currency-icon" viewBox="0 0 8 8"><rect x="1" y="1" width="6" height="6" fill="#888"/><rect x="2" y="2" width="4" height="4" fill="#ccc"/><rect x="3" y="2" width="1" height="1" fill="#fff"/></svg>`;
        const copperIcon = `<svg class="currency-icon" viewBox="0 0 8 8"><rect x="1" y="1" width="6" height="6" fill="#843"/><rect x="2" y="2" width="4" height="4" fill="#a64"/><rect x="3" y="2" width="1" height="1" fill="#fff"/></svg>`;

        hud.innerHTML = `
            <div class="hud-top-left" style="flex-direction: row; align-items: flex-start;">
                <div class="player-unit-frame" style="width: 250px;">
                    <div class="rank-badge" id="hud-rank">Rank F1</div>
                    <div class="health-bar-container">
                        <div class="health-bar-fill" id="hud-health-fill" style="width: 100%"></div>
                        <span id="hud-health-text">136 / 136 HP</span>
                    </div>
                </div>
                <div id="target-ui" class="target-unit-frame hidden" style="margin-left: 10px; width: 250px;">
                    <div style="display: flex; gap: 5px; align-items: center;">
                        <div class="rank-badge" id="target-rank" style="background: #ff4444; color: black; border: none;">R0</div>
                        <div id="target-name" style="font-size: 0.9rem; color: #fff; font-weight: bold; text-shadow: 1px 1px 2px #000; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; flex: 1;">Target Name</div>
                    </div>
                    <div class="health-bar-container" style="border-color: #ff4444; margin-top: 5px; position: relative; height: 16px; background: rgba(0,0,0,0.5); overflow: hidden;">
                        <div class="health-bar-fill" id="target-health-fill" style="width: 100%; height: 100%; background: linear-gradient(to right, #800, #f00); transition: width 0.3s; position: absolute; top: 0; left: 0;"></div>
                        <span id="target-health-text" style="position: absolute; width: 100%; text-align: center; top: 0; left: 0; font-size: 0.7rem; line-height: 16px; font-weight: bold; text-shadow: 1px 1px 2px black; z-index: 20; color: white; pointer-events: none;">0 / 0 HP</span>
                    </div>
                </div>
            </div>

            <div id="buff-container" style="position: absolute; top: 75px; left: 20px; display: flex; gap: 5px;">
                <!-- Buffs will be rendered here -->
            </div>
            
            <div class="hud-top-right" style="top: 150px; right: 20px; flex-direction: column; align-items: flex-end; gap: 5px;">
                <div class="currency-item" title="Gold">${goldIcon} <span id="hud-gold">0</span></div>
                <div class="currency-item" title="Silver">${silverIcon} <span id="hud-silver">0</span></div>
                <div class="currency-item" title="Copper">${copperIcon} <span id="hud-copper">0</span></div>
                <div id="fps-counter" style="margin-top: 5px; font-size: 0.8rem; color: #00ff00; text-shadow: 0 0 4px #000;">FPS: 60</div>
                <div id="update-status" style="margin-top: 5px; font-size: 0.75rem; color: #ffd700; text-shadow: 0 0 4px #000; font-style: italic; display: none;">Checking for updates...</div>
            </div>

            <div id="exp-bar-full">
                <div class="exp-bar-fill-full" id="hud-exp-fill-full" style="width: 0%"></div>
                <span id="hud-exp-text-full">EXP: 0 / 100</span>
            </div>

            <div id="hotbar" style="position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); display: flex; gap: 5px; pointer-events: auto;">
                <!-- 12 slots -->
            </div>
            <div id="inv-icon" style="position: absolute; bottom: 20px; right: 20px; width: 45px; height: 45px; background: rgba(0,0,0,0.5); border: 2px solid #ffd700; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer; pointer-events: auto;" title="Inventory (B)">
                🎒
            </div>
            <div id="dps-meter" style="position: absolute; bottom: 75px; right: 20px; width: 200px; max-height: 250px; background: rgba(0,0,0,0.7); border: 2px solid #00ff00; border-radius: 4px; padding: 8px; pointer-events: auto; overflow-y: auto; cursor: grab;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; border-bottom: 1px solid #00ff00; padding-bottom: 5px;">
                    <span style="color: #00ff00; font-weight: bold; font-size: 0.9rem;">DPS Meter</span>
                    <button id="dps-reset-btn" class="btn" style="padding: 2px 6px; font-size: 0.7rem;">Reset</button>
                </div>
                <div id="dps-content" style="font-size: 0.75rem; color: #fff;">
                    <div style="color: #888;">No damage yet</div>
                </div>
            </div>
        `;
        document.body.appendChild(hud);
        this.renderHotbar();

        document.getElementById('inv-icon').onclick = () => this.toggleInventory();
        document.getElementById('dps-reset-btn').onclick = () => {
            this.game.resetDamageLog();
            this.updateDPSMeter();
        };

        // Update status listener
        if (window.electronAPI && window.electronAPI.onUpdateStatus) {
            window.electronAPI.onUpdateStatus((status) => {
                const statusEl = document.getElementById('update-status');
                if (statusEl) {
                    if (status) {
                        statusEl.innerText = status;
                        statusEl.style.display = 'block';
                    } else {
                        statusEl.style.display = 'none';
                    }
                }
            });
        }

        // Make DPS meter draggable
        const dpsMeter = document.getElementById('dps-meter');
        let isDragging = false;
        let offsetX = 0;
        let offsetY = 0;

        dpsMeter.addEventListener('mousedown', (e) => {
            // Only start drag if clicking on the header area (not the reset button)
            if (e.target.id === 'dps-reset-btn') return;
            isDragging = true;
            offsetX = e.clientX - dpsMeter.offsetLeft;
            offsetY = e.clientY - dpsMeter.offsetTop;
            dpsMeter.style.cursor = 'grabbing';
        });

        window.addEventListener('mousemove', (e) => {
            if (isDragging) {
                dpsMeter.style.left = (e.clientX - offsetX) + 'px';
                dpsMeter.style.top = (e.clientY - offsetY) + 'px';
                dpsMeter.style.bottom = 'auto';
                dpsMeter.style.right = 'auto';
            }
        });

        window.addEventListener('mouseup', () => {
            isDragging = false;
            dpsMeter.style.cursor = 'grab';
        });
    }

    renderHotbar() {
        const bar = document.getElementById('hotbar');
        bar.innerHTML = '';
        this.game.hotbar = this.game.hotbar || new Array(13).fill(null);
        this.game.hotbar[1] = 'autoattack';
        const HOTBAR_SIZE = 9;

        for (let i = 1; i <= HOTBAR_SIZE; i++) {
            const slot = document.createElement('div');
            slot.className = 'inv-slot';
            slot.id = `hotbar-slot-${i}`;
            slot.style.position = 'relative'; // CRITICAL: Makes absolute positioned children relative to this slot

            // Icon element
            const icon = document.createElement('div');
            icon.className = 'skill-icon';
            icon.style.pointerEvents = 'none';
            slot.appendChild(icon);

            // Cooldown overlay
            const cd = document.createElement('div');
            cd.className = 'cooldown-overlay';
            cd.style.position = 'absolute';
            cd.style.top = '0';
            cd.style.left = '0';
            cd.style.width = '100%';
            cd.style.height = '100%';
            cd.style.background = 'rgba(0,0,0,0.6)';
            cd.style.display = 'none';
            cd.style.alignItems = 'center';
            cd.style.justifyContent = 'center';
            cd.style.fontSize = '1.2rem';
            cd.style.fontWeight = 'bold';
            cd.style.color = 'white';
            cd.style.borderRadius = '4px';
            slot.appendChild(cd);

            if (i === 1) {
                icon.innerHTML = '<span style="font-size: 3rem; line-height: 1;">⚔️</span>';
                slot.title = "Auto Attack (Slot 1) - Click Enemy or This Slot";
                const triggerAttack = (e) => {
                    e.preventDefault();
                    if (!this.game.targetMob) this.game.targetMob = this.game.findNearestMob();
                    if (this.game.targetMob) {
                        console.log("Slot 1 Triggered: Starting auto-attack");
                        this.game.isAutoAttacking = true;

                        // NEW: Immediate damage attempt if in range
                        const dist = Math.sqrt(Math.pow(this.game.targetMob.container.x - this.game.player.worldX, 2) + Math.pow(this.game.targetMob.container.y - this.game.player.worldY, 2));
                        if (dist < 150) {
                            this.game.player.attack();
                            this.game.doTimedAttack();
                            this.game.lastAttackTime = Date.now();
                        } else {
                            this.game.player.attack(); // Animation only
                        }
                    }
                };
                slot.oncontextmenu = triggerAttack;
                slot.onclick = triggerAttack;
            } else if (i >= 2 && i <= 9) {
                // Drag and Drop for Skills
                slot.ondragover = (e) => {
                    e.preventDefault();
                    slot.classList.add('drag-over'); // Add visual feedback
                };
                slot.ondragleave = () => {
                    slot.classList.remove('drag-over');
                };
                slot.ondrop = (e) => {
                    e.preventDefault();
                    const skillId = e.dataTransfer.getData('text/plain');
                    if (skillId) {
                        const targetSlotIndex = i;
                        const existingSkillInTargetSlot = this.game.hotbar[targetSlotIndex];

                        // Find the original position of the dragged skill (if it came from hotbar)
                        const sourceSlotIndex = this.game.hotbar.indexOf(skillId);

                        if (sourceSlotIndex !== -1 && sourceSlotIndex >= 2 && sourceSlotIndex <= 9) {
                            // Dragged from another hotbar slot
                            this.game.hotbar[targetSlotIndex] = skillId;
                            this.game.hotbar[sourceSlotIndex] = existingSkillInTargetSlot; // Swap
                        } else {
                            // Dragged from spellbook or other source
                            this.game.hotbar[targetSlotIndex] = skillId;
                        }
                        this.renderHotbar();
                        this.updateHUD(); // Update HUD to reflect changes
                    }
                    slot.classList.remove('drag-over');
                };

                // Remove skill if dragged out
                slot.ondragend = (e) => {
                    // If dropped outside any valid slot, remove it
                    // The standard way is to check e.clientX/Y or if drop was successful
                    // But we can also use a "trash" area or just check if it's over the hotbar
                    const rect = bar.getBoundingClientRect();
                    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
                        const skillId = this.game.hotbar[i];
                        if (skillId) {
                            this.game.hotbar[i] = null;
                            this.renderHotbar();
                            this.updateHUD();
                        }
                    }
                };
            }

            bar.appendChild(slot);
        }
    }

    updateHUD() {
        if (!this.game.isRunning) return;

        const hud = document.getElementById('hud');
        hud.classList.remove('hidden');

        const { rank, subRank, exp, expToNext, gold, silver, copper } = this.game.rankSystem;
        const stats = this.game.statSystem;

        document.getElementById('hud-rank').innerText = `Rank ${rank}${subRank}`;

        // Update Health
        const hpPercent = (stats.get('hp') / stats.get('maxHp')) * 100;
        document.getElementById('hud-health-fill').style.width = `${hpPercent}%`;
        document.getElementById('hud-health-text').innerText = `${Math.floor(stats.get('hp'))} / ${Math.floor(stats.get('maxHp'))} HP`;

        // Update Full EXP Bar
        document.getElementById('hud-exp-fill-full').style.width = `${(exp / expToNext) * 100}%`;
        document.getElementById('hud-exp-text-full').innerText = `EXP: ${Math.floor(exp)} / ${expToNext}`;

        // Update Currencies
        document.getElementById('hud-gold').innerText = gold;
        document.getElementById('hud-silver').innerText = silver;
        document.getElementById('hud-copper').innerText = copper;

        // Update Hotbar
        this.game.hotbar.forEach((skillId, i) => {
            if (i === 0) return;
            const slot = document.getElementById(`hotbar-slot-${i}`);
            if (!slot) return;

            const icon = slot.querySelector('.skill-icon');
            const cd = slot.querySelector('.cooldown-overlay');

            if (i > 1 && skillId) {
                const skill = SKILL_DATA.find(s => s.id === skillId);
                if (skill) {
                    icon.innerHTML = `<span style="font-size: 1.5rem;">${skill.iconEmoji}</span>`;
                    slot.title = `${skill.name}\n${skill.description}`;

                    // Cooldown logic - ONLY show if THIS SPECIFIC skill is on cooldown
                    const remaining = this.game.cooldowns?.[skillId] || 0;
                    if (remaining > 0) {
                        cd.style.display = 'flex';
                        cd.innerText = Math.ceil(remaining);
                    } else {
                        cd.style.display = 'none';
                    }
                } else {
                    // Skill ID exists but skill data not found (e.g., deleted skill)
                    icon.innerHTML = `<span style="font-size: 0.6rem; color: rgba(255,255,255,0.2);">${i}</span>`;
                    slot.title = `Empty Slot ${i}`;
                    cd.style.display = 'none';
                }
            } else if (i > 1) {
                icon.innerHTML = `<span style="font-size: 0.6rem; color: rgba(255,255,255,0.2);">${i}</span>`;
                slot.title = `Empty Slot ${i}`;
                cd.style.display = 'none';
                icon.draggable = false;
                icon.style.pointerEvents = 'none';
            }

            // Enable Dragging FROM the Hotbar (Slots 2-9)
            if (i >= 2 && skillId) {
                icon.style.pointerEvents = 'auto'; // Re-enable pointer events for dragging
                icon.draggable = true;
                icon.ondragstart = (e) => {
                    e.dataTransfer.setData('text/plain', skillId);
                    e.dataTransfer.effectAllowed = 'move';
                };
            }
        });

        // Update Target UI
        const targetUI = document.getElementById('target-ui');
        if (this.game.targetMob) {
            targetUI.classList.remove('hidden');
            document.getElementById('target-rank').innerText = `R${this.game.targetMob.rank}`;
            document.getElementById('target-name').innerText = this.game.targetMob.mobName;
            const targetHpPct = (this.game.targetMob.hp / this.game.targetMob.maxHp) * 100;
            document.getElementById('target-health-fill').style.width = `${targetHpPct}%`;
            document.getElementById('target-health-text').innerText = `${Math.floor(this.game.targetMob.hp)} / ${Math.floor(this.game.targetMob.maxHp)} HP`;
        } else {
            targetUI.classList.add('hidden');
        }

        // Update Buffs
        this.updateBuffs();

        // Update DPS Meter
        this.updateDPSMeter();
    }

    updateBuffs() {
        const container = document.getElementById('buff-container');
        if (!container) return;
        container.innerHTML = '';

        // Check for Rage passive
        const player = this.game.player;
        if (player.rageStacks > 0) {
            const skill = SKILL_DATA.find(s => s.id === 'rage');
            this.renderBuffIcon(container, skill, player.rageStacks, player.rageTimer);
        }

        // Add other timed passives here as they are implemented
    }

    renderBuffIcon(container, skill, stacks, timer) {
        const buff = document.createElement('div');
        buff.style.width = '30px';
        buff.style.height = '30px';
        buff.style.background = 'rgba(0,0,0,0.5)';
        buff.style.border = '1px solid #ffd700';
        buff.style.borderRadius = '3px';
        buff.style.position = 'relative';
        buff.style.display = 'flex';
        buff.style.alignItems = 'center';
        buff.style.justifyContent = 'center';
        buff.style.fontSize = '1.2rem';
        buff.innerHTML = skill.iconEmoji;
        buff.title = `${skill.name} (${stacks}x) - ${Math.ceil(timer)}s`;

        if (stacks > 1) {
            const stackText = document.createElement('div');
            stackText.style.position = 'absolute';
            stackText.style.bottom = '-2px';
            stackText.style.right = '0';
            stackText.style.fontSize = '0.6rem';
            stackText.style.fontWeight = 'bold';
            stackText.style.color = '#fff';
            stackText.style.textShadow = '1px 1px 1px #000';
            stackText.innerText = `${stacks}x`;
            buff.appendChild(stackText);
        }

        const timerText = document.createElement('div');
        timerText.style.position = 'absolute';
        timerText.style.top = '-12px';
        timerText.style.left = '50%';
        timerText.style.transform = 'translateX(-50%)';
        timerText.style.fontSize = '0.6rem';
        timerText.style.color = '#aaa';
        timerText.innerText = `${Math.ceil(timer)}s`;
        buff.appendChild(timerText);

        container.appendChild(buff);
    }

    updateDPSMeter() {
        const content = document.getElementById('dps-content');
        if (!content) return;

        const damageData = this.game.getDamageSorted();

        if (damageData.length === 0) {
            content.innerHTML = '<div style="color: #888;">No damage yet</div>';
            return;
        }

        content.innerHTML = damageData.slice(0, 10).map((entry, index) => `
            <div style="display: flex; justify-content: space-between; padding: 2px 0; border-bottom: 1px solid rgba(255,255,255,0.1);">
                <span style="color: ${index === 0 ? '#ffd700' : '#fff'};">${index + 1}. ${entry.name}</span>
                <span style="color: #00ff00; font-weight: bold;">${Math.floor(entry.total)}</span>
            </div>
        `).join('');
    }

    renderInventory() {
        let invRoot = document.getElementById('inventory-root');
        if (!invRoot) {
            invRoot = document.createElement('div');
            invRoot.id = 'inventory-root';
            invRoot.className = 'hidden';
            document.body.appendChild(invRoot);
        }

        invRoot.innerHTML = '';
        this.game.inventory.slots.forEach((item, index) => {
            const slot = document.createElement('div');
            slot.className = 'inv-slot';
            if (item) {
                slot.title = `${item.name}\nPower: ${item.stats.power}`;
                slot.style.backgroundColor = `rgba(${item.rarity.color >> 16 & 255}, ${item.rarity.color >> 8 & 255}, ${item.rarity.color & 255}, 0.2)`;
                slot.style.borderColor = `rgba(${item.rarity.color >> 16 & 255}, ${item.rarity.color >> 8 & 255}, ${item.rarity.color & 255}, 0.5)`;
            }
            invRoot.appendChild(slot);
        });
    }

    toggleInventory() {
        const invRoot = document.getElementById('inventory-root');
        if (invRoot) {
            const isHidden = invRoot.classList.toggle('hidden');
            if (!isHidden) {
                this.renderInventory();
            }
        } else {
            this.renderInventory();
            document.getElementById('inventory-root').classList.remove('hidden');
        }
    }

    toggleStats() {
        const panel = document.getElementById('stats-panel');
        const isHidden = panel.classList.toggle('hidden');
        if (!isHidden) {
            this.renderStats();
            this.renderPapperdoll();
        }
    }

    renderStats() {
        const content = document.getElementById('stats-content');
        const stats = this.game.statSystem.getAll();

        // Import descriptions if not available (assuming global or passing it)
        // For now, we will use a simple inline map or rely on the game object if we attached it
        // But better: Just import it dynamically or assume it's available.
        // Actually, let's use the one we exported in stats.js
        import('./systems/stats.js').then(({ STAT_DESCRIPTIONS }) => {
            content.innerHTML = Object.entries(stats).map(([key, val]) => `
                <div class="stat-row" title="${STAT_DESCRIPTIONS[key] || ''}">
                    <span style="text-transform: capitalize; color: rgba(255,255,255,0.7); cursor: help;">${key.replace(/([A-Z])/g, ' $1')}</span>
                    <span style="color: #ffd700; font-weight: bold;">${val}</span>
                </div>
            `).join('');

            // Add CSS for stat-row to handle hover effect better if needed
            // But 'title' attribute suffices for simple native tooltip as requested ("lille boks med en kort beskrivelse")
        });
    }

    renderPapperdoll() {
        const doll = document.getElementById('papperdoll');
        const slots = ['Helm', 'Neck', 'Shoulder', 'Chest', 'Pants', 'Boots', 'Belt', 'Bracer', 'Weapon', 'Offhand', 'Ring1', 'Ring2', 'Trinket1', 'Trinket2', 'Relic'];

        doll.innerHTML = slots.map(s => `
            <div class="inv-slot" title="${s}">
                <div style="font-size: 0.5rem; color: rgba(255,255,255,0.3); text-align: center; margin-top: 15px;">${s}</div>
            </div>
        `).join('');
    }

    toggleQuests() {
        document.getElementById('quests-panel').classList.toggle('hidden');
    }

    toggleAchievements() {
        if (!this.game.isRunning) return;
        document.getElementById('achievements-panel').classList.toggle('hidden');
    }

    toggleTalents() {
        const panel = document.getElementById('talents-panel');
        const isHidden = panel.classList.toggle('hidden');
        if (!isHidden) {
            this.renderTalents();
        }
    }

    renderTalents() {
        const content = document.getElementById('talents-content');
        const pointsDisp = document.getElementById('talents-points');
        const ts = this.game.talentSystem;

        pointsDisp.innerText = `Points: ${ts.points}`;
        content.innerHTML = '';

        Object.entries(ts.trees).forEach(([name, data]) => {
            const div = document.createElement('div');
            div.className = 'menu-panel';
            div.style.width = '100%';
            div.style.padding = '0.5rem';
            div.style.borderLeft = `4px solid ${data.color}`;
            div.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="text-align: left;">
                        <div style="text-transform: capitalize; font-weight: bold;">${name} (${data.points})</div>
                        <div style="font-size: 0.7rem; color: rgba(255,255,255,0.6);">${data.description}</div>
                    </div>
                    <button class="btn" style="padding: 0.2rem 0.6rem;" id="spend-${name}" ${ts.points <= 0 ? 'disabled' : ''}>+</button>
                </div>
            `;
            content.appendChild(div);

            const btn = div.querySelector(`#spend-${name}`);
            btn.onclick = () => {
                if (ts.addPoint(name)) {
                    this.renderTalents();
                    this.updateHUD(); // Stats might have changed
                }
            };
        });
    }

    toggleGuides() {
        document.getElementById('guides-panel').classList.toggle('hidden');
    }

    toggleSpellbook() {
        const panel = document.getElementById('spellbook-panel');
        const isHidden = panel.classList.toggle('hidden');
        if (!isHidden) {
            this.renderSpellbook();
        }
    }

    renderSpellbook() {
        const content = document.getElementById('spellbook-content');
        content.innerHTML = '';
        content.style.display = 'flex';
        content.style.flexDirection = 'column';
        content.style.gap = '8px';
        content.style.padding = '8px';

        const skills = this.game.skills || [];
        skills.forEach(skill => {
            const entry = document.createElement('div');
            entry.className = 'menu-panel';
            entry.style.width = '100%';
            entry.style.display = 'flex';
            entry.style.gap = '10px';
            entry.style.padding = '8px';
            entry.style.backgroundColor = 'rgba(0,0,0,0.5)';
            entry.style.border = '1px solid rgba(255,255,255,0.1)';
            entry.style.alignItems = 'center';

            const iconBox = document.createElement('div');
            iconBox.className = 'inv-slot';
            iconBox.style.minWidth = '40px';
            iconBox.style.height = '40px';
            iconBox.draggable = skill.type === 'active';
            iconBox.innerHTML = `<span style="font-size: 1.5rem;">${skill.iconEmoji || '✨'}</span>`;

            // Highlight rarity
            const rarity = skill.rarity || { color: 0x9d9d9d };
            iconBox.style.border = `2px solid rgba(${rarity.color >> 16 & 255}, ${rarity.color >> 8 & 255}, ${rarity.color & 255}, 0.5)`;

            if (skill.type === 'active') {
                iconBox.ondragstart = (e) => {
                    e.dataTransfer.setData('text/plain', skill.id); // Changed to 'text/plain'
                };
            }

            const info = document.createElement('div');
            info.style.flex = '1';
            info.style.textAlign = 'left';
            info.innerHTML = `
                <div style="font-weight: bold; color: #ffd700;">${skill.name} <span style="font-size: 0.7rem; color: #aaa;">(${skill.type})</span></div>
                <div style="font-size: 0.75rem; color: rgba(255,255,255,0.7);">${skill.description}</div>
                ${skill.cooldown ? `<div style="font-size: 0.7rem; color: #3498db;">Cooldown: ${skill.cooldown}s</div>` : ''}
            `;

            entry.appendChild(iconBox);
            entry.appendChild(info);

            if (skill.type === 'active') {
                const moveBtn = document.createElement('button');
                moveBtn.className = 'btn';
                moveBtn.style.padding = '4px 8px';
                moveBtn.style.fontSize = '0.7rem';
                moveBtn.innerText = 'Move skill';
                moveBtn.onclick = () => {
                    // Ensure hotbar is initialized
                    if (!this.game.hotbar) {
                        this.game.hotbar = new Array(13).fill(null);
                        this.game.hotbar[1] = 'autoattack';
                    }

                    // Check if skill already exists on hotbar
                    const existingSlot = this.game.hotbar.indexOf(skill.id);
                    if (existingSlot !== -1 && existingSlot >= 2 && existingSlot <= 9) {
                        alert(`${skill.name} is already on hotbar slot ${existingSlot}!`);
                        return;
                    }

                    // Auto-assign logic: find next free slot in hotbar (2-9)
                    for (let i = 2; i <= 9; i++) {
                        // Check if slot is empty (null, undefined, empty string, or any falsy value except 0)
                        if (!this.game.hotbar[i]) {
                            this.game.hotbar[i] = skill.id;
                            console.log(`✓ Assigned ${skill.name} to slot ${i}`);
                            this.updateHUD();
                            console.log('HUD updated, new hotbar state:', this.game.hotbar);
                            alert(`${skill.name} assigned to hotkey ${i}!`);
                            return;
                        }
                    }
                    // If all full, alert user
                    console.log("Hotbar slots 2-9 are full!");
                    console.log("Full hotbar state:", this.game.hotbar);
                    alert("Hotbar is full! Remove a skill first.");
                };
                entry.appendChild(moveBtn);
            }

            content.appendChild(entry);
        });
    }

    showWelcome() {
        this.show(); // Ensure ui-root is visible!
        document.getElementById('welcome-popup').classList.remove('hidden');
    }

    setupEventListeners() {
        const mainMenu = document.getElementById('main-menu');
        const newGamePrompt = document.getElementById('new-game-prompt');
        const loadGamePanel = document.getElementById('load-game-panel');

        document.getElementById('new-game-btn').onclick = () => {
            mainMenu.classList.add('hidden');
            newGamePrompt.classList.remove('hidden');
            document.getElementById('hero-name-input').focus();
        };

        document.getElementById('load-game-btn').onclick = () => {
            mainMenu.classList.add('hidden');
            loadGamePanel.classList.remove('hidden');
            this.renderSaveList();
        };

        document.getElementById('back-btn').onclick = () => {
            newGamePrompt.classList.add('hidden');
            mainMenu.classList.remove('hidden');
        };

        document.getElementById('load-back-btn').onclick = () => {
            loadGamePanel.classList.add('hidden');
            mainMenu.classList.remove('hidden');
        };

        document.getElementById('start-game-btn').onclick = () => {
            const name = document.getElementById('hero-name-input').value || 'Unbound';
            this.game.startNewGame(name);
            newGamePrompt.classList.add('hidden');
        };

        document.getElementById('exit-btn').onclick = () => {
            window.close();
        };

        // Pause Menu Listeners
        document.getElementById('resume-btn').onclick = () => this.game.togglePause();
        document.getElementById('pause-exit-btn').onclick = () => {
            this.game.togglePause();
            this.game.saveGame();
            this.game.returnToMenu();
        };
        document.getElementById('keybinds-btn').onclick = () => {
            document.getElementById('pause-menu').classList.add('hidden');
            document.getElementById('keybinds-panel').classList.remove('hidden');
            this.tempKeybinds = JSON.parse(JSON.stringify(this.game.keybinds || {}));
            this.renderKeybinds();
        };
        document.getElementById('keybinds-back-btn').onclick = () => {
            document.getElementById('keybinds-panel').classList.add('hidden');
            document.getElementById('pause-menu').classList.remove('hidden');
        };
        document.getElementById('keybinds-reset-btn').onclick = () => {
            if (confirm('Reset all keybinds to defaults?')) {
                localStorage.removeItem('wowClone_keybinds');
                this.game.keybinds = {
                    1: 'Digit1', 2: 'Digit2', 3: 'Digit3', 4: 'Digit4', 5: 'Digit5',
                    6: 'Digit6', 7: 'Digit7', 8: 'Digit8', 9: 'Digit9',
                    inventory: 'KeyB', stats: 'KeyC', quests: 'KeyQ',
                    achievements: 'KeyL', guides: 'KeyG', spellbook: 'KeyK', talents: 'KeyT'
                };
                this.tempKeybinds = JSON.parse(JSON.stringify(this.game.keybinds));
                this.renderKeybinds();
            }
        };

        // Save binds listener
        document.getElementById('save-keybinds-btn').onclick = () => {
            this.game.keybinds = JSON.parse(JSON.stringify(this.tempKeybinds));
            localStorage.setItem('wowClone_keybinds', JSON.stringify(this.game.keybinds));
            this.game.spawnFloatingText("Keybinds Saved!", window.innerWidth / 2, window.innerHeight / 2, "#00ff00", true);

            document.getElementById('keybinds-panel').classList.add('hidden');
            document.getElementById('pause-menu').classList.remove('hidden');
        };
    }

    togglePauseMenu(show) {
        if (show) {
            document.getElementById('pause-menu').classList.remove('hidden');
        } else {
            document.getElementById('pause-menu').classList.add('hidden');
            document.getElementById('keybinds-panel').classList.add('hidden');
        }
    }

    renderKeybinds() {
        const content = document.getElementById('keybinds-content');
        content.innerHTML = '';

        // If tempKeybinds is empty, initialize it from current binds
        if (Object.keys(this.tempKeybinds).length === 0) {
            this.tempKeybinds = JSON.parse(JSON.stringify(this.game.keybinds || {}));
        }

        const actions = Object.keys(this.tempKeybinds);

        actions.forEach(action => {
            const row = document.createElement('div');
            row.style.display = 'flex';
            row.style.justifyContent = 'space-between';
            row.style.alignItems = 'center';
            row.style.padding = '8px';
            row.style.background = 'rgba(255,255,255,0.05)';
            row.style.borderRadius = '4px';
            row.style.marginBottom = '5px';

            const label = document.createElement('span');
            label.style.fontSize = '0.9rem';
            label.innerText = action === '1' ? 'Auto Attack (Slot 1)' : action.replace(/^\d+$/, 'Slot $&').replace(/^\w/, c => c.toUpperCase());

            const bindBtn = document.createElement('button');
            bindBtn.className = 'btn';
            bindBtn.style.minWidth = '120px';
            bindBtn.style.fontSize = '0.8rem';
            bindBtn.innerText = this.tempKeybinds[action] || 'None';

            bindBtn.onclick = () => {
                bindBtn.innerText = 'Listening...';
                bindBtn.style.borderColor = '#ffd700';
                this.game.isBinding = true;

                const listen = (e) => {
                    e.preventDefault();
                    e.stopPropagation();

                    let code;
                    if (e.type === 'mousedown') {
                        code = `Mouse${e.button}`;
                    } else {
                        code = e.code;
                    }

                    // Prevent Esc from being bound (it's for closing)
                    if (code === 'Escape') {
                        this.game.isBinding = false;
                        this.renderKeybinds();
                        return;
                    }

                    // Remove this code from any other action to prevent duplicates
                    Object.keys(this.tempKeybinds).forEach(act => {
                        if (this.tempKeybinds[act] === code) this.tempKeybinds[act] = null;
                    });

                    this.tempKeybinds[action] = code;
                    this.game.isBinding = false;

                    window.removeEventListener('keydown', listen, true);
                    window.removeEventListener('mousedown', listen, true);
                    this.renderKeybinds();
                };

                // Capture phase listener to beat global game listener
                setTimeout(() => {
                    window.addEventListener('keydown', listen, { once: true, capture: true });
                    window.addEventListener('mousedown', listen, { once: true, capture: true });
                }, 50);
            };

            row.appendChild(label);
            row.appendChild(bindBtn);
            content.appendChild(row);
        });
    }


    renderSaveList() {
        const list = document.getElementById('save-list');
        const saves = this.game.saveSystem.getSaves();
        list.innerHTML = saves.length ? '' : '<p>No saves found</p>';

        saves.forEach(name => {
            const container = document.createElement('div');
            container.style.display = 'flex';
            container.style.gap = '0.5rem';

            const btn = document.createElement('button');
            btn.className = 'btn';
            btn.style.flex = '1';
            btn.innerText = name;
            btn.onclick = () => {
                this.game.loadGame(name);
                document.getElementById('load-game-panel').classList.add('hidden');
            };

            const delBtn = document.createElement('button');
            delBtn.className = 'btn';
            delBtn.style.backgroundColor = '#cc0000';
            delBtn.innerText = 'Delete';
            delBtn.onclick = () => {
                if (confirm(`Delete save "${name}"?`)) {
                    this.game.saveSystem.delete(name);
                    this.renderSaveList();
                }
            };

            container.appendChild(btn);
            container.appendChild(delBtn);
            list.appendChild(container);
        });
    }

    hide() {
        this.uiRoot.classList.add('hidden');
    }

    show() {
        this.uiRoot.classList.remove('hidden');
    }
}
