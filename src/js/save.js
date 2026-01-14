export class SaveSystem {
    constructor() {
        this.saveName = 'TitansLegacy_Default';
    }

    save(data) {
        localStorage.setItem(this.saveName, JSON.stringify(data));
        console.log("Game Saved:", this.saveName);
    }

    load() {
        const data = localStorage.getItem(this.saveName);
        if (data) {
            console.log("Game Loaded:", this.saveName);
            return JSON.parse(data);
        }
        return null;
    }

    setSaveName(name) {
        this.saveName = `TitansLegacy_${name}`;
    }

    getSaves() {
        const saves = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('TitansLegacy_')) {
                saves.push(key.replace('TitansLegacy_', ''));
            }
        }
        return saves;
    }

    delete(name) {
        localStorage.removeItem(`TitansLegacy_${name}`);
        console.log("Game Deleted:", name);
    }
}
