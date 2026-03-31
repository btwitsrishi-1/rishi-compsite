import React, { useEffect, useRef, useState } from 'react';
import Window from '../os/Window';

export interface TerminalAppProps extends WindowAppProps {}

interface HistoryEntry {
    input: string;
    output: string[];
    isHtml?: boolean;
}

const NEOFETCH = [
    '\x1b[32m   ______  _     __    _ \x1b[0m   OS: RishiOS 95',
    '\x1b[32m  / __  / (_)__ / /   (_)\x1b[0m   Host: Rishi Raj',
    '\x1b[32m / /_/ / / / __/ _ \\/ /  \x1b[0m   Kernel: React 17.0.2',
    '\x1b[32m/_/ /_/ /_/___/_//_/_/   \x1b[0m   Shell: RishiShell v1.0',
    '\x1b[32m                         \x1b[0m   Terminal: 80x24',
    '                            DE: Win95 Desktop',
    '                            WM: Window.tsx',
    '                            Theme: Turquoise',
    '                            CPU: TypeScript 4.6',
    '                            GPU: Three.js r137',
    '                            Memory: 640K ought to be enough',
];

const SKILLS: [string, number][] = [
    ['JavaScript/TypeScript', 95],
    ['React / Next.js', 92],
    ['Node.js', 88],
    ['Three.js / WebGL', 80],
    ['Python', 85],
    ['CSS / Tailwind', 90],
    ['Git / DevOps', 82],
    ['System Design', 78],
];

const FILES: { [key: string]: string[] } = {
    '~': ['resume.txt', 'projects/', 'skills.dat', 'contact.vcf', 'secret.txt'],
    '~/projects': ['portfolio-3d/', 'rishios/', 'doom-clone/', 'wordle/', 'README.md'],
};

const RESUME = [
    '╔══════════════════════════════════════╗',
    '║         RISHI RAJ - RESUME           ║',
    '╠══════════════════════════════════════╣',
    '║ Software Engineer                    ║',
    '║                                      ║',
    '║ SKILLS:                              ║',
    '║  • Full-Stack Web Development        ║',
    '║  • React, TypeScript, Node.js        ║',
    '║  • Three.js, WebGL, 3D Graphics      ║',
    '║  • Python, System Design             ║',
    '║  • Cloud & DevOps                    ║',
    '║                                      ║',
    '║ EXPERIENCE:                          ║',
    '║  Building impressive web experiences ║',
    '║  and interactive 3D applications.    ║',
    '║                                      ║',
    '║ CONTACT:                             ║',
    '║  Check "contact" command for details ║',
    '╚══════════════════════════════════════╝',
];

const processCommand = (
    input: string,
    currentDir: string,
    setDir: (d: string) => void
): { output: string[]; isHtml?: boolean } => {
    const parts = input.trim().split(/\s+/);
    const cmd = parts[0]?.toLowerCase();
    const args = parts.slice(1);

    switch (cmd) {
        case '':
            return { output: [] };

        case 'help':
            return {
                output: [
                    'Available commands:',
                    '  help          Show this help message',
                    '  about         About Rishi Raj',
                    '  skills        Show technical skills',
                    '  experience    Work experience',
                    '  contact       Contact information',
                    '  neofetch      System information',
                    '  ls            List files',
                    '  cd <dir>      Change directory',
                    '  cat <file>    Read a file',
                    '  whoami        Who are you?',
                    '  date          Current date/time',
                    '  clear         Clear the terminal',
                    '  echo <text>   Echo text',
                    '  pwd           Print working directory',
                    '  history       Command history',
                    '  sudo <cmd>    Try superuser...',
                    '  rm -rf /      Try it. I dare you.',
                    '  exit          Close terminal',
                ],
            };

        case 'about':
            return {
                output: [
                    "Hi! I'm Rishi Raj 👋",
                    '',
                    "I'm a Software Engineer who loves building",
                    'interactive, creative web experiences.',
                    '',
                    'This entire OS you are using right now was',
                    'built with React, TypeScript, and a lot of',
                    'attention to retro detail.',
                    '',
                    'The 3D scene outside? Three.js + GLSL shaders.',
                    '',
                    'Type "skills" to see what I work with,',
                    'or "contact" to get in touch!',
                ],
            };

        case 'skills': {
            const lines: string[] = ['Technical Skills:', ''];
            SKILLS.forEach(([name, level]) => {
                const filled = Math.floor(level / 5);
                const empty = 20 - filled;
                const bar = '█'.repeat(filled) + '░'.repeat(empty);
                lines.push(`  ${name.padEnd(24)} [${bar}] ${level}%`);
            });
            return { output: lines };
        }

        case 'experience':
            return {
                output: [
                    'Professional Experience:',
                    '',
                    '  ┌─ Software Engineer',
                    '  │  Building full-stack web applications,',
                    '  │  3D experiences, and interactive tools.',
                    '  │',
                    '  ├─ Key Projects:',
                    '  │  • This 3D Portfolio (Three.js + React)',
                    '  │  • RishiOS Desktop Environment',
                    '  │  • Various full-stack applications',
                    '  │',
                    '  └─ Focus Areas:',
                    '     • Creative/Interactive Web',
                    '     • Performance Optimization',
                    '     • Developer Experience',
                ],
            };

        case 'contact':
            return {
                output: [
                    '📧 Contact Information:',
                    '',
                    '  GitHub:    github.com/btwitsrishi',
                    '  LinkedIn:  linkedin.com/in/rishiraj/',
                    '  Twitter:   @rishiraj',
                    '  Email:     rishiraj@example.com',
                    '',
                    'Feel free to reach out! 🚀',
                ],
            };

        case 'neofetch':
            return { output: NEOFETCH };

        case 'ls': {
            const dir = currentDir;
            const files = FILES[dir];
            if (files) {
                return { output: files.map((f) => (f.endsWith('/') ? `\x1b[34m${f}\x1b[0m` : f)) };
            }
            return { output: [`ls: cannot access '${dir}': No such file or directory`] };
        }

        case 'cd': {
            const target = args[0] || '~';
            if (target === '..') {
                if (currentDir !== '~') {
                    const parts2 = currentDir.split('/');
                    parts2.pop();
                    const newDir = parts2.join('/') || '~';
                    setDir(newDir);
                    return { output: [] };
                }
                return { output: [] };
            }
            const fullPath = target.startsWith('~') ? target : `${currentDir}/${target.replace(/\/$/, '')}`;
            if (FILES[fullPath]) {
                setDir(fullPath);
                return { output: [] };
            }
            return { output: [`cd: ${target}: No such file or directory`] };
        }

        case 'cat': {
            const file = args[0];
            if (!file) return { output: ['cat: missing file operand'] };
            if (file === 'resume.txt') return { output: RESUME };
            if (file === 'contact.vcf')
                return {
                    output: [
                        'BEGIN:VCARD',
                        'FN:Rishi Raj',
                        'TITLE:Software Engineer',
                        'URL:https://github.com/btwitsrishi',
                        'END:VCARD',
                    ],
                };
            if (file === 'secret.txt')
                return {
                    output: [
                        '🎉 You found the secret file!',
                        '',
                        'The answer is 42.',
                        'Also: the cake is a lie.',
                        '',
                        'Thanks for exploring! You clearly have',
                        'good instincts. Hire me? 😄',
                    ],
                };
            if (file === 'skills.dat')
                return {
                    output: ['[BINARY DATA]', '...just kidding. Try "skills" command instead.'],
                };
            return { output: [`cat: ${file}: No such file or directory`] };
        }

        case 'pwd':
            return { output: [currentDir.replace('~', '/home/rishi')] };

        case 'whoami':
            return { output: ['visitor (but you could be a future colleague!)'] };

        case 'date':
            return { output: [new Date().toString()] };

        case 'echo':
            return { output: [args.join(' ')] };

        case 'clear':
            return { output: ['__CLEAR__'] };

        case 'sudo':
            return {
                output: [
                    "Nice try! But you don't have sudo privileges on RishiOS.",
                    '',
                    'However, if you hire me, I can give you admin access to',
                    'some really cool projects! 😎',
                ],
            };

        case 'rm':
            if (args.join(' ').includes('-rf')) {
                return {
                    output: [
                        '💥 Deleting everything...',
                        '',
                        'Just kidding! This is a portfolio, not a production server.',
                        '',
                        "But I appreciate the chaotic energy. We'd get along great.",
                        "Type 'help' for something more constructive. 🙂",
                    ],
                };
            }
            return { output: [`rm: missing operand`] };

        case 'exit':
            return { output: ['__EXIT__'] };

        case 'matrix':
            return {
                output: [
                    'Wake up, Neo...',
                    'The Matrix has you...',
                    '',
                    '(Open the Matrix Rain app from the desktop!)',
                ],
            };

        case 'ping':
            return {
                output: [
                    `PING ${args[0] || 'localhost'}: 56 data bytes`,
                    `64 bytes: icmp_seq=0 ttl=64 time=0.042 ms`,
                    `64 bytes: icmp_seq=1 ttl=64 time=0.069 ms`,
                    `--- ${args[0] || 'localhost'} ping statistics ---`,
                    `2 packets transmitted, 2 received, 0% packet loss`,
                ],
            };

        case 'cowsay': {
            const msg = args.join(' ') || 'Moo! Hire Rishi!';
            const border = '-'.repeat(msg.length + 2);
            return {
                output: [
                    ` ${border}`,
                    `< ${msg} >`,
                    ` ${border}`,
                    '        \\   ^__^',
                    '         \\  (oo)\\_______',
                    '            (__)\\       )\\/\\',
                    '                ||----w |',
                    '                ||     ||',
                ],
            };
        }

        default:
            return {
                output: [`${cmd}: command not found. Type 'help' for available commands.`],
            };
    }
};

const TerminalApp: React.FC<TerminalAppProps> = (props) => {
    const [history, setHistory] = useState<HistoryEntry[]>([
        {
            input: '',
            output: [
                'RishiOS Terminal v1.0',
                "Type 'help' for a list of commands.",
                '',
            ],
        },
    ]);
    const [currentInput, setCurrentInput] = useState('');
    const [currentDir, setCurrentDir] = useState('~');
    const [cmdHistory, setCmdHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);

    const inputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [history]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            const trimmed = currentInput.trim();
            const result = processCommand(trimmed, currentDir, setCurrentDir);

            if (result.output[0] === '__CLEAR__') {
                setHistory([]);
            } else if (result.output[0] === '__EXIT__') {
                props.onClose();
                return;
            } else {
                setHistory((prev) => [
                    ...prev,
                    { input: currentInput, output: result.output, isHtml: result.isHtml },
                ]);
            }

            if (trimmed) {
                setCmdHistory((prev) => [...prev, trimmed]);
            }
            setCurrentInput('');
            setHistoryIndex(-1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (cmdHistory.length > 0) {
                const newIndex = historyIndex === -1 ? cmdHistory.length - 1 : Math.max(0, historyIndex - 1);
                setHistoryIndex(newIndex);
                setCurrentInput(cmdHistory[newIndex]);
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (historyIndex !== -1) {
                const newIndex = historyIndex + 1;
                if (newIndex >= cmdHistory.length) {
                    setHistoryIndex(-1);
                    setCurrentInput('');
                } else {
                    setHistoryIndex(newIndex);
                    setCurrentInput(cmdHistory[newIndex]);
                }
            }
        } else if (e.key === 'Tab') {
            e.preventDefault();
            // Simple tab completion for commands
            const cmds = ['help', 'about', 'skills', 'experience', 'contact', 'neofetch', 'ls', 'cd', 'cat', 'whoami', 'date', 'echo', 'pwd', 'clear', 'sudo', 'exit', 'matrix', 'ping', 'cowsay'];
            const matches = cmds.filter((c) => c.startsWith(currentInput));
            if (matches.length === 1) {
                setCurrentInput(matches[0]);
            }
        }
    };

    const focusInput = () => {
        inputRef.current?.focus();
    };

    const renderLine = (line: string) => {
        // Simple ANSI color support - strip escape codes
        // eslint-disable-next-line no-control-regex
        return line.replace(/\x1b\[[0-9;]*m/g, '');
    };

    return (
        <Window
            top={40}
            left={100}
            width={720}
            height={500}
            windowTitle="RishiShell"
            windowBarIcon="windowExplorerIcon"
            windowBarColor="#1C1C1C"
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            bottomLeftText="RishiShell v1.0"
        >
            <div style={styles.terminal} onClick={focusInput} ref={scrollRef}>
                {history.map((entry, i) => (
                    <div key={i}>
                        {entry.input !== '' && (
                            <div style={styles.inputLine}>
                                <span style={styles.prompt}>
                                    visitor@rishios:{currentDir}$&nbsp;
                                </span>
                                <span>{entry.input}</span>
                            </div>
                        )}
                        {entry.output.map((line, j) => (
                            <div key={j} style={styles.outputLine}>
                                {renderLine(line)}
                            </div>
                        ))}
                    </div>
                ))}
                <div style={styles.inputLine}>
                    <span style={styles.prompt}>
                        visitor@rishios:{currentDir}$&nbsp;
                    </span>
                    <span>{currentInput}</span>
                    <span style={styles.cursor}>█</span>
                </div>
                <input
                    ref={inputRef}
                    style={styles.hiddenInput}
                    value={currentInput}
                    onChange={(e) => setCurrentInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    autoFocus
                />
            </div>
        </Window>
    );
};

const styles: StyleSheetCSS = {
    terminal: {
        backgroundColor: '#0C0C0C',
        color: '#00FF00',
        fontFamily: "'Terminal', 'Courier New', monospace",
        fontSize: 13,
        padding: 8,
        flex: 1,
        overflow: 'auto',
        cursor: 'text',
        whiteSpace: 'pre',
        lineHeight: '1.4',
    },
    inputLine: {
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'nowrap',
    },
    prompt: {
        color: '#00AAFF',
        whiteSpace: 'nowrap',
    },
    outputLine: {
        color: '#00FF00',
        minHeight: 18,
    },
    cursor: {
        animation: 'blink 1s step-end infinite',
        color: '#00FF00',
    },
    hiddenInput: {
        position: 'absolute',
        opacity: 0,
        width: 0,
        height: 0,
        pointerEvents: 'none',
    },
};

export default TerminalApp;
