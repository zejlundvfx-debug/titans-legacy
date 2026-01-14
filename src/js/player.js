import { Sprite, Container, Graphics, Text, TextStyle } from 'https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.mjs';

export class Player {
    constructor(game) {
        this.game = game;
        this.app = game.app;

        this.container = new Container();

        // Pixelman Mockup (Graphics)
        this.body = new Graphics();
        this.body.rect(-10, -20, 20, 30).fill(0x3366ff); // Blue shirt
        this.body.rect(-8, 10, 6, 10).fill(0x333333);  // Left leg
        this.body.rect(2, 10, 6, 10).fill(0x333333);   // Right leg
        this.body.circle(0, -25, 10).fill(0xffcc99);   // Head
        this.body.rect(5, -15, 15, 5).fill(0xcccccc);  // Sword in hand
        this.container.addChild(this.body);

        // Rank Label
        const style = new TextStyle({
            fontFamily: 'Outfit',
            fontSize: 11,
            fill: '#ffffff',
            stroke: { color: '#000000', width: 2 },
            dropShadow: { color: '#000000', blur: 1, distance: 1 }
        });
        this.rankLabel = new Text({ text: 'Hero (Rank F1)', style });
        this.rankLabel.anchor.set(0.5, 1);
        this.rankLabel.position.y = -45;
        this.rankLabel.alpha = 0.6;
        this.container.addChild(this.rankLabel);

        this.speed = 3;
        this.worldX = 0;
        this.worldY = 0;
        this.rotation = 0;
        this.bobAmount = 0;
        this.bobSpeed = 0.1;
        this.regenTimer = 0;
        this.keys = {};

        window.addEventListener('keydown', (e) => this.keys[e.code] = true);
        window.addEventListener('keyup', (e) => this.keys[e.code] = false);

        this.game.world.objectContainer.addChild(this.container);
        this.container.position.set(0, 0);

        this.rageStacks = 0;
        this.rageTimer = 0;
    }

    update(ticker) {
        this.container.zIndex = this.worldY;
        let dx = 0;
        let dy = 0;

        if (this.keys['KeyW'] || this.keys['ArrowUp']) dy -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) dy += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) dx -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) dx += 1;

        if (dx !== 0 || dy !== 0) {
            const length = Math.sqrt(dx * dx + dy * dy);
            const moveX = (dx / length) * this.speed;
            const moveY = (dy / length) * this.speed;

            this.worldX += moveX;
            this.worldY += moveY;

            // Horizontal flipping instead of 360 rotating
            if (dx > 0) this.body.scale.x = 1;
            if (dx < 0) this.body.scale.x = -1;
            // No rotation! this.body.rotation = ...

            // Walking animation (bobbing)
            this.bobAmount += this.bobSpeed * ticker.deltaTime;
            this.body.pivot.y = Math.abs(Math.sin(this.bobAmount)) * 5;
        } else {
            // Idle animation (slow bob)
            this.bobAmount += (this.bobSpeed * 0.5) * ticker.deltaTime;
            this.body.pivot.y = Math.sin(this.bobAmount) * 2;
        }

        // Update visual position
        this.container.position.set(this.worldX, this.worldY);

        // Update rank label text
        const currentRank = `Rank ${this.game.rankSystem.rank}${this.game.rankSystem.subRank}`;
        this.rankLabel.text = `${this.game.saveSystem.saveName} (${currentRank})`;

        // Handle returns from attack swing
        if (this.isSwinging) {
            // Swing animation (simple rotation offset on body)
            this.body.rotation += 0.2;
            if (this.body.rotation > 1) {
                this.isSwinging = false;
                this.body.rotation = 0;
            }
        }

        // Health Regeneration (1 HP per second)
        this.regenTimer += ticker.deltaTime;
        if (this.regenTimer >= 60) {
            this.regenTimer = 0;
            const maxHp = this.game.statSystem.get('maxHp');
            if (this.game.statSystem.baseStats.hp < maxHp) {
                this.game.statSystem.baseStats.hp = Math.min(maxHp, this.game.statSystem.baseStats.hp + 1);
            }
        }

        // Rage Decay
        if (this.rageStacks > 0) {
            this.rageTimer -= ticker.deltaTime / 60;
            if (this.rageTimer <= 0) {
                this.rageStacks = Math.max(0, this.rageStacks - 1);
                this.rageTimer = 20;
            }
        }
    }

    attack() {
        if (this.isSwinging) return;
        this.isSwinging = true;
        this.body.rotation = this.rotation - 0.5; // Start offset for swing
    }

    takeDamage(amount) {
        const stats = this.game.statSystem;

        // Dodge Logic (Agility based)
        if (Math.random() * 100 < stats.get('dodge')) {
            this.game.spawnFloatingText("DODGE", this.worldX, this.worldY - 40, '#cccccc', true);
            return;
        }

        // Parry Logic
        if (Math.random() * 100 < stats.get('parry')) {
            this.game.spawnFloatingText("PARRY", this.worldX, this.worldY - 40, '#cccccc', true);
            return;
        }

        // Block Logic
        let blockedDamage = 0;
        if (Math.random() * 100 < stats.get('block')) {
            blockedDamage = amount * 0.3; // 30% reduction on block
            this.game.spawnFloatingText("BLOCK", this.worldX, this.worldY - 40, '#888888', false);
        }

        const armor = stats.get('armor');
        // Flat reduction: (Damage - Block) - Armor
        const finalDamage = Math.max(0, (amount - blockedDamage) - armor);

        this.game.statSystem.baseStats.hp -= finalDamage;
        if (this.game.statSystem.baseStats.hp < 0) this.game.statSystem.baseStats.hp = 0;

        this.game.spawnFloatingText(`-${Math.floor(finalDamage)}`, this.worldX, this.worldY - 20, '#ff4444');

        if (this.game.statSystem.baseStats.hp <= 0) {
            this.die();
        }
    }

    useSkill(skill) {
        if (!this.game.isRunning) return false;

        // Enable auto-attack if target exists
        if (this.game.targetMob) {
            this.game.isAutoAttacking = true;
        }

        if (skill.id === 'whirlwind') {
            this.game.spawnFloatingText("WHIRLWIND!", this.worldX, this.worldY - 50, '#ff4400', true);
            this.game.mobs.forEach(m => {
                const dist = Math.sqrt(Math.pow(m.container.x - this.worldX, 2) + Math.pow(m.container.y - this.worldY, 2));
                if (dist < 150) {
                    const skillInCollection = this.game.skills.find(s => s.id === 'whirlwind');
                    const level = skillInCollection ? (skillInCollection.level || 1) : 1;
                    const damage = this.game.statSystem.get('strength') * 2 * level;
                    m.takeDamage(damage);
                    this.game.trackDamage('Whirlwind', damage);
                    this.game.spawnFloatingText(Math.floor(damage), m.container.x, m.container.y - 40, '#ff4400');
                }
            });
            return true;
        }

        if (skill.id === 'fireball') {
            if (!this.game.targetMob) return false;
            // Spawn Fireball Projectile
            this.game.spawnProjectile('fireball', this.worldX, this.worldY, this.game.targetMob);

            // Note: Damage is handled in projectile impact in game.js, but we need to ensure it's tracked.
            // game.js spawnProjectile needs to handle 'fireball' type specifically if damage differs.
            return true;
        }

        if (skill.id === 'shadowstep') {
            if (!this.game.targetMob) return false;
            const t = this.game.targetMob;
            this.worldX = t.container.x - 30;
            this.worldY = t.container.y;
            this.game.spawnFloatingText("BACKSTAB!", this.worldX, this.worldY - 50, '#aa00ff', true);
            const level = (this.game.skills.find(s => s.id === 'shadowstep')?.level || 1);
            const damage = this.game.statSystem.get('strength') * 5 * level;
            t.takeDamage(damage);
            this.game.trackDamage('Shadow Step', damage);
            return true;
        }

        if (skill.id === 'charge') {
            if (!this.game.targetMob) return false;
            const t = this.game.targetMob;
            this.worldX = t.container.x - 40;
            this.worldY = t.container.y;
            t.stunned = 120; // 2 seconds
            const damage = this.game.statSystem.get('strength') * 3;
            t.takeDamage(damage);
            this.game.trackDamage('Charge', damage);
            this.game.spawnFloatingText("CHARGE!", this.worldX, this.worldY - 50, '#ffffff', true);
            return true;
        }

        if (skill.id === 'holynova') {
            this.game.spawnFloatingText("HOLY NOVA!", this.worldX, this.worldY - 50, '#ffff00', true);
            const maxHp = this.game.statSystem.get('maxHp');
            this.game.statSystem.baseStats.hp = Math.min(maxHp, this.game.statSystem.baseStats.hp + maxHp * 0.15);
            this.game.mobs.forEach(m => {
                const dist = Math.sqrt(Math.pow(m.container.x - this.worldX, 2) + Math.pow(m.container.y - this.worldY, 2));
                if (dist < 200) {
                    const damage = this.game.statSystem.get('strength') * 1.5;
                    m.takeDamage(damage);
                    this.game.trackDamage('Holy Nova', damage);
                }
            });
            return true;
        }

        if (skill.id === 'execute') {
            if (!this.game.targetMob) return false;
            const t = this.game.targetMob;
            const hpPct = t.hp / t.maxHp;
            if (hpPct < 0.2) {
                t.takeDamage(t.maxHp); // Instant kill pretty much
                this.game.spawnFloatingText("EXECUTED!", t.container.x, t.container.y - 60, '#ff0000', true);
                return true;
            } else {
                this.game.spawnFloatingText("Target too healthy!", this.worldX, this.worldY - 50, '#888888');
                return false;
            }
        }

        if (skill.id === 'multishot') {
            if (!this.game.targetMob) return false;
            this.game.spawnFloatingText("MULTI-SHOT!", this.worldX, this.worldY - 50, '#27ae60', true);

            // Visual: Temporary Bow (simple line/curve)
            const bow = new Graphics().arc(0, 0, 20, -1, 1).stroke({ width: 2, color: 0x8b4513 });
            bow.x = this.game.targetMob.container.x > this.worldX ? 10 : -10;
            this.container.addChild(bow);
            setTimeout(() => this.container.removeChild(bow), 300);

            // Fire 3 arrows at target
            const target = this.game.targetMob;
            const spread = 20; // Spread distance

            for (let i = -1; i <= 1; i++) {
                setTimeout(() => {
                    if (target && target.container) {
                        // Offset start position slightly for spread effect
                        const startY = this.worldY + (i * 10);
                        this.game.spawnProjectile('arrow', this.worldX, startY, target);
                    }
                }, (i + 1) * 50); // Fast burst
            }
            return true;
        }

        if (skill.id === 'frostnova') {
            this.game.spawnFloatingText("FROST NOVA!", this.worldX, this.worldY - 50, '#3498db', true);
            this.game.mobs.forEach(m => {
                const dist = Math.sqrt(Math.pow(m.container.x - this.worldX, 2) + Math.pow(m.container.y - this.worldY, 2));
                if (dist < 200) {
                    m.stunned = 240; // 4 seconds
                    const dmg = this.game.statSystem.get('strength');
                    m.takeDamage(dmg);
                    this.game.trackDamage('Frost Nova', dmg);
                }
            });
            return true;
        }

        if (skill.id === 'disarm') {
            if (!this.game.targetMob) return false;
            this.game.spawnFloatingText("DISARMED!", this.game.targetMob.container.x, this.game.targetMob.container.y - 60, '#c0392b', true);
            this.game.targetMob.disarmed = 360; // 6 seconds
            return true;
        }

        if (skill.id === 'familiar') {
            this.game.spawnFloatingText("SUMMON FAMILIAR!", this.worldX, this.worldY - 50, '#2980b9', true);
            // Simpler implementation: spawn an ally mob/object
            this.game.spawnFamiliar(this.worldX, this.worldY);
            return true;
        }

        return false;
    }

    heal(amount) {
        if (amount <= 0) return;
        const max = this.game.statSystem.get('maxHp');
        // Increase current HP
        this.game.statSystem.baseStats.hp = Math.min(max, this.game.statSystem.baseStats.hp + amount);
        // Visual
        this.game.spawnFloatingText(`+${Math.floor(amount)}`, this.worldX, this.worldY - 40, '#00ff00');
    }

    die() {
        console.log("Player died!");
        // Notify game or simply respawn
        this.game.spawnFloatingText("YOU DIED", this.worldX, this.worldY - 50, '#ff0000', true);

        // Simple respawn logic for now (or game over screen)
        this.worldX = 0;
        this.worldY = 0;
        this.game.statSystem.baseStats.hp = this.game.statSystem.get('maxHp');

        // Stop any active states
        this.isSwinging = false;
    }
}
