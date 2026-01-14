import { Container, Graphics, Text } from 'https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.mjs';

export class LootSphere {
    constructor(game, x, y, type, value, rarityColor, currencyType = null, isGradient = false) {
        this.game = game;
        this.type = type; // 'currency' or 'item'
        this.value = value;
        this.rarityColor = rarityColor || 0xffffff;
        this.currencyType = currencyType;
        this.isGradient = isGradient;

        this.container = new Container();
        this.container.x = x;
        this.container.y = y;
        this.container.zIndex = y + 5;
        this.container.interactive = true;

        this.body = new Graphics();
        this.glow = new Graphics();
        this.glint = new Graphics();

        this.render();
        this.container.addChild(this.glow);
        this.container.addChild(this.body);
        this.container.addChild(this.glint);

        this.game.world.objectContainer.addChild(this.container);
        this.game.loots = this.game.loots || [];
        this.game.loots.push(this);

        this.bobAmount = Math.random() * Math.PI * 2;
        this.glintTimer = 0;
        this.isCollected = false;

        this.container.on('pointerdown', () => this.collect());
    }

    render() {
        this.glow.clear();
        this.body.clear();

        let primaryColor = this.rarityColor;
        if (this.isGradient) primaryColor = 0xffffff;

        // Glowing sphere look
        this.glow.circle(0, 0, 10).fill({ color: primaryColor, alpha: 0.4 });
        this.glow.circle(0, 0, 15).fill({ color: primaryColor, alpha: 0.15 });

        if (this.type === 'currency') {
            const color = this.currencyType === 'gold' ? 0xffd700 : (this.currencyType === 'silver' ? 0xcccccc : 0xa64d1f);
            this.body.circle(0, 0, 4).fill(color);
            this.body.stroke({ color: 0x000000, width: 1 });
        } else if (this.type === 'skill') {
            // Square 32x32 icon
            this.body.rect(-16, -16, 32, 32).fill(0x1a1a1a);
            this.body.stroke({ color: primaryColor, width: 2 });

            if (this.value.skill && this.value.skill.iconEmoji) {
                const icon = new Text({
                    text: this.value.skill.iconEmoji,
                    style: { fontSize: 16 }
                });
                icon.anchor.set(0.5);
                this.container.addChild(icon);
            }
        } else {
            this.body.circle(0, 0, 5).fill(primaryColor);
            this.body.stroke({ color: 0x000000, width: 1.5 });
        }
    }

    update(ticker) {
        if (this.isCollected || this.isThrown) return;

        // Floating bob
        this.bobAmount += 0.05 * ticker.deltaTime;
        this.container.pivot.y = Math.sin(this.bobAmount) * 5;

        // Auto-loot logic
        const player = this.game.player;
        const dist = Math.sqrt(Math.pow(this.container.x - player.worldX, 2) + Math.pow(this.container.y - player.worldY, 2));

        if (dist < 40) {
            this.collect();
            return;
        }

        // Magnet effect if close
        if (dist < 100) {
            const angle = Math.atan2(player.worldY - this.container.y, player.worldX - this.container.x);
            this.container.x += Math.cos(angle) * 5;
            this.container.y += Math.sin(angle) * 5;
        }

        // Gradient effect for Supersonic+
        if (this.isGradient) {
            const hue = (Date.now() / 10) % 360;
            this.glow.tint = `hsl(${hue}, 100%, 50%)`;
            this.body.tint = `hsl(${hue}, 100%, 50%)`;
        }
    }

    collect() {
        if (this.isCollected) return;
        this.isCollected = true;

        if (this.type === 'currency') {
            this.game.rankSystem.addCurrency(this.value);

            let displayVal = this.value;
            let iconLabel = "Copper";
            let color = "#a64d1f";

            if (this.currencyType === 'gold') {
                displayVal = this.value / 10000;
                iconLabel = "Gold";
                color = "#ffd700";
            } else if (this.currencyType === 'silver') {
                displayVal = this.value / 100;
                iconLabel = "Silver";
                color = "#cccccc";
            }

            this.game.spawnFloatingText(`+${displayVal} ${iconLabel}`, this.container.x, this.container.y - 20, color);
        } else if (this.type === 'item') {
            const { name, rarity, statName, statKey, value } = this.value;

            // Add stat permanently to baseStats
            if (this.game.statSystem.baseStats[statKey] !== undefined) {
                this.game.statSystem.baseStats[statKey] += value;
            } else {
                this.game.statSystem.baseStats[statKey] = value;
            }

            const styleColor = `#${rarity.color.toString(16).padStart(6, '0')}`;
            // Show exact stat name and value, duration 120 (2 seconds)
            this.game.spawnFloatingText(`+${value} ${statName}`, this.container.x, this.container.y - 30, styleColor, rarity.name !== 'Uncommon' && rarity.name !== 'Common', null, 180);
        } else if (this.type === 'expMultiplier') {
            this.game.statSystem.baseStats.expMultiplier += this.value;
            this.game.spawnFloatingText(`EXP Multi +${this.value}x`, this.container.x, this.container.y - 30, '#aa00ff', true, null, 180);
        } else if (this.type === 'skill') {
            const skill = this.value.skill;
            const rarity = this.value.rarity;

            // Add to player's skill collection
            this.game.skills = this.game.skills || [];
            const existing = this.game.skills.find(s => s.id === skill.id);

            const styleColor = `#${rarity.color.toString(16).padStart(6, '0')}`;

            if (!existing) {
                this.game.skills.push({ ...skill, rarity, level: 1 });
                this.game.spawnFloatingText(`NEW SKILL: ${skill.name}`, this.container.x, this.container.y - 40, styleColor, true, null, 180);
            } else {
                // 20% chance to upgrade
                if (Math.random() < 0.20) {
                    existing.level = (existing.level || 1) + 1;
                    this.game.spawnFloatingText(`UPGRADE SUCCESS! ${skill.name} LVL ${existing.level}`, this.container.x, this.container.y - 40, '#ffd700', true, null, 240);
                    // Recalculate stats in case passive upgraded
                    this.game.statSystem.recalculate();
                } else {
                    this.game.spawnFloatingText(`UPGRADE FAILED: ${skill.name}`, this.container.x, this.container.y - 40, '#888888', false, null, 180);
                }
            }
        }

        // Simple scale down animation before removal
        const fade = (ticker) => {
            this.container.scale.x *= 0.8;
            this.container.scale.y *= 0.8;
            this.container.alpha *= 0.8;
            if (this.container.alpha < 0.1) {
                this.game.world.objectContainer.removeChild(this.container);
                this.game.app.ticker.remove(fade);
            }
        };
        this.game.app.ticker.add(fade);

        this.game.loots = this.game.loots.filter(l => l !== this);
    }
    throwTo(destX, destY) {
        this.isThrown = true;
        const startX = this.container.x;
        const startY = this.container.y;
        let elapsed = 0;
        const duration = 0.5; // 500ms throw

        const animate = (ticker) => {
            elapsed += ticker.deltaTime / 60;
            const t = Math.min(1, elapsed / duration);

            // Linear lerp for X/Y
            this.container.x = startX + (destX - startX) * t;
            this.container.y = startY + (destY - startY) * t;

            // Parabolic arc for height/scale
            const h = Math.sin(t * Math.PI) * 50;
            this.container.y -= h; // visual jump up
            this.container.zIndex = this.container.y; // Update depth

            if (t >= 1) {
                this.isThrown = false;
                this.game.app.ticker.remove(animate);
            }
        };
        this.game.app.ticker.add(animate);
    }
}
