import React, { useCallback, useEffect, useRef, useState } from 'react';
import Window from '../os/Window';
import { motion, AnimatePresence } from 'framer-motion';

export interface NotepadAppProps extends WindowAppProps {}

const DEFAULT_TEXT = `Welcome to RishiPad!

This is a simple text editor, just like the one you remember from Windows 95.

Try typing "hire rishi" somewhere for a surprise! 🎉

You can:
- Write and edit text
- Save your work as a .txt file
- Toggle word wrap
- And more!

Happy writing!`;

const NotepadApp: React.FC<NotepadAppProps> = (props) => {
    const [text, setText] = useState(DEFAULT_TEXT);
    const [wordWrap, setWordWrap] = useState(true);
    const [activeMenu, setActiveMenu] = useState<string | null>(null);
    const [showAbout, setShowAbout] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);
    const [fileName, setFileName] = useState('Untitled');
    const textRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (text.toLowerCase().includes('hire rishi') && !showConfetti) {
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 3000);
        }
    }, [text, showConfetti]);

    const handleNew = useCallback(() => {
        setText('');
        setFileName('Untitled');
        setActiveMenu(null);
    }, []);

    const handleSave = useCallback(() => {
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        setActiveMenu(null);
    }, [text, fileName]);

    const handleSelectAll = useCallback(() => {
        textRef.current?.select();
        setActiveMenu(null);
    }, []);

    const handleCopy = useCallback(() => {
        const selected = textRef.current?.value.substring(
            textRef.current.selectionStart,
            textRef.current.selectionEnd
        );
        if (selected) {
            navigator.clipboard.writeText(selected).catch(() => {});
        }
        setActiveMenu(null);
    }, []);

    const lineCount = text.split('\n').length;
    const charCount = text.length;

    const MenuItem: React.FC<{ label: string; onClick: () => void; shortcut?: string }> = ({
        label,
        onClick,
        shortcut,
    }) => (
        <div
            onClick={onClick}
            style={styles.menuItem}
            onMouseEnter={(e) => {
                (e.target as HTMLElement).style.backgroundColor = '#000080';
                (e.target as HTMLElement).style.color = '#fff';
            }}
            onMouseLeave={(e) => {
                (e.target as HTMLElement).style.backgroundColor = 'transparent';
                (e.target as HTMLElement).style.color = '#000';
            }}
        >
            <span>{label}</span>
            {shortcut && <span style={{ color: '#808080', fontSize: 11 }}>{shortcut}</span>}
        </div>
    );

    const ConfettiParticle: React.FC<{ index: number }> = ({ index }) => {
        const colors = ['#ff0', '#f0f', '#0ff', '#f00', '#0f0', '#00f', '#ff6600'];
        const color = colors[index % colors.length];
        const startX = Math.random() * 100;
        const endX = startX + (Math.random() - 0.5) * 40;

        return (
            <motion.div
                initial={{ y: -20, x: `${startX}%`, opacity: 1, rotate: 0 }}
                animate={{
                    y: 600,
                    x: `${endX}%`,
                    opacity: 0,
                    rotate: Math.random() * 720 - 360,
                }}
                transition={{ duration: 2 + Math.random(), ease: 'easeIn' }}
                style={{
                    position: 'absolute',
                    width: 8,
                    height: 8,
                    backgroundColor: color,
                    borderRadius: Math.random() > 0.5 ? '50%' : 0,
                    zIndex: 10000,
                    pointerEvents: 'none',
                }}
            />
        );
    };

    return (
        <Window
            top={30}
            left={150}
            width={640}
            height={480}
            windowTitle={`${fileName} - RishiPad`}
            windowBarIcon="windowExplorerIcon"
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            bottomLeftText={`Ln ${lineCount} | Ch ${charCount}`}
        >
            <div style={styles.notepad} onClick={() => setActiveMenu(null)}>
                {/* Confetti */}
                <AnimatePresence>
                    {showConfetti && (
                        <div style={styles.confettiContainer}>
                            {Array.from({ length: 40 }).map((_, i) => (
                                <ConfettiParticle key={i} index={i} />
                            ))}
                        </div>
                    )}
                </AnimatePresence>

                {/* Menu Bar */}
                <div style={styles.menuBar} onClick={(e) => e.stopPropagation()}>
                    {['File', 'Edit', 'Format', 'Help'].map((menu) => (
                        <div key={menu} style={{ position: 'relative' }}>
                            <div
                                style={Object.assign(
                                    {},
                                    styles.menuTitle,
                                    activeMenu === menu && styles.menuTitleActive
                                )}
                                onClick={() => setActiveMenu(activeMenu === menu ? null : menu)}
                            >
                                {menu}
                            </div>
                            {activeMenu === menu && (
                                <div style={styles.menuDropdown}>
                                    {menu === 'File' && (
                                        <>
                                            <MenuItem label="New" onClick={handleNew} shortcut="Ctrl+N" />
                                            <MenuItem label="Save As..." onClick={handleSave} shortcut="Ctrl+S" />
                                        </>
                                    )}
                                    {menu === 'Edit' && (
                                        <>
                                            <MenuItem label="Select All" onClick={handleSelectAll} shortcut="Ctrl+A" />
                                            <MenuItem label="Copy" onClick={handleCopy} shortcut="Ctrl+C" />
                                        </>
                                    )}
                                    {menu === 'Format' && (
                                        <MenuItem
                                            label={`${wordWrap ? '✓ ' : '  '}Word Wrap`}
                                            onClick={() => {
                                                setWordWrap(!wordWrap);
                                                setActiveMenu(null);
                                            }}
                                        />
                                    )}
                                    {menu === 'Help' && (
                                        <MenuItem
                                            label="About RishiPad"
                                            onClick={() => {
                                                setShowAbout(true);
                                                setActiveMenu(null);
                                            }}
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Text Area */}
                <textarea
                    ref={textRef}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    style={Object.assign({}, styles.textarea, {
                        whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
                        wordWrap: wordWrap ? 'break-word' : 'normal',
                        overflowX: wordWrap ? 'hidden' : 'auto',
                    })}
                    spellCheck={false}
                />

                {/* About Dialog */}
                {showAbout && (
                    <div style={styles.aboutOverlay}>
                        <div style={styles.aboutDialog}>
                            <div style={styles.aboutTitle}>About RishiPad</div>
                            <div style={styles.aboutContent}>
                                <p style={{ fontWeight: 'bold', marginBottom: 8 }}>RishiPad v1.0</p>
                                <p>A Notepad clone for RishiOS</p>
                                <p style={{ fontSize: 11, marginTop: 8 }}>
                                    Built with React & TypeScript
                                </p>
                                <p style={{ fontSize: 11 }}>by Rishi Raj, 2025</p>
                                <div
                                    onClick={() => setShowAbout(false)}
                                    style={styles.okButton}
                                >
                                    OK
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Window>
    );
};

const styles: StyleSheetCSS = {
    notepad: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#C0C0C0',
        position: 'relative',
        overflow: 'hidden',
    },
    menuBar: {
        display: 'flex',
        flexDirection: 'row',
        backgroundColor: '#C0C0C0',
        borderBottom: '1px solid #808080',
        padding: '2px 0',
    },
    menuTitle: {
        padding: '2px 8px',
        fontSize: 12,
        fontFamily: 'MSSerif, Arial, sans-serif',
        cursor: 'pointer',
        userSelect: 'none',
    },
    menuTitleActive: {
        backgroundColor: '#000080',
        color: '#fff',
    },
    menuDropdown: {
        position: 'absolute',
        top: '100%',
        left: 0,
        backgroundColor: '#C0C0C0',
        border: '2px outset',
        borderTopColor: '#fff',
        borderLeftColor: '#fff',
        borderBottomColor: '#808080',
        borderRightColor: '#808080',
        minWidth: 180,
        padding: 2,
        zIndex: 1000,
    },
    menuItem: {
        padding: '3px 24px 3px 8px',
        fontSize: 12,
        fontFamily: 'MSSerif, Arial, sans-serif',
        cursor: 'pointer',
        display: 'flex',
        justifyContent: 'space-between',
        userSelect: 'none',
    },
    textarea: {
        flex: 1,
        border: '2px inset',
        borderTopColor: '#808080',
        borderLeftColor: '#808080',
        borderBottomColor: '#fff',
        borderRightColor: '#fff',
        fontFamily: "'Courier New', monospace",
        fontSize: 13,
        padding: 4,
        resize: 'none',
        outline: 'none',
        backgroundColor: '#fff',
        color: '#000',
        overflowY: 'auto',
        margin: 0,
    },
    confettiContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 10000,
        overflow: 'hidden',
    },
    aboutOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0,0,0,0.3)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 5000,
    },
    aboutDialog: {
        backgroundColor: '#C0C0C0',
        border: '2px outset',
        borderTopColor: '#fff',
        borderLeftColor: '#fff',
        borderBottomColor: '#808080',
        borderRightColor: '#808080',
        width: 260,
    },
    aboutTitle: {
        backgroundColor: '#000080',
        color: '#fff',
        padding: '3px 6px',
        fontSize: 12,
        fontFamily: 'MSSerif, Arial, sans-serif',
    },
    aboutContent: {
        padding: 16,
        textAlign: 'center',
        fontSize: 12,
        fontFamily: 'MSSerif, Arial, sans-serif',
    },
    okButton: {
        margin: '12px auto 0',
        width: 75,
        height: 23,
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
        fontSize: 12,
        fontFamily: 'MSSerif, Arial, sans-serif',
    },
};

export default NotepadApp;
