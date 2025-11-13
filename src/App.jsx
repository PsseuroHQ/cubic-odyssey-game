//Cube Odyssey Game | Version 1.0.0
//Created by: John@psseur.com
//Date: 2025-11-13
//License: MIT
//Description: A 2D platformer game where the player controls a cube that must navigate through various levels to reach the goal.
//Controls: Arrow keys to move, Spacebar to jump, Shift to dash, and P to pause.
//Implemented Features: 
//Visual Feedback: 
//Audio Feedback: 
//Gameplay: 
//Achievements: 
//Gameplay: 
//
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';

const CubicOdyssey = () => {
  const canvasRef = useRef(null);
  const audioContextRef = useRef(null);
  const [gameState, setGameState] = useState('menu'); // menu, playing, paused, levelComplete, gameOver
  const [currentLevel, setCurrentLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [activeCube, setActiveCube] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [achievements, setAchievements] = useState({
    totalDeaths: 0,
    levelsCompleted: 0,
    totalTime: 0,
    perfectRuns: 0,
    fastestTime: Infinity
  });

  // Game constants
  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 600;
  const CUBE_SIZE = 30;
  const GRAVITY = 0.6;
  const JUMP_FORCE = -12;

  // Cube definitions
  const cubeTypes = [
    { name: 'BOUNCE', color: '#FF6B35', ability: 'bounce', sound: 'boing' },
    { name: 'MINI', color: '#D4A574', ability: 'shrink', sound: 'rustle' },
    { name: 'DASH', color: '#4ECDC4', ability: 'dash', sound: 'whoosh' }
  ];

  // Level configurations
  const levels = [
    {
      name: 'THE AWAKENING',
      cubes: [0],
      obstacles: [
        { type: 'platform', x: 0, y: 550, width: 200, height: 50 },
        { type: 'platform', x: 300, y: 450, width: 150, height: 30 },
        { type: 'platform', x: 550, y: 350, width: 150, height: 30 },
        { type: 'goal', x: 700, y: 300, width: 50, height: 50 }
      ]
    },
    {
      name: 'THE PROVING GROUNDS',
      cubes: [1],
      obstacles: [
        { type: 'platform', x: 0, y: 550, width: 200, height: 50 },
        { type: 'wall', x: 250, y: 400, width: 30, height: 150 },
        { type: 'lowCeiling', x: 200, y: 450, width: 150, height: 100 },
        { type: 'platform', x: 400, y: 500, width: 200, height: 30 },
        { type: 'goal', x: 700, y: 450, width: 50, height: 50 }
      ]
    },
    {
      name: 'THE DUAL CHALLENGE',
      cubes: [0, 2],
      obstacles: [
        { type: 'platform', x: 0, y: 550, width: 150, height: 50 },
        { type: 'platform', x: 250, y: 400, width: 100, height: 30 },
        { type: 'gap', x: 350, y: 0, width: 200, height: 600 },
        { type: 'platform', x: 600, y: 450, width: 150, height: 30 },
        { type: 'goal', x: 700, y: 400, width: 50, height: 50 }
      ]
    },
    {
      name: 'CHAOS ASCENDING',
      cubes: [1, 2],
      obstacles: [
        { type: 'platform', x: 0, y: 550, width: 150, height: 50 },
        { type: 'lava', x: 150, y: 570, width: 200, height: 30 },
        { type: 'platform', x: 350, y: 500, width: 100, height: 30 },
        { type: 'movingObstacle', x: 400, y: 300, width: 40, height: 40, speed: 2 },
        { type: 'platform', x: 550, y: 450, width: 150, height: 30 },
        { type: 'goal', x: 700, y: 400, width: 50, height: 50 }
      ]
    },
    {
      name: 'TRINITY TRIAL',
      cubes: [0, 1, 2],
      obstacles: [
        { type: 'platform', x: 0, y: 550, width: 120, height: 50 },
        { type: 'platform', x: 200, y: 450, width: 100, height: 30 },
        { type: 'lava', x: 300, y: 570, width: 150, height: 30 },
        { type: 'lowCeiling', x: 450, y: 400, width: 100, height: 100 },
        { type: 'gap', x: 550, y: 0, width: 100, height: 600 },
        { type: 'platform', x: 650, y: 500, width: 150, height: 30 },
        { type: 'goal', x: 720, y: 450, width: 50, height: 50 }
      ]
    }
  ];

  // Game state refs
  const gameLoopRef = useRef(null);
  const cubesRef = useRef([]);
  const keysPressed = useRef({});
  const abilityTimers = useRef([]);
  const startTimeRef = useRef(null);
  const damageTimers = useRef([]);

  // Audio functions
  const playSound = useCallback((type) => {
    if (!soundEnabled) return;
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    switch(type) {
      case 'boing':
        oscillator.frequency.setValueAtTime(400, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.2);
        break;
      case 'rustle':
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(150, ctx.currentTime);
        gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.15);
        break;
      case 'whoosh':
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(100, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.3);
        break;
      case 'hit':
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(80, ctx.currentTime);
        gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.1);
        break;
      case 'complete':
        oscillator.frequency.setValueAtTime(523, ctx.currentTime);
        oscillator.frequency.setValueAtTime(659, ctx.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(784, ctx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.4);
        break;
    }
  }, [soundEnabled]);

  // Initialize cubes for level
  const initializeCubes = useCallback((levelIndex) => {
    const level = levels[levelIndex];
    cubesRef.current = level.cubes.map(cubeType => ({
      type: cubeType,
      x: 50,
      y: 480,
      vx: 0,
      vy: 0,
      width: CUBE_SIZE,
      height: CUBE_SIZE,
      grounded: false,
      abilityActive: false,
      abilityDuration: 0,
      dead: false,
      reachedGoal: false
    }));
    abilityTimers.current = level.cubes.map(() => 0);
    damageTimers.current = level.cubes.map(() => 0);
    setActiveCube(0);
  }, []);

  // Check collision
  const checkCollision = (cube, obstacle) => {
    return cube.x < obstacle.x + obstacle.width &&
           cube.x + cube.width > obstacle.x &&
           cube.y < obstacle.y + obstacle.height &&
           cube.y + cube.height > obstacle.y;
  };

  // Update game logic
  const updateGame = useCallback(() => {
    const level = levels[currentLevel - 1];
    let allReachedGoal = true;

    cubesRef.current.forEach((cube, index) => {
      if (cube.dead || cube.reachedGoal) {
        if (!cube.reachedGoal) allReachedGoal = false;
        return;
      }

      // Apply gravity
      cube.vy += GRAVITY;
      cube.y += cube.vy;
      cube.x += cube.vx;

      // Friction
      cube.vx *= 0.85;

      // Ground collision
      cube.grounded = false;
      level.obstacles.forEach(obstacle => {
        if (obstacle.type === 'platform') {
          if (checkCollision(cube, obstacle) && cube.vy > 0 && 
              cube.y + cube.height - cube.vy < obstacle.y + 5) {
            cube.y = obstacle.y - cube.height;
            cube.vy = 0;
            cube.grounded = true;
          }
        }

        // Check hazards
        if (obstacle.type === 'lava' && checkCollision(cube, obstacle)) {
          if (damageTimers.current[index] === 0) {
            cube.dead = true;
            playSound('hit');
            setAchievements(prev => ({ ...prev, totalDeaths: prev.totalDeaths + 1 }));
            setTimeout(() => {
              setGameState('gameOver');
            }, 500);
          }
        }

        // Check goal
        if (obstacle.type === 'goal' && checkCollision(cube, obstacle)) {
          cube.reachedGoal = true;
          cube.vx = 0;
          cube.vy = 0;
        }
      });

      // Bounds check
      if (cube.y > CANVAS_HEIGHT) {
        cube.dead = true;
        playSound('hit');
        setAchievements(prev => ({ ...prev, totalDeaths: prev.totalDeaths + 1 }));
        setTimeout(() => {
          setGameState('gameOver');
        }, 500);
      }

      // Movement
      const moveSpeed = cube.abilityActive && cubeTypes[cube.type].ability === 'dash' ? 8 : 4;
      if (keysPressed.current['ArrowLeft'] || keysPressed.current['a']) {
        cube.vx = -moveSpeed;
      }
      if (keysPressed.current['ArrowRight'] || keysPressed.current['d']) {
        cube.vx = moveSpeed;
      }

      // Ability duration
      if (cube.abilityActive) {
        cube.abilityDuration--;
        if (cube.abilityDuration <= 0) {
          cube.abilityActive = false;
          if (cubeTypes[cube.type].ability === 'shrink') {
            cube.width = CUBE_SIZE;
            cube.height = CUBE_SIZE;
          }
        }
      }

      // Cooldown
      if (abilityTimers.current[index] > 0) {
        abilityTimers.current[index]--;
      }

      if (!cube.reachedGoal) allReachedGoal = false;
    });

    // Check win condition
    if (allReachedGoal && cubesRef.current.length > 0) {
      playSound('complete');
      const timeElapsed = ((Date.now() - startTimeRef.current) / 1000).toFixed(1);
      setScore(prev => prev + 1000 - Math.floor(timeElapsed * 10));
      setAchievements(prev => ({
        ...prev,
        levelsCompleted: prev.levelsCompleted + 1,
        totalTime: prev.totalTime + parseFloat(timeElapsed),
        fastestTime: Math.min(prev.fastestTime, parseFloat(timeElapsed))
      }));
      setGameState('levelComplete');
    }
  }, [currentLevel, playSound]);

  // Render game
  const renderGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Background
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const level = levels[currentLevel - 1];

    // Render obstacles
    level.obstacles.forEach(obstacle => {
      switch(obstacle.type) {
        case 'platform':
          ctx.fillStyle = '#16213e';
          ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
          ctx.strokeStyle = '#0f3460';
          ctx.lineWidth = 2;
          ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
          break;
        case 'lava':
          // Pulsing danger zone
          const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;
          ctx.fillStyle = `rgba(255, 50, 50, ${pulse})`;
          ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
          break;
        case 'goal':
          const glow = Math.sin(Date.now() / 300) * 0.4 + 0.6;
          ctx.fillStyle = `rgba(50, 255, 50, ${glow})`;
          ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
          ctx.strokeStyle = '#00ff00';
          ctx.lineWidth = 3;
          ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
          break;
      }
    });

    // Render cubes
    cubesRef.current.forEach((cube, index) => {
      if (cube.dead) return;

      const cubeType = cubeTypes[cube.type];
      
      // Active cube border highlight
      if (index === activeCube && !cube.reachedGoal) {
        ctx.strokeStyle = cubeType.color;
        ctx.lineWidth = 4;
        ctx.strokeRect(cube.x - 5, cube.y - 5, cube.width + 10, cube.height + 10);
      }

      // Cube body
      ctx.fillStyle = cube.abilityActive ? '#ffffff' : cubeType.color;
      ctx.fillRect(cube.x, cube.y, cube.width, cube.height);
      
      // Cube border
      ctx.strokeStyle = cube.reachedGoal ? '#00ff00' : '#000';
      ctx.lineWidth = 2;
      ctx.strokeRect(cube.x, cube.y, cube.width, cube.height);

      // Ability indicator
      if (cube.abilityActive) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillRect(cube.x, cube.y, cube.width, cube.height * (cube.abilityDuration / 60));
      }

      // Cooldown circle
      const cooldownPercent = 1 - (abilityTimers.current[index] / 120);
      if (cooldownPercent < 1) {
        ctx.beginPath();
        ctx.arc(cube.x + cube.width / 2, cube.y + cube.height / 2, 15, -Math.PI / 2, 
                -Math.PI / 2 + (Math.PI * 2 * cooldownPercent));
        ctx.strokeStyle = cubeType.color;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });

    // Screen border for active cube
    const borderCube = cubesRef.current[activeCube];
    if (borderCube && !borderCube.dead && !borderCube.reachedGoal) {
      ctx.strokeStyle = cubeTypes[borderCube.type].color;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, CANVAS_WIDTH - 6, CANVAS_HEIGHT - 6);
    }

    // Level name
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(level.name, 20, 40);

    // Score
    ctx.fillText(`Score: ${score}`, 20, 70);
  }, [currentLevel, activeCube, score]);

  // Game loop
  useEffect(() => {
    if (gameState === 'playing') {
      gameLoopRef.current = setInterval(() => {
        updateGame();
        renderGame();
      }, 1000 / 60);

      return () => clearInterval(gameLoopRef.current);
    }
  }, [gameState, updateGame, renderGame]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      keysPressed.current[e.key] = true;

      if (gameState !== 'playing') return;

      // Space for ability
      if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        const cube = cubesRef.current[activeCube];
        if (!cube || cube.dead || cube.reachedGoal) return;
        
        if (abilityTimers.current[activeCube] === 0 && !cube.abilityActive) {
          const ability = cubeTypes[cube.type].ability;
          
          if (ability === 'bounce' && cube.grounded) {
            cube.vy = JUMP_FORCE * 1.5;
            playSound('boing');
          } else if (ability === 'shrink') {
            cube.width = CUBE_SIZE * 0.5;
            cube.height = CUBE_SIZE * 0.5;
            playSound('rustle');
          } else if (ability === 'dash') {
            cube.vx = keysPressed.current['ArrowLeft'] ? -15 : 15;
            playSound('whoosh');
          }
          
          cube.abilityActive = true;
          cube.abilityDuration = 60;
          abilityTimers.current[activeCube] = 120;
        }
      }

      // Switch cubes
      if (e.key === 'Tab') {
        e.preventDefault();
        const aliveCubes = cubesRef.current.filter(c => !c.dead && !c.reachedGoal);
        if (aliveCubes.length > 1) {
          setActiveCube(prev => {
            let next = (prev + 1) % cubesRef.current.length;
            while (cubesRef.current[next].dead || cubesRef.current[next].reachedGoal) {
              next = (next + 1) % cubesRef.current.length;
            }
            return next;
          });
        }
      }
    };

    const handleKeyUp = (e) => {
      keysPressed.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState, activeCube, playSound]);

  // Start level
  const startLevel = (levelNum) => {
    setCurrentLevel(levelNum);
    initializeCubes(levelNum - 1);
    startTimeRef.current = Date.now();
    setGameState('playing');
  };

  // Restart level
  const restartLevel = () => {
    initializeCubes(currentLevel - 1);
    startTimeRef.current = Date.now();
    setGameState('playing');
  };

  // Next level
  const nextLevel = () => {
    if (currentLevel < levels.length) {
      startLevel(currentLevel + 1);
    } else {
      setGameState('menu');
    }
  };

  return (
    <div className="w-full h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-6xl w-full">
        {gameState === 'menu' && (
          <div className="bg-gray-800 rounded-lg p-8 text-center">
            <h1 className="text-5xl font-bold text-white mb-4">CUBIC ODYSSEY</h1>
            <h2 className="text-2xl text-blue-400 mb-8">Trinity Trial</h2>
            
            <div className="mb-8">
              <h3 className="text-xl text-white mb-4">Select Level</h3>
              <div className="grid grid-cols-5 gap-4">
                {levels.map((level, idx) => (
                  <button
                    key={idx}
                    onClick={() => startLevel(idx + 1)}
                    className="bg-blue-600 hover:bg-blue-700 text-white py-4 px-6 rounded-lg transition"
                  >
                    <div className="font-bold">Level {idx + 1}</div>
                    <div className="text-sm">{level.name}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-gray-700 rounded-lg p-6 mb-6">
              <h3 className="text-xl text-white mb-4 flex items-center justify-center gap-2">
                <Trophy className="text-yellow-400" /> Achievements
              </h3>
              <div className="grid grid-cols-2 gap-4 text-white">
                <div>Levels Completed: {achievements.levelsCompleted}</div>
                <div>Total Deaths: {achievements.totalDeaths}</div>
                <div>Total Time: {achievements.totalTime.toFixed(1)}s</div>
                <div>Fastest Run: {achievements.fastestTime === Infinity ? 'N/A' : `${achievements.fastestTime.toFixed(1)}s`}</div>
              </div>
            </div>

            <div className="bg-gray-700 rounded-lg p-6 text-left">
              <h3 className="text-xl text-white mb-4">Controls</h3>
              <div className="text-white space-y-2">
                <p>← → or A D: Move</p>
                <p>SPACE: Use Ability</p>
                <p>TAB: Switch Cube (multi-cube levels)</p>
                <p>ESC: Pause</p>
              </div>
            </div>
          </div>
        )}

        {(gameState === 'playing' || gameState === 'paused') && (
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="border-4 border-gray-700 rounded-lg mx-auto"
            />
            
            <div className="absolute top-4 right-4 flex gap-2">
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="bg-gray-800 p-2 rounded hover:bg-gray-700"
              >
                {soundEnabled ? <Volume2 className="text-white" /> : <VolumeX className="text-white" />}
              </button>
              <button
                onClick={() => setGameState(gameState === 'paused' ? 'playing' : 'paused')}
                className="bg-gray-800 p-2 rounded hover:bg-gray-700"
              >
                {gameState === 'paused' ? <Play className="text-white" /> : <Pause className="text-white" />}
              </button>
              <button
                onClick={restartLevel}
                className="bg-gray-800 p-2 rounded hover:bg-gray-700"
              >
                <RotateCcw className="text-white" />
              </button>
            </div>

            {gameState === 'paused' && (
              <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center rounded-lg">
                <div className="bg-gray-800 p-8 rounded-lg text-center">
                  <h2 className="text-3xl text-white mb-6">PAUSED</h2>
                  <div className="flex gap-4">
                    <button
                      onClick={() => setGameState('playing')}
                      className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded"
                    >
                      Resume
                    </button>
                    <button
                      onClick={() => setGameState('menu')}
                      className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded"
                    >
                      Main Menu
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {gameState === 'levelComplete' && (
          <div className="bg-gray-800 rounded-lg p-8 text-center">
            <h2 className="text-4xl text-green-400 mb-6">LEVEL COMPLETE!</h2>
            <p className="text-2xl text-white mb-8">Score: {score}</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={restartLevel}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded"
              >
                Retry Level
              </button>
              {currentLevel < levels.length ? (
                <button
                  onClick={nextLevel}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded"
                >
                  Next Level
                </button>
              ) : (
                <button
                  onClick={() => setGameState('menu')}
                  className="bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-3 rounded"
                >
                  Complete!
                </button>
              )}
            </div>
          </div>
        )}

        {gameState === 'gameOver' && (
          <div className="bg-gray-800 rounded-lg p-8 text-center">
            <h2 className="text-4xl text-red-400 mb-6">GAME OVER</h2>
            <p className="text-xl text-white mb-8">Cube eliminated!</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={restartLevel}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded"
              >
                Retry
              </button>
              <button
                onClick={() => setGameState('menu')}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded"
              >
                Main Menu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CubicOdyssey;