# Titans Legacy: 2D RPG

A 2D top-down singleplayer RPG inspired by World of Warcraft, featuring infinite progression, procedural worlds, and a deep talent system.

## Getting Started

Follow these steps to run or build the game:

### Prerequisites
- [Node.js](https://nodejs.org/) (Recommended version 18.x or higher)

### Installation
1. Open a terminal in the project directory.
2. Run the following command to install dependencies:
   ```bash
   npm install
   ```

### Running the Game (Testing)
To launch the game in a development window:
```bash
npm start
```

### Building the Standalone .exe
To package the game as a single Windows executable:
1. Run the build script:
   ```bash
   npm run build
   ```
2. Find the generated executable in the `dist/` folder.
   - Look for `TitansLegacy.exe` in `dist/win-unpacked` or as a setup file in `dist/`.

## Controls
- **WASD / Arrows**: Movement
- **Right-Click Mob**: Attack
- **Right-Click Slot 1**: Auto-attack
- **B**: Toggle Inventory
- **C**: Toggle Character Stats & Papperdoll
- **T**: Toggle Talent Tree (Unlocked at Rank E)
- **Q**: Toggle Quest Log
- **A**: Toggle Achievements
- **G**: Toggle In-Game Guide
- **Esc**: Save progress

## Implementation Details
- **Rendering**: PixiJS v8.x
- **App Wrapper**: Electron
- **Save System**: Name-based local storage.
- **World**: Infinite procedural chunks with multiple biomes.
- **Progression**: Rank-based sub-ranks (F1-F10) with mob scaling.
