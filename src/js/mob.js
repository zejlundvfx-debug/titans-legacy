import { Container, Graphics, Text, TextStyle } from 'https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.mjs';

export class Mob {
    constructor(game, type, x, y, rank = 0) {
        this.game = game;
        this.type = type;
        this.rank = rank;

        const types = {
            wolf: { name: 'Wolf', hp: 100, dmg: [7, 12] },
            orc: { name: 'Dark Wolf', hp: 200, dmg: [12, 18] },
            dragonling: { name: 'Prowler', hp: 150, dmg: [15, 20] },
            goblin: { name: 'Rat', hp: 50, dmg: [5, 10] }
        };

        const config = types[type] || types.wolf;
        this.mobName = config.name;
        this.hp = config.hp * Math.pow(1.1, rank);
        this.maxHp = this.hp;
        this.baseDmg = config.dmg;

        this.container = new Container();
        this.container.x = x;
        this.container.y = y;
        this.container.interactive = true;

        this.body = new Graphics();
        this.renderMob(type);
        this.container.addChild(this.body);

        // UI Container (Overhead)
        this.uiContainer = new Container();
        this.uiContainer.y = -50;
        this.container.addChild(this.uiContainer);

        // Name Label
        const nameStyle = new TextStyle({
            fontFamily: 'Outfit',
            fontSize: 12,
            fill: '#ffffff',
            stroke: { color: '#000000', width: 2 }
        });
        this.nameLabel = new Text({ text: `[R${this.rank}] ${this.mobName}`, style: nameStyle });
        this.nameLabel.anchor.set(0.5, 1);
        this.nameLabel.y = -10;
        this.uiContainer.addChild(this.nameLabel);

        // Health Bar
        this.hpBar = new Graphics();
        this.uiContainer.addChild(this.hpBar);

        // HP Label
        const hpStyle = new TextStyle({
            fontFamily: 'Outfit',
            fontSize: 9,
            fill: '#ffffff',
            stroke: { color: '#000000', width: 2 }
        });
        this.hpLabel = new Text({ text: '', style: hpStyle });
        this.hpLabel.anchor.set(0.5, 0.5);
        this.hpLabel.y = 2; // Center in 4px bar
        this.uiContainer.addChild(this.hpLabel);

        this.updateHpBar();

        // Selection Circle (Red Pulsing Circle)
        this.selectionCircle = new Graphics();
        this.selectionCircle.circle(0, 0, 30).fill({ color: 0xff0000, alpha: 0.3 });
        this.selectionCircle.y = 5;
        this.selectionCircle.scale.set(1, 0.5); // Flat ellipse
        this.selectionCircle.visible = false;
        this.container.addChildAt(this.selectionCircle, 0);

        this.game.world.objectContainer.addChild(this.container);
        this.container.zIndex = this.container.y;

        // State
        this.isAggro = false;
        this.lastAttackTime = 0;
        this.bobAmount = 0;
        this.pulseAmount = 0;
        this.wanderTimer = 0;
        this.wanderDir = { x: 0, y: 0 };
        this.stunned = 0;
        this.disarmed = 0;

        // Interaction
        this.container.on('pointerdown', (e) => {
            this.game.targetMob = this;
            e.stopPropagation();
        });
    }

    updateHpBar() {
        this.hpBar.clear();
        // Background (Static Red/Dark)
        this.hpBar.rect(-20, 0, 40, 4).fill(0x440000);
        // Fill (Bright Red)
        const pct = Math.max(0, this.hp / this.maxHp);
        this.hpBar.rect(-20, 0, 40 * pct, 4).fill(0xff0000);

        // Update Text
        if (this.hpLabel) {
            this.hpLabel.text = `HP: ${Math.floor(this.hp)} / ${Math.floor(this.maxHp)}`;
        }
    }

    renderMob(type) {
        this.body.clear();
        if (type === 'wolf') {
            this.body.rect(-12, -10, 24, 15).fill(0x888888); // Body
            this.body.circle(12, -15, 8).fill(0x888888);   // Head
            this.body.circle(15, -18, 2).fill(0xff0000);   // Eyes
        } else if (type === 'goblin') { // Rat
            this.body.circle(0, -5, 6).fill(0x795548);    // Body
            this.body.circle(6, -8, 4).fill(0x795548);    // Head
            this.body.rect(-10, -5, 2, 2).fill(0x5d4037);  // Tail
        } else if (type === 'orc') { // Dark Wolf
            this.body.rect(-15, -12, 30, 18).fill(0x333333); // Body
            this.body.circle(15, -18, 10).fill(0x333333);   // Head
            this.body.circle(18, -21, 3).fill(0xff3300);    // Glowing eyes
        } else { // Prowler (Dragonling base)
            this.body.circle(0, -10, 12).fill(0xcc6600);   // Body
            this.body.poly([-15, -15, 0, -5, -15, 5]).fill(0x994400); // Back spikes
            this.body.circle(12, -15, 8).fill(0xcc6600);   // Head
        }
    }

    update(playerX, playerY, ticker) {
        if (!this.container) return;

        // Stun logic
        if (this.stunned > 0) {
            this.stunned -= ticker.deltaTime;
            this.container.alpha = 0.7;
            this.body.scale.set(this.body.scale.x > 0 ? 0.95 : -0.95, 0.95);
            return;
        }
        this.container.alpha = 1;
        this.body.scale.set(this.body.scale.x > 0 ? 1 : -1, 1);
        this.container.scale.set(1, 1);

        let dist = Math.sqrt(Math.pow(this.container.x - playerX, 2) + Math.pow(this.container.y - playerY, 2));

        if (this.isAggro) {
            // Chase and Attack
            // Chase and Attack
            let target = this.game.player;

            // Familiar Aggro Logic (Tank)
            if (this.game.familiars && this.game.familiars.length > 0) {
                // Find nearest familiar
                let nearestFam = null;
                let minFamDist = 200; // Aggro range for familiar

                this.game.familiars.forEach(f => {
                    const d = Math.sqrt(Math.pow(f.container.x - this.container.x, 2) + Math.pow(f.container.y - this.container.y, 2));
                    if (d < minFamDist) {
                        minFamDist = d;
                        nearestFam = f;
                    }
                });

                if (nearestFam) {
                    target = {
                        worldX: nearestFam.container.x,
                        worldY: nearestFam.container.y,
                        takeDamage: (dmg) => {
                            // Familiar takes damage logic? 
                            // For now, familiars are immortal or duration based, but let's simulate hits
                            this.game.spawnFloatingText("Blocked!", nearestFam.container.x, nearestFam.container.y - 30, '#888888');
                        }
                    };
                    // Override dist for familiar
                    dist = minFamDist;
                }
            }

            if (dist > 35) {
                const dx = target.worldX - this.container.x;
                const dy = target.worldY - this.container.y;
                const moveSpeed = 2;
                this.container.x += (dx / dist) * moveSpeed;
                this.container.y += (dy / dist) * moveSpeed;

                // Rotation (flip)
                if (dx > 0) this.body.scale.x = 1;
                else if (dx < 0) this.body.scale.x = -1;
            }

            // Attack Logic (1s interval)
            const now = Date.now();
            if (dist < 50 && now - this.lastAttackTime > 1000) {
                this.lastAttackTime = now;
                this.performAttackAnimation();
                // Damage range 7-20
                const dmg = Math.floor(7 + Math.random() * 14);

                // 5% Miss Chance
                if (Math.random() < 0.05) {
                    this.game.spawnFloatingText("MISS", this.container.x, this.container.y - 40, '#cccccc');
                } else {
                    target.takeDamage(dmg);

                    // Thorns Reflection (Mob hitting Player)
                    const thorns = this.game.statSystem.get('thorns');
                    if (thorns > 0) {
                        this.takeDamage(thorns);
                        this.game.trackDamage('Thorns', thorns);
                        this.game.spawnFloatingText(`${Math.floor(thorns)} (Thorns)`, this.container.x, this.container.y - 40, '#ccff00');
                    }
                }
            }

            // Walk animation
            this.bobAmount += 0.2 * ticker.deltaTime;
            this.body.pivot.y = Math.sin(this.bobAmount) * 3;
        } else {
            // Wander logic (Neutral)
            this.wanderTimer -= ticker.deltaTime;
            if (this.wanderTimer <= 0) {
                this.wanderTimer = 60 + Math.random() * 120; // 1-3 seconds
                if (Math.random() < 0.6) {
                    this.wanderDir = {
                        x: (Math.random() - 0.5) * 1,
                        y: (Math.random() - 0.5) * 1
                    };
                } else {
                    this.wanderDir = { x: 0, y: 0 };
                }
            }

            this.container.x += this.wanderDir.x * ticker.deltaTime;
            this.container.y += this.wanderDir.y * ticker.deltaTime;

            if (this.wanderDir.x > 0) this.body.scale.x = 1;
            else if (this.wanderDir.x < 0) this.body.scale.x = -1;

            if (this.wanderDir.x !== 0 || this.wanderDir.y !== 0) {
                this.bobAmount += 0.1 * ticker.deltaTime;
                this.body.pivot.y = Math.sin(this.bobAmount) * 2;
            }
        }

        this.container.zIndex = this.container.y;

        // Targeting and Pulse
        const isTargeted = (this.game.targetMob === this);
        this.selectionCircle.visible = isTargeted;
        if (isTargeted) {
            this.pulseAmount += 0.1 * ticker.deltaTime;
            const pulse = 1 + Math.sin(this.pulseAmount) * 0.1;
            this.selectionCircle.scale.set(pulse, pulse * 0.5);
        }
    }

    performAttackAnimation() {
        if (!this.container || this.disarmed > 0) return;
        const originalX = this.body.x;
        const targetX = this.body.scale.x * 15;

        let elapsed = 0;
        const anim = (ticker) => {
            elapsed += ticker.deltaTime;
            if (elapsed < 5) {
                this.body.x += (targetX - this.body.x) * 0.5;
            } else if (elapsed < 15) {
                this.body.x += (originalX - this.body.x) * 0.3;
            } else {
                this.body.x = originalX;
                this.game.app.ticker.remove(anim);
            }
        };
        this.game.app.ticker.add(anim);
    }

    takeDamage(amount) {
        if (typeof amount !== 'number' || isNaN(amount)) return false;

        // Ensure damage is positive (prevent accidental healing)
        const finalAmount = Math.max(0, amount);
        this.hp -= finalAmount;
        this.isAggro = true; // Go aggro when attacked
        this.updateHpBar();

        // Flash effect
        this.body.alpha = 0.5;
        setTimeout(() => { if (this.container) this.body.alpha = 1; }, 100);

        if (this.hp <= 0) {
            this.die();
            return true;
        }
        return false;
    }

    die() {
        import('./systems/inventory.js').then(({ LootGenerator }) => {
            import('./loot.js').then(({ LootSphere }) => {
                // Rage passive trigger
                if (this.game.skills && this.game.skills.find(s => s.id === 'rage')) {
                    this.game.player.rageStacks = Math.min(5, this.game.player.rageStacks + 1);
                    this.game.player.rageTimer = 20;
                    this.game.statSystem.recalculate();
                }

                const drops = LootGenerator.generateDrop(this.rank, this.type);
                drops.forEach(drop => {
                    // Random throw direction
                    const angle = Math.random() * Math.PI * 2;
                    const distance = 50 + Math.random() * 50; // 1-2 meters (approx 50-100 pixels)
                    const destX = this.container.x + Math.cos(angle) * distance;
                    const destY = this.container.y + Math.sin(angle) * distance;

                    let loot;
                    if (drop.type === 'currency') {
                        loot = new LootSphere(this.game, this.container.x, this.container.y, 'currency', drop.value, 0xffffff, drop.currencyType);
                    } else if (drop.type === 'item') {
                        loot = new LootSphere(this.game, this.container.x, this.container.y, 'item', drop, drop.rarity.color, null, drop.rarity.isGradient);
                    } else if (drop.type === 'skill') {
                        loot = new LootSphere(this.game, this.container.x, this.container.y, 'skill', drop, drop.rarity.color);
                    }

                    if (loot) loot.throwTo(destX, destY);
                });

                this.game.rankSystem.addExp(25 * (1 + (this.rank * 0.2)));
            });
        });

        this.game.world.objectContainer.removeChild(this.container);
        this.game.mobs = this.game.mobs.filter(m => m !== this);
        if (this.game.targetMob === this) this.game.targetMob = null;
    }
}
