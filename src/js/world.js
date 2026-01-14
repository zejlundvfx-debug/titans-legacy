import { Container, Graphics, Sprite, TilingSprite, Text, TextStyle } from 'https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.mjs';

export class World {
    constructor(game) {
        this.game = game;
        this.app = game.app;
        this.chunkSize = 512;
        this.chunks = new Map();

        // Layer 1: Ground
        this.groundContainer = new Container();
        this.game.gameLayer.addChild(this.groundContainer);

        // Layer 2: Objects (Sorted by Y)
        this.objectContainer = new Container();
        this.objectContainer.sortableChildren = true;
        this.game.gameLayer.addChild(this.objectContainer);

        this.biomes = [
            { name: 'Forest', color: 0x2d5a27, treeColor: 0x1e3f1a },
            { name: 'Plains', color: 0x6e8b3d, treeColor: 0x4f6228 },
            { name: 'Mountains', color: 0x8b8b83, treeColor: 0x4a4a4a }
        ];

        this.createTrainer(100, 100);
    }

    createTrainer(x, y) {
        const trainer = new Container();
        trainer.x = x;
        trainer.y = y;
        trainer.zIndex = y;
        trainer.interactive = true;

        const body = new Graphics();
        body.rect(-10, -30, 20, 40).fill(0xffdd00); // Golden robe
        body.circle(0, -35, 10).fill(0xffcc99);   // Head
        trainer.addChild(body);

        // Name and Rank Label
        const style = new TextStyle({
            fontFamily: 'Outfit',
            fontSize: 14,
            fill: '#ffd700',
            stroke: { color: '#000000', width: 3 },
            dropShadow: { color: '#000000', blur: 2, distance: 2 }
        });
        const label = new Text({ text: 'Master Yang\n(Rank S)', style });
        label.anchor.set(0.5, 1);
        label.position.y = -50;
        trainer.addChild(label);

        // Interaction
        trainer.on('pointerdown', () => {
            this.game.rankSystem.tryRankUp();
        });

        this.objectContainer.addChild(trainer);
        this.trainer = trainer;
    }

    update(playerX, playerY) {
        const chunkX = Math.floor(playerX / this.chunkSize);
        const chunkY = Math.floor(playerY / this.chunkSize);

        // Load chunks in a 3x3 grid around the player
        for (let x = chunkX - 1; x <= chunkX + 1; x++) {
            for (let y = chunkY - 1; y <= chunkY + 1; y++) {
                const key = `${x},${y}`;
                if (!this.chunks.has(key)) {
                    this.createChunk(x, y);
                }
            }
        }

        // Unload far chunks
        for (const [key, chunkData] of this.chunks) {
            const [x, y] = key.split(',').map(Number);
            if (Math.abs(x - chunkX) > 2 || Math.abs(y - chunkY) > 2) {
                this.groundContainer.removeChild(chunkData.bg);
                chunkData.objs.forEach(obj => this.objectContainer.removeChild(obj));
                this.chunks.delete(key);
            }
        }

        // Camera follow
        const ox = (this.app.screen.width / 2) - playerX;
        const oy = (this.app.screen.height / 2) - playerY;
        this.groundContainer.x = ox;
        this.groundContainer.y = oy;
        this.objectContainer.x = ox;
        this.objectContainer.y = oy;

        // Force z-sort
        this.objectContainer.sortChildren();
    }

    createChunk(x, y) {
        const seed = Math.abs((x * 73856093) ^ (y * 19349663));
        const biomeIndex = seed % this.biomes.length;
        const biome = this.biomes[biomeIndex];

        // Ground
        const bg = new Graphics();
        bg.rect(0, 0, this.chunkSize, this.chunkSize).fill(biome.color);
        bg.x = x * this.chunkSize;
        bg.y = y * this.chunkSize;
        this.groundContainer.addChild(bg);

        const objs = [];

        // Add Trees
        const treeCount = 5 + (seed % 10);
        for (let i = 0; i < treeCount; i++) {
            const tx = bg.x + ((seed * (i + 1)) % this.chunkSize);
            const ty = bg.y + ((seed * (i + 2)) % this.chunkSize);
            const tree = this.createTree(tx, ty, biome.treeColor);
            objs.push(tree);
            this.objectContainer.addChild(tree);
        }

        // Add Chest (occasional)
        if (seed % 10 < 2) {
            const cx = bg.x + (seed % this.chunkSize);
            const cy = bg.y + ((seed >> 2) % this.chunkSize);
            const chest = this.createChest(cx, cy);
            objs.push(chest);
            this.objectContainer.addChild(chest);
        }

        this.chunks.set(`${x},${y}`, { bg, objs });
    }

    createTree(x, y, color) {
        const tree = new Container();
        tree.x = x;
        tree.y = y;
        tree.zIndex = y;

        // Shadow
        const shadow = new Graphics();
        shadow.ellipse(0, 5, 20, 10).fill({ color: 0x000000, alpha: 0.3 });
        tree.addChild(shadow);

        // Trunk
        const trunk = new Graphics();
        trunk.rect(-5, -20, 10, 25).fill(0x5d4037);
        tree.addChild(trunk);

        // Leaves
        const leaves = new Graphics();
        leaves.poly([-30, -20, 30, -20, 0, -80]).fill(color);
        tree.addChild(leaves);

        return tree;
    }

    createChest(x, y) {
        const chest = new Graphics();
        chest.rect(-10, -10, 20, 15).fill(0xffd700).stroke({ color: 0x000000, width: 2 });
        chest.x = x;
        chest.y = y;
        chest.zIndex = y;
        chest.interactive = true;
        chest.on('pointerdown', () => {
            this.game.inventory.addCurrency(2500); // 25 Silver/Gold mix
            this.objectContainer.removeChild(chest);
        });
        return chest;
    }
}
