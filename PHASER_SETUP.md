# Phaser Game Setup

## Installation

Run this command to install Phaser:

```bash
npm install phaser
```

## Usage

The Phaser version of the game is in `src/game-phaser.tsx`.

To use it, import it in your App or router:

```tsx
import PhaserGame from './game-phaser';

function App() {
  return <PhaserGame />;
}
```

## Key Improvements Over React Version

1. **Built-in Physics**: Uses Phaser's Arcade Physics engine - no manual physics calculations
2. **Less Code**: ~800 lines vs ~1200 lines in React version
3. **Better Performance**: WebGL rendering, optimized sprite batching
4. **Collision Detection**: Automatic collision handling with callbacks
5. **Easier to Extend**: Add particles, tweens, camera effects with minimal code

## Features

- ✅ 2v2 Soccer match (Ronaldo, Benzema vs Messi, Neymar)
- ✅ Goalies for both teams
- ✅ Referee that follows the ball
- ✅ Crowd around the field
- ✅ Power-ups (Speed, Shield, Freeze, Star)
- ✅ Skills system (Speed Boost, Shield, Freeze)
- ✅ 90-second match timer
- ✅ Physics-based ball movement
- ✅ AI for teammates and opponents

## Controls

- **WASD / Arrow Keys**: Move Ronaldo
- **SPACE**: Kick/Shoot
- **P**: Pass to teammate
- **1, 2, 3**: Use skills (Speed Boost, Shield, Freeze)

## Next Steps

To make it even fancier with minimal code:

1. **Particle Effects**: 
   ```typescript
   this.add.particles(x, y, 'particle', {
     speed: { min: 100, max: 200 },
     scale: { start: 1, end: 0 },
     lifespan: 500
   });
   ```

2. **Camera Shake**:
   ```typescript
   this.cameras.main.shake(200, 0.01);
   ```

3. **Tween Animations**:
   ```typescript
   this.tweens.add({
     targets: sprite,
     scale: { from: 1, to: 1.2 },
     duration: 200,
     yoyo: true
   });
   ```

4. **Sound Effects**: Use Phaser's built-in audio system
