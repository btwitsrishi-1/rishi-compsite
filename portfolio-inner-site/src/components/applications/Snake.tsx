import React, { useCallback, useEffect, useRef, useState } from 'react';
import Window from '../os/Window';

export interface SnakeAppProps extends WindowAppProps {}

const CELL_SIZE = 20;
const GRID_WIDTH = 25;
const GRID_HEIGHT = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREASE = 3;

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type Point = { x: number; y: number };

const SnakeApp: React.FC<SnakeAppProps> = (props) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [gameOver, setGameOver] = useState(false);
    const [gameStarted, setGameStarted] = useState(false);

    const snakeRef = useRef<Point[]>([
        { x: 12, y: 10 },
        { x: 11, y: 10 },
        { x: 10, y: 10 },
    ]);
    const directionRef = useRef<Direction>('RIGHT');
    const nextDirectionRef = useRef<Direction>('RIGHT');
    const foodRef = useRef<Point>({ x: 18, y: 10 });
    const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
    const scoreRef = useRef(0);

    const spawnFood = useCallback(() => {
        const snake = snakeRef.current;
        const findFood = (): Point => {
            const candidate = {
                x: Math.floor(Math.random() * GRID_WIDTH),
                y: Math.floor(Math.random() * GRID_HEIGHT),
            };
            if (snake.some((s) => s.x === candidate.x && s.y === candidate.y)) {
                return findFood();
            }
            return candidate;
        };
        foodRef.current = findFood();
    }, []);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const snake = snakeRef.current;
        const food = foodRef.current;

        // Background
        ctx.fillStyle = '#1a3a1a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid lines
        ctx.strokeStyle = '#1e4a1e';
        ctx.lineWidth = 0.5;
        for (let x = 0; x <= GRID_WIDTH; x++) {
            ctx.beginPath();
            ctx.moveTo(x * CELL_SIZE, 0);
            ctx.lineTo(x * CELL_SIZE, GRID_HEIGHT * CELL_SIZE);
            ctx.stroke();
        }
        for (let y = 0; y <= GRID_HEIGHT; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * CELL_SIZE);
            ctx.lineTo(GRID_WIDTH * CELL_SIZE, y * CELL_SIZE);
            ctx.stroke();
        }

        // Food
        ctx.fillStyle = '#FF3333';
        ctx.shadowColor = '#FF0000';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(
            food.x * CELL_SIZE + CELL_SIZE / 2,
            food.y * CELL_SIZE + CELL_SIZE / 2,
            CELL_SIZE / 2 - 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.shadowBlur = 0;

        // Snake
        snake.forEach((segment, i) => {
            const isHead = i === 0;
            const brightness = Math.max(100, 255 - i * 8);
            ctx.fillStyle = isHead ? '#00FF00' : `rgb(0, ${brightness}, 0)`;

            if (isHead) {
                ctx.shadowColor = '#00FF00';
                ctx.shadowBlur = 6;
            }

            ctx.fillRect(
                segment.x * CELL_SIZE + 1,
                segment.y * CELL_SIZE + 1,
                CELL_SIZE - 2,
                CELL_SIZE - 2
            );

            if (isHead) {
                ctx.shadowBlur = 0;
                // Eyes
                ctx.fillStyle = '#000';
                const dir = directionRef.current;
                if (dir === 'RIGHT' || dir === 'LEFT') {
                    ctx.fillRect(segment.x * CELL_SIZE + (dir === 'RIGHT' ? 12 : 5), segment.y * CELL_SIZE + 5, 3, 3);
                    ctx.fillRect(segment.x * CELL_SIZE + (dir === 'RIGHT' ? 12 : 5), segment.y * CELL_SIZE + 12, 3, 3);
                } else {
                    ctx.fillRect(segment.x * CELL_SIZE + 5, segment.y * CELL_SIZE + (dir === 'DOWN' ? 12 : 5), 3, 3);
                    ctx.fillRect(segment.x * CELL_SIZE + 12, segment.y * CELL_SIZE + (dir === 'DOWN' ? 12 : 5), 3, 3);
                }
            }
        });
    }, []);

    const gameLoop = useCallback(() => {
        const snake = snakeRef.current;
        directionRef.current = nextDirectionRef.current;
        const dir = directionRef.current;
        const head = { ...snake[0] };

        switch (dir) {
            case 'UP': head.y--; break;
            case 'DOWN': head.y++; break;
            case 'LEFT': head.x--; break;
            case 'RIGHT': head.x++; break;
        }

        // Wall collision
        if (head.x < 0 || head.x >= GRID_WIDTH || head.y < 0 || head.y >= GRID_HEIGHT) {
            setGameOver(true);
            return;
        }

        // Self collision
        if (snake.some((s) => s.x === head.x && s.y === head.y)) {
            setGameOver(true);
            return;
        }

        const newSnake = [head, ...snake];

        // Food collision
        if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
            scoreRef.current += 10;
            setScore(scoreRef.current);
            spawnFood();
        } else {
            newSnake.pop();
        }

        snakeRef.current = newSnake;
        draw();
    }, [draw, spawnFood]);

    const startGame = useCallback(() => {
        snakeRef.current = [
            { x: 12, y: 10 },
            { x: 11, y: 10 },
            { x: 10, y: 10 },
        ];
        directionRef.current = 'RIGHT';
        nextDirectionRef.current = 'RIGHT';
        scoreRef.current = 0;
        setScore(0);
        setGameOver(false);
        setGameStarted(true);
        spawnFood();
        draw();
    }, [spawnFood, draw]);

    useEffect(() => {
        if (gameStarted && !gameOver) {
            const speed = Math.max(50, INITIAL_SPEED - scoreRef.current * SPEED_INCREASE / 10);
            gameLoopRef.current = setInterval(gameLoop, speed);
            return () => {
                if (gameLoopRef.current) clearInterval(gameLoopRef.current);
            };
        }
        if (gameOver) {
            if (gameLoopRef.current) clearInterval(gameLoopRef.current);
            if (scoreRef.current > highScore) setHighScore(scoreRef.current);
        }
    }, [gameStarted, gameOver, gameLoop, score, highScore]);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            const dir = directionRef.current;
            switch (e.key) {
                case 'ArrowUp':
                case 'w':
                    if (dir !== 'DOWN') nextDirectionRef.current = 'UP';
                    e.preventDefault();
                    break;
                case 'ArrowDown':
                case 's':
                    if (dir !== 'UP') nextDirectionRef.current = 'DOWN';
                    e.preventDefault();
                    break;
                case 'ArrowLeft':
                case 'a':
                    if (dir !== 'RIGHT') nextDirectionRef.current = 'LEFT';
                    e.preventDefault();
                    break;
                case 'ArrowRight':
                case 'd':
                    if (dir !== 'LEFT') nextDirectionRef.current = 'RIGHT';
                    e.preventDefault();
                    break;
                case ' ':
                    if (gameOver || !gameStarted) startGame();
                    e.preventDefault();
                    break;
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [gameOver, gameStarted, startGame]);

    useEffect(() => {
        draw();
    }, [draw]);

    return (
        <Window
            top={20}
            left={80}
            width={GRID_WIDTH * CELL_SIZE + 24}
            height={GRID_HEIGHT * CELL_SIZE + 120}
            windowTitle="Snake"
            windowBarIcon="windowGameIcon"
            windowBarColor="#1a3a1a"
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            bottomLeftText={`Score: ${score} | High: ${highScore}`}
        >
            <div style={styles.container}>
                <div style={styles.header}>
                    <span style={styles.scoreText}>Score: {score}</span>
                    <span style={styles.scoreText}>High Score: {highScore}</span>
                </div>
                <div style={styles.canvasContainer}>
                    <canvas
                        ref={canvasRef}
                        width={GRID_WIDTH * CELL_SIZE}
                        height={GRID_HEIGHT * CELL_SIZE}
                        style={styles.canvas}
                    />
                    {(!gameStarted || gameOver) && (
                        <div style={styles.overlay}>
                            <div style={styles.overlayContent}>
                                {gameOver ? (
                                    <>
                                        <h2 style={{ color: '#FF3333', margin: '0 0 8px' }}>Game Over!</h2>
                                        <p style={{ color: '#ccc', margin: '0 0 4px' }}>Score: {score}</p>
                                    </>
                                ) : (
                                    <h2 style={{ color: '#00FF00', margin: '0 0 8px' }}>Snake</h2>
                                )}
                                <div onClick={startGame} style={styles.playButton}>
                                    {gameOver ? 'Play Again' : 'Start Game'}
                                </div>
                                <p style={{ color: '#888', fontSize: 11, marginTop: 8 }}>
                                    Arrow keys or WASD to move
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Window>
    );
};

const styles: StyleSheetCSS = {
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#0a0a0a',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        padding: '6px 12px',
        backgroundColor: '#1a1a1a',
        borderBottom: '1px solid #333',
    },
    scoreText: {
        color: '#00FF00',
        fontFamily: "'Courier New', monospace",
        fontSize: 13,
    },
    canvasContainer: {
        position: 'relative',
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 4,
    },
    canvas: {
        border: '2px solid #333',
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0,0,0,0.8)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
    },
    overlayContent: {
        textAlign: 'center',
        flexDirection: 'column',
        alignItems: 'center',
    },
    playButton: {
        backgroundColor: '#00AA00',
        color: '#fff',
        padding: '8px 24px',
        border: 'none',
        cursor: 'pointer',
        fontFamily: "'Courier New', monospace",
        fontSize: 14,
        fontWeight: 'bold',
        marginTop: 4,
    },
};

export default SnakeApp;
