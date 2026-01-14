export class StatSystem {
    constructor(game) {
        this.game = game;
        this.baseStats = {
            hp: 136, maxHp: 136,
            strength: 10, agility: 10, intellect: 10, stamina: 136,
            armor: 10, critChance: 1.1, attackSpeed: 1.0, mastery: 0, versatility: 0,
            leech: 0, avoidance: 0, speed: 3,
            fireDmg: 0, frostDmg: 0, natureDmg: 0, shadowDmg: 0, holyDmg: 0,
            pierce: 0, thorns: 0, block: 0, dodge: 0, parry: 0,
            lifesteal: 0, healthRegen: 1, manaRegen: 0,
            additionalAttackChance: 0,
            extraEnemiesHit: 0,
            expMultiplier: 1.0
        };

        this.bonusStats = {};
        Object.keys(this.baseStats).forEach(s => this.bonusStats[s] = 0);
        this.bonusStats.attackPower = 0;
        this.bonusStats.spellPower = 0;
    }

    get(name) {
        return (this.baseStats[name] || 0) + (this.bonusStats[name] || 0);
    }

    recalculate() {
        // Reset bonuses
        for (let key in this.bonusStats) this.bonusStats[key] = 0;

        // Skill Passives
        if (this.game.skills) {
            if (this.game.skills.find(s => s.id === 'rage')) {
                this.bonusStats.strength += this.get('strength') * (this.game.player.rageStacks * 0.08);
            }
            if (this.game.skills.find(s => s.id === 'hasteaura')) {
                this.bonusStats.attackSpeed += 0.5;
            }
            if (this.game.skills.find(s => s.id === 'critmastery')) {
                this.bonusStats.critChance += 7;
            }
        }

        // Add from equipment
        this.game.inventory.slots.forEach(item => {
            if (item && item.stats) {
                for (let stat in item.stats) {
                    if (this.bonusStats.hasOwnProperty(stat)) {
                        this.bonusStats[stat] += item.stats[stat];
                    }
                }
            }
        });

        // Derived stats
        this.bonusStats.maxHp += this.get('stamina');        // 1 Stamina = 1 Max HP
        this.bonusStats.critChance += this.get('agility') * 0.1; // 1 Agility = 0.1% Crit
        this.bonusStats.dodge += this.get('agility') * 0.05;    // 1 Agility = 0.05% Dodge

        // Strength: +1 attack per 1 strength is handled in doTimedAttack (direct addition)
        // Intellect: Elemental damage multiplier handled in doTimedAttack
    }

    getAll() {
        const stats = {};
        for (let key in this.baseStats) {
            stats[key] = this.get(key);
        }
        return stats;
    }
}

export const STAT_DESCRIPTIONS = {
    hp: "Your current health points.",
    maxHp: "Maximum health points you can have.",
    strength: "Increases physical damage.",
    agility: "Increases crit chance and dodge.",
    intellect: "Increases spell power and mana.",
    stamina: "Increases maximum health.",
    armor: "Reduces physical damage taken.",
    critChance: "Chance to deal double damage.",
    attackSpeed: "Multiplies attack rate (1.0 = normal).",
    mastery: "Increases effectiveness of class abilities.",
    versatility: "Increases damage dealt and reduces damage taken.",
    leech: "Heals you for a % of damage dealt.",
    avoidance: "Reduces damage from AOE attacks.",
    speed: "Increases movement speed.",
    fireDmg: "Bonus damage dealt as Fire.",
    frostDmg: "Bonus damage dealt as Frost.",
    natureDmg: "Bonus damage dealt as Nature.",
    shadowDmg: "Bonus damage dealt as Shadow.",
    holyDmg: "Bonus damage dealt as Holy.",
    pierce: "Ignores a percentage of enemy armor.",
    thorns: "Reflects damage back to attacker.",
    block: "Chance to reduce incoming damage.",
    dodge: "Chance to completely avoid an attack.",
    parry: "Chance to deflect a melee attack.",
    lifesteal: "Heals for a portion of damage dealt (Life Leech).",
    healthRegen: "HP recovered per second.",
    manaRegen: "Mana recovered per second.",
    additionalAttackChance: "Chance to strike twice.",
    extraEnemiesHit: "Number of additional enemies hit by attacks (Cleave).",
    cleave: "Same as Extra Enemies Hit.",
    expMultiplier: "Multiplies experience gained."
};
