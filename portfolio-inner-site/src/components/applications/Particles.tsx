import React, { useCallback, useEffect, useRef, useState } from 'react';
import Window from '../os/Window';

export interface ParticlesAppProps extends WindowAppProps {}

type Mode = 'fireworks' | 'galaxy' | 'rain' | 'trails';

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: string;
    size: number;
    alpha: number;
}

const MODES: { id: Mode; label: string; emoji: string }[] = [
    { id: 'fireworks', label: 'Fireworks', emoji: '🎆' },
    { id: 'galaxy', label: 'Galaxy', emoji: '🌌' },
    { id: 'rain', label: 'Rain', emoji: '🌧️' },
    { id: 'trails', label: 'Trails', emoji: '🌈' },
];

const randomColor = (mode: Mode): string => {
    switch (mode) {
        case 'fireworks': {
            const hue = Math.random() * 360;
            return `hsl(${hue}, 100%, ${50 + Math.random() * 30}%)`;
        }
        case 'galaxy': {
            const colors = ['#8080FF', '#FF80FF', '#80FFFF', '#FFFFFF', '#FFD700', '#FF6B6B'];
            return colors[Math.floor(Math.random() * colors.length)];
        }
        case 'rain':
            return `rgba(100, 150, ${200 + Math.random() * 55}, 1)`;
        case 'trails': {
            const hue = Math.random() * 360;
            return `hsl(${hue}, 90%, 60%)`;
        }
        default:
            return '#FFFFFF';
    }
};

const ParticlesApp: React.FC<ParticlesAppProps> = (props) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef<Particle[]>([]);
    const animRef = useRef<number>(0);
    const mouseRef = useRef({ x: 0, y: 0, down: false });
    const [mode, setMode] = useState<Mode>('fireworks');
    const [particleCount, setParticleCount] = useState(0);
    const [width, setWidth] = useState(700);
    const [height, setHeight] = useState(500);
    const modeRef = useRef<Mode>('fireworks');

    useEffect(() => {
        modeRef.current = mode;
    }, [mode]);

    const spawnParticles = useCallback((x: number, y: number, count: number) => {
        const m = modeRef.current;
        const newParticles: Particle[] = [];

        for (let i = 0; i < count; i++) {
            let vx = 0, vy = 0, life = 0, size = 0;

            switch (m) {
                case 'fireworks':
                    const angle = Math.random() * Math.PI * 2;
                    const speed = 1 + Math.random() * 5;
                    vx = Math.cos(angle) * speed;
                    vy = Math.sin(angle) * speed;
                    life = 40 + Math.random() * 40;
                    size = 1 + Math.random() * 3;
                    break;
                case 'galaxy':
                    const gAngle = Math.random() * Math.PI * 2;
                    const gSpeed = 0.5 + Math.random() * 2;
                    vx = Math.cos(gAngle) * gSpeed;
                    vy = Math.sin(gAngle) * gSpeed;
                    life = 80 + Math.random() * 80;
                    size = 1 + Math.random() * 2;
                    break;
                case 'rain':
                    vx = -0.5 + Math.random();
                    vy = 3 + Math.random() * 4;
                    life = 60 + Math.random() * 30;
                    size = 1 + Math.random();
                    x = Math.random() * (canvasRef.current?.width || 700);
                    y = -10;
                    break;
                case 'trails':
                    vx = (Math.random() - 0.5) * 2;
                    vy = (Math.random() - 0.5) * 2;
                    life = 30 + Math.random() * 30;
                    size = 2 + Math.random() * 4;
                    break;
            }

            newParticles.push({
                x, y, vx, vy,
                life,
                maxLife: life,
                color: randomColor(m),
                size,
                alpha: 1,
            });
        }

        particlesRef.current = [...particlesRef.current, ...newParticles];
    }, []);

    const animate = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const m = modeRef.current;

        // Background
        if (m === 'trails') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
        } else if (m === 'galaxy') {
            ctx.fillStyle = 'rgba(5, 0, 20, 0.08)';
        } else {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        }
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const particles = particlesRef.current;
        const gravity = m === 'fireworks' ? 0.06 : m === 'rain' ? 0.02 : 0;
        const friction = m === 'galaxy' ? 0.995 : 0.99;

        // Update and draw
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.vy += gravity;
            p.vx *= friction;
            p.vy *= friction;

            if (m === 'galaxy') {
                // Orbital motion around mouse
                const dx = mouseRef.current.x - p.x;
                const dy = mouseRef.current.y - p.y;
                const dist = Math.sqrt(dx * dx + dy * dy) + 1;
                p.vx += dx / dist * 0.03;
                p.vy += dy / dist * 0.03;
            }

            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            p.alpha = Math.max(0, p.life / p.maxLife);

            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;

            if (m === 'rain') {
                // Raindrop streaks
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
                ctx.strokeStyle = p.color;
                ctx.lineWidth = p.size;
                ctx.stroke();

                // Splash at bottom
                if (p.y > canvas.height - 10) {
                    ctx.beginPath();
                    ctx.arc(p.x, canvas.height - 5, 2, 0, Math.PI, true);
                    ctx.stroke();
                    p.life = 0;
                }
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
                ctx.fill();

                // Glow
                if (m === 'fireworks' || m === 'trails') {
                    ctx.globalAlpha = p.alpha * 0.3;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * p.alpha * 3, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }

        ctx.globalAlpha = 1;

        // Auto-spawn for rain mode
        if (m === 'rain') {
            spawnParticles(0, 0, 3);
        }

        // Continuous spawn when mouse is held
        if (mouseRef.current.down) {
            const count = m === 'fireworks' ? 8 : m === 'trails' ? 3 : m === 'galaxy' ? 5 : 0;
            if (count > 0) {
                spawnParticles(mouseRef.current.x, mouseRef.current.y, count);
            }
        }

        setParticleCount(particles.length);
        animRef.current = requestAnimationFrame(animate);
    }, [spawnParticles]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        animRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animRef.current);
    }, [animate]);

    const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const m = modeRef.current;
        const count = m === 'fireworks' ? 60 : m === 'galaxy' ? 30 : m === 'trails' ? 20 : 10;
        spawnParticles(x, y, count);
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current.x = e.clientX - rect.left;
        mouseRef.current.y = e.clientY - rect.top;
    };

    return (
        <Window
            top={15}
            left={50}
            width={width}
            height={height}
            windowTitle="Particle Playground"
            windowBarIcon="windowGameIcon"
            windowBarColor="#1a0030"
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            onWidthChange={setWidth}
            onHeightChange={setHeight}
            bottomLeftText={`Particles: ${particleCount}`}
        >
            <div style={styles.container}>
                {/* Mode selector */}
                <div style={styles.toolbar}>
                    {MODES.map((m) => (
                        <div
                            key={m.id}
                            onClick={() => {
                                setMode(m.id);
                                particlesRef.current = [];
                                const canvas = canvasRef.current;
                                if (canvas) {
                                    const ctx = canvas.getContext('2d');
                                    if (ctx) {
                                        ctx.fillStyle = '#000';
                                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                                    }
                                }
                            }}
                            style={Object.assign(
                                {},
                                styles.modeBtn,
                                mode === m.id && styles.modeBtnActive
                            )}
                        >
                            {m.emoji} {m.label}
                        </div>
                    ))}
                    <span style={styles.hint}>Click or drag to create particles!</span>
                </div>

                {/* Canvas */}
                <canvas
                    ref={canvasRef}
                    width={680}
                    height={420}
                    onClick={handleClick}
                    onMouseMove={handleMouseMove}
                    onMouseDown={() => { mouseRef.current.down = true; }}
                    onMouseUp={() => { mouseRef.current.down = false; }}
                    onMouseLeave={() => { mouseRef.current.down = false; }}
                    style={styles.canvas}
                />
            </div>
        </Window>
    );
};

const styles: StyleSheetCSS = {
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#0a0a0a',
        overflow: 'hidden',
    },
    toolbar: {
        display: 'flex',
        alignItems: 'center',
        padding: '4px 8px',
        backgroundColor: '#1a1a2e',
        borderBottom: '1px solid #333',
        gap: 4,
        flexWrap: 'wrap',
    },
    modeBtn: {
        padding: '3px 10px',
        fontSize: 12,
        fontFamily: "'Courier New', monospace",
        color: '#aaa',
        backgroundColor: '#222',
        border: '1px solid #444',
        cursor: 'pointer',
        userSelect: 'none',
        borderRadius: 2,
    },
    modeBtnActive: {
        color: '#fff',
        backgroundColor: '#444',
        border: '1px solid #888',
    },
    hint: {
        color: '#666',
        fontSize: 11,
        fontFamily: "'Courier New', monospace",
        marginLeft: 'auto',
    },
    canvas: {
        display: 'block',
        cursor: 'crosshair',
        flex: 1,
    },
};

export default ParticlesApp;
