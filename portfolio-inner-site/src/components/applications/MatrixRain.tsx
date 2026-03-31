import React, { useCallback, useEffect, useRef } from 'react';
import Window from '../os/Window';

export interface MatrixRainAppProps extends WindowAppProps {}

const CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF';

const MatrixRainApp: React.FC<MatrixRainAppProps> = (props) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>(0);
    const dropsRef = useRef<number[]>([]);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const fontSize = 14;
        const columns = Math.floor(canvas.width / fontSize);

        // Initialize drops if needed
        if (dropsRef.current.length !== columns) {
            dropsRef.current = Array(columns)
                .fill(0)
                .map(() => Math.random() * -100);
        }

        // Semi-transparent black to create trail effect
        ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const drops = dropsRef.current;

        for (let i = 0; i < drops.length; i++) {
            const char = CHARS[Math.floor(Math.random() * CHARS.length)];
            const x = i * fontSize;
            const y = drops[i] * fontSize;

            // Leading character is bright white-green
            ctx.fillStyle = '#AAFFAA';
            ctx.font = `${fontSize}px monospace`;
            ctx.fillText(char, x, y);

            // Previous character becomes green
            if (y > fontSize) {
                const prevChar = CHARS[Math.floor(Math.random() * CHARS.length)];
                ctx.fillStyle = '#00FF00';
                ctx.fillText(prevChar, x, y - fontSize);
            }

            // Older characters are darker
            if (y > fontSize * 3) {
                const oldChar = CHARS[Math.floor(Math.random() * CHARS.length)];
                ctx.fillStyle = 'rgba(0, 180, 0, 0.3)';
                ctx.fillText(oldChar, x, y - fontSize * 3);
            }

            // Reset drop to top when it goes below screen (random reset)
            if (y > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }

            drops[i]++;
        }

        animationRef.current = requestAnimationFrame(draw);
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const resize = () => {
            const parent = canvas.parentElement;
            if (parent) {
                canvas.width = parent.clientWidth;
                canvas.height = parent.clientHeight;
                dropsRef.current = []; // Reset drops on resize
            }
        };

        resize();
        window.addEventListener('resize', resize);
        animationRef.current = requestAnimationFrame(draw);

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationRef.current);
        };
    }, [draw]);

    return (
        <Window
            top={0}
            left={0}
            width={900}
            height={650}
            windowTitle="Matrix Rain"
            windowBarIcon="windowGameIcon"
            windowBarColor="#003300"
            rainbow
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            bottomLeftText="The Matrix has you..."
        >
            <div style={styles.container}>
                <canvas ref={canvasRef} style={styles.canvas} />
                <div style={styles.overlay}>
                    <p style={styles.overlayText}>Click and drag the window, or close when done.</p>
                </div>
            </div>
        </Window>
    );
};

const styles: StyleSheetCSS = {
    container: {
        flex: 1,
        backgroundColor: '#000',
        position: 'relative',
        overflow: 'hidden',
    },
    canvas: {
        display: 'block',
        width: '100%',
        height: '100%',
    },
    overlay: {
        position: 'absolute',
        bottom: 8,
        right: 8,
        opacity: 0.3,
    },
    overlayText: {
        color: '#00FF00',
        fontSize: 10,
        fontFamily: 'monospace',
    },
};

export default MatrixRainApp;
