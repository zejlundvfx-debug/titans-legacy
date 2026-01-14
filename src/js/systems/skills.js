export const SKILL_DATA = [
    {
        id: 'whirlwind',
        name: 'Whirlwind Strike',
        type: 'active',
        description: 'Spin AOE melee 150% dmg, 5m range.',
        cooldown: 10,
        iconColor: 0x3498db,
        iconEmoji: '⚔️',
        logic: (game) => {
            // Logic handled in game.js / player.js
        }
    },
    {
        id: 'fireball',
        name: 'Fireball',
        type: 'active',
        description: 'Launch fire projectile 200% dmg, 10m range.',
        cooldown: 8,
        iconColor: 0xe67e22,
        iconEmoji: '🔥'
    },
    {
        id: 'shadowstep',
        name: 'Shadow Step',
        type: 'active',
        description: 'Teleport behind mob + Backstab 250% dmg.',
        cooldown: 12,
        iconColor: 0x8e44ad,
        iconEmoji: '👤'
    },
    {
        id: 'charge',
        name: 'Charge',
        type: 'active',
        description: 'Dash forward 8m + stun mob 2s + 180% dmg.',
        cooldown: 18,
        iconColor: 0x95a5a6,
        iconEmoji: '🏃'
    },
    {
        id: 'holynova',
        name: 'Holy Nova',
        type: 'active',
        description: 'AOE burst 120% dmg + heal self 15%.',
        cooldown: 20,
        iconColor: 0xf1c40f,
        iconEmoji: '🌟'
    },
    {
        id: 'multishot',
        name: 'Multi-Shot',
        type: 'active',
        description: 'Fire 3 arrows 100% dmg each.',
        cooldown: 9,
        iconColor: 0x27ae60,
        iconEmoji: '🏹'
    },
    {
        id: 'familiar',
        name: 'Summon Familiar',
        type: 'active',
        description: 'Call spirit wolf ally (fights 25s).',
        cooldown: 40,
        iconColor: 0x2980b9,
        iconEmoji: '🐺'
    },
    {
        id: 'disarm',
        name: 'Disarm',
        type: 'active',
        description: 'Reduce mob attack 60% for 6s.',
        cooldown: 15,
        iconColor: 0xc0392b,
        iconEmoji: '⛓️'
    },
    {
        id: 'frostnova',
        name: 'Frost Nova',
        type: 'active',
        description: 'Freeze nearby mobs 4s + 100% dmg.',
        cooldown: 14,
        iconColor: 0x3498db,
        iconEmoji: '❄️'
    },
    {
        id: 'execute',
        name: 'Execute',
        type: 'active',
        description: 'Finish low-HP mob (<20%) for 400% dmg.',
        cooldown: 12,
        iconColor: 0x7f8c8d,
        iconEmoji: '🪓'
    },
    {
        id: 'rage',
        name: 'Rage',
        type: 'passive',
        description: '+8% dmg per kill (stacks to 5x, decays 20s).',
        iconEmoji: '✊'
    },
    {
        id: 'lifeleech',
        name: 'Life Leech',
        type: 'passive',
        description: 'Heal 5% of dmg dealt.',
        iconEmoji: '🩸'
    },
    {
        id: 'hasteaura',
        name: 'Haste Aura',
        type: 'passive',
        description: '+12% attack speed.',
        iconEmoji: '⚡'
    },
    {
        id: 'magnet',
        name: 'Drop Magnet',
        type: 'passive',
        description: 'Pull drops to player from 8m away.',
        iconEmoji: '🧲'
    },
    {
        id: 'thorns',
        name: 'Thorns',
        type: 'passive',
        description: 'Reflect 12% dmg taken.',
        iconEmoji: '🌿'
    },
    {
        id: 'eagle',
        name: 'Eagle Vision',
        type: 'passive',
        description: '+25% mob detection range.',
        iconEmoji: '👁️'
    },
    {
        id: 'critmastery',
        name: 'Crit Mastery',
        type: 'passive',
        description: '+7% crit chance.',
        iconEmoji: '💎'
    },
    {
        id: 'manaflow',
        name: 'Mana Flow',
        type: 'passive',
        description: 'Skills cost 20% less cooldown.',
        iconEmoji: '💧'
    },
    {
        id: 'ironwill',
        name: 'Iron Will',
        type: 'passive',
        description: '+15% resistance to debuffs.',
        iconEmoji: '🛡️'
    },
    {
        id: 'titanecho',
        name: 'Titan\'s Echo',
        type: 'passive',
        description: '+10% dmg to bosses/elites.',
        iconEmoji: '🤜'
    }
];
