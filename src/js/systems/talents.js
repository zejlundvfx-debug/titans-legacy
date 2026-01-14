export class TalentSystem {
    constructor(game) {
        this.game = game;
        this.points = 0;
        this.trees = {
            fury: { points: 0, color: '#ff4400', description: 'Raw physical power' },
            weave: { points: 0, color: '#00ccff', description: 'Arcane mastery' },
            void: { points: 0, color: '#aa00ff', description: 'Shadow corruption' }
        };
    }

    addPoint(treeName) {
        if (this.points > 0 && this.trees[treeName]) {
            this.trees[treeName].points++;
            this.points--;
            this.applyTalent(treeName);
            return true;
        }
        return false;
    }

    applyTalent(treeName) {
        if (treeName === 'fury') {
            this.game.statSystem.baseStats.strength += 2;
            this.game.statSystem.baseStats.critChance += 0.5;
        } else if (treeName === 'weave') {
            this.game.statSystem.baseStats.intellect += 2;
            this.game.statSystem.baseStats.haste += 1;
        } else if (treeName === 'void') {
            this.game.statSystem.baseStats.stamina += 2;
            this.game.statSystem.baseStats.mastery += 1;
        }
        this.game.statSystem.recalculate();
    }
}
