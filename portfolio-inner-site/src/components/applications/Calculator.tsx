import React, { useCallback, useState } from 'react';
import Window from '../os/Window';

export interface CalculatorAppProps extends WindowAppProps {}

const CalculatorApp: React.FC<CalculatorAppProps> = (props) => {
    const [display, setDisplay] = useState('0');
    const [previousValue, setPreviousValue] = useState<number | null>(null);
    const [operation, setOperation] = useState<string | null>(null);
    const [waitingForOperand, setWaitingForOperand] = useState(false);
    const [memory, setMemory] = useState(0);

    const inputDigit = useCallback(
        (digit: string) => {
            if (waitingForOperand) {
                setDisplay(digit);
                setWaitingForOperand(false);
            } else {
                setDisplay(display === '0' ? digit : display + digit);
            }
        },
        [display, waitingForOperand]
    );

    const inputDot = useCallback(() => {
        if (waitingForOperand) {
            setDisplay('0.');
            setWaitingForOperand(false);
            return;
        }
        if (!display.includes('.')) {
            setDisplay(display + '.');
        }
    }, [display, waitingForOperand]);

    const clearAll = useCallback(() => {
        setDisplay('0');
        setPreviousValue(null);
        setOperation(null);
        setWaitingForOperand(false);
    }, []);

    const clearEntry = useCallback(() => {
        setDisplay('0');
    }, []);

    const backspace = useCallback(() => {
        setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
    }, [display]);

    const toggleSign = useCallback(() => {
        const value = parseFloat(display);
        setDisplay(String(-value));
    }, [display]);

    const performOperation = useCallback(
        (nextOperation: string) => {
            const inputValue = parseFloat(display);

            if (previousValue == null) {
                setPreviousValue(inputValue);
            } else if (operation) {
                const currentValue = previousValue;
                let newValue: number;

                switch (operation) {
                    case '+':
                        newValue = currentValue + inputValue;
                        break;
                    case '-':
                        newValue = currentValue - inputValue;
                        break;
                    case '*':
                        newValue = currentValue * inputValue;
                        break;
                    case '/':
                        newValue = inputValue !== 0 ? currentValue / inputValue : 0;
                        break;
                    default:
                        newValue = inputValue;
                }

                setPreviousValue(newValue);
                setDisplay(String(parseFloat(newValue.toFixed(10))));
            }

            setWaitingForOperand(true);
            setOperation(nextOperation);
        },
        [display, operation, previousValue]
    );

    const handleEquals = useCallback(() => {
        if (operation && previousValue != null) {
            performOperation('=');
            setOperation(null);
            setPreviousValue(null);
        }
    }, [operation, previousValue, performOperation]);

    const handlePercent = useCallback(() => {
        const value = parseFloat(display);
        setDisplay(String(value / 100));
    }, [display]);

    const handleSqrt = useCallback(() => {
        const value = parseFloat(display);
        setDisplay(String(Math.sqrt(Math.abs(value))));
    }, [display]);

    const CalcButton: React.FC<{
        label: string;
        onClick: () => void;
        wide?: boolean;
        color?: string;
        textColor?: string;
    }> = ({ label, onClick, wide, color, textColor }) => (
        <div
            onMouseDown={(e) => {
                e.currentTarget.style.borderTopColor = '#808080';
                e.currentTarget.style.borderLeftColor = '#808080';
                e.currentTarget.style.borderBottomColor = '#ffffff';
                e.currentTarget.style.borderRightColor = '#ffffff';
            }}
            onMouseUp={(e) => {
                e.currentTarget.style.borderTopColor = '#ffffff';
                e.currentTarget.style.borderLeftColor = '#ffffff';
                e.currentTarget.style.borderBottomColor = '#808080';
                e.currentTarget.style.borderRightColor = '#808080';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.borderTopColor = '#ffffff';
                e.currentTarget.style.borderLeftColor = '#ffffff';
                e.currentTarget.style.borderBottomColor = '#808080';
                e.currentTarget.style.borderRightColor = '#808080';
            }}
            onClick={onClick}
            style={{
                width: wide ? 76 : 36,
                height: 26,
                backgroundColor: color || '#C0C0C0',
                border: '2px outset',
                borderTopColor: '#ffffff',
                borderLeftColor: '#ffffff',
                borderBottomColor: '#808080',
                borderRightColor: '#808080',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                cursor: 'pointer',
                fontFamily: 'MSSerif, Arial, sans-serif',
                fontSize: 12,
                fontWeight: 'bold',
                color: textColor || '#000',
                userSelect: 'none',
                margin: 1,
            }}
        >
            {label}
        </div>
    );

    return (
        <Window
            top={80}
            left={200}
            width={260}
            height={310}
            windowTitle="Calculator"
            windowBarIcon="windowExplorerIcon"
            closeWindow={props.onClose}
            onInteract={props.onInteract}
            minimizeWindow={props.onMinimize}
            bottomLeftText=""
        >
            <div style={styles.calculator}>
                {/* Display */}
                <div style={styles.display}>
                    <div style={styles.displayText}>
                        {display.length > 16 ? display.slice(0, 16) : display}
                    </div>
                </div>

                {/* Memory row */}
                <div style={styles.row}>
                    <CalcButton label="MC" onClick={() => setMemory(0)} />
                    <CalcButton label="MR" onClick={() => { setDisplay(String(memory)); setWaitingForOperand(true); }} />
                    <CalcButton label="MS" onClick={() => setMemory(parseFloat(display))} />
                    <CalcButton label="M+" onClick={() => setMemory(memory + parseFloat(display))} />
                </div>

                {/* Row 1 */}
                <div style={styles.row}>
                    <CalcButton label="Back" onClick={backspace} textColor="#800000" />
                    <CalcButton label="CE" onClick={clearEntry} textColor="#800000" />
                    <CalcButton label="C" onClick={clearAll} textColor="#800000" />
                    <CalcButton label="+/-" onClick={toggleSign} />
                </div>

                {/* Row 2 */}
                <div style={styles.row}>
                    <CalcButton label="7" onClick={() => inputDigit('7')} />
                    <CalcButton label="8" onClick={() => inputDigit('8')} />
                    <CalcButton label="9" onClick={() => inputDigit('9')} />
                    <CalcButton label="/" onClick={() => performOperation('/')} textColor="#0000AA" />
                </div>

                {/* Row 3 */}
                <div style={styles.row}>
                    <CalcButton label="4" onClick={() => inputDigit('4')} />
                    <CalcButton label="5" onClick={() => inputDigit('5')} />
                    <CalcButton label="6" onClick={() => inputDigit('6')} />
                    <CalcButton label="*" onClick={() => performOperation('*')} textColor="#0000AA" />
                </div>

                {/* Row 4 */}
                <div style={styles.row}>
                    <CalcButton label="1" onClick={() => inputDigit('1')} />
                    <CalcButton label="2" onClick={() => inputDigit('2')} />
                    <CalcButton label="3" onClick={() => inputDigit('3')} />
                    <CalcButton label="-" onClick={() => performOperation('-')} textColor="#0000AA" />
                </div>

                {/* Row 5 */}
                <div style={styles.row}>
                    <CalcButton label="0" onClick={() => inputDigit('0')} wide />
                    <CalcButton label="." onClick={inputDot} />
                    <CalcButton label="+" onClick={() => performOperation('+')} textColor="#0000AA" />
                </div>

                {/* Bottom row */}
                <div style={styles.row}>
                    <CalcButton label="%" onClick={handlePercent} />
                    <CalcButton label="√" onClick={handleSqrt} />
                    <CalcButton label="=" onClick={handleEquals} wide textColor="#0000AA" />
                </div>
            </div>
        </Window>
    );
};

const styles: StyleSheetCSS = {
    calculator: {
        backgroundColor: '#C0C0C0',
        padding: 8,
        flex: 1,
        flexDirection: 'column',
    },
    display: {
        border: '2px inset',
        borderTopColor: '#808080',
        borderLeftColor: '#808080',
        borderBottomColor: '#ffffff',
        borderRightColor: '#ffffff',
        backgroundColor: '#D4E4D4',
        padding: '4px 8px',
        marginBottom: 8,
        height: 28,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    displayText: {
        fontFamily: "'Courier New', monospace",
        fontSize: 18,
        textAlign: 'right',
        color: '#000',
        overflow: 'hidden',
    },
    row: {
        display: 'flex',
        justifyContent: 'center',
        marginBottom: 1,
    },
};

export default CalculatorApp;
