import { SKILL_DATA } from './skills.js';

export class Inventory {
    constructor(game) {
        this.game = game;
        this.slots = new Array(16).fill(null);
        this.gold = 0; // Current currency in copper (100:1 copper->silver, 100:1 silver->gold)
    }

    addItem(item) {
        const freeIndex = this.slots.indexOf(null);
        if (freeIndex !== -1) {
            this.slots[freeIndex] = item;
            console.log("Item added to inventory:", item.name);
            return true;
        }
        console.log("Inventory full!");
        return false;
    }

    addCurrency(amount) {
        this.gold += amount;
        this.game.rankSystem.gold = Math.floor(this.gold / 10000); // For rank display, show as "Gold"
    }

    getFormattedCurrency() {
        const copper = this.gold % 100;
        const totalSilver = Math.floor(this.gold / 100);
        const silver = totalSilver % 100;
        const gold = Math.floor(totalSilver / 100);

        return { gold, silver, copper };
    }
}

export class LootGenerator {
    static getRarities() {
        return [
            { name: 'Uncommon', color: 0x888888, chance: 0.5 },
            { name: 'Common', color: 0x00ff00, chance: 0.3 },
            { name: 'Rare', color: 0x00aaff, chance: 0.12 },
            { name: 'Epic', color: 0xaa00ff, chance: 0.05 },
            { name: 'Legendary', color: 0xffd700, chance: 0.02 },
            { name: 'Supreme', color: 0xff0000, chance: 0.007 },
            { name: 'Supersonic', color: 0xff66cc, chance: 0.0025 },
            { name: 'Supersonic+', color: 0xffffff, isGradient: true, chance: 0.0005 }
        ];
    }

    static generateDrop(mobRank) {
        const drops = [];

        // Currency Check: 30% chance
        if (Math.random() < 0.30) {
            let type = 'copper';
            let value = Math.floor(20 + Math.random() * 50);

            // 5% chance of the drop being Gold, otherwise Silver/Copper
            const goldRoll = Math.random();
            if (goldRoll < 0.05) {
                type = 'gold';
                value = Math.floor(1 + Math.random() * 2);
            } else if (goldRoll < 0.40) {
                type = 'silver';
                value = Math.floor(5 + Math.random() * 15);
            }

            // Convert to copper value for backend
            let totalCopper = value;
            if (type === 'silver') totalCopper *= 100;
            if (type === 'gold') totalCopper *= 10000;

            drops.push({ type: 'currency', currencyType: type, value: totalCopper });
        }

        // Stat Drops: 50% first, then 5% each
        let dropChance = 0.50;
        while (Math.random() < dropChance) {
            drops.push(this.generateItem(mobRank));
            dropChance = 0.05; // Subsequent drops are 5%
        }

        // Section 2: EXP Multiplier (2% independent chance)
        if (Math.random() < 0.02) {
            drops.push({
                type: 'expMultiplier',
                name: 'EXP Multiplier Orb',
                value: 0.1,
                rarity: { name: 'Common', color: 0xaa00ff }
            });
        }

        // Section 4: Skills (30% if Rank F, else 6%)
        // Note: For simplicity we assume Rank F is the starting rank
        const skillChance = (mobRank === 0) ? 0.30 : 0.06;
        if (Math.random() < skillChance) {
            const skill = SKILL_DATA[Math.floor(Math.random() * SKILL_DATA.length)];
            const rarity = this.getRarities()[0]; // Default to Uncommon/Common for now or use generator
            drops.push({
                type: 'skill',
                name: `${rarity.name} ${skill.name} Skill`,
                skillId: skill.id,
                skill: skill,
                rarity: rarity
            });
        }

        return drops;
    }

    static generateRarity() {
        const rarities = this.getRarities();
        let roll = Math.random();
        for (const r of rarities) {
            if (roll < r.chance) return r;
            roll -= r.chance;
        }
        return rarities[0];
    }

    static generateItem(rank) {
        const rarities = this.getRarities();
        let roll = Math.random();
        let rarity = rarities[0];

        for (const r of rarities) {
            if (roll < r.chance) {
                rarity = r;
                break;
            } else {
                roll -= r.chance;
            }
        }

        const statTypes = [
            { name: 'Strength', key: 'strength' },
            { name: 'Agility', key: 'agility' },
            { name: 'Intellect', key: 'intellect' },
            { name: 'Stamina', key: 'stamina' },
            { name: 'Armor', key: 'armor' },
            { name: 'Haste', key: 'haste' },
            { name: 'Crit', key: 'critChance' },
            { name: 'Mastery', key: 'mastery' },
            { name: 'Versatility', key: 'versatility' },
            { name: 'Leech', key: 'leech' },
            { name: 'Avoidance', key: 'avoidance' },
            { name: 'Speed', key: 'speed' },
            { name: 'Fire Dmg', key: 'fireDmg' },
            { name: 'Frost Dmg', key: 'frostDmg' },
            { name: 'Nature Dmg', key: 'natureDmg' },
            { name: 'Shadow Dmg', key: 'shadowDmg' },
            { name: 'Holy Dmg', key: 'holyDmg' },
            { name: 'Pierce', key: 'pierce' },
            { name: 'Thorns', key: 'thorns' },
            { name: 'Block', key: 'block' },
            { name: 'Dodge', key: 'dodge' },
            { name: 'Parry', key: 'parry' },
            { name: 'Lifesteal', key: 'lifesteal' },
            { name: 'Health Regen', key: 'healthRegen' },
            { name: 'Add. Attack', key: 'additionalAttackChance' },
            { name: 'Cleave', key: 'extraEnemiesHit' }
        ];

        const stat = statTypes[Math.floor(Math.random() * statTypes.length)];
        const rarityIndex = rarities.indexOf(rarity);

        // Base value scales with rank
        const baseValue = rank + 1;
        let multiplier = 1;

        // Apply rarity multipliers
        if (rarity.name === 'Legendary') {
            multiplier = 3.5 + Math.random() * (9.0 - 3.5);
        } else if (rarity.name === 'Supersonic') {
            multiplier = 4.0 + Math.random() * (50.0 - 4.0);
        } else if (rarity.name === 'Supersonic+') {
            multiplier = 4.5 + Math.random() * (100.0 - 4.5);
        } else {
            // Standard progression for other rarities
            multiplier = 1 + (rarityIndex * 2);
        }

        const value = Math.floor(baseValue * multiplier);

        return {
            type: 'item',
            name: `${rarity.name} ${stat.name} Orb`,
            rarity: rarity,
            statName: stat.name,
            statKey: stat.key,
            value: value
        };
    }
}
