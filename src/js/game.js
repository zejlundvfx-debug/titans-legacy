import { Application, Sprite, Assets, Container, Graphics, Color, Text, TextStyle } from 'https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.mjs';
import { Player } from './player.js';
import { Menu } from './ui.js';
import { SaveSystem } from './save.js';
import { World } from './world.js';
import { Minimap } from './minimap.js';
import { Mob } from './mob.js';
import { RankSystem } from './systems/rank.js';
import { Inventory } from './systems/inventory.js';
import { StatSystem } from './systems/stats.js';
import { TalentSystem } from './systems/talents.js';
import { LootSphere } from './loot.js';
import { SKILL_DATA } from './systems/skills.js';

class Game {
    constructor() {
        this.app = new Application();
        this.initialized = false;
        this.hotbar = new Array(13).fill(null);
        this.hotbar[1] = 'autoattack';
        this.cooldowns = {};
        this.skills = []; // Collected skills

        // FPS tracking
        this.fpsFrames = 0;
        this.fpsLastTime = Date.now();
        this.currentFPS = 60;

        // DPS Meter tracking
        this.damageLog = {}; // { 'Auto Attack': { total: 0, count: 0 }, ... }

        this.keybinds = JSON.parse(localStorage.getItem('wowClone_keybinds')) || {
            1: 'Digit1', 2: 'Digit2', 3: 'Digit3', 4: 'Digit4', 5: 'Digit5',
            6: 'Digit6', 7: 'Digit7', 8: 'Digit8', 9: 'Digit9',
            inventory: 'KeyB', stats: 'KeyC', quests: 'KeyQ',
            achievements: 'KeyL', guides: 'KeyG', spellbook: 'KeyK', talents: 'KeyT'
        };
    }

    async init() {
        await this.app.init({
            antialias: true,
            backgroundColor: 0x0d0d0d,
            resizeTo: window
        });
        document.getElementById('game-container').appendChild(this.app.canvas);

        // Persistent Layers
        this.gameLayer = new Container(); // World, Player, Mobs
        this.menuLayer = new Container(); // Start screen background
        this.uiLayer = new Container();   // Minimap, HUD (Pixi part), Cursor

        this.app.stage.addChild(this.gameLayer);
        this.app.stage.addChild(this.menuLayer);
        this.app.stage.addChild(this.uiLayer);

        this.setupCursor();

        this.saveSystem = new SaveSystem();
        this.menu = new Menu(this);

        this.player = null;
        this.mobs = [];
        this.isRunning = false;
        this.isPaused = false;
        this.loots = [];
        this.projectiles = [];
        this.targetMob = null;
        this.initialized = true;
        this.loots = [];
        this.projectiles = [];
        this.targetMob = null;
        this.isAutoAttacking = false;
        this.lastAttackTime = 0;
        this.attackInterval = 1000; // 1 second base

        // Hand-Drawn Pixel Dragon (Background Animation)
        this.bgContainer = new Container();
        const dragon = new Graphics();

        // Stars/Background detail
        for (let i = 0; i < 50; i++) {
            dragon.rect(Math.random() * window.innerWidth - window.innerWidth / 2,
                Math.random() * window.innerHeight - window.innerHeight / 2, 2, 2).fill(0x444444);
        }

        // Dragon Body - More vivid
        dragon.rect(-100, -20, 200, 60).fill(0x880000); // Brighter red body
        dragon.rect(100, -60, 40, 60).fill(0x880000);  // Neck
        dragon.rect(130, -80, 50, 30).fill(0x880000);  // Head
        dragon.rect(-150, -40, 60, 20).fill(0x880000); // Tail

        // Wings
        dragon.poly([-50, -20, 0, -150, 50, -20]).fill(0xaa3333);

        // Rider
        dragon.circle(0, -40, 15).fill(0x00ffff); // Glowing rider head
        dragon.rect(-10, -25, 20, 20).fill(0x333333); // Rider body

        // Landscape details
        dragon.rect(-window.innerWidth / 2, 100, window.innerWidth, 200).fill(0x1a3317); // Dark green ground
        dragon.poly([-window.innerWidth / 2, 100, -window.innerWidth / 4, -50, 0, 100]).fill(0x222222); // Mt 1
        dragon.poly([0, 100, window.innerWidth / 4, -20, window.innerWidth / 2, 100]).fill(0x111111);   // Mt 2

        this.bgContainer.addChild(dragon);
        this.bgContainer.position.set(window.innerWidth / 2, window.innerHeight / 2);
        this.bgContainer.alpha = 0.5;
        this.menuLayer.addChild(this.bgContainer); // Add to menu layer
        this.bgSprite = this.bgContainer;

        window.addEventListener('mousedown', (e) => {
            if (!this.isRunning || this.isPaused) return;
            const pointer = { x: e.clientX, y: e.clientY };

            // Selection logic
            let clickedEnemy = false;
            for (const mob of this.mobs) {
                if (mob.container) {
                    const bounds = mob.container.getBounds();
                    if (pointer.x >= bounds.x && pointer.x <= bounds.x + bounds.width &&
                        pointer.y >= bounds.y && pointer.y <= bounds.y + bounds.height) {
                        this.targetMob = mob;
                        clickedEnemy = true;

                        if (e.button === 0 || e.button === 2) { // Left or Right Click
                            this.isAutoAttacking = true;
                            // Check if in range for immediate attack
                            const dist = Math.sqrt(Math.pow(mob.container.x - this.player.worldX, 2) + Math.pow(mob.container.y - this.player.worldY, 2));
                            if (dist < 150) {
                                this.player.attack();
                                this.doTimedAttack();
                                this.lastAttackTime = Date.now();
                            } else {
                                this.player.attack(); // Just play animation
                            }
                        }
                        break;
                    }
                }
            }

            // If we click background, clear target
            if (!clickedEnemy && e.button === 0 && e.target.tagName === 'CANVAS') {
                this.targetMob = null;
                this.isAutoAttacking = false;
            }
        });

        window.addEventListener('contextmenu', (e) => {
            if (this.isRunning) e.preventDefault();
        });

        // Key Bindings
        window.addEventListener('keydown', (e) => {
            if (!this.isRunning || this.isBinding) return;
            if (e.code === 'Escape') {
                this.togglePause();
            }

            // Generic Keybind Handler
            if (this.keybinds) {
                // Find action bound to this key
                const action = Object.entries(this.keybinds).find(([act, key]) => key === e.code);
                if (action) {
                    const slotId = parseInt(action[0]);
                    if (!isNaN(slotId)) {
                        if (slotId === 1) { // Auto-attack slot
                            if (!this.targetMob) this.targetMob = this.findNearestMob();
                            if (this.targetMob) {
                                this.isAutoAttacking = true;
                                const dist = Math.sqrt(Math.pow(this.targetMob.container.x - this.player.worldX, 2) + Math.pow(this.targetMob.container.y - this.player.worldY, 2));
                                if (dist < 150) {
                                    this.player.attack();
                                    this.doTimedAttack();
                                    this.lastAttackTime = Date.now();
                                } else {
                                    // Too far for immediate hit, but we still play animation and enable auto-state
                                    this.player.attack();
                                }
                            }
                        } else {
                            const skillId = this.hotbar?.[slotId];
                            if (skillId) this.useSkill(skillId);
                        }
                    } else if (action[0] === 'inventory') this.menu.toggleInventory();
                    else if (action[0] === 'stats') this.menu.toggleStats();
                    else if (action[0] === 'quests') this.menu.toggleQuests();
                    else if (action[0] === 'achievements') this.menu.toggleAchievements();
                    else if (action[0] === 'guides') this.menu.toggleGuides();
                    else if (action[0] === 'spellbook') this.menu.toggleSpellbook();
                    return; // Input handled
                }
            }

            // Fallback Defaults (if not overridden)
            if (e.code === 'Digit1') {
                if (!this.targetMob) this.targetMob = this.findNearestMob();
                if (this.targetMob) this.player.attack();
            }
            const skillMatch = e.code.match(/Digit([2-9])/);
            if (skillMatch) {
                const slot = parseInt(skillMatch[1]);
                if (this.hotbar?.[slot]) this.useSkill(this.hotbar[slot]);
            }
            if (e.code === 'KeyB') this.menu.toggleInventory();
            if (e.code === 'KeyC') this.menu.toggleStats();
            if (e.code === 'KeyT') this.menu.toggleTalents();
            if (e.code === 'KeyQ') this.menu.toggleQuests();
            if (e.code === 'KeyL') this.menu.toggleAchievements();
            if (e.code === 'KeyG') this.menu.toggleGuides();
            if (e.code === 'KeyK') this.menu.toggleSpellbook();
        });

        // Mouse Bindings
        window.addEventListener('mousedown', (e) => {
            if (!this.isRunning || this.isPaused || this.isBinding) return;
            if (this.keybinds) {
                const code = `Mouse${e.button}`;
                const action = Object.entries(this.keybinds).find(([act, key]) => key === code);
                if (action) {
                    e.preventDefault(); // Prevent default clicks if bound
                    const slotId = parseInt(action[0]);
                    if (!isNaN(slotId) && this.hotbar?.[slotId]) {
                        if (slotId === 1) { // Slot 1 is auto-attack
                            if (!this.targetMob) this.targetMob = this.findNearestMob();
                            if (this.targetMob) {
                                this.isAutoAttacking = true;
                                this.player.attack();
                            }
                        } else {
                            this.useSkill(this.hotbar[slotId]);
                        }
                    }
                }
            }
        });

        // Start game loop
        this.app.ticker.add(this.update.bind(this));

        console.log("Game initialized!");
    }

    async loadAssets() {
    }

    setupCursor() {
        this.cursorElement = document.createElement('div');
        this.cursorElement.id = 'ingame-cursor';
        this.cursorElement.style.position = 'fixed';
        this.cursorElement.style.pointerEvents = 'none';
        this.cursorElement.style.zIndex = '9999';
        this.cursorElement.style.width = '32px';
        this.cursorElement.style.height = '32px';
        this.cursorElement.style.transform = 'translate(-50%, -50%)';

        // Sword SVG
        this.swordSVG = `
            <svg viewBox="0 0 32 32" width="32" height="32" style="transform: rotate(45deg);">
                <circle cx="16" cy="16" r="14" fill="red" fill-opacity="0" id="cursor-glow" />
                <path d="M14 2 L18 2 L18 20 L14 20 Z" fill="#fff" stroke="#000" stroke-width="1" /> <!-- Blade -->
                <path d="M11 20 L21 20 L21 23 L11 23 Z" fill="#852" stroke="#000" stroke-width="1" /> <!-- Guard -->
                <path d="M15 23 L17 23 L17 30 L15 30 Z" fill="#531" stroke="#000" stroke-width="1" /> <!-- Handle -->
            </svg>
        `;

        // Normal Cursor (Black with white inner edge)
        this.normalSVG = `
            <svg viewBox="0 0 32 32" width="32" height="32">
                <path d="M8 4 L22 18 L16 18 L16 26 L12 18 L8 18 Z" fill="black" stroke="white" stroke-width="1.5" />
            </svg>
        `;

        this.cursorElement.innerHTML = this.normalSVG;
        document.body.appendChild(this.cursorElement);

        window.addEventListener('mousemove', (e) => {
            this.cursorElement.style.left = e.clientX + 'px';
            this.cursorElement.style.top = e.clientY + 'px';
            if (this.isRunning) this.checkHover(e);
        });
    }

    checkHover(e) {
        if (!this.isRunning) return;

        let hoveringEnemy = false;
        const pointer = { x: e.clientX, y: e.clientY };

        for (const mob of this.mobs) {
            if (!mob.container) continue;
            const bounds = mob.container.getBounds();
            // Manual bounds check for Pixi.js v8 compatibility
            if (pointer.x >= bounds.x && pointer.x <= bounds.x + bounds.width &&
                pointer.y >= bounds.y && pointer.y <= bounds.y + bounds.height) {
                hoveringEnemy = true;
                break;
            }
        }

        if (hoveringEnemy) {
            if (this.cursorState !== 'sword') {
                this.cursorElement.innerHTML = this.swordSVG;
                this.cursorState = 'sword';
            }
            const glow = document.getElementById('cursor-glow');
            if (glow) glow.setAttribute('fill-opacity', '0.4');
        } else {
            if (this.cursorState !== 'normal') {
                this.cursorElement.innerHTML = this.normalSVG;
                this.cursorState = 'normal';
            }
        }
    }

    startNewGame(name) {
        this.saveSystem.setSaveName(name);
        this.initGame();
    }

    loadGame(name) {
        this.saveSystem.setSaveName(name);
        const data = this.saveSystem.load();
        this.initGame(data);
    }

    initGame(saveData = null) {
        // Cleanup old game if exists
        this.gameLayer.removeChildren();
        this.uiLayer.removeChildren();

        this.bgSprite.visible = false;
        this.gameLayer.visible = true;

        this.world = new World(this);
        this.player = new Player(this);
        this.minimap = new Minimap(this);
        this.rankSystem = new RankSystem(this);
        this.inventory = new Inventory(this);
        this.statSystem = new StatSystem(this);
        this.talentSystem = new TalentSystem(this);

        this.mobs = [];
        this.loots = [];
        this.targetMob = null;
        this.spawnTimer = 0;

        // Reinitialize hotbar to ensure clean state
        this.hotbar = new Array(13).fill(null);
        this.hotbar[1] = 'autoattack';
        console.log('Hotbar initialized in initGame:', this.hotbar);

        if (saveData) {
            this.player.worldX = saveData.player.x || 0;
            this.player.worldY = saveData.player.y || 0;

            // Restore Rank System
            if (saveData.rank) {
                this.rankSystem.rank = saveData.rank.rank;
                this.rankSystem.subRank = saveData.rank.subRank;
                this.rankSystem.exp = saveData.rank.exp;
                this.rankSystem.expToNext = saveData.rank.expToNext;
                this.rankSystem.gold = saveData.rank.gold;
                this.rankSystem.silver = saveData.rank.silver || 0;
                this.rankSystem.copper = saveData.rank.copper || 0;
            }

            // Restore Stats
            if (saveData.stats) {
                this.statSystem.baseStats = saveData.stats;

                // Migration: Convert old 'haste' to 'attackSpeed'
                if (this.statSystem.baseStats.haste !== undefined && this.statSystem.baseStats.attackSpeed === undefined) {
                    this.statSystem.baseStats.attackSpeed = 1.0;
                    delete this.statSystem.baseStats.haste;
                    console.log('✓ Migrated old haste stat to attackSpeed');
                }

                // Ensure attackSpeed is never 0 (minimum 1.0)
                if (!this.statSystem.baseStats.attackSpeed || this.statSystem.baseStats.attackSpeed <= 0) {
                    this.statSystem.baseStats.attackSpeed = 1.0;
                    console.log('✓ Fixed attackSpeed to minimum 1.0');
                }
            }

            // Restore Skills and Hotbar
            if (saveData.skills) {
                this.skills = saveData.skills;
                console.log('✓ Restored skills from save:', this.skills.length, 'skills');
            }
            if (saveData.hotbar) {
                this.hotbar = saveData.hotbar;
                console.log('✓ Restored hotbar from save:', this.hotbar);
            }
        }

        this.isRunning = true;
        this.menu.showWelcome();
        console.log("Game Started!");
    }

    saveGame() {
        if (!this.isRunning || !this.player) return;
        this.saveSystem.save({
            player: {
                x: this.player.worldX,
                y: this.player.worldY
            },
            rank: {
                rank: this.rankSystem.rank,
                subRank: this.rankSystem.subRank,
                exp: this.rankSystem.exp,
                expToNext: this.rankSystem.expToNext,
                gold: this.rankSystem.gold,
                silver: this.rankSystem.silver,
                copper: this.rankSystem.copper
            },
            stats: this.statSystem.baseStats,
            skills: this.skills || [],
            hotbar: this.hotbar || new Array(13).fill(null)
        });
    }

    returnToMenu() {
        this.isRunning = false;
        this.bgSprite.visible = true;
        this.gameLayer.visible = false;
        this.menu.show();
        this.menu.renderStartScreen();
        console.log("Returned to Menu");
    }

    update(ticker) {
        if (!this.initialized) return;

        // Background animation (Menu state)
        // Background animation (Menu state)
        if (!this.isRunning || this.isPaused) {
            // Allow background to move slightly? or just freeze
            return;
        }

        this.player.update(ticker);
        this.world.update(this.player.worldX, this.player.worldY);
        this.minimap.update(this.player.worldX, this.player.worldY, this.player.rotation);

        // Update Cooldowns (Section 4)
        if (this.cooldowns) {
            for (let skillId in this.cooldowns) {
                if (this.cooldowns[skillId] > 0) {
                    this.cooldowns[skillId] -= ticker.deltaTime / 60;
                    if (this.cooldowns[skillId] < 0) this.cooldowns[skillId] = 0;
                }
            }
        }

        this.menu.updateHUD();

        // Update FPS counter
        this.fpsFrames++;
        const now = Date.now();
        if (now - this.fpsLastTime >= 1000) {
            this.currentFPS = this.fpsFrames;
            this.fpsFrames = 0;
            this.fpsLastTime = now;
            const fpsEl = document.getElementById('fps-counter');
            if (fpsEl) fpsEl.innerText = `FPS: ${this.currentFPS}`;
        }

        // Mob AI and Spawning
        this.mobs.forEach(mob => mob.update(this.player.worldX, this.player.worldY, ticker));
        this.loots.forEach(loot => loot.update(ticker));
        this.projectiles.forEach((p, i) => {
            if (p.destroyed) {
                this.projectiles.splice(i, 1);
                return;
            }
            p.update(ticker);
        });
        if (this.familiars) {
            this.familiars.forEach(f => f.update(ticker));
        }
        this.handleSpawning(ticker);

        // Auto Attack Logic
        if (this.targetMob && this.isAutoAttacking) {
            const now = Date.now();
            const dist = Math.sqrt(Math.pow(this.targetMob.container.x - this.player.worldX, 2) + Math.pow(this.targetMob.container.y - this.player.worldY, 2));

            // Attack Speed: 1.0 = 1 attack/second. Haste adds % speed.
            let attackSpeed = this.statSystem.get('attackSpeed');
            const haste = this.statSystem.get('haste');
            if (haste > 0) attackSpeed *= (1 + haste / 100);

            // Safety check: ensure attackSpeed is never 0 or negative
            if (!attackSpeed || attackSpeed <= 0) {
                attackSpeed = 1.0;
                console.warn('⚠️ attackSpeed was 0 or negative, reset to 1.0');
            }
            const attackInterval = 1000 / attackSpeed; // Base 1000ms divided by speed multiplier

            // Base range is 150 to be more forgiving
            if (dist < 150 && now - this.lastAttackTime > attackInterval) {
                console.log('✓ ATTACKING MOB');
                this.lastAttackTime = now;
                this.player.attack();
                this.doTimedAttack();
            }
        }

        // Auto-save simulation
        if (Math.random() < 0.001) {
            this.saveGame();
        }
    }

    handleSpawning(ticker) {
        this.spawnTimer += ticker.deltaTime;
        if (this.spawnTimer > 30 && this.mobs.length < 50) { // Capped at 50, faster check
            this.spawnTimer = 0;
            const angle = Math.random() * Math.PI * 2;
            const dist = 600 + Math.random() * 800; // 600-1400 units (Wide range)
            const x = this.player.worldX + Math.cos(angle) * dist;
            const y = this.player.worldY + Math.sin(angle) * dist;

            // Increase Rat/Goblin weight
            const rand = Math.random();
            let type = 'wolf';
            if (rand < 0.4) type = 'goblin';
            else if (rand < 0.7) type = 'wolf';
            else if (rand < 0.9) type = 'orc';
            else type = 'dragonling';

            this.mobs.push(new Mob(this, type, x, y, this.rankSystem.getRankIndex()));
        }
    }

    doTimedAttack() {
        if (!this.targetMob) {
            console.log('doTimedAttack called but no target');
            return;
        }

        console.log('doTimedAttack executing on mob:', this.targetMob.mobName, 'HP:', this.targetMob.hp);

        const stats = this.statSystem;
        // Base damage: 20-30
        let baseDamage = 20 + Math.floor(Math.random() * 11);

        // Strength: +1 damage per 1 strength
        const strength = stats.get('strength');
        baseDamage += strength;

        // 5% Base Miss Chance - Reduced by Agility (e.g. 0.1% per Agility)
        const agility = stats.get('agility');
        const missChance = Math.max(0, 0.05 - (agility * 0.001));
        if (Math.random() < missChance) {
            this.spawnFloatingText("MISS", this.targetMob.container.x, this.targetMob.container.y - 40, '#cccccc', true);
            return;
        }

        // 5% Chance to Dodge (Enemy dodges)
        if (Math.random() < 0.05) {
            this.spawnFloatingText("DODGE", this.targetMob.container.x, this.targetMob.container.y - 40, '#cccccc', true);
            return;
        }

        // Critical Strike Logic
        const critChance = stats.get('critChance'); // e.g. 1.1% + Agility bonus
        const isCrit = (Math.random() * 100) < critChance;

        if (isCrit) {
            // Critical Strike Multiplier: 1.5x - 3.0x
            const multiplier = 1.5 + Math.random() * 1.5;
            baseDamage *= multiplier;
        }

        const finalDamage = baseDamage;

        console.log(`Damage calculated: base=${baseDamage.toFixed(1)}, final=${finalDamage.toFixed(1)}, isCrit=${isCrit}`);

        // Physical Damage
        const mobDied = this.targetMob.takeDamage(finalDamage);

        // Track damage for DPS meter
        this.trackDamage('Auto Attack', finalDamage);

        // Check if mob still exists before accessing properties
        if (!this.targetMob) {
            console.log('Mob was removed during takeDamage');
            return;
        }

        console.log(`Mob HP after damage: ${this.targetMob.hp}, died=${mobDied}`);

        if (mobDied) {
            this.handleMobDeath(this.targetMob);
            return; // Exit early since mob is dead
        }

        // Only spawn floating text if mob still exists
        if (this.targetMob && this.targetMob.container) {
            this.spawnFloatingText(Math.floor(finalDamage), this.targetMob.container.x, this.targetMob.container.y - 40, isCrit ? '#ff0000' : '#ffffff', isCrit);
        }

        // Lifesteal (Healing)
        const lifesteal = stats.get('lifesteal'); // e.g., 5 means 5%
        if (lifesteal > 0) {
            const heal = finalDamage * (lifesteal / 100);
            if (heal > 0) this.player.heal(heal);
        }

        // Life Leech Skill Passive (Legacy skill support)
        if (this.skills.find(s => s.id === 'lifeleech')) {
            const heal = finalDamage * 0.05;
            this.player.heal(heal);
        }

        // Additional enemies (Cleave)
        const extraEnemies = stats.get('extraEnemiesHit');
        if (extraEnemies > 0) {
            let hits = 0;
            for (const m of this.mobs) {
                if (m !== this.targetMob && hits < extraEnemies) {
                    const d = Math.sqrt(Math.pow(m.container.x - this.player.worldX, 2) + Math.pow(m.container.y - this.player.worldY, 2));
                    if (d < 100) {
                        m.takeDamage(finalDamage * 0.5);
                        this.spawnFloatingText(Math.floor(finalDamage * 0.5), m.container.x, m.container.y - 40, '#ffffff');
                        hits++;
                    }
                }
            }
        }

        // Elemental Damage (Separate texts)
        const elements = [
            { type: 'fire', dmg: stats.get('fireDmg'), color: '#ff4400' },
            { type: 'frost', dmg: stats.get('frostDmg'), color: '#00ccff' },
            { type: 'nature', dmg: stats.get('natureDmg'), color: '#00ff44' },
            { type: 'shadow', dmg: stats.get('shadowDmg'), color: '#aa00ff' },
            { type: 'holy', dmg: stats.get('holyDmg'), color: '#ffff00' }
        ];

        // Capture target for timeouts to avoid "changing target" bugs
        const target = this.targetMob;

        elements.forEach((el, index) => {
            if (el.dmg > 0) {
                // Intellect increase: +1% elemental dmg per Intellect
                const intellect = stats.get('intellect');
                const intellectBonus = 1 + (intellect * 0.01);
                const finalElDmg = el.dmg * intellectBonus;

                setTimeout(() => {
                    // Check if target still exists and is alive
                    if (!target || !target.container || target.hp <= 0) return;

                    target.takeDamage(finalElDmg);
                    this.trackDamage('Elemental: ' + el.type, finalElDmg);
                    this.spawnFloatingText(Math.floor(finalElDmg), target.container.x + (Math.random() - 0.5) * 40, target.container.y - 60 - (index * 20), el.color, false, el.type);
                }, 100 * (index + 1));
            }
        });

        // Additional Attack Chance
        if (Math.random() < (stats.get('additionalAttackChance') / 100)) {
            setTimeout(() => {
                // Check if target still valid for extra attack
                if (this.targetMob) this.doTimedAttack();
            }, 200);
        }
    }

    handleMobDeath(mob) {
        this.rankSystem.addExp(25);
        // Additional enemies logic could go here or in takeDamage
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        this.menu.togglePauseMenu(this.isPaused);
    }

    spawnFloatingText(content, x, y, color = '#ffffff', isCrit = false, elementType = null, duration = 180) {
        const container = new Container();

        // Random spread offset - WIDER SPREAD
        const offsetX = (Math.random() - 0.5) * 120; // +/- 60px
        const offsetY = (Math.random() - 0.5) * 120; // +/- 60px

        const style = new TextStyle({
            fontFamily: 'Outfit',
            fontSize: isCrit ? 24 : 18,
            fontWeight: (isCrit || elementType) ? 'bold' : 'normal',
            fill: color,
            stroke: { color: '#000000', width: 2 }, // Thin black outline
            dropShadow: { color: '#000000', blur: 2, distance: 2, alpha: 0.8 } // Drop shadow
        });

        const text = new Text({ text: content.toString(), style });
        text.anchor.set(0.5);
        container.addChild(text);

        if (elementType) {
            const icon = new Graphics();
            if (elementType === 'fire') {
                icon.rect(-4, -4, 8, 8).fill(0xff4400);
                icon.rect(-2, -6, 4, 4).fill(0xffcc00);
            } else if (elementType === 'frost') {
                icon.rect(-4, -4, 8, 8).fill(0x00aaff);
                icon.rect(-5, -1, 10, 2).fill(0xffffff);
            } else if (elementType === 'nature') {
                icon.rect(-4, -4, 8, 8).fill(0x00ff44);
            } else if (elementType === 'shadow') {
                icon.rect(-4, -4, 8, 8).fill(0x6600aa);
            } else if (elementType === 'holy') {
                icon.circle(0, 0, 5).fill(0xffff00);
            }
            icon.x = -text.width / 2 - 12;
            container.addChild(icon);
        }

        container.x = x + offsetX;
        container.y = y + offsetY;
        this.world.objectContainer.addChild(container);

        let elapsed = 0;
        const fade = (ticker) => {
            elapsed += ticker.deltaTime;
            container.y -= 0.3 * ticker.deltaTime; // Rise slowly

            const lifePct = elapsed / duration;
            container.alpha = Math.max(0, 1 - (lifePct * 1.5 - 0.5)); // Start fading after 33% life

            if (lifePct < 0.2) {
                const scale = 0.5 + lifePct * 2.5; // Quick pop in
                container.scale.set(Math.min(1, scale));
            }

            if (lifePct >= 1) {
                this.world.objectContainer.removeChild(container);
                this.app.ticker.remove(fade);
            }
        };
        this.app.ticker.add(fade);
    }

    findNearestMob() {
        let nearest = null;
        let minDist = 600; // Increased search range for auto-target
        this.mobs.forEach(mob => {
            if (!mob.container) return;
            const dist = Math.sqrt(Math.pow(mob.container.x - this.player.worldX, 2) + Math.pow(mob.container.y - this.player.worldY, 2));
            if (dist < minDist) {
                minDist = dist;
                nearest = mob;
            }
        });
        return nearest;
    }

    useSkill(skillId) {
        if (!this.isRunning || this.isPaused) return;

        // Any skill use should trigger auto-attack if we have a target
        if (this.targetMob) {
            this.isAutoAttacking = true;
        }

        const skill = SKILL_DATA.find(s => s.id === skillId);
        if (!skill) return;

        // Check cooldown
        if ((this.cooldowns[skillId] || 0) > 0) return;

        // Trigger logic in player
        if (this.player.useSkill(skill)) {
            // Set cooldown
            this.cooldowns[skillId] = skill.cooldown;
            return true;
        }
    }

    spawnProjectile(type, x, y, target) {
        const p = {
            type,
            x,
            y,
            target,
            container: new Container(),
            destroyed: false,
            update: (ticker) => {
                if (!target || !target.container || target.hp <= 0) {
                    p.destroy();
                    return;
                }
                const dx = target.container.x - p.x;
                const dy = target.container.y - p.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 20) {
                    // Fireball Damage: 200% Strength + Intellect bonus
                    let dmg = this.statSystem.get('strength') * 2;
                    if (type === 'fireball') {
                        const intellect = this.statSystem.get('intellect');
                        dmg *= (1 + intellect * 0.02); // Fireball scales better with Int
                    }

                    target.takeDamage(dmg);
                    this.trackDamage(type === 'fireball' ? 'Fireball' : 'Projectile', dmg);
                    this.spawnFloatingText(Math.floor(dmg), target.container.x, target.container.y - 40, type === 'fireball' ? '#ff4400' : '#ffffff');

                    // Impact explosion for Fireball
                    if (type === 'fireball') {
                        const explosion = new Graphics().circle(0, 0, 30).fill({ color: 0xff4400, alpha: 0.5 });
                        explosion.x = target.container.x;
                        explosion.y = target.container.y;
                        this.world.objectContainer.addChild(explosion);
                        setTimeout(() => this.world.objectContainer.removeChild(explosion), 100);
                    }

                    p.destroy();
                    return;
                }
                const angle = Math.atan2(dy, dx);
                p.x += Math.cos(angle) * 12 * ticker.deltaTime;
                p.y += Math.sin(angle) * 12 * ticker.deltaTime;
                p.container.x = p.x;
                p.container.y = p.y;
                p.container.rotation = angle;

                // Trail effect for Fireball
                if (type === 'fireball' && Math.random() < 0.3) {
                    const spark = new Graphics().rect(-2, -2, 4, 4).fill(0xffaa00);
                    spark.x = p.x - Math.cos(angle) * 10;
                    spark.y = p.y - Math.sin(angle) * 10;
                    this.world.objectContainer.addChild(spark);
                    setTimeout(() => this.world.objectContainer.removeChild(spark), 200);
                }
            },
            destroy: () => {
                this.world.objectContainer.removeChild(p.container);
                p.destroyed = true;
            }
        };

        const g = new Graphics();
        if (type === 'fireball') {
            // Animated Fireball
            g.poly([-15, 0, 0, -8, 10, 0, 0, 8]).fill(0xff4400); // Tear shape
            g.circle(0, 0, 6).fill(0xffcc00); // Inner core
        } else {
            g.circle(0, 0, 4).fill(0xffffff);
        }
        p.container.addChild(g);
        p.container.x = x;
        p.container.y = y;
        this.world.objectContainer.addChild(p.container);
    }

    spawnFamiliar(x, y) {
        const f = {
            container: new Container(),
            timer: 1500, // 25 seconds at 60fps approx
            lastAttack: 0,
            update: (ticker) => {
                f.timer -= ticker.deltaTime;
                if (f.timer <= 0) {
                    f.destroy();
                    return;
                }
                // Follow player
                const dx = this.player.worldX - f.container.x;
                const dy = this.player.worldY - f.container.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 50) {
                    f.container.x += (dx / dist) * 4 * ticker.deltaTime;
                    f.container.y += (dy / dist) * 4 * ticker.deltaTime;
                }
                // Attack nearest
                const now = Date.now();
                if (now - f.lastAttack > 1500) {
                    const nearest = this.findNearestTo(f.container.x, f.container.y);
                    if (nearest && Math.sqrt(Math.pow(nearest.container.x - f.container.x, 2) + Math.pow(nearest.container.y - f.container.y, 2)) < 150) {
                        const dmg = 6 + Math.random() * 12; // 6-18 damage as requested
                        nearest.takeDamage(dmg);
                        this.trackDamage('Familiar', dmg);
                        f.lastAttack = now;
                        this.spawnFloatingText(Math.floor(dmg), nearest.container.x, nearest.container.y - 40, '#3498db');
                    }
                }
            },
            destroy: () => {
                this.world.objectContainer.removeChild(f.container);
                this.familiars = this.familiars.filter(val => val !== f);
            }
        };

        const g = new Graphics();
        g.rect(-8, -8, 16, 16).fill(0x3498db); // Blue cube familiar
        g.circle(0, -10, 4).fill(0xffffff);
        f.container.addChild(g);
        f.container.x = x;
        f.container.y = y;
        this.world.objectContainer.addChild(f.container);
        if (!this.familiars) this.familiars = [];
        this.familiars.push(f);
    }

    findNearestTo(x, y) {
        let nearest = null;
        let minDist = 400;
        this.mobs.forEach(mob => {
            if (!mob.container) return;
            const dist = Math.sqrt(Math.pow(mob.container.x - x, 2) + Math.pow(mob.container.y - y, 2));
            if (dist < minDist) {
                minDist = dist;
                nearest = mob;
            }
        });
        return nearest;
    }

    trackDamage(sourceName, amount) {
        if (!this.damageLog[sourceName]) {
            this.damageLog[sourceName] = { total: 0, count: 0 };
        }
        this.damageLog[sourceName].total += amount;
        this.damageLog[sourceName].count += 1;
    }

    resetDamageLog() {
        this.damageLog = {};
        console.log('DPS Meter reset');
    }

    getDamageSorted() {
        return Object.entries(this.damageLog)
            .map(([name, data]) => ({ name, ...data }))
            .sort((a, b) => b.total - a.total);
    }
}

const game = new Game();
game.init();
