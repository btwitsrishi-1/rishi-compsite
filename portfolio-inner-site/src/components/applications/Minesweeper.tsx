import React, { useCallback, useEffect, useState } from 'react';
import Window from '../os/Window';

export interface MinesweeperAppProps extends WindowAppProps {}

interface CellData {
    isMine: boolean;
    isRevealed: boolean;
    isFlagged: boolean;
    adjacentMines: number;
}

type Difficulty = 'beginner' | 'intermediate' | 'expert';

const DIFFICULTIES: Record<Difficulty, { rows: number; cols: number; mines: number }> = {
    beginner: { rows: 9, cols: 9, mines: 10 },
    intermediate: { rows: 16, cols: 16, mines: 40 },
    expert: { rows: 16, cols: 30, mines: 99 },
};

const NUMBER_COLORS: Record<number, string> = {
    1: '#0000FF',
    2: '#008000',
    3: '#FF0000',
    4: '#000080',
    5: '#800000',
    6: '#008080',
    7: '#000000',
    8: '#808080',
};

const createBoard = (rows: number, cols: number, mines: number, firstClick?: { r: number; c: number }): CellData[][] => {
    const board: CellData[][] = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => ({
            isMine: false,
            isRevealed: false,
            isFlagged: false,
            adjacentMines: 0,
        }))
    );

    // Place mines (avoid first click area)
    let placed = 0;
    while (placed < mines) {
        const r = Math.floor(Math.random() * rows);
        const c = Math.floor(Math.random() * cols);
        if (board[r][c].isMine) continue;
        if (firstClick && Math.abs(r - firstClick.r) <= 1 && Math.abs(c - firstClick.c) <= 1) continue;
        board[r][c].isMine = true;
        placed++;
    }

    // Calculate adjacent mines
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (board[r][c].isMine) continue;
            let count = 0;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr;
                    const nc = c + dc;
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].isMine) {
                        count++;
                    }
                }
            }
            board[r][c].adjacentMines = count;
        }
    }

    return board;
};

const MinesweeperApp: React.FC<MinesweeperAppProps> = (props) => {
    const [difficulty, setDifficulty] = useState<Difficulty>('beginner');
    const [board, setBoard] = useState<CellData[][]>([]);
    const [gameState, setGameState] = useState<'waiting' | 'playing' | 'won' | 'lost'>('waiting');
    const [flagCount, setFlagCount] = useState(0);
    const [timer, setTimer] = useState(0);
    const [mouseDown, setMouseDown] = useState(false);

    const config = DIFFICULTIES[difficulty];

    const initGame = useCallback((diff?: Difficulty) => {
        const d = diff || difficulty;
        const c = DIFFICULTIES[d];
        setBoard(createBoard(c.rows, c.cols, c.mines));
        setGameState('waiting');
        setFlagCount(0);
        setTimer(0);
    }, [difficulty]);

    useEffect(() => {
        initGame();
    }, [initGame]);

    useEffect(() => {
        if (gameState === 'playing') {
            const interval = setInterval(() => setTimer((t) => Math.min(t + 1, 999)), 1000);
            return () => clearInterval(interval);
        }
    }, [gameState]);

    const revealCell = useCallback(
        (r: number, c: number) => {
            if (gameState === 'won' || gameState === 'lost') return;

            const newBoard = board.map((row) => row.map((cell) => ({ ...cell })));

            if (gameState === 'waiting') {
                // First click - regenerate board to avoid mines
                const freshBoard = createBoard(config.rows, config.cols, config.mines, { r, c });
                // Reveal from first click
                const reveal = (row: number, col: number) => {
                    if (row < 0 || row >= config.rows || col < 0 || col >= config.cols) return;
                    if (freshBoard[row][col].isRevealed || freshBoard[row][col].isFlagged) return;
                    freshBoard[row][col].isRevealed = true;
                    if (freshBoard[row][col].adjacentMines === 0 && !freshBoard[row][col].isMine) {
                        for (let dr = -1; dr <= 1; dr++) {
                            for (let dc = -1; dc <= 1; dc++) {
                                reveal(row + dr, col + dc);
                            }
                        }
                    }
                };
                reveal(r, c);
                setBoard(freshBoard);
                setGameState('playing');
                return;
            }

            const cell = newBoard[r][c];
            if (cell.isRevealed || cell.isFlagged) return;

            if (cell.isMine) {
                // Game over - reveal all mines
                newBoard.forEach((row) =>
                    row.forEach((c2) => {
                        if (c2.isMine) c2.isRevealed = true;
                    })
                );
                cell.isRevealed = true;
                setBoard(newBoard);
                setGameState('lost');
                return;
            }

            // Flood fill reveal
            const reveal = (row: number, col: number) => {
                if (row < 0 || row >= config.rows || col < 0 || col >= config.cols) return;
                if (newBoard[row][col].isRevealed || newBoard[row][col].isFlagged) return;
                newBoard[row][col].isRevealed = true;
                if (newBoard[row][col].adjacentMines === 0) {
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            reveal(row + dr, col + dc);
                        }
                    }
                }
            };
            reveal(r, c);
            setBoard(newBoard);

            // Check win
            const allNonMinesRevealed = newBoard.every((row) =>
                row.every((c2) => c2.isMine || c2.isRevealed)
            );
            if (allNonMinesRevealed) setGameState('won');
        },
        [board, gameState, config]
    );

    const toggleFlag = useCallback(
        (r: number, c: number, e: React.MouseEvent) => {
            e.preventDefault();
            if (gameState === 'won' || gameState === 'lost' || gameState === 'waiting') return;

            const newBoard = board.map((row) => row.map((cell) => ({ ...cell })));
            const cell = newBoard[r][c];
            if (cell.isRevealed) return;

            cell.isFlagged = !cell.isFlagged;
            setFlagCount((f) => f + (cell.isFlagged ? 1 : -1));
            setBoard(newBoard);
        },
        [board, gameState]
    );

    const getSmiley = () => {
        if (gameState === 'lost') return '😵';
        if (gameState === 'won') return '😎';
        if (mouseDown) return '😮';
        return '🙂';
    };

    const cellSize = difficulty === 'expert' ? 18 : 22;

    const LEDDisplay: React.FC<{ value: number }> = ({ value }) => (
        <div style={ledStyles.container}>
            <span style={ledStyles.text}>{String(Math.max(0, value)).padStart(3, '0')}</span>
        </div>
    );

    return (
        <Window
            top={20}
            left={60}
            width={Math.max(200, config.cols * cellSize + 40)}
            height={config.rows * cellSize + 140}
            windowTitle="Minesweeper"
            windowBarIcon="windowGameIcon"
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            bottomLeftText={gameState === 'won' ? 'You Win!' : gameState === 'lost' ? 'Game Over' : 'Left click: reveal | Right click: flag'}
        >
            <div style={styles.game}>
                {/* Menu */}
                <div style={styles.menuBar}>
                    {(['beginner', 'intermediate', 'expert'] as Difficulty[]).map((d) => (
                        <span
                            key={d}
                            onClick={() => { setDifficulty(d); initGame(d); }}
                            style={Object.assign(
                                {},
                                styles.menuItem,
                                difficulty === d && styles.menuItemActive
                            )}
                        >
                            {d.charAt(0).toUpperCase() + d.slice(1)}
                        </span>
                    ))}
                </div>

                {/* Header */}
                <div style={styles.header}>
                    <LEDDisplay value={config.mines - flagCount} />
                    <div
                        style={styles.smiley}
                        onClick={() => initGame()}
                        onMouseDown={() => setMouseDown(true)}
                        onMouseUp={() => setMouseDown(false)}
                    >
                        {getSmiley()}
                    </div>
                    <LEDDisplay value={timer} />
                </div>

                {/* Board */}
                <div
                    style={styles.board}
                    onContextMenu={(e) => e.preventDefault()}
                >
                    {board.map((row, r) => (
                        <div key={r} style={{ display: 'flex' }}>
                            {row.map((cell, c) => (
                                <div
                                    key={c}
                                    onClick={() => revealCell(r, c)}
                                    onContextMenu={(e) => toggleFlag(r, c, e)}
                                    onMouseDown={() => setMouseDown(true)}
                                    onMouseUp={() => setMouseDown(false)}
                                    style={Object.assign(
                                        {},
                                        {
                                            width: cellSize,
                                            height: cellSize,
                                            fontSize: cellSize - 6,
                                            lineHeight: `${cellSize}px`,
                                            textAlign: 'center' as const,
                                            cursor: 'pointer',
                                            userSelect: 'none' as const,
                                            fontWeight: 'bold' as const,
                                            fontFamily: 'Arial, sans-serif',
                                            boxSizing: 'border-box' as const,
                                        },
                                        cell.isRevealed
                                            ? {
                                                  backgroundColor: cell.isMine ? '#FF0000' : '#C0C0C0',
                                                  border: '1px solid #808080',
                                              }
                                            : {
                                                  backgroundColor: '#C0C0C0',
                                                  borderTop: '2px solid #fff',
                                                  borderLeft: '2px solid #fff',
                                                  borderBottom: '2px solid #808080',
                                                  borderRight: '2px solid #808080',
                                              }
                                    )}
                                >
                                    {cell.isRevealed
                                        ? cell.isMine
                                            ? '💣'
                                            : cell.adjacentMines > 0
                                            ? <span style={{ color: NUMBER_COLORS[cell.adjacentMines] }}>{cell.adjacentMines}</span>
                                            : ''
                                        : cell.isFlagged
                                        ? '🚩'
                                        : ''}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </Window>
    );
};

const ledStyles = {
    container: {
        backgroundColor: '#000',
        padding: '2px 4px',
        border: '1px inset',
        borderTopColor: '#808080',
        borderLeftColor: '#808080',
        borderBottomColor: '#fff',
        borderRightColor: '#fff',
    } as React.CSSProperties,
    text: {
        color: '#FF0000',
        fontFamily: "'Courier New', monospace",
        fontSize: 18,
        fontWeight: 'bold' as const,
        letterSpacing: 2,
    } as React.CSSProperties,
};

const styles: StyleSheetCSS = {
    game: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#C0C0C0',
        alignItems: 'center',
    },
    menuBar: {
        display: 'flex',
        width: '100%',
        padding: '2px 4px',
        borderBottom: '1px solid #808080',
        gap: 4,
    },
    menuItem: {
        fontSize: 11,
        fontFamily: 'MSSerif, Arial, sans-serif',
        padding: '2px 8px',
        cursor: 'pointer',
        userSelect: 'none',
    },
    menuItemActive: {
        fontWeight: 'bold',
        textDecoration: 'underline',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 8px',
        width: '100%',
        boxSizing: 'border-box',
        backgroundColor: '#C0C0C0',
        borderBottom: '2px solid #808080',
    },
    smiley: {
        width: 30,
        height: 30,
        backgroundColor: '#C0C0C0',
        border: '2px outset',
        borderTopColor: '#fff',
        borderLeftColor: '#fff',
        borderBottomColor: '#808080',
        borderRightColor: '#808080',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        cursor: 'pointer',
        fontSize: 18,
        userSelect: 'none',
    },
    board: {
        padding: 8,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
    },
};

export default MinesweeperApp;
