import React, { useCallback, useEffect, useRef, useState } from 'react';
import Window from '../os/Window';

export interface PaintAppProps extends WindowAppProps {}

type Tool = 'pencil' | 'eraser' | 'line' | 'rect' | 'circle' | 'fill';

const PALETTE_COLORS = [
    '#000000', '#808080', '#800000', '#808000',
    '#008000', '#008080', '#000080', '#800080',
    '#FFFFFF', '#C0C0C0', '#FF0000', '#FFFF00',
    '#00FF00', '#00FFFF', '#0000FF', '#FF00FF',
    '#FF8000', '#80FF00', '#00FF80', '#0080FF',
    '#8000FF', '#FF0080', '#FFD700', '#8B4513',
    '#FFC0CB', '#98FB98', '#87CEEB', '#DDA0DD',
];

const BRUSH_SIZES = [1, 2, 4, 6, 10, 16];

const floodFill = (
    ctx: CanvasRenderingContext2D,
    startX: number,
    startY: number,
    fillColor: { r: number; g: number; b: number },
    width: number,
    height: number
) => {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const startIdx = (startY * width + startX) * 4;
    const startR = data[startIdx];
    const startG = data[startIdx + 1];
    const startB = data[startIdx + 2];

    if (startR === fillColor.r && startG === fillColor.g && startB === fillColor.b) return;

    const stack: [number, number][] = [[startX, startY]];
    const visited = new Set<number>();

    while (stack.length > 0) {
        const [x, y] = stack.pop()!;
        const idx = (y * width + x) * 4;

        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        if (visited.has(idx)) continue;
        if (
            Math.abs(data[idx] - startR) > 10 ||
            Math.abs(data[idx + 1] - startG) > 10 ||
            Math.abs(data[idx + 2] - startB) > 10
        ) continue;

        visited.add(idx);
        data[idx] = fillColor.r;
        data[idx + 1] = fillColor.g;
        data[idx + 2] = fillColor.b;
        data[idx + 3] = 255;

        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }

    ctx.putImageData(imageData, 0, 0);
};

const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
        : { r: 0, g: 0, b: 0 };
};

const PaintApp: React.FC<PaintAppProps> = (props) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const previewRef = useRef<HTMLCanvasElement>(null);
    const [tool, setTool] = useState<Tool>('pencil');
    const [color, setColor] = useState('#000000');
    const [brushSize, setBrushSize] = useState(2);
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
    const [undoStack, setUndoStack] = useState<ImageData[]>([]);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [width, setWidth] = useState(700);
    const [height, setHeight] = useState(500);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }, []);

    const saveState = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setUndoStack((prev) => [...prev.slice(-20), data]);
    }, []);

    const undo = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || undoStack.length === 0) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const prev = undoStack[undoStack.length - 1];
        ctx.putImageData(prev, 0, 0);
        setUndoStack((s) => s.slice(0, -1));
    }, [undoStack]);

    const clearCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        saveState();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }, [saveState]);

    const saveImage = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const link = document.createElement('a');
        link.download = 'rishipaint.png';
        link.href = canvas.toDataURL();
        link.click();
    }, []);

    const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        return {
            x: Math.floor(e.clientX - rect.left),
            y: Math.floor(e.clientY - rect.top),
        };
    };

    const handleMouseDown = useCallback(
        (e: React.MouseEvent<HTMLCanvasElement>) => {
            const pos = getPos(e);
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            saveState();

            if (tool === 'fill') {
                const rgb = hexToRgb(color);
                floodFill(ctx, pos.x, pos.y, rgb, canvas.width, canvas.height);
                return;
            }

            setIsDrawing(true);
            setStartPos(pos);

            if (tool === 'pencil' || tool === 'eraser') {
                ctx.beginPath();
                ctx.moveTo(pos.x, pos.y);
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
                ctx.lineWidth = brushSize;
                ctx.lineTo(pos.x, pos.y);
                ctx.stroke();
            }
        },
        [tool, color, brushSize, saveState]
    );

    const handleMouseMove = useCallback(
        (e: React.MouseEvent<HTMLCanvasElement>) => {
            const pos = getPos(e);
            setMousePos(pos);

            if (!isDrawing) return;

            if (tool === 'pencil' || tool === 'eraser') {
                const canvas = canvasRef.current;
                if (!canvas) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                ctx.lineTo(pos.x, pos.y);
                ctx.stroke();
            } else if ((tool === 'line' || tool === 'rect' || tool === 'circle') && startPos) {
                const preview = previewRef.current;
                if (!preview) return;
                const pCtx = preview.getContext('2d');
                if (!pCtx) return;
                pCtx.clearRect(0, 0, preview.width, preview.height);
                pCtx.strokeStyle = color;
                pCtx.lineWidth = brushSize;

                if (tool === 'line') {
                    pCtx.beginPath();
                    pCtx.moveTo(startPos.x, startPos.y);
                    pCtx.lineTo(pos.x, pos.y);
                    pCtx.stroke();
                } else if (tool === 'rect') {
                    pCtx.strokeRect(
                        startPos.x, startPos.y,
                        pos.x - startPos.x, pos.y - startPos.y
                    );
                } else if (tool === 'circle') {
                    const rx = Math.abs(pos.x - startPos.x) / 2;
                    const ry = Math.abs(pos.y - startPos.y) / 2;
                    const cx = startPos.x + (pos.x - startPos.x) / 2;
                    const cy = startPos.y + (pos.y - startPos.y) / 2;
                    pCtx.beginPath();
                    pCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
                    pCtx.stroke();
                }
            }
        },
        [isDrawing, tool, color, brushSize, startPos]
    );

    const handleMouseUp = useCallback(
        (e: React.MouseEvent<HTMLCanvasElement>) => {
            if (!isDrawing) return;
            setIsDrawing(false);

            if ((tool === 'line' || tool === 'rect' || tool === 'circle') && startPos) {
                const pos = getPos(e);
                const canvas = canvasRef.current;
                const preview = previewRef.current;
                if (!canvas || !preview) return;
                const ctx = canvas.getContext('2d');
                const pCtx = preview.getContext('2d');
                if (!ctx || !pCtx) return;

                ctx.strokeStyle = color;
                ctx.lineWidth = brushSize;

                if (tool === 'line') {
                    ctx.beginPath();
                    ctx.moveTo(startPos.x, startPos.y);
                    ctx.lineTo(pos.x, pos.y);
                    ctx.stroke();
                } else if (tool === 'rect') {
                    ctx.strokeRect(startPos.x, startPos.y, pos.x - startPos.x, pos.y - startPos.y);
                } else if (tool === 'circle') {
                    const rx = Math.abs(pos.x - startPos.x) / 2;
                    const ry = Math.abs(pos.y - startPos.y) / 2;
                    const cx = startPos.x + (pos.x - startPos.x) / 2;
                    const cy = startPos.y + (pos.y - startPos.y) / 2;
                    ctx.beginPath();
                    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }

                pCtx.clearRect(0, 0, preview.width, preview.height);
            }
            setStartPos(null);
        },
        [isDrawing, tool, color, brushSize, startPos]
    );

    const TOOLS: { id: Tool; label: string }[] = [
        { id: 'pencil', label: '✏️' },
        { id: 'eraser', label: '🧽' },
        { id: 'line', label: '╱' },
        { id: 'rect', label: '▭' },
        { id: 'circle', label: '○' },
        { id: 'fill', label: '🪣' },
    ];

    return (
        <Window
            top={10}
            left={40}
            width={width}
            height={height}
            windowTitle="RishiPaint"
            windowBarIcon="windowExplorerIcon"
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            onWidthChange={setWidth}
            onHeightChange={setHeight}
            bottomLeftText={`${mousePos.x}, ${mousePos.y}px`}
        >
            <div style={styles.paint}>
                {/* Toolbar */}
                <div style={styles.toolbar}>
                    {/* Action buttons */}
                    <div style={styles.toolGroup}>
                        {[
                            { label: 'New', onClick: clearCanvas },
                            { label: 'Undo', onClick: undo },
                            { label: 'Save', onClick: saveImage },
                        ].map((btn) => (
                            <div key={btn.label} onClick={btn.onClick} style={styles.actionBtn}>
                                {btn.label}
                            </div>
                        ))}
                    </div>

                    <div style={styles.separator} />

                    {/* Tools */}
                    <div style={styles.toolGroup}>
                        {TOOLS.map((t) => (
                            <div
                                key={t.id}
                                onClick={() => setTool(t.id)}
                                style={Object.assign(
                                    {},
                                    styles.toolBtn,
                                    tool === t.id && styles.toolBtnActive
                                )}
                                title={t.id}
                            >
                                {t.label}
                            </div>
                        ))}
                    </div>

                    <div style={styles.separator} />

                    {/* Brush size */}
                    <div style={styles.toolGroup}>
                        {BRUSH_SIZES.map((s) => (
                            <div
                                key={s}
                                onClick={() => setBrushSize(s)}
                                style={Object.assign(
                                    {},
                                    styles.sizeBtn,
                                    brushSize === s && styles.sizeBtnActive
                                )}
                            >
                                <div
                                    style={{
                                        width: Math.min(s * 2, 16),
                                        height: Math.min(s * 2, 16),
                                        borderRadius: '50%',
                                        backgroundColor: '#000',
                                    }}
                                />
                            </div>
                        ))}
                    </div>

                    <div style={styles.separator} />

                    {/* Current color preview */}
                    <div style={Object.assign({}, styles.colorPreview, { backgroundColor: color })} />
                </div>

                {/* Color palette */}
                <div style={styles.palette}>
                    {PALETTE_COLORS.map((c) => (
                        <div
                            key={c}
                            onClick={() => setColor(c)}
                            style={Object.assign(
                                {},
                                styles.paletteColor,
                                { backgroundColor: c },
                                color === c && styles.paletteColorActive
                            )}
                        />
                    ))}
                </div>

                {/* Canvas area */}
                <div style={styles.canvasContainer}>
                    <canvas
                        ref={canvasRef}
                        width={640}
                        height={400}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={() => { setIsDrawing(false); setStartPos(null); }}
                        style={styles.canvas}
                    />
                    <canvas
                        ref={previewRef}
                        width={640}
                        height={400}
                        style={styles.previewCanvas}
                    />
                </div>
            </div>
        </Window>
    );
};

const styles: StyleSheetCSS = {
    paint: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#C0C0C0',
        overflow: 'hidden',
    },
    toolbar: {
        display: 'flex',
        alignItems: 'center',
        padding: '3px 4px',
        borderBottom: '1px solid #808080',
        flexWrap: 'wrap',
        gap: 2,
    },
    toolGroup: {
        display: 'flex',
        gap: 1,
        alignItems: 'center',
    },
    separator: {
        width: 1,
        height: 22,
        backgroundColor: '#808080',
        margin: '0 4px',
    },
    actionBtn: {
        padding: '2px 6px',
        fontSize: 11,
        fontFamily: 'MSSerif, Arial, sans-serif',
        backgroundColor: '#C0C0C0',
        border: '2px outset',
        borderTopColor: '#fff',
        borderLeftColor: '#fff',
        borderBottomColor: '#808080',
        borderRightColor: '#808080',
        cursor: 'pointer',
        userSelect: 'none',
    },
    toolBtn: {
        width: 26,
        height: 26,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        border: '1px solid transparent',
        cursor: 'pointer',
        fontSize: 14,
        userSelect: 'none',
    },
    toolBtnActive: {
        border: '2px inset',
        borderTopColor: '#808080',
        borderLeftColor: '#808080',
        borderBottomColor: '#fff',
        borderRightColor: '#fff',
        backgroundColor: '#B0B0B0',
    },
    sizeBtn: {
        width: 22,
        height: 22,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        border: '1px solid transparent',
        cursor: 'pointer',
    },
    sizeBtnActive: {
        border: '1px inset',
        borderTopColor: '#808080',
        borderLeftColor: '#808080',
        borderBottomColor: '#fff',
        borderRightColor: '#fff',
        backgroundColor: '#B0B0B0',
    },
    colorPreview: {
        width: 24,
        height: 24,
        border: '2px inset',
        borderTopColor: '#808080',
        borderLeftColor: '#808080',
        borderBottomColor: '#fff',
        borderRightColor: '#fff',
        marginLeft: 4,
    },
    palette: {
        display: 'flex',
        flexWrap: 'wrap',
        padding: '2px 4px',
        borderBottom: '1px solid #808080',
        gap: 1,
    },
    paletteColor: {
        width: 16,
        height: 16,
        border: '1px solid #808080',
        cursor: 'pointer',
    },
    paletteColorActive: {
        border: '2px solid #000',
        width: 14,
        height: 14,
    },
    canvasContainer: {
        flex: 1,
        overflow: 'auto',
        position: 'relative',
        backgroundColor: '#808080',
        padding: 4,
    },
    canvas: {
        backgroundColor: '#fff',
        cursor: 'crosshair',
        display: 'block',
    },
    previewCanvas: {
        position: 'absolute',
        top: 4,
        left: 4,
        pointerEvents: 'none',
    },
};

export default PaintApp;
