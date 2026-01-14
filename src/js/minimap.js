import { Container, Graphics } from 'https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.mjs';

export class Minimap {
    constructor(game) {
        this.game = game;
        this.app = game.app;

        this.sizeX = 200;
        this.sizeY = 120;
        this.margin = 20;
        this.scale = 0.05; // Scale world to minimap

        this.container = new Container();
        this.game.uiLayer.addChild(this.container);

        // Oval Background
        this.bg = new Graphics();
        this.bg.ellipse(this.sizeX / 2, this.sizeY / 2, this.sizeX / 2, this.sizeY / 2)
            .fill({ color: 0x000000, alpha: 0.6 })
            .stroke({ color: 0xffffff, width: 2, alpha: 0.3 });
        this.container.addChild(this.bg);

        // Fog of War (Graphics that persists)
        this.fog = new Graphics();
        this.fog.rect(0, 0, 5000, 5000).fill({ color: 0x111111, alpha: 0.8 }); // Large dark overlay
        // We will mask this fog later or just draw 'clear' circles

        // Content Graphics (things that move relative to player)
        this.content = new Graphics();
        this.container.addChild(this.content);

        // Mask for the oval
        this.mask = new Graphics();
        this.mask.ellipse(this.sizeX / 2, this.sizeY / 2, this.sizeX / 2, this.sizeY / 2).fill(0xffffff);
        this.container.mask = this.mask;
        this.container.addChild(this.mask);

        // Player Arrow
        this.playerMarker = new Graphics();
        this.playerMarker.poly([0, -6, 4, 4, -4, 4]).fill(0x00ff00);
        this.container.addChild(this.playerMarker);

        this.container.position.set(window.innerWidth - this.sizeX - this.margin, this.margin);
    }

    update(worldX, worldY, rotation) {
        this.playerMarker.position.set(this.sizeX / 2, this.sizeY / 2);
        this.playerMarker.rotation = rotation || 0;

        // Position on top-right correctly if window resizes
        this.container.x = window.innerWidth - this.sizeX - this.margin;

        // Draw entities/markers
        this.content.clear();

        // Fixed World Markers (Actually move as player moves)
        this.drawMarker(100, 100, 0xffff00, '?'); // Trainer NPC location
        this.drawMarker(-1500, 1200, 0xff0000, '💀'); // Example Dungeon
        this.drawMarker(2000, -800, 0x00ffff, '💎'); // Example Resource

        // Draw Mobs (moving real-time)
        this.game.mobs.forEach(mob => {
            if (mob.container) {
                this.drawMobMarker(mob.container.x, mob.container.y);
            }
        });
    }

    drawMobMarker(wx, wy) {
        const rx = (wx - this.game.player.worldX) * this.scale + this.sizeX / 2;
        const ry = (wy - this.game.player.worldY) * this.scale + this.sizeY / 2;
        this.content.circle(rx, ry, 2).fill(0xff3333);
    }

    drawMarker(wx, wy, color, symbol) {
        // Relative to player
        const rx = (wx - this.game.player.worldX) * this.scale + this.sizeX / 2;
        const ry = (wy - this.game.player.worldY) * this.scale + this.sizeY / 2;

        this.content.circle(rx, ry, 3).fill(color);
    }
}
