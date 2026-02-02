import Phaser from 'phaser';
import React, { useEffect, useRef } from 'react';

// GAME CONSTANTS (dynamic field sizing)
let PITCH_WIDTH = window.innerWidth;
let PITCH_HEIGHT = window.innerHeight;
const GAME_DURATION = 90; 
const PLAYER_SPEED = 240; // Increased base speed
const AI_SPEED = 230;
const SPRINT_SPEED = 350; // New Sprint mechanic
const KICK_POWER = 550;
const PASS_POWER = 400;
const POSSESSION_DISTANCE = 60;
const FIELD_MARGIN = 20; 
let FIELD_LEFT = FIELD_MARGIN;
let FIELD_RIGHT = PITCH_WIDTH - FIELD_MARGIN;
let FIELD_TOP = FIELD_MARGIN;
let FIELD_BOTTOM = PITCH_HEIGHT - FIELD_MARGIN;

function recalcFieldDimensions(width: number, height: number) {
  PITCH_WIDTH = width;
  PITCH_HEIGHT = height;
  FIELD_LEFT = FIELD_MARGIN;
  FIELD_RIGHT = PITCH_WIDTH - FIELD_MARGIN;
  FIELD_TOP = FIELD_MARGIN;
  FIELD_BOTTOM = PITCH_HEIGHT - FIELD_MARGIN;
}

// GAME SCENE
class GameScene extends Phaser.Scene {
  private players!: Phaser.Physics.Arcade.Group;
  private ball!: Phaser.Physics.Arcade.Sprite;
  private goalies!: Phaser.Physics.Arcade.Group;
  private referee!: Phaser.GameObjects.Sprite;
  private crowd!: Phaser.GameObjects.Group;
  private powerUps!: Phaser.Physics.Arcade.Group;
  
  private playerScore: number = 0;
  private cpuScore: number = 0;
  private timeLeft: number = GAME_DURATION;
  private gameStarted: boolean = false;
  
  // Controls
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: any;
  private spaceKey!: Phaser.Input.Keyboard.Key; // Charge Shoot
  private shiftKey!: Phaser.Input.Keyboard.Key; // Sprint
  private kKey!: Phaser.Input.Keyboard.Key;     // Tackle
  private pKey!: Phaser.Input.Keyboard.Key;     // Pass
  private rKey!: Phaser.Input.Keyboard.Key;     // Request Pass
  private tKey!: Phaser.Input.Keyboard.Key;     // Retention (Tight Control)
  
  private messageText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private startScreenContainer!: Phaser.GameObjects.Container;
  private kickButton!: Phaser.GameObjects.Container;
  private passButton!: Phaser.GameObjects.Container;
  private receiveButton!: Phaser.GameObjects.Container;
  
  // Game State
  private activeShield: boolean = false;
  private speedBoost: boolean = false;
  private chargePower: number = 0;
  private isCharging: boolean = false;
  private isKickButtonDown: boolean = false;
  private stamina: number = 100;
  private maxStamina: number = 100;
  private isTackling: boolean = false;
  private isRetentionActive: boolean = false; // Ball retention mode
  
  // UI Elements
  private powerBar!: Phaser.GameObjects.Rectangle;
  private powerBarBg!: Phaser.GameObjects.Rectangle;
  private staminaBar!: Phaser.GameObjects.Rectangle;
  private staminaBarBg!: Phaser.GameObjects.Rectangle;
  
  // Particles
  private goalEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private trailEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fireEmitter!: Phaser.GameObjects.Particles.ParticleEmitter; // New Super Shot effect
  
  // Sprites - 4v4 Futsal (Player Team: Messi, Benzema, Mbappe, Modric) — user = Messi (Pink)
  // CPU Team: Ronaldo, Neymar, Suarez, Iniesta
  private ronaldo!: Phaser.Physics.Arcade.Sprite;
  private benzema!: Phaser.Physics.Arcade.Sprite;
  private mbappe!: Phaser.Physics.Arcade.Sprite;
  private modric!: Phaser.Physics.Arcade.Sprite;
  private messi!: Phaser.Physics.Arcade.Sprite;
  private neymar!: Phaser.Physics.Arcade.Sprite;
  private suarez!: Phaser.Physics.Arcade.Sprite;
  private iniesta!: Phaser.Physics.Arcade.Sprite;
  private goaliePlayer!: Phaser.Physics.Arcade.Sprite;
  private goalieCpu!: Phaser.Physics.Arcade.Sprite;
  
  private ballPossessedBy: string | null = 'messi';
  private goalJustScored: boolean = false;
  private goalCelebrationEndTime: number = 0; 
  private gameTimer!: Phaser.Time.TimerEvent;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    const gameWidth = this.scale.width;
    const gameHeight = this.scale.height;
    recalcFieldDimensions(gameWidth, gameHeight);
    
    // 1. DYNAMIC PITCH (Stripes)
    this.createGrassPattern(gameWidth, gameHeight);
    this.drawPitchMarkings();
    
    // 2. GROUPS
    this.players = this.physics.add.group();
    this.goalies = this.physics.add.group();
    this.powerUps = this.physics.add.group();
    
    // 3. ENTITIES
    this.createCrowd();
    this.createGoals();
    this.createPlayers();
    this.createBall();
    this.createReferee();
    this.createGoalies();
    
    // 4. SETUP
    this.setupInput();
    this.setupUI();
    this.setupCollisions();
    this.createParticleSystems();
    
    // 5. CAMERA STARTUP
    // Set camera bounds to match game world
    this.cameras.main.setBounds(0, 0, gameWidth, gameHeight);
    
    // Camera follow with deadzone to prevent edge cutoff
    // Deadzone keeps camera from following too closely to edges
    this.cameras.main.setDeadzone(
      Math.floor(gameWidth * 0.15), 
      Math.floor(gameHeight * 0.15)
    );
    
    // Smooth follow with slight lag for cinematic feel
    this.cameras.main.startFollow(this.ball, true, 0.08, 0.08);
    this.cameras.main.setZoom(1.0); // Start at normal zoom, will adjust dynamically
    
    this.showStartScreen();
  }

  createGrassPattern(width: number, height: number) {
    // Create a striped grass effect for visual depth
    const graphics = this.add.graphics();
    graphics.fillStyle(0x22c55e); // Base green
    graphics.fillRect(0, 0, width, height);
    
    graphics.fillStyle(0x1faa50); // Darker green stripes
    const stripeWidth = 100;
    for (let x = 0; x < width; x += stripeWidth * 2) {
      graphics.fillRect(x, 0, stripeWidth, height);
    }
    // Generate texture
    graphics.generateTexture('pitch_bg', width, height);
    graphics.destroy();
    
    const bg = this.add.image(width/2, height/2, 'pitch_bg').setDepth(0);
  }

  createParticleSystems() {
    const graphics = this.add.graphics();
    
    // White particle (Smoke/Clouds)
    graphics.fillStyle(0xffffff);
    graphics.fillRect(0, 0, 8, 8);
    graphics.generateTexture('particle', 8, 8);
    graphics.clear();
    
    // Fire particle (Super Shot)
    graphics.fillStyle(0xffaa00);
    graphics.fillCircle(4, 4, 4);
    graphics.generateTexture('fire', 8, 8);
    graphics.destroy();

    // Goal Explosion
    this.goalEmitter = this.add.particles(0, 0, 'particle', {
      speed: { min: 200, max: 600 },
      scale: { start: 1, end: 0 },
      blendMode: 'ADD',
      lifespan: 1500,
      gravityY: 100,
      quantity: 50,
      emitting: false
    });
    
    // Ball Trail (Speed)
    this.trailEmitter = this.add.particles(0, 0, 'particle', {
      speed: 10,
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.5, end: 0 },
      lifespan: 300,
      follow: this.ball,
      emitting: false
    });

    // Super Shot Fire
    this.fireEmitter = this.add.particles(0, 0, 'fire', {
      speed: 50,
      scale: { start: 1.5, end: 0 },
      blendMode: 'ADD',
      lifespan: 400,
      follow: this.ball,
      emitting: false
    });
  }

  setupInput() {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasdKeys = this.input.keyboard!.addKeys('W,S,A,D');
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.shiftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.kKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.K); // Tackle
    this.pKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.rKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.tKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.T); // Retention
  }

  setupUI() {
    // Stylish Scoreboard
    const bg = this.add.rectangle(this.scale.width/2, 40, 200, 60, 0x000000, 0.7).setScrollFactor(0).setDepth(1000);
    this.scoreText = this.add.text(this.scale.width / 2, 30, '0 - 0', {
      fontSize: '32px', color: '#fff', fontStyle: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1001);
    
    this.timeText = this.add.text(this.scale.width / 2, 60, `${GAME_DURATION}`, {
      fontSize: '18px', color: '#00ff00'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1001);
    
    this.messageText = this.add.text(this.scale.width / 2, this.scale.height - 100, 'WAITING FOR KICKOFF', {
      fontSize: '28px', color: '#ffffff', stroke: '#000000', strokeThickness: 4
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1000);
    
    // Bars (Player floating UI)
    this.powerBarBg = this.add.rectangle(0, 0, 50, 6, 0x000000).setDepth(1500).setVisible(false);
    this.powerBar = this.add.rectangle(0, 0, 0, 6, 0xffff00).setOrigin(0, 0.5).setDepth(1501).setVisible(false);
    
    // Action Buttons (Kick, Pass, Receive)
    this.createActionButtons();
  }
  
  createActionButtons() {
    const buttonSize = 70;
    const buttonSpacing = 85;
    const buttonY = this.scale.height - 80;
    const startX = this.scale.width - 120;
    
    // KICK BUTTON
    this.kickButton = this.add.container(startX, buttonY);
    const kickBg = this.add.circle(0, 0, buttonSize / 2, 0xff4444, 0.9);
    const kickText = this.add.text(0, 0, 'KICK', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);
    
    kickBg.setStrokeStyle(3, 0xffffff);
    this.kickButton.add([kickBg, kickText]);
    this.kickButton.setScrollFactor(0).setDepth(2000).setVisible(true);
    this.kickButton.setInteractive(new Phaser.Geom.Circle(0, 0, buttonSize / 2), Phaser.Geom.Circle.Contains);
    
    this.kickButton.on('pointerdown', () => {
      if (this.ballPossessedBy === 'messi') {
        this.isKickButtonDown = true;
        if (!this.isCharging) {
          this.isCharging = true;
          this.chargePower = 0; // Reset charge
        }
        kickBg.setFillStyle(0xff0000, 0.9);
      }
    });
    
    // Charge power while holding (updated in updatePlayerLogic)
    this.kickButton.on('pointerout', () => {
      // If pointer leaves button, release kick
      this.isKickButtonDown = false;
      if (this.isCharging && this.ballPossessedBy === 'messi') {
        this.kickBall(Math.max(200, this.chargePower));
        this.chargePower = 0;
        this.isCharging = false;
        kickBg.setFillStyle(0xff4444, 0.9);
      }
    });
    
    this.kickButton.on('pointerup', () => {
      this.isKickButtonDown = false;
      if (this.isCharging && this.ballPossessedBy === 'messi') {
        this.kickBall(Math.max(200, this.chargePower));
        this.chargePower = 0;
        this.isCharging = false;
        kickBg.setFillStyle(0xff4444, 0.9);
      }
    });
    
    // PASS BUTTON
    this.passButton = this.add.container(startX - buttonSpacing, buttonY);
    const passBg = this.add.circle(0, 0, buttonSize / 2, 0x44ff44, 0.9);
    const passText = this.add.text(0, 0, 'PASS', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);
    
    passBg.setStrokeStyle(3, 0xffffff);
    this.passButton.add([passBg, passText]);
    this.passButton.setScrollFactor(0).setDepth(2000).setVisible(true);
    this.passButton.setInteractive(new Phaser.Geom.Circle(0, 0, buttonSize / 2), Phaser.Geom.Circle.Contains);
    
    this.passButton.on('pointerdown', () => {
      if (this.ballPossessedBy === 'messi') {
        this.passBall();
        // Visual feedback
        passBg.setFillStyle(0x00ff00, 0.9);
        this.time.delayedCall(150, () => {
          passBg.setFillStyle(0x44ff44, 0.9);
        });
      }
    });
    
    // RECEIVE BUTTON (Request Pass)
    this.receiveButton = this.add.container(startX - buttonSpacing * 2, buttonY);
    const receiveBg = this.add.circle(0, 0, buttonSize / 2, 0x4444ff, 0.9);
    const receiveText = this.add.text(0, 0, 'RECEIVE', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);
    
    receiveBg.setStrokeStyle(3, 0xffffff);
    this.receiveButton.add([receiveBg, receiveText]);
    this.receiveButton.setScrollFactor(0).setDepth(2000).setVisible(true);
    this.receiveButton.setInteractive(new Phaser.Geom.Circle(0, 0, buttonSize / 2), Phaser.Geom.Circle.Contains);
    
    this.receiveButton.on('pointerdown', () => {
      if (this.ballPossessedBy !== 'messi') {
        this.requestPass();
        // Visual feedback
        receiveBg.setFillStyle(0x0000ff, 0.9);
        this.time.delayedCall(150, () => {
          receiveBg.setFillStyle(0x4444ff, 0.9);
        });
      }
    });
    
    // Add hover effects
    [this.kickButton, this.passButton, this.receiveButton].forEach(btn => {
      btn.on('pointerover', () => {
        btn.setScale(1.1);
      });
      btn.on('pointerout', () => {
        btn.setScale(1.0);
      });
    });
  }
  
  requestPass() {
    // Find teammate with ball and request they pass to Messi
    const teammates = [this.benzema, this.mbappe, this.modric];
    const teammateWithBall = teammates.find(t => t.getData('id') === this.ballPossessedBy);
    
    if (teammateWithBall) {
      // Teammate passes to Messi
      const angle = Phaser.Math.Angle.Between(this.ball.x, this.ball.y, this.messi.x, this.messi.y);
      this.ballPossessedBy = null;
      this.ball.setVelocity(Math.cos(angle) * PASS_POWER, Math.sin(angle) * PASS_POWER);
      this.messageText.setText(`${teammateWithBall.getData('name')} → MESSI!`);
      
      // Clear message after 2 seconds
      this.time.delayedCall(2000, () => {
        if (this.messageText.text.includes('→')) {
          this.messageText.setText('');
        }
      });
    } else {
      // No teammate has ball - show message
      this.messageText.setText("TEAMMATE NEEDS BALL!");
      this.time.delayedCall(1000, () => {
        if (this.messageText.text === "TEAMMATE NEEDS BALL!") {
          this.messageText.setText('');
        }
      });
    }
  }

  // --- ENTITY CREATION (Simplified for brevity, logic enhanced) ---
  
  createPlayers() {
    // Graphics generation hidden for brevity - same as original but with added properties
    const createPlayer = (x: number, y: number, color: number, id: string, team: string, name: string, emoji: string) => {
        // ... texture generation ...
        const graphics = this.add.graphics();
        const radius = 24; // 20% larger (was 20)
        const textureSize = 48; // 20% larger (was 40)
        graphics.fillStyle(color);
        graphics.fillCircle(radius, radius, radius);
        graphics.lineStyle(2, 0xffffff);
        graphics.strokeCircle(radius, radius, radius);
        graphics.generateTexture(`tex_${id}`, textureSize, textureSize);
        graphics.destroy();

        const sprite = this.physics.add.sprite(x, y, `tex_${id}`);
        sprite.setCollideWorldBounds(true).setDepth(100);
        sprite.setDrag(800); // Players stop faster
        sprite.setData({ id, team, name, isUser: id === 'messi' });
        
        // Add Floating Name
        const nameText = this.add.text(0, 0, name, { fontSize: '10px', fontStyle: 'bold' }).setOrigin(0.5);
        sprite.setData('label', nameText);
        
        // Add Emoji Head
        const emojiText = this.add.text(0, 0, emoji, { fontSize: '24px' }).setOrigin(0.5);
        sprite.setData('emoji', emojiText);

        this.players.add(sprite);
        return sprite;
    };

    // Player Team (4 players) - Red tones — user = Messi (Pink)
    this.messi = createPlayer(200, 300, 0xff69b4, 'messi', 'player', 'MESSI', 'M'); // Pink color
    this.benzema = createPlayer(200, 200, 0xcc0000, 'benzema', 'player', 'BENZ', 'B');
    this.mbappe = createPlayer(200, 400, 0xff4444, 'mbappe', 'player', 'MBAPPE', 'Mb');
    this.modric = createPlayer(150, 300, 0xaa0000, 'modric', 'player', 'MODRIC', '*');
    
    // CPU Team (4 players) - Blue tones
    this.ronaldo = createPlayer(600, 300, 0x0000ff, 'ronaldo', 'cpu', 'RONALDO', 'R');
    this.neymar = createPlayer(600, 200, 0x0066ff, 'neymar', 'cpu', 'NEYMAR', 'N');
    this.suarez = createPlayer(600, 400, 0x0044ff, 'suarez', 'cpu', 'SUAREZ', 'S');
    this.iniesta = createPlayer(650, 300, 0x0022ff, 'iniesta', 'cpu', 'INIESTA', 'I');
  }

  createBall() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff); g.fillCircle(10, 10, 10); // Smaller ball
    g.fillStyle(0x000000); g.fillCircle(10, 10, 4); // Dot for rotation visibility
    g.generateTexture('ball', 20, 20);
    g.destroy();
    
    this.ball = this.physics.add.sprite(this.scale.width/2, this.scale.height/2, 'ball');
    this.ball.setBounce(0.7); // Higher bounce for futsal walls
    this.ball.setDrag(150); // Ball rolls longer
    this.ball.setCircle(10);
    // Don't use world bounds - we'll handle boundaries manually for futsal-style bouncing
  }

  createGoalies() {
      // Simple goalie setup
      const makeG = (x:number, team:string) => {
          const g = this.physics.add.sprite(x, this.scale.height/2, 'ball'); // Placeholder texture
          g.setTint(0xffaa00).setScale(1.5).setImmovable(true);
          g.setData('team', team);
          this.goalies.add(g);
          return g;
      }
      this.goaliePlayer = makeG(40, 'player');
      this.goalieCpu = makeG(this.scale.width-40, 'cpu');
  }

  setupCollisions() {
    // Basic collisions: keep players/ball from phasing through each other
    this.physics.add.collider(this.players, this.players);
    this.physics.add.collider(this.players, this.goalies);

    this.physics.add.collider(this.ball, this.players, () => {
      // If the ball was "locked" to a player, collisions should knock it loose.
      if (this.ballPossessedBy) this.ballPossessedBy = null;
    });
    this.physics.add.collider(this.ball, this.goalies, () => {
      if (this.ballPossessedBy) this.ballPossessedBy = null;
    });
    
    // Create invisible boundary walls for futsal-style ball bouncing
    this.createBoundaryWalls();
  }
  
  createBoundaryWalls() {
    // Create invisible static walls around the field (except goal areas)
    // Goals are on left and right sides, so walls have openings there
    const wallThickness = 50; // Thick enough to catch the ball
    const goalWidth = 120; // Height of goal opening
    const goalY = PITCH_HEIGHT / 2;
    const goalTop = goalY - goalWidth / 2;
    const goalBottom = goalY + goalWidth / 2;
    
    // Top wall (full width - no goals on top/bottom)
    const topWall = this.add.rectangle((FIELD_LEFT + FIELD_RIGHT) / 2, FIELD_TOP - wallThickness/2, 
      FIELD_RIGHT - FIELD_LEFT, wallThickness, 0x000000, 0);
    this.physics.add.existing(topWall, true);
    
    // Bottom wall (full width)
    const bottomWall = this.add.rectangle((FIELD_LEFT + FIELD_RIGHT) / 2, FIELD_BOTTOM + wallThickness/2,
      FIELD_RIGHT - FIELD_LEFT, wallThickness, 0x000000, 0);
    this.physics.add.existing(bottomWall, true);
    
    // Left wall (with goal opening in middle)
    // Top segment (above goal)
    const leftWallTop = this.add.rectangle(FIELD_LEFT - wallThickness/2, FIELD_TOP + (goalTop - FIELD_TOP) / 2,
      wallThickness, goalTop - FIELD_TOP, 0x000000, 0);
    this.physics.add.existing(leftWallTop, true);
    
    // Bottom segment (below goal)
    const leftWallBottom = this.add.rectangle(FIELD_LEFT - wallThickness/2, goalBottom + (FIELD_BOTTOM - goalBottom) / 2,
      wallThickness, FIELD_BOTTOM - goalBottom, 0x000000, 0);
    this.physics.add.existing(leftWallBottom, true);
    
    // Right wall (with goal opening in middle)
    // Top segment (above goal)
    const rightWallTop = this.add.rectangle(FIELD_RIGHT + wallThickness/2, FIELD_TOP + (goalTop - FIELD_TOP) / 2,
      wallThickness, goalTop - FIELD_TOP, 0x000000, 0);
    this.physics.add.existing(rightWallTop, true);
    
    // Bottom segment (below goal)
    const rightWallBottom = this.add.rectangle(FIELD_RIGHT + wallThickness/2, goalBottom + (FIELD_BOTTOM - goalBottom) / 2,
      wallThickness, FIELD_BOTTOM - goalBottom, 0x000000, 0);
    this.physics.add.existing(rightWallBottom, true);
    
    // Add colliders for all walls with ball
    [topWall, bottomWall, leftWallTop, leftWallBottom, rightWallTop, rightWallBottom].forEach(wall => {
      this.physics.add.collider(this.ball, wall, () => {
        // Ball bounces off wall - play sound or effect if needed
        const ballBody = this.ball.body as Phaser.Physics.Arcade.Body | null;
        if (ballBody && ballBody.velocity.length() > 100) {
          // Small screen shake on hard wall hits
          this.cameras.main.shake(50, 0.005);
        }
      });
    });
  }

  updateGoalies() {
    // Keep goalies roughly on their line, tracking the ball Y when play is nearby.
    const yMin = FIELD_TOP + 70;
    const yMax = FIELD_BOTTOM - 70;
    const ballX = this.ball.x;
    const ballY = this.ball.y;

    // Player goalie defends LEFT goal (CPU scores if ball goes left).
    const g1TargetY = Phaser.Math.Clamp(
      ballX < this.scale.width * 0.6 ? ballY : this.scale.height / 2,
      yMin,
      yMax
    );
    const g1Angle = Phaser.Math.Angle.Between(this.goaliePlayer.x, this.goaliePlayer.y, this.goaliePlayer.x, g1TargetY);
    this.goaliePlayer.setVelocity(0, Math.sin(g1Angle) * 220);

    // CPU goalie defends RIGHT goal (player scores if ball goes right).
    const g2TargetY = Phaser.Math.Clamp(
      ballX > this.scale.width * 0.4 ? ballY : this.scale.height / 2,
      yMin,
      yMax
    );
    const g2Angle = Phaser.Math.Angle.Between(this.goalieCpu.x, this.goalieCpu.y, this.goalieCpu.x, g2TargetY);
    this.goalieCpu.setVelocity(0, Math.sin(g2Angle) * 220);
  }

  passBall() {
    // User pass: Messi -> closest teammate
    if (this.ballPossessedBy !== 'messi') return;
    
    // Find closest teammate
    const teammates = [this.benzema, this.mbappe, this.modric].filter(p => p?.active);
    if (teammates.length === 0) return;
    
    const closestTeammate = teammates.reduce((closest, teammate) => {
        const distClosest = closest ? Phaser.Math.Distance.Between(this.messi.x, this.messi.y, closest.x, closest.y) : Infinity;
        const distTeammate = Phaser.Math.Distance.Between(this.messi.x, this.messi.y, teammate.x, teammate.y);
        return distTeammate < distClosest ? teammate : closest;
    }, null as Phaser.Physics.Arcade.Sprite | null);
    
    if (!closestTeammate) return;

    const angle = Phaser.Math.Angle.Between(this.ball.x, this.ball.y, closestTeammate.x, closestTeammate.y);
    this.ballPossessedBy = null;
    this.ball.setVelocity(Math.cos(angle) * PASS_POWER, Math.sin(angle) * PASS_POWER);
    this.messageText.setText(`PASS → ${closestTeammate.getData('name') ?? 'Teammate'}!`);
    
    // Clear message after 2 seconds
    this.time.delayedCall(2000, () => {
      if (this.messageText.text.includes('PASS →')) {
        this.messageText.setText('');
      }
    });
  }
  
  // --- CORE GAME LOOP ---

  update() {
    if (!this.gameStarted || this.goalJustScored) {
        this.updateVisualsOnly(); // Keep visuals running during pause
        return;
    }

    this.updateCamera();
    this.updatePlayerLogic();
    this.updateAI();
    this.updateBallPhysics();
    this.updateGoalies();
    this.constrainPlayersToField(); // Keep players inside field
    this.checkBallBounds(); // Safety check for ball (walls handle bouncing)
    this.checkGoals();
    this.updateUI();
  }

  updateCamera() {
    // Dynamic Zoom: Zoom out when ball moves fast or players are far apart
    const ballSpeed = this.ball.body ? this.ball.body.velocity.length() : 0;
    let targetZoom = 1.0;
    
    if (ballSpeed > 400) targetZoom = 0.85; // Zoom out for long shots (less extreme)
    if (this.ballPossessedBy) targetZoom = 1.15; // Zoom in for dribbling (less extreme)
    
    // Clamp zoom to prevent edge cutoff (keep between 0.8 and 1.3)
    targetZoom = Phaser.Math.Clamp(targetZoom, 0.8, 1.3);
    
    // Smooth Lerp
    this.cameras.main.zoom = Phaser.Math.Linear(this.cameras.main.zoom, targetZoom, 0.05);
  }

  updatePlayerLogic() {
    if (!this.messi) return;

    // 1. MOVEMENT & SPRINT
    const isSprinting = this.shiftKey.isDown && this.stamina > 0;
    const speed = isSprinting ? SPRINT_SPEED : PLAYER_SPEED;
    
    let vx = 0, vy = 0;
    
    // Mouse direction control: hold mouse/touch to run toward pointer
    // Only use mouse if it's down AND not over UI buttons
    const pointer = this.input.activePointer;
    const pointerX = pointer.x;
    const pointerY = pointer.y;
    
    // Check if pointer is over any UI button (buttons are at bottom right)
    const buttonAreaX = this.scale.width - 250; // Buttons start around here
    const buttonAreaY = this.scale.height - 150; // Buttons are at bottom
    const isOverButtons = pointerX > buttonAreaX && pointerY > buttonAreaY;
    
    if (pointer.isDown && !isOverButtons) {
      // Use mouse/touch direction - convert screen coordinates to world coordinates
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const targetX = worldPoint.x;
      const targetY = worldPoint.y;
      const angleToPointer = Math.atan2(targetY - this.messi.y, targetX - this.messi.x);
      vx = Math.cos(angleToPointer) * speed;
      vy = Math.sin(angleToPointer) * speed;
    } else {
      // Use keyboard controls
      if (this.cursors.left.isDown || this.wasdKeys.A.isDown) vx = -speed;
      else if (this.cursors.right.isDown || this.wasdKeys.D.isDown) vx = speed;
      if (this.cursors.up.isDown || this.wasdKeys.W.isDown) vy = -speed;
      else if (this.cursors.down.isDown || this.wasdKeys.S.isDown) vy = speed;
    }

    this.messi.setVelocity(vx, vy);
    
    // Constrain Messi to field boundaries
    this.constrainPlayerToField(this.messi);
    
    // Stamina drain/regen
    if (isSprinting && (vx !== 0 || vy !== 0)) this.stamina = Math.max(0, this.stamina - 1);
    else this.stamina = Math.min(this.maxStamina, this.stamina + 0.5);

    // 2. BALL INTERACTION (Kick / Tackle)
    if (this.ballPossessedBy === 'messi') {
        // Charging Shot (keyboard or button)
        if (this.spaceKey.isDown || this.isKickButtonDown) {
            if (!this.isCharging) {
                this.isCharging = true;
                this.chargePower = 0;
            }
            this.chargePower = Math.min(this.chargePower + 10, 800);
            
            // Screen Shake while charging high power
            if(this.chargePower > 600) this.cameras.main.shake(50, 0.005);
        } else if (this.isCharging && !this.isKickButtonDown) {
            // RELEASE (keyboard only, button handles its own release)
            if (this.spaceKey.isUp) {
                this.kickBall(Math.max(200, this.chargePower));
                this.chargePower = 0;
                this.isCharging = false;
            }
        }
        
        // Pass (keyboard)
        if (Phaser.Input.Keyboard.JustDown(this.pKey)) this.passBall();
        
    } else {
        // DEFENSE: Slide Tackle (can steal from CPU)
        if (Phaser.Input.Keyboard.JustDown(this.kKey) && !this.isTackling) {
            this.performTackle(this.messi);
        }
        
        // Request Pass (keyboard)
        if (Phaser.Input.Keyboard.JustDown(this.rKey)) {
            this.requestPass();
        }
    }
    
    // Retention mode (T key) - hold for tighter ball control
    this.isRetentionActive = this.tKey.isDown && this.ballPossessedBy === 'messi';
  }

  performTackle(player: Phaser.Physics.Arcade.Sprite) {
      this.isTackling = true;
      const lungSpeed = 600;
      const angle = player.rotation; // Assuming player rotates to face movement
      
      // Lung forward
      const body = player.body as Phaser.Physics.Arcade.Body | null;
      const moveAngle =
        body && body.velocity.lengthSq() > 0.001
          ? Math.atan2(body.velocity.y, body.velocity.x)
          : angle;
      player.setVelocity(Math.cos(moveAngle) * lungSpeed, Math.sin(moveAngle) * lungSpeed);
      
      // Visual Effect
      this.tweens.add({
          targets: player,
          angle: 360, // Spin
          duration: 300,
          onComplete: () => { this.isTackling = false; }
      });
      
      // Check Hit - Enhanced to steal ball from CPU
      const opponents = player.getData('team') === 'player' 
          ? [this.ronaldo, this.neymar, this.suarez, this.iniesta]
          : [this.messi, this.benzema, this.mbappe, this.modric];
      
      let ballStolen = false;
      opponents.forEach(opp => {
          const distToOpp = Phaser.Math.Distance.Between(player.x, player.y, opp.x, opp.y);
          if (distToOpp < 60) {
              // If opponent has ball, try to steal it
              if (this.ballPossessedBy === opp.getData('id')) {
                  this.showFloatingText(player.x, player.y, "STOLEN!", '#ffff00');
                  this.ballPossessedBy = null; // Knock loose first
                  
                  // Pop ball toward player for easier pickup
                  const ballAngle = Math.atan2(this.ball.y - player.y, this.ball.x - player.x);
                  this.ball.setVelocity(Math.cos(ballAngle) * 150, Math.sin(ballAngle) * 150);
                  
                  this.cameras.main.shake(100, 0.01); // Impact feel
                  ballStolen = true;
              }
          }
      });
      
      // Also check if ball is loose and nearby - can grab it during tackle
      if (!ballStolen && !this.ballPossessedBy) {
          const distToBall = Phaser.Math.Distance.Between(player.x, player.y, this.ball.x, this.ball.y);
          if (distToBall < 50) {
              // Grab loose ball during tackle
              this.ballPossessedBy = player.getData('id');
              this.showFloatingText(player.x, player.y, "TAKEN!", '#00ff00');
          }
      }
  }

  kickBall(power: number) {
    if (!this.ballPossessedBy) return;
    
    // Visual Juice
    this.cameras.main.shake(100, 0.01);
    
    // Determine direction (Joystick or Facing)
    let dirX = 0, dirY = 0;
    const player = [this.ronaldo, this.benzema, this.mbappe, this.modric,
                    this.messi, this.neymar, this.suarez, this.iniesta]
                    .find(p => p.getData('id') === this.ballPossessedBy);

    if (!player) return;

    const body = player.body as Phaser.Physics.Arcade.Body | null;
    if (body && body.velocity.length() > 10) {
        // Kick in movement direction
        const angle = Math.atan2(body.velocity.y, body.velocity.x);
        dirX = Math.cos(angle);
        dirY = Math.sin(angle);
    } else {
        // Kick towards goal if standing still
        const targetX = player.getData('team') === 'player' ? this.scale.width : 0;
        const angle = Math.atan2(this.scale.height/2 - player.y, targetX - player.x);
        dirX = Math.cos(angle);
        dirY = Math.sin(angle);
    }

    this.ballPossessedBy = null;
    this.ball.setVelocity(dirX * power, dirY * power);
    
    // SUPER SHOT DETECTION
    if (power > 600) {
        this.fireEmitter.start(); // Fire trail on
        this.sound_playKick(true);
    } else {
        this.sound_playKick(false);
    }
  }

  updateAI() {
    const gameWidth = this.scale.width;
    const gameHeight = this.scale.height;
    
    // All CPU players and player's teammates (excluding user-controlled Messi)
    [this.ronaldo, this.neymar, this.suarez, this.iniesta, 
     this.benzema, this.mbappe, this.modric].forEach(ai => {
        if (!ai.active) return;
        const isCpu = ai.getData('team') === 'cpu';
        const hasBall = this.ballPossessedBy === ai.getData('id');
        const playerId = ai.getData('id');
        
        if (hasBall) {
            // 1. ATTACK BEHAVIOR - PRIORITIZE GOAL DIRECTION
            const goalX = isCpu ? 40 : gameWidth - 40;
            const goalY = gameHeight / 2;
            const distToGoal = Phaser.Math.Distance.Between(ai.x, ai.y, goalX, goalY);
            
            // Calculate direct angle to goal (PRIMARY direction)
            const angleToGoal = Math.atan2(goalY - ai.y, goalX - ai.x);
            
            // Adjust for corner avoidance (SECONDARY priority - slight adjustment only)
            let adjustedAngle = angleToGoal;
            const edgeBuffer = 120; // Distance from edge to start adjusting
            
            // If near side edge, nudge slightly toward center vertically
            if (ai.x < FIELD_LEFT + edgeBuffer && Math.abs(goalY - ai.y) > 50) {
                // Near left edge, prioritize Y movement toward center
                const centerY = gameHeight / 2;
                adjustedAngle = Math.atan2(centerY - ai.y, goalX - ai.x) * 0.3 + angleToGoal * 0.7;
            } else if (ai.x > FIELD_RIGHT - edgeBuffer && Math.abs(goalY - ai.y) > 50) {
                // Near right edge, prioritize Y movement toward center
                const centerY = gameHeight / 2;
                adjustedAngle = Math.atan2(centerY - ai.y, goalX - ai.x) * 0.3 + angleToGoal * 0.7;
            }
            
            // If near top/bottom edge, nudge slightly toward center horizontally
            if (ai.y < FIELD_TOP + edgeBuffer && Math.abs(goalX - ai.x) > 50) {
                const centerX = gameWidth / 2;
                adjustedAngle = Math.atan2(goalY - ai.y, centerX - ai.x) * 0.3 + angleToGoal * 0.7;
            } else if (ai.y > FIELD_BOTTOM - edgeBuffer && Math.abs(goalX - ai.x) > 50) {
                const centerX = gameWidth / 2;
                adjustedAngle = Math.atan2(goalY - ai.y, centerX - ai.x) * 0.3 + angleToGoal * 0.7;
            }
            
            // Always move toward goal (goal direction has 70%+ priority)
            ai.setVelocity(Math.cos(adjustedAngle) * AI_SPEED, Math.sin(adjustedAngle) * AI_SPEED);
            
            // Shoot logic (more likely when in good position)
            if (distToGoal < 400 && ai.x > FIELD_LEFT + 100 && ai.x < FIELD_RIGHT - 100) {
                 const shootChance = distToGoal < 250 ? 0.04 : 0.01;
                 if (Math.random() < shootChance) {
                     this.kickBall(650); // Hard shot
                     this.showFloatingText(ai.x, ai.y, "SHOT!", '#ff0000');
                 }
            }
        } else {
            // 2. DEFENSE / SUPPORT BEHAVIOR
            const distToBall = Phaser.Math.Distance.Between(ai.x, ai.y, this.ball.x, this.ball.y);
            
            // Find teammates
            const teammates = [this.ronaldo, this.benzema, this.mbappe, this.modric,
                              this.messi, this.neymar, this.suarez, this.iniesta].filter(
                p => p.getData('id') !== playerId && p.getData('team') === ai.getData('team')
            );
            const teammate = teammates[0]; // Get first teammate for reference
            
            if (this.ballPossessedBy && this.ballPossessedBy !== playerId) {
                // Opponent has ball - intercept or tackle
                const ballOwner = [this.ronaldo, this.benzema, this.mbappe, this.modric,
                                  this.messi, this.neymar, this.suarez, this.iniesta].find(
                    p => p.getData('id') === this.ballPossessedBy
                );
                
                if (ballOwner) {
                    // Predict intercept point ahead of ball owner
                    const ownerBody = ballOwner.body as Phaser.Physics.Arcade.Body | null;
                    if (ownerBody) {
                        const predictX = ballOwner.x + ownerBody.velocity.x * 0.3;
                        const predictY = ballOwner.y + ownerBody.velocity.y * 0.3;
                        const targetX = Phaser.Math.Clamp(predictX, FIELD_LEFT + 40, FIELD_RIGHT - 40);
                        const targetY = Phaser.Math.Clamp(predictY, FIELD_TOP + 40, FIELD_BOTTOM - 40);
                        const angle = Math.atan2(targetY - ai.y, targetX - ai.x);
                        ai.setVelocity(Math.cos(angle) * AI_SPEED * 1.15, Math.sin(angle) * AI_SPEED * 1.15);
                    }
                    
                    // Tackle when close
                    if (distToBall < 50) {
                        if (Math.random() < 0.03) this.performTackle(ai);
                    }
                }
            } else if (teammate && this.ballPossessedBy === teammate.getData('id')) {
                // Teammate has ball - spread out for support (avoid clustering)
                const spacing = 150; // Keep distance from teammate
                const angleToTeammate = Math.atan2(teammate.y - ai.y, teammate.x - ai.x);
                const supportX = ai.x + Math.cos(angleToTeammate + Math.PI/2) * spacing;
                const supportY = ai.y + Math.sin(angleToTeammate + Math.PI/2) * spacing;
                
                const targetX = Phaser.Math.Clamp(supportX, FIELD_LEFT + 40, FIELD_RIGHT - 40);
                const targetY = Phaser.Math.Clamp(supportY, FIELD_TOP + 40, FIELD_BOTTOM - 40);
                const angle = Math.atan2(targetY - ai.y, targetX - ai.x);
                ai.setVelocity(Math.cos(angle) * AI_SPEED * 0.8, Math.sin(angle) * AI_SPEED * 0.8);
            } else {
                // Ball is loose - chase it (but don't cluster if teammate is closer)
                const closestTeammate = teammates.length > 0 ? teammates.reduce((closest, t) => {
                    const distT = Phaser.Math.Distance.Between(t.x, t.y, this.ball.x, this.ball.y);
                    const distClosest = closest ? Phaser.Math.Distance.Between(closest.x, closest.y, this.ball.x, this.ball.y) : Infinity;
                    return distT < distClosest ? t : closest;
                }, null as Phaser.Physics.Arcade.Sprite | null) : null;
                const teammateDistToBall = closestTeammate ? 
                    Phaser.Math.Distance.Between(closestTeammate.x, closestTeammate.y, this.ball.x, this.ball.y) : Infinity;
                
                // Only chase if you're closer than teammate, or teammate is far away
                if (distToBall < teammateDistToBall || teammateDistToBall > 200) {
                    const targetX = Phaser.Math.Clamp(this.ball.x, FIELD_LEFT + 40, FIELD_RIGHT - 40);
                    const targetY = Phaser.Math.Clamp(this.ball.y, FIELD_TOP + 40, FIELD_BOTTOM - 40);
                    const angle = Math.atan2(targetY - ai.y, targetX - ai.x);
                    ai.setVelocity(Math.cos(angle) * AI_SPEED, Math.sin(angle) * AI_SPEED);
                } else {
                    // Teammate is closer - position for support instead
                    const homeX = isCpu ? gameWidth * 0.6 : gameWidth * 0.4;
                    const homeY = playerId === 'ronaldo' ? gameHeight * 0.3 : gameHeight * 0.7;
                    const targetX = Phaser.Math.Clamp(homeX, FIELD_LEFT + 40, FIELD_RIGHT - 40);
                    const targetY = Phaser.Math.Clamp(homeY, FIELD_TOP + 40, FIELD_BOTTOM - 40);
                    const angle = Math.atan2(targetY - ai.y, targetX - ai.x);
                    ai.setVelocity(Math.cos(angle) * AI_SPEED * 0.7, Math.sin(angle) * AI_SPEED * 0.7);
                }
            }
        }
        
        // Constrain AI players to field boundaries
        this.constrainPlayerToField(ai);
    });
  }

  updateBallPhysics() {
      // Trail logic
      const ballBody = this.ball.body as Phaser.Physics.Arcade.Body | null;
      const speed = ballBody ? ballBody.velocity.length() : 0;
      if (speed > 500) {
          this.fireEmitter.start();
          this.trailEmitter.stop();
      } else if (speed > 200) {
          this.fireEmitter.stop();
          this.trailEmitter.start();
      } else {
          this.fireEmitter.stop();
          this.trailEmitter.stop();
      }

      // Possession Locking - Realistic ball control
      if (this.ballPossessedBy) {
          const player = this.children.getByName(this.ballPossessedBy) as any || 
                         [this.ronaldo, this.benzema, this.mbappe, this.modric,
                          this.messi, this.neymar, this.suarez, this.iniesta].find(p => p.getData('id') === this.ballPossessedBy);
          
          if (player) {
              const playerBody = (player.body as Phaser.Physics.Arcade.Body | null) ?? null;
              if (playerBody) {
                  const playerSpeed = playerBody.velocity.length();
                  const ballDistance = Phaser.Math.Distance.Between(player.x, player.y, this.ball.x, this.ball.y);
                  
                  // RETENTION MODE: Tighter control when T key is held
                  const isUserPlayer = player.getData('id') === 'messi';
                  const retentionActive = isUserPlayer && this.isRetentionActive;
                  
                  // LOSE POSSESSION CONDITIONS (more realistic)
                  // Retention mode: larger control range (60px vs 45px) and no direction-change penalty
                  const maxControlDistance = retentionActive ? 60 : 45;
                  if (ballDistance > maxControlDistance) {
                      // Lost control - ball too far
                      this.ballPossessedBy = null;
                      return;
                  }
                  
                  // Calculate direction change magnitude (how sharply player changed direction)
                  const ballVel = this.ball.body ? this.ball.body.velocity : { x: 0, y: 0 };
                  const playerVelX = playerBody.velocity.x || 0;
                  const playerVelY = playerBody.velocity.y || 0;
                  const ballVelX = ballVel.x || 0;
                  const ballVelY = ballVel.y || 0;
                  
                  // Angle between current ball velocity and player velocity
                  const ballAngle = Math.atan2(ballVelY, ballVelX);
                  const playerAngle = Math.atan2(playerVelY, playerVelX);
                  let angleDiff = Math.abs(ballAngle - playerAngle);
                  if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
                  
                  // If player suddenly changes direction while moving fast, risk losing control
                  // Retention mode: No penalty for direction changes
                  if (!retentionActive && playerSpeed > 200 && angleDiff > Math.PI / 3) {
                      // Sharp turn at high speed - reduce control
                      if (Math.random() < 0.03) { // 3% chance per frame to lose control
                          this.ballPossessedBy = null;
                          // Give ball some momentum in old direction
                          this.ball.setVelocity(ballVelX * 0.8, ballVelY * 0.8);
                          return;
                      }
                  }
                  
                  // REALISTIC BALL POSITIONING
                  // Ball sits slightly ahead in movement direction, with natural variation
                  const movementDirection = playerSpeed > 10 ? Math.atan2(playerVelY, playerVelX) : 0;
                  
                  // Retention mode: Ball stays closer to player
                  const baseOffset = retentionActive ? 10 : 15; // Closer in retention mode
                  const speedOffset = retentionActive 
                      ? Math.min(playerSpeed * 0.05, 15)  // Less ahead when faster in retention
                      : Math.min(playerSpeed * 0.08, 25); // More ahead when faster normally
                  
                  // Calculate target position with some natural variation
                  const offsetX = Math.cos(movementDirection) * (baseOffset + speedOffset);
                  const offsetY = Math.sin(movementDirection) * (baseOffset + speedOffset) + 18; // Slight downward
                  
                  const targetX = player.x + offsetX;
                  const targetY = player.y + offsetY;
                  
                  // Ball follows with realistic lag (slower when moving fast = harder to control)
                  const currentX = this.ball.x;
                  const currentY = this.ball.y;
                  
                  // Control quality decreases with speed (sprint = harder control)
                  // Retention mode: Much faster follow speed for tighter control
                  const baseLerpSpeed = retentionActive ? 0.85 : 0.65; // Faster follow in retention
                  const speedPenalty = retentionActive 
                      ? Math.min(playerSpeed / 1200, 0.1)  // Less penalty in retention
                      : Math.min(playerSpeed / 800, 0.2);  // Normal penalty
                  const lerpSpeed = baseLerpSpeed - speedPenalty;
                  
                  const newX = Phaser.Math.Linear(currentX, targetX, lerpSpeed);
                  const newY = Phaser.Math.Linear(currentY, targetY, lerpSpeed);
                  
                  this.ball.setPosition(newX, newY);
                  
                  // REALISTIC VELOCITY MATCHING
                  // Ball velocity matches player, but with momentum resistance
                  const ballVelCurrent = this.ball.body ? this.ball.body.velocity : { x: 0, y: 0 };
                  
                  // Velocity lerp speed depends on how fast player is moving
                  // Faster = ball takes longer to match (more realistic inertia)
                  // Retention mode: Faster velocity matching for tighter control
                  const velLerpSpeed = retentionActive 
                      ? (playerSpeed > 150 ? 0.90 : 0.95)  // Much faster match in retention
                      : (playerSpeed > 150 ? 0.75 : 0.85); // Normal match speed
                  
                  const newVelX = Phaser.Math.Linear(ballVelCurrent.x || 0, playerVelX, velLerpSpeed);
                  const newVelY = Phaser.Math.Linear(ballVelCurrent.y || 0, playerVelY, velLerpSpeed);
                  
                  // Add slight natural "bounce" when stationary (ball slightly wobbles)
                  if (playerSpeed < 30) {
                      const wobble = Math.sin(this.time.now * 0.005) * 2; // Subtle wobble
                      this.ball.setVelocity(newVelX + wobble, newVelY);
                  } else {
                      this.ball.setVelocity(newVelX, newVelY);
                  }
              } else {
                this.ball.setPosition(player.x, player.y + 20);
                this.ball.setVelocity(0, 0);
              }
              
              // Anti-clustering: Push other players away from ball owner when too close
              this.preventClusteringAroundBall(player);
          }
      } else {
          // Check for new possession - ALLOW STEALING
          const ballBody = this.ball.body as Phaser.Physics.Arcade.Body | null;
          const ballSpeed = ballBody ? ballBody.velocity.length() : 0;
          
          // Check for clustering around loose ball
          const nearbyPlayers: Array<{player: any, dist: number}> = [];
          const allPlayers = [this.ronaldo, this.benzema, this.mbappe, this.modric,
                             this.messi, this.neymar, this.suarez, this.iniesta];
          
          // Sort players by priority - Messi (user) gets highest priority
          const playerPriority = (p: Phaser.Physics.Arcade.Sprite) => {
              if (p.getData('id') === 'messi') return 10; // Highest priority
              if (p.getData('team') === 'player') return 5; // Player team gets higher priority than CPU
              return 1; // CPU team lowest priority
          };
          
          allPlayers.sort((a, b) => playerPriority(b) - playerPriority(a));
          
          allPlayers.forEach(p => {
              const distToBall = Phaser.Math.Distance.Between(p.x, p.y, this.ball.x, this.ball.y);
              
              if (distToBall < 80) {
                  nearbyPlayers.push({ player: p, dist: distToBall });
              }
              
              // Can take possession if:
              // 1. Close enough to ball (< 40px for user, < 35px for others)
              // 2. Ball is slow enough (< 200 speed for user, < 150 for others) OR player is actively chasing
              // 3. Messi gets advantage - larger pickup range and higher speed tolerance
              const playerBody = p.body as Phaser.Physics.Arcade.Body | null;
              const playerSpeed = playerBody ? playerBody.velocity.length() : 0;
              const playerChasing = playerSpeed > 50;
              const isMessi = p.getData('id') === 'messi';
              
              const pickupDistance = isMessi ? 40 : 35; // User gets larger pickup range
              const speedTolerance = isMessi ? 200 : 150; // User can pickup faster ball
              
              if (distToBall < pickupDistance) {
                  if (ballSpeed < speedTolerance || (playerChasing && distToBall < (isMessi ? 30 : 25))) {
                      // If someone else has the ball, allow stealing
                      if (this.ballPossessedBy && this.ballPossessedBy !== p.getData('id')) {
                          // Messi can steal more easily
                          const stealDistance = isMessi ? 30 : 25;
                          if (distToBall < stealDistance && playerChasing) {
                              this.ballPossessedBy = p.getData('id');
                              this.fireEmitter.stop();
                              this.showFloatingText(p.x, p.y, "TAKEN!", '#00ff00');
                          }
                      } else if (!this.isTackling) {
                          // Normal possession pickup - Messi gets priority
                          if (!this.ballPossessedBy || (isMessi && this.ballPossessedBy !== 'messi')) {
                              this.ballPossessedBy = p.getData('id');
                              this.fireEmitter.stop();
                          }
                      }
                  }
              }
          });
          
          // If too many players clustered around loose ball, push some away
          if (nearbyPlayers.length > 2) {
              // Sort by distance - closest gets priority, others get pushed away
              nearbyPlayers.sort((a, b) => a.dist - b.dist);
              nearbyPlayers.slice(1).forEach(({ player }) => {
                  this.pushPlayerAwayFromBall(player);
              });
          }
      }
  }
  
  preventClusteringAroundBall(ballOwner: Phaser.Physics.Arcade.Sprite) {
      // Push other players away from ball owner to prevent clustering
      const minSpacing = 60; // Minimum distance to maintain
      
      [this.ronaldo, this.benzema, this.mbappe, this.modric,
       this.messi, this.neymar, this.suarez, this.iniesta].forEach(p => {
          if (p.getData('id') === this.ballPossessedBy) return; // Skip ball owner
          
          const dist = Phaser.Math.Distance.Between(p.x, p.y, ballOwner.x, ballOwner.y);
          
          if (dist < minSpacing) {
              // Too close - push away
              this.pushPlayerAwayFromPlayer(p, ballOwner, minSpacing - dist);
          }
      });
  }
  
  pushPlayerAwayFromBall(player: Phaser.Physics.Arcade.Sprite) {
      // Push player away from ball position
      const angle = Math.atan2(player.y - this.ball.y, player.x - this.ball.x);
      const pushForce = 100; // Force to push away
      
      const body = player.body as Phaser.Physics.Arcade.Body | null;
      if (body) {
          body.velocity.x += Math.cos(angle) * pushForce;
          body.velocity.y += Math.sin(angle) * pushForce;
      }
  }
  
  pushPlayerAwayFromPlayer(player: Phaser.Physics.Arcade.Sprite, otherPlayer: Phaser.Physics.Arcade.Sprite, overlap: number) {
      // Push player away from another player
      const angle = Math.atan2(player.y - otherPlayer.y, player.x - otherPlayer.x);
      const pushForce = overlap * 5; // Scale force based on overlap
      
      const body = player.body as Phaser.Physics.Arcade.Body | null;
      if (body) {
          body.velocity.x += Math.cos(angle) * pushForce;
          body.velocity.y += Math.sin(angle) * pushForce;
      }
  }

  checkBallBounds() {
      // Futsal-style: Ball bounces off walls, but we still need to ensure it stays in bounds
      // This is a safety check in case ball somehow gets past walls
      const ballBody = this.ball.body as Phaser.Physics.Arcade.Body | null;
      if (!ballBody) return;
      
      const gameWidth = this.scale.width;
      const gameHeight = this.scale.height;
      
      // Only check if ball is way outside (safety net)
      const wayOut = this.ball.x < FIELD_LEFT - 50 || 
                     this.ball.x > FIELD_RIGHT + 50 || 
                     this.ball.y < FIELD_TOP - 50 || 
                     this.ball.y > FIELD_BOTTOM + 50;
      
      // Don't treat goal areas as out of bounds (they're checked in checkGoals)
      const inLeftGoalArea = this.ball.x < 40 && Math.abs(this.ball.y - gameHeight/2) < 80;
      const inRightGoalArea = this.ball.x > gameWidth - 40 && Math.abs(this.ball.y - gameHeight/2) < 80;
      
      if (wayOut && !inLeftGoalArea && !inRightGoalArea) {
          // Safety: If ball somehow got way out, bounce it back
          if (this.ball.x < FIELD_LEFT - 50) {
              this.ball.setPosition(FIELD_LEFT + 20, this.ball.y);
              ballBody.setVelocityX(Math.abs(ballBody.velocity.x) * 0.7);
          } else if (this.ball.x > FIELD_RIGHT + 50) {
              this.ball.setPosition(FIELD_RIGHT - 20, this.ball.y);
              ballBody.setVelocityX(-Math.abs(ballBody.velocity.x) * 0.7);
          }
          
          if (this.ball.y < FIELD_TOP - 50) {
              this.ball.setPosition(this.ball.x, FIELD_TOP + 20);
              ballBody.setVelocityY(Math.abs(ballBody.velocity.y) * 0.7);
          } else if (this.ball.y > FIELD_BOTTOM + 50) {
              this.ball.setPosition(this.ball.x, FIELD_BOTTOM - 20);
              ballBody.setVelocityY(-Math.abs(ballBody.velocity.y) * 0.7);
          }
      }
  }

  checkGoals() {
      if (this.ball.x < 40 && Math.abs(this.ball.y - this.scale.height/2) < 60) this.scoreGoal('cpu');
      if (this.ball.x > this.scale.width - 40 && Math.abs(this.ball.y - this.scale.height/2) < 60) this.scoreGoal('player');
  }

  scoreGoal(scorer: string) {
      this.goalJustScored = true;
      this.ball.setVelocity(0,0);
      
      // EXPLOSION
      this.goalEmitter.setPosition(this.ball.x, this.ball.y);
      this.goalEmitter.explode(100);
      this.cameras.main.shake(500, 0.03); // BIG shake
      this.cameras.main.flash(200, 255, 255, 255); // Flash white
      
      // Update Score
      if (scorer === 'player') {
          this.playerScore++;
          this.messageText.setText("GOAL!!!");
      } else {
          this.cpuScore++;
          this.messageText.setText("THEY SCORED...");
      }
      this.scoreText.setText(`${this.playerScore} - ${this.cpuScore}`);
      
      // Slow Motion Celebration
      this.physics.world.timeScale = 0.2;
      
      this.time.delayedCall(3000, () => this.resetPitch());
  }

  resetPitch() {
      const gameWidth = this.scale.width;
      const gameHeight = this.scale.height;
      
      this.physics.world.timeScale = 1;
      this.goalJustScored = false;
      this.ballPossessedBy = null;
      
      // Reset to kick-off positions - 4v4 Futsal formation
      // Player Team (left side) — user = Messi (Pink)
      this.messi.setPosition(gameWidth * 0.3, gameHeight * 0.3);
      this.benzema.setPosition(gameWidth * 0.25, gameHeight * 0.2);
      this.mbappe.setPosition(gameWidth * 0.25, gameHeight * 0.4);
      this.modric.setPosition(gameWidth * 0.25, gameHeight * 0.6);
      
      // CPU Team (right side)
      this.ronaldo.setPosition(gameWidth * 0.7, gameHeight * 0.3);
      this.neymar.setPosition(gameWidth * 0.75, gameHeight * 0.2);
      this.suarez.setPosition(gameWidth * 0.75, gameHeight * 0.4);
      this.iniesta.setPosition(gameWidth * 0.75, gameHeight * 0.6);
      
      // Reset goalies
      this.goaliePlayer.setPosition(40, gameHeight / 2);
      this.goalieCpu.setPosition(gameWidth - 40, gameHeight / 2);
      this.goaliePlayer.setVelocity(0, 0);
      this.goalieCpu.setVelocity(0, 0);
      
      // Ball at center
      this.ball.setPosition(gameWidth / 2, gameHeight / 2);
      this.ball.setVelocity(0, 0);
      
      // Stop all player movement
      [this.ronaldo, this.benzema, this.mbappe, this.modric,
       this.messi, this.neymar, this.suarez, this.iniesta].forEach(p => {
          p.setVelocity(0, 0);
      });
      
      this.messageText.setText("PRESS SPACE TO CONTINUE");
      
      // Pause game, wait for space to continue
      this.gameStarted = false;
      const continueKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      continueKey.once('down', () => {
          this.gameStarted = true;
          this.ballPossessedBy = 'messi'; // Give player (Messi) possession
          this.messageText.setText("");
      });
  }

  updateVisualsOnly() {
      // Keep sprites rotating and UI updating even when game physics is paused
      const list = [this.ronaldo, this.benzema, this.mbappe, this.modric,
                   this.messi, this.neymar, this.suarez, this.iniesta];
      list.forEach(p => {
          // Sync Labels
          const label = p.getData('label');
          const emoji = p.getData('emoji');
          if(label) label.setPosition(p.x, p.y - 35);
          if(emoji) emoji.setPosition(p.x, p.y);
      });
  }

  updateUI() {
      this.updateVisualsOnly();
      
      // Update button visibility based on possession
      const hasBall = this.ballPossessedBy === 'messi';
      if (this.kickButton) this.kickButton.setVisible(hasBall && this.gameStarted);
      if (this.passButton) this.passButton.setVisible(hasBall && this.gameStarted);
      if (this.receiveButton) this.receiveButton.setVisible(!hasBall && this.gameStarted);
      
      // Power Bar for user (Messi)
      if (this.isCharging && hasBall) {
          this.powerBarBg.setVisible(true).setPosition(this.messi.x, this.messi.y + 30);
          this.powerBar.setVisible(true).setPosition(this.messi.x - 25, this.messi.y + 30);
          this.powerBar.width = (this.chargePower / 800) * 50;
          this.powerBar.setFillStyle(this.chargePower > 600 ? 0xff0000 : 0xffff00);
      } else {
          this.powerBar.setVisible(false);
          this.powerBarBg.setVisible(false);
      }
      
      // Retention mode indicator (show when active)
      if (this.isRetentionActive && hasBall && this.gameStarted) {
          // Show visual feedback - could add a glow or text indicator
          // For now, we'll just ensure the ball stays close (handled in physics)
      }
  }

  showFloatingText(x: number, y: number, msg: string, color: string) {
      const txt = this.add.text(x, y - 50, msg, { 
          fontSize: '20px', fontStyle: 'bold', color: color, stroke: '#000', strokeThickness: 3 
      }).setOrigin(0.5);
      
      this.tweens.add({
          targets: txt,
          y: y - 100,
          alpha: 0,
          duration: 1000,
          onComplete: () => txt.destroy()
      });
  }

  sound_playKick(isSuper: boolean) {
      // Placeholder for sound integration
      // console.log(isSuper ? "BOOM!" : "Kick");
  }

  // ... (Keep generic helpers like drawPitchMarkings, createCrowd, createGoals from original) ...
  drawPitchMarkings() {
      const graphics = this.add.graphics();
      graphics.lineStyle(4, 0xffffff, 0.5);
      // Use actual field dimensions
      const fieldWidth = PITCH_WIDTH - (FIELD_MARGIN * 2);
      const fieldHeight = PITCH_HEIGHT - (FIELD_MARGIN * 2);
      graphics.strokeRect(FIELD_LEFT, FIELD_TOP, fieldWidth, fieldHeight); // Outline
      graphics.moveTo(PITCH_WIDTH/2, FIELD_TOP);
      graphics.lineTo(PITCH_WIDTH/2, FIELD_BOTTOM); // Center Line
      graphics.strokeCircle(PITCH_WIDTH/2, PITCH_HEIGHT/2, 70); // Center Circle
      graphics.strokePath();
  }
  
  createCrowd() { /* ... reusing your original logic ... */ }
  createGoals() { 
      // Use actual field dimensions
      this.add.rectangle(10, PITCH_HEIGHT/2, 20, 120, 0xffffff, 0.5); 
      this.add.rectangle(PITCH_WIDTH-10, PITCH_HEIGHT/2, 20, 120, 0xffffff, 0.5); 
  }
  createReferee() { /* ... reusing your original logic ... */ }
  showStartScreen() { 
      // Kick-off: Ball at center, players positioned, wait for start
      this.setupKickoff();
      this.messageText.setText("PRESS SPACE TO START");
      
      // Wait for space to start game
      const startKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      startKey.on('down', () => {
          if (!this.gameStarted) {
              this.startGame();
          }
      });
  }
  
  setupKickoff() {
      const gameWidth = this.scale.width;
      const gameHeight = this.scale.height;
      
      // Position players for kick-off - 4v4 Futsal formation
      // Player Team (left side) — user = Messi (Pink)
      this.messi.setPosition(gameWidth * 0.3, gameHeight * 0.3);   // Striker
      this.benzema.setPosition(gameWidth * 0.25, gameHeight * 0.2); // Forward
      this.mbappe.setPosition(gameWidth * 0.25, gameHeight * 0.4);  // Midfield
      this.modric.setPosition(gameWidth * 0.25, gameHeight * 0.6);  // Defender
      
      // CPU Team (right side)
      this.ronaldo.setPosition(gameWidth * 0.7, gameHeight * 0.3);   // Striker
      this.neymar.setPosition(gameWidth * 0.75, gameHeight * 0.2);   // Forward
      this.suarez.setPosition(gameWidth * 0.75, gameHeight * 0.4);   // Midfield
      this.iniesta.setPosition(gameWidth * 0.75, gameHeight * 0.6);  // Defender
      
      // Ball at center
      this.ball.setPosition(gameWidth / 2, gameHeight / 2);
      this.ball.setVelocity(0, 0);
      this.ballPossessedBy = null;
      
      // Stop all player movement
      [this.ronaldo, this.benzema, this.mbappe, this.modric,
       this.messi, this.neymar, this.suarez, this.iniesta].forEach(p => {
          p.setVelocity(0, 0);
      });
      
      this.gameStarted = false; // Pause until space is pressed
  }
  
  startGame() {
      this.gameStarted = true;
      this.messageText.setText("");
      // Give player (Messi) possession on kick-off
      this.ballPossessedBy = 'messi';
  }
  
  constrainPlayersToField() {
      // Constrain all players to field boundaries
      [this.ronaldo, this.benzema, this.mbappe, this.modric,
       this.messi, this.neymar, this.suarez, this.iniesta].forEach(player => {
          this.constrainPlayerToField(player);
      });
  }
  
  constrainPlayerToField(player: Phaser.Physics.Arcade.Sprite) {
      const playerRadius = 24; // Match sprite size (20% larger)
      const minX = FIELD_LEFT + playerRadius;
      const maxX = FIELD_RIGHT - playerRadius;
      const minY = FIELD_TOP + playerRadius;
      const maxY = FIELD_BOTTOM - playerRadius;
      
      // Only constrain if actually outside (more lenient threshold)
      const margin = 2; // Small margin to avoid constant clamping
      let needsConstraint = false;
      
      if (player.x < minX - margin || player.x > maxX + margin) {
          player.x = Phaser.Math.Clamp(player.x, minX, maxX);
          const body = player.body as Phaser.Physics.Arcade.Body | null;
          if (body) body.velocity.x *= 0.4; // Reduce velocity when hitting boundary
          needsConstraint = true;
      }
      
      if (player.y < minY - margin || player.y > maxY + margin) {
          player.y = Phaser.Math.Clamp(player.y, minY, maxY);
          const body = player.body as Phaser.Physics.Arcade.Body | null;
          if (body) body.velocity.y *= 0.4; // Reduce velocity when hitting boundary
          needsConstraint = true;
      }
      
      // If player is stuck in corner, push them out slightly
      if (!needsConstraint && player.x < FIELD_LEFT + 80 && player.y < FIELD_TOP + 80) {
          // Top-left corner - push toward center
          const body = player.body as Phaser.Physics.Arcade.Body | null;
          if (body) {
              body.velocity.x += 50;
              body.velocity.y += 50;
          }
      } else if (!needsConstraint && player.x > FIELD_RIGHT - 80 && player.y < FIELD_TOP + 80) {
          // Top-right corner
          const body = player.body as Phaser.Physics.Arcade.Body | null;
          if (body) {
              body.velocity.x -= 50;
              body.velocity.y += 50;
          }
      } else if (!needsConstraint && player.x < FIELD_LEFT + 80 && player.y > FIELD_BOTTOM - 80) {
          // Bottom-left corner
          const body = player.body as Phaser.Physics.Arcade.Body | null;
          if (body) {
              body.velocity.x += 50;
              body.velocity.y -= 50;
          }
      } else if (!needsConstraint && player.x > FIELD_RIGHT - 80 && player.y > FIELD_BOTTOM - 80) {
          // Bottom-right corner
          const body = player.body as Phaser.Physics.Arcade.Body | null;
          if (body) {
              body.velocity.x -= 50;
              body.velocity.y -= 50;
          }
      }
  }
}

// REACT WRAPPER
function PhaserGame() {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: window.innerWidth,
      height: window.innerHeight,
      parent: containerRef.current,
      backgroundColor: '#22c55e',
      physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
      scene: GameScene
    };
    gameRef.current = new Phaser.Game(config);
    return () => { gameRef.current?.destroy(true); gameRef.current = null; };
  }, []);

  return <div ref={containerRef} style={{ width: '100vw', height: '100vh', overflow: 'hidden' }} />;
}

export default PhaserGame;