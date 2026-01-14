import { Graphics } from 'https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.mjs';

export class RankSystem {
    constructor(game) {
        this.game = game;
        this.rank = 'F';
        this.subRank = 1;
        this.exp = 0;
        this.expToNext = 100;
        this.gold = 0;
        this.silver = 0;
        this.copper = 0;
        this.questsDone = 0;
    }

    addCurrency(amount) {
        this.copper += amount;
        this.normalizeCurrency();
    }

    normalizeCurrency() {
        if (this.copper >= 100) {
            this.silver += Math.floor(this.copper / 100);
            this.copper %= 100;
        }
        if (this.silver >= 100) {
            this.gold += Math.floor(this.silver / 100);
            this.silver %= 100;
        }
    }

    addExp(amount) {
        const multiplier = this.game.statSystem.get('expMultiplier');
        const finalAmount = Math.floor(amount * multiplier);
        this.exp += finalAmount;
        this.game.spawnFloatingText(`EXP +${finalAmount}`, this.game.player.worldX, this.game.player.worldY - 30, '#aa00ff', false, null, 180);

        while (this.exp >= this.expToNext) {
            this.levelUp();
        }
    }

    levelUp() {
        this.exp -= this.expToNext;
        this.subRank++;
        this.game.talentSystem.points++; // Grant talent point

        // Stat Bonuses: +1 HP (Stamina), +0.5 Armor
        this.game.statSystem.baseStats.hp += 1;
        this.game.statSystem.baseStats.maxHp += 1;
        this.game.statSystem.baseStats.stamina += 1;
        this.game.statSystem.baseStats.armor += 0.5;

        if (this.subRank > 10) {
            this.subRank = 10; // Capped until Trainer NPC
            console.log("Sub-rank capped at 10. Visit a Trainer to Rank Up!");
        }
        this.expToNext = Math.floor(this.expToNext * 1.2);
        console.log(`Leveled up to Rank ${this.rank}${this.subRank}!`);
    }

    canRankUp() {
        const cost = 100 * Math.pow(1.5, this.getRankIndex());
        // For testing, let's allow rank up without 5 quests if we haven't implemented them yet
        return this.subRank === 10 && this.gold >= cost;
    }

    tryRankUp() {
        if (!this.canRankUp()) {
            const cost = 100 * Math.pow(1.5, this.getRankIndex());
            alert(`Need Rank 10 and ${Math.floor(cost)} Gold to Rank Up!`);
            return;
        }

        const oldRank = this.rank;
        if (this.rankUp()) {
            this.playRankUpEffects();
            alert(`CONGRATULATIONS! You are now Rank ${this.rank}!`);
        }
    }

    rankUp() {
        const ranks = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'TITAN'];
        const currentIndex = this.getRankIndex();
        if (currentIndex < ranks.length - 1) {
            this.rank = ranks[currentIndex + 1];
            this.subRank = 1;
            this.gold -= 100 * Math.pow(1.5, currentIndex);
            console.log(`Ranked up to ${this.rank}!`);
            return true;
        }
        return false;
    }

    playRankUpEffects() {
        // Golden Particle Explosion
        const particles = [];
        const container = this.game.world.objectContainer;
        const px = this.game.player.container.x;
        const py = this.game.player.container.y;

        for (let i = 0; i < 50; i++) {
            const p = new Graphics();
            p.circle(0, 0, Math.random() * 4 + 2).fill(0xffd700);
            p.x = px;
            p.y = py;
            p.vx = (Math.random() - 0.5) * 10;
            p.vy = (Math.random() - 0.5) * 10;
            p.alpha = 1;
            container.addChild(p);
            particles.push(p);
        }

        const updateParticles = (ticker) => {
            particles.forEach((p, index) => {
                p.x += p.vx;
                p.y += p.vy;
                p.alpha -= 0.02;
                if (p.alpha <= 0) {
                    container.removeChild(p);
                    particles.splice(index, 1);
                }
            });
            if (particles.length === 0) {
                this.game.app.ticker.remove(updateParticles);
            }
        };
        this.game.app.ticker.add(updateParticles);
    }

    getRankIndex() {
        const ranks = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'TITAN'];
        return ranks.indexOf(this.rank);
    }
}
