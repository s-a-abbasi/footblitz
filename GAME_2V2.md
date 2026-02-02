# ⚽ 2v2 Soccer Game - Complete Team System

## 🎮 Overview

The game is now a full **2v2 team-based soccer match** with realistic team play, passing mechanics, and AI teammates!

---

## 👥 Teams

### 🔴 YOUR TEAM (Red - Left Side)
1. **🤖 RONALDO (YOU)** - User controlled
2. **⚔️ BENZEMA** - AI Teammate

**Goal**: Score on the RIGHT goal →

### 🔵 CPU TEAM (Blue - Right Side)
1. **🐐 MESSI** - AI Opponent
2. **💃 NEYMAR** - AI Opponent

**Goal**: Score on the LEFT goal ←

---

## 🎮 Controls

| Key | Action | Description |
|-----|--------|-------------|
| **WASD / Arrows** | Move | Control Ronaldo |
| **SPACE** | Shoot | Kick ball towards goal |
| **P** | Pass | Pass to your teammate (Benzema) |
| **1** | Speed Boost | Move faster (3 seconds) |
| **2** | Shield | Invincible (5 seconds) |
| **3** | Freeze | Stop all opponents (4 seconds) |

---

## ⚽ Ball Possession System

### How Possession Works:
- **Ball tracks who has it** via `possessedBy` (player ID)
- **Dribbling**: Ball follows player smoothly when in possession
- **Loose Ball**: Any player can pick it up by getting close
- **Visual Indicator**: ⚽ icon appears above player with ball

### Taking Possession:
- Get within **50 pixels** of ball
- Ball velocity must be < 2 (nearly stopped)
- Automatic pickup when conditions met

---

## 🎯 Passing System

### Player Passing (Press P):
- **Finds your teammate** (Benzema)
- **Calculates direction** to teammate
- **Kicks ball** with pass power (12 units)
- **Ball becomes loose** for anyone to pick up

### AI Passing:
- **Benzema (Teammate)**: 
  - 2% chance per frame to pass to you
  - Only passes if you're within 400 pixels
  - Moves towards goal with ball
  
- **CPU Team (Messi & Neymar)**:
  - 1.5% chance to pass to each other
  - Passes between 100-350 pixel range
  - Coordinates attacks together

---

## 🤖 AI Behavior

### Your Teammate (Benzema) 🆔️
**When He Has Ball:**
- Moves towards opponent goal (right side)
- Occasionally passes to you if you're open
- Supports your attacks

**When You Have Ball:**
- Moves ahead to support position
- Stays offset from you for passing option

**When Ball is Loose:**
- Chases the ball
- Tries to regain possession

### CPU Team (Messi & Neymar) 🐐💃
**When They Have Ball:**
- Attack your goal (left side)
- **Pass to each other** for team plays
- Shoot when close to goal (30% of pitch width)

**When Ball is Loose:**
- Both chase the ball aggressively
- First to arrive takes possession

**When Your Team Has Ball:**
- Take defensive support positions
- Pressure the ball carrier

---

## 🏆 Scoring

### Goal Detection:
- **Right Goal** (x > PITCH_WIDTH - 100): Your team scores! 🔴
- **Left Goal** (x < 100): CPU team scores! 🔵

### After Goal:
1. Score updates
2. Celebration message (1.5 seconds)
3. Ball resets to center
4. **You get kickoff** (possession goes to Ronaldo)
5. Play continues

---

## 📊 Match Format

- **Duration**: 90 seconds
- **Win Condition**: Most goals at full time
- **Result Messages**:
  - More goals: "YOU WIN [score]! 🏆"
  - Fewer goals: "CPU WINS [score]!"
  - Equal: "DRAW [score]! PLAY AGAIN!"

---

## 🎨 Visual Indicators

### Player Colors:
- **Red Team**: Red jerseys (bg-red-600)
- **Blue Team**: Blue jerseys (bg-blue-600)

### Ball Possession:
- **⚽ Icon** floats above player with ball
- **Bouncing animation** for visibility
- **Smooth dribbling** with lerp motion

### Team Identification:
- Player names under characters
- "(YOU)" label on Ronaldo
- Team-colored jerseys

---

## 🧠 Advanced AI Features

### Team Coordination:
1. **Support Positioning**: Players move to support positions when teammate has ball
2. **Pass Timing**: AI waits for good passing opportunities
3. **Shooting**: AI shoots when in scoring position
4. **Defense**: Teams defend their own goal

### Realistic Team Play:
- **Width**: Players spread out (vertical offset)
- **Depth**: Players maintain distance (200px apart)
- **Transitions**: Quick switch from defense to attack

---

## 💡 Strategy Tips

### Attacking:
1. **Use Benzema**: Pass to him when defenders pressure you
2. **One-Two Plays**: Pass and receive back
3. **Width**: Use the full pitch - defenders can't cover everything
4. **Timing**: Wait for Benzema to get into position

### Defending:
1. **Track Messi**: He's the most dangerous
2. **Intercept Passes**: Read CPU passing patterns
3. **Block Shots**: Position between ball and your goal
4. **Use Skills**: Freeze when defending counter-attacks

### Passing:
1. **Look Before Passing**: Make sure Benzema is open
2. **Angle Passes**: Don't pass straight to opponent
3. **Support**: Move to receive return pass
4. **Space**: Create space by moving defenders

---

## 🎯 Game Mechanics

### Movement Speed:
- **Player (You)**: 0.02 (base)
- **Benzema**: 0.022 (AI teammate)
- **Messi**: 0.0242 (1.1x - fastest opponent!)
- **Neymar**: 0.022 (AI opponent)

### Ball Physics:
- **Friction**: 0.96 (slows down naturally)
- **Kick Power**: 15 (shooting)
- **Pass Power**: 12 (passing - more controlled)
- **Dribble Distance**: 60 pixels
- **Possession Range**: 50 pixels

---

## 🎮 Gameplay Flow

```
1. Kickoff → You start with ball
2. Move & Dribble → Ball follows you
3. Options:
   a. Shoot (SPACE) → Towards goal
   b. Pass (P) → To Benzema
   c. Dribble → Keep possession
4. CPU Team:
   - Chases ball
   - Steals possession
   - Passes to each other
   - Shoots at your goal
5. Goal Scored → Reset to center
6. Full Time (90s) → Winner announced
```

---

## 🆚 Key Differences from 1v1

| Feature | Old (1v1) | New (2v2) |
|---------|-----------|-----------|
| **Players** | 1 vs 3 | 2 vs 2 |
| **Passing** | None | Yes! (P key) |
| **AI Teammates** | None | Benzema helps! |
| **CPU Passing** | No | Messi ↔ Neymar |
| **Team Play** | Solo | Coordinated |
| **Strategy** | Dribbling only | Pass & shoot |
| **Realism** | Arcade | Simulation |

---

## 🎪 AI Decision Tree

```
For Each AI Player:
  
  IF I have ball:
    IF my team attacking right:
      → Move towards right goal
      → Pass to teammate if good opportunity (2%)
    IF my team attacking left:
      → Move towards left goal
      → Pass to teammate if good opportunity (1.5%)
      → Shoot if close to goal (30% pitch, 2% chance)
  
  ELSE IF teammate has ball:
    → Move to support position (offset +/- 200px)
  
  ELSE IF opponent has ball:
    → Chase ball
    → Try to steal possession
  
  ELSE (ball is loose):
    → Sprint towards ball
    → First to arrive gets it
```

---

## 🔥 Pro Tactics

### "The Give-and-Go":
1. Pass to Benzema (P)
2. Sprint forward
3. Receive return pass
4. Shoot!

### "The Triangle":
1. Pass to Benzema
2. Move wide
3. Benzema dribbles center
4. Draw defenders to him
5. You're open to shoot!

### "The Counter":
1. Steal ball from CPU
2. Quick pass to Benzema
3. He's already forward
4. Sprint to support
5. Fast attack!

### "The Wall":
1. Keep possession
2. Pass between you and Benzema
3. CPU gets frustrated
4. Wait for opening
5. Strike!

---

## 🎨 Visual Improvements

### Player Rendering:
- **Dynamic team colors** (red vs blue)
- **Ball possession icon** (⚽ above head)
- **User indicator** ("YOU" label)
- **Smooth animations** (100ms AI, 200ms user)

### Ball Visual:
- **Motion trail** when kicked hard
- **"LOOSE" indicator** when no possession
- **Spin animation** based on velocity
- **Position tracks** possessing player

---

## 🚀 Future Enhancements

Possible additions:
- **Through balls** (pass ahead of teammate)
- **Lob passes** (over defenders)
- **Formations** (choose 2-0, 1-1, 0-2)
- **Player switching** (control different player)
- **Team tactics** (aggressive, balanced, defensive)
- **Substitutions** (swap in fresh players)
- **Stamina system** (players get tired)
- **Skill moves** (teammate-specific abilities)

---

## 🎮 Summary

**This is now a proper team soccer game!**

✅ 2v2 team matchups
✅ Realistic passing mechanics  
✅ AI teammates that help
✅ CPU team coordination
✅ Team-based strategy
✅ 90-second competitive matches
✅ Full team celebrations
✅ Realistic ball physics
✅ Support positioning
✅ Passing plays

**You're not alone anymore - Benzema has your back! Work together to beat Messi & Neymar!** ⚽🔥
