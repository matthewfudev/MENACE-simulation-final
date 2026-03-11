import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

type Player = 'X' | 'O';
type Board = (Player | null)[];
type GameOutcome = 'win' | 'draw' | 'loss';

interface GameState {
  board: Board;
  currentPlayer: Player;
  winner: Player | 'Draw' | null;
  menaceIsThinking: boolean;
}

interface Stats {
  gamesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  history: Array<{ game: number; score: number }>;
}

interface Theme {
  bg: string;
  panelBg: string;
  cellBg: string;
  cellHover: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accentGreen: string;
  dangerRed: string;
}

const darkTheme: Theme = {
  bg: '#111111',
  panelBg: '#1a1a1a',
  cellBg: '#222222',
  cellHover: '#2a2a2a',
  border: '#333333',
  textPrimary: '#ffffff',
  textSecondary: '#888888',
  accentGreen: '#4ade80',
  dangerRed: '#ff4444',
};

const lightTheme: Theme = {
  bg: '#f5f5f5',
  panelBg: '#ffffff',
  cellBg: '#e8e8e8',
  cellHover: '#dcdcdc',
  border: '#cccccc',
  textPrimary: '#111111',
  textSecondary: '#666666',
  accentGreen: '#4ade80',
  dangerRed: '#ff4444',
};

// Michie position numbering: 1-indexed board positions mapped to board indices
const michiePositions = ['1', '2', '3', '8', '0', '4', '7', '6', '5'];
const beadColorsAndBorders = [
  { color: '#ef4444', border: '#ef4444', textColor: '#ffffff' }, // Position 1 - Red
  { color: '#fb923c', border: '#fb923c', textColor: '#ffffff' }, // Position 2 - Orange
  { color: '#fbbf24', border: '#fbbf24', textColor: '#000000' }, // Position 3 - Yellow
  { color: '#4ade80', border: '#4ade80', textColor: '#000000' }, // Position 8 - Green
  { color: '#60a5fa', border: '#60a5fa', textColor: '#ffffff' }, // Position 0 - Blue
  { color: '#a78bfa', border: '#a78bfa', textColor: '#ffffff' }, // Position 4 - Purple
  { color: '#333333', border: '#ffffff', textColor: '#ffffff' }, // Position 7 - Dark grey with white border
  { color: '#f1f5f9', border: '#9ca3af', textColor: '#000000' }, // Position 6 - White with grey border
  { color: '#9ca3af', border: '#9ca3af', textColor: '#ffffff' }, // Position 5 - Grey
];

function App() {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const theme = isDarkMode ? darkTheme : lightTheme;

  const [gameState, setGameState] = useState<GameState>({
    board: Array(9).fill(null),
    currentPlayer: 'X',
    winner: null,
    menaceIsThinking: false,
  });

  const [stats, setStats] = useState<Stats>({
    gamesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    history: [],
  });

  const [isTraining, setIsTraining] = useState(false);
  const [trainingSpeed, setTrainingSpeed] = useState(10);
  const [selectedBead, setSelectedBead] = useState<number | null>(null);
  const [currentBoxBeads, setCurrentBoxBeads] = useState<Record<number, number>>({
    0: 4, 1: 3, 2: 5, 3: 4, 4: 6, 5: 4, 6: 3, 7: 4, 8: 5,
  });
  const [gameHistory, setGameHistory] = useState<GameOutcome[]>([]);
  const [showResetModal, setShowResetModal] = useState(false);
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);
  const [beadPositions, setBeadPositions] = useState<Record<string, { x: number; y: number }>>({});

  const winningCombinations = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  const checkWinner = (board: Board): Player | 'Draw' | null => {
    for (const combo of winningCombinations) {
      const [a, b, c] = combo;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return board[a];
      }
    }
    if (board.every(cell => cell !== null)) {
      return 'Draw';
    }
    return null;
  };

  const getValidMoves = (board: Board): number[] => {
    return board
      .map((cell, index) => (cell === null ? index : null))
      .filter((index): index is number => index !== null);
  };

  const handlePlayerMove = (index: number) => {
    if (gameState.board[index] || gameState.winner || gameState.menaceIsThinking) return;

    const newBoard = [...gameState.board];
    newBoard[index] = 'O';
    const result = checkWinner(newBoard);

    if (result) {
      const newHistory = [...gameHistory];
      const newStats = { ...stats };
      newStats.gamesPlayed += 1;
      if (result === 'Draw') {
        newStats.draws += 1;
        newHistory.push('draw');
        newStats.history.push({ game: newStats.gamesPlayed, score: newStats.history[newStats.history.length - 1]?.score ?? 0 });
      } else {
        newStats.losses += 1;
        newHistory.push('loss');
        newStats.history.push({ game: newStats.gamesPlayed, score: (newStats.history[newStats.history.length - 1]?.score ?? 0) - 1 });
      }
      setStats(newStats);
      setGameHistory(newHistory);
      setGameState({ ...gameState, board: newBoard, winner: result, currentPlayer: 'X' });
    } else {
      setGameState({ ...gameState, board: newBoard, currentPlayer: 'X', menaceIsThinking: true });
      setTimeout(() => makeMenaceMove(newBoard), 800);
    }
  };

  const makeMenaceMove = (board: Board) => {
    const validMoves = getValidMoves(board);
    if (validMoves.length === 0) return;

    // MENACE LOGIC GOES HERE: Replace with actual move selection algorithm
    const moveIndex = validMoves[Math.floor(Math.random() * validMoves.length)];
    setSelectedBead(moveIndex);

    const newBoard = [...board];
    newBoard[moveIndex] = 'X';
    const result = checkWinner(newBoard);

    if (result) {
      const newHistory = [...gameHistory];
      const newStats = { ...stats };
      newStats.gamesPlayed += 1;
      if (result === 'Draw') {
        newStats.draws += 1;
        newHistory.push('draw');
        newStats.history.push({ game: newStats.gamesPlayed, score: newStats.history[newStats.history.length - 1]?.score ?? 0 });
      } else if (result === 'X') {
        newStats.wins += 1;
        newHistory.push('win');
        newStats.history.push({ game: newStats.gamesPlayed, score: (newStats.history[newStats.history.length - 1]?.score ?? 0) + 1 });
      }
      setStats(newStats);
      setGameHistory(newHistory);
      setGameState({ ...gameState, board: newBoard, winner: result, currentPlayer: 'O', menaceIsThinking: false });
    } else {
      setGameState({ ...gameState, board: newBoard, currentPlayer: 'O', menaceIsThinking: false });
      setTimeout(() => setSelectedBead(null), 1000);
    }
  };

  const resetGame = () => {
    setGameState({
      board: Array(9).fill(null),
      currentPlayer: 'X',
      winner: null,
      menaceIsThinking: false,
    });
    setSelectedBead(null);
  };

  const resetMenace = () => {
    setStats({ gamesPlayed: 0, wins: 0, draws: 0, losses: 0, history: [] });
    setCurrentBoxBeads({ 0: 4, 1: 3, 2: 5, 3: 4, 4: 6, 5: 4, 6: 3, 7: 4, 8: 5 });
    setGameHistory([]);
    resetGame();
    setIsTraining(false);
    setShowResetModal(false);
  };

  useEffect(() => {
    if (!isTraining) return;

    const interval = setInterval(() => {
      // MENACE LOGIC GOES HERE: Implement auto-training game loop
      resetGame();
    }, 1000 / trainingSpeed);

    return () => clearInterval(interval);
  }, [isTraining, trainingSpeed]);

  const getGameStatus = (): { text: string; color: string } => {
    if (gameState.menaceIsThinking) {
      return { text: 'MENACE is thinking...', color: theme.textSecondary };
    }
    if (gameState.winner === 'X') {
      return { text: 'MENACE Wins', color: theme.accentGreen };
    }
    if (gameState.winner === 'O') {
      return { text: 'You Win', color: theme.accentGreen };
    }
    if (gameState.winner === 'Draw') {
      return { text: 'Draw', color: theme.textSecondary };
    }
    return { text: 'Your Turn', color: theme.textSecondary };
  };

  const computeBeadSize = (count: number): number => {
    const minSize = 24;
    const maxSize = 48;
    const minCount = Math.min(...Object.values(currentBoxBeads));
    const maxCount = Math.max(...Object.values(currentBoxBeads));
    if (maxCount === minCount) return minSize;
    return minSize + ((count - minCount) / (maxCount - minCount)) * (maxSize - minSize);
  };

  const generateBeadPositions = () => {
    const positions: Record<string, { x: number; y: number }> = {};
    const containerWidth = 300;
    const containerHeight = 200;
    const beadRadius = 16;
    const padding = 10;
    const minDistance = 40;

    for (let pos = 0; pos < 9; pos++) {
      const count = currentBoxBeads[pos];
      for (let i = 0; i < count; i++) {
        let x, y, valid;
        const maxAttempts = 50;
        let attempts = 0;

        do {
          x = Math.random() * (containerWidth - 2 * padding - 2 * beadRadius) + padding + beadRadius;
          y = Math.random() * (containerHeight - 2 * padding - 2 * beadRadius) + padding + beadRadius;
          valid = true;
          attempts++;

          for (const key in positions) {
            const other = positions[key];
            const distance = Math.sqrt((x - other.x) ** 2 + (y - other.y) ** 2);
            if (distance < minDistance) {
              valid = false;
              break;
            }
          }
        } while (!valid && attempts < maxAttempts);

        positions[`bead-${pos}-${i}`] = { x, y };
      }
    }
    setBeadPositions(positions);
  };

  useEffect(() => {
    generateBeadPositions();
  }, [currentBoxBeads]);

  const styles = {
    body: {
      minHeight: '100vh',
      backgroundColor: theme.bg,
      color: theme.textPrimary,
      fontFamily: '"Space Mono", monospace',
      transition: 'background-color 0.3s, color 0.3s',
      padding: '0',
      margin: '0',
    },
    container: {
      maxWidth: '1600px',
      margin: '0 auto',
      padding: '40px 20px',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column' as const,
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '40px',
      position: 'relative' as const,
    },
    headerContent: {
      flex: 1,
    },
    title: {
      fontSize: '3rem',
      fontWeight: 'bold',
      margin: '0 0 8px 0',
      letterSpacing: '0.05em',
    },
    subtitle: {
      fontSize: '0.85rem',
      color: theme.textSecondary,
      margin: '4px 0',
      letterSpacing: '0.02em',
    },
    description: {
      fontSize: '0.85rem',
      color: theme.textSecondary,
      margin: '4px 0 0 0',
      fontStyle: 'italic',
    },
    toggleButton: {
      width: '50px',
      height: '26px',
      borderRadius: '13px',
      backgroundColor: theme.cellBg,
      border: `1px solid ${theme.border}`,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      padding: '2px',
      transition: 'all 0.2s',
    },
    toggleCircle: {
      width: '22px',
      height: '22px',
      borderRadius: '50%',
      backgroundColor: theme.textSecondary,
      transition: 'transform 0.2s',
    },
    main: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: '24px',
      flex: 1,
      marginBottom: '40px',
    },
    panel: {
      backgroundColor: theme.panelBg,
      border: `1px solid ${theme.border}`,
      borderRadius: '6px',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column' as const,
    },
    panelTitle: {
      fontSize: '0.75rem',
      fontWeight: 'bold',
      color: theme.textSecondary,
      letterSpacing: '0.1em',
      textTransform: 'uppercase' as const,
      marginBottom: '16px',
    },
    board: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 60px)',
      gap: '6px',
      margin: '0 auto 16px',
    },
    cell: {
      width: '60px',
      height: '60px',
      backgroundColor: theme.cellBg,
      border: `1px solid ${theme.border}`,
      borderRadius: '4px',
      fontSize: '1.8rem',
      fontWeight: 'bold',
      color: theme.textPrimary,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.2s',
      fontFamily: 'inherit',
    },
    gameStatus: {
      fontSize: '1rem',
      textAlign: 'center' as const,
      marginBottom: '16px',
      minHeight: '20px',
      fontWeight: 'bold',
    },
    gameButton: {
      padding: '10px 16px',
      fontSize: '0.85rem',
      fontWeight: 'bold',
      backgroundColor: theme.cellBg,
      color: theme.textPrimary,
      border: `1px solid ${theme.border}`,
      borderRadius: '4px',
      cursor: 'pointer',
      fontFamily: 'inherit',
      letterSpacing: '0.05em',
      transition: 'all 0.2s',
    },
    matchboxContainer: {
      backgroundColor: theme.cellBg,
      border: `2px solid ${theme.border}`,
      borderRadius: '4px',
      padding: '20px',
      minHeight: '140px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: '16px',
      position: 'relative' as const,
    },
    beadsWrapper: {
      position: 'relative' as const,
      width: '100%',
      height: '100%',
    },
    donutChartContainer: {
      width: '100%',
      height: '200px',
      position: 'relative' as const,
      marginTop: '16px',
    },
    donutTooltip: {
      position: 'absolute' as const,
      bottom: '10px',
      left: '50%',
      transform: 'translateX(-50%)',
      backgroundColor: theme.panelBg,
      border: `1px solid ${theme.border}`,
      borderRadius: '4px',
      padding: '8px 12px',
      fontSize: '0.75rem',
      color: theme.textPrimary,
      whiteSpace: 'nowrap' as const,
      zIndex: 10,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
    },
    positionGuideLabel: {
      fontSize: '0.6rem',
      color: theme.textSecondary,
      marginBottom: '8px',
      letterSpacing: '0.1em',
      fontWeight: 'bold',
    },
    positionGuide: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '4px',
      marginBottom: '12px',
      width: 'fit-content',
      margin: '0 auto 12px auto',
    },
    positionGuideRow: {
      display: 'flex',
      gap: '4px',
    },
    positionGuideCell: {
      width: '30px',
      height: '30px',
      backgroundColor: theme.cellBg,
      border: `1px solid ${theme.border}`,
      borderRadius: '2px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    stats: {
      display: 'flex',
      justifyContent: 'space-around',
      marginBottom: '16px',
      textAlign: 'center' as const,
    },
    statBlock: {
      flex: 1,
    },
    statNumber: {
      fontSize: '1.8rem',
      fontWeight: 'bold',
      color: theme.textPrimary,
    },
    statLabel: {
      fontSize: '0.7rem',
      color: theme.textSecondary,
      marginTop: '4px',
      letterSpacing: '0.05em',
    },
    statPercentage: {
      fontSize: '0.75rem',
      color: theme.textSecondary,
      marginTop: '2px',
    },
    chartContainer: {
      width: '100%',
      height: '180px',
    },
    chartPlaceholder: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: theme.textSecondary,
      fontSize: '0.85rem',
    },
    controls: {
      display: 'flex',
      gap: '16px',
      flexWrap: 'wrap' as const,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: '24px',
      paddingBottom: '24px',
      borderBottom: `1px solid ${theme.border}`,
    },
    controlButton: {
      padding: '10px 20px',
      fontSize: '0.85rem',
      fontWeight: 'bold',
      backgroundColor: theme.cellBg,
      color: theme.textPrimary,
      border: `1px solid ${theme.border}`,
      borderRadius: '4px',
      cursor: 'pointer',
      fontFamily: 'inherit',
      letterSpacing: '0.05em',
      transition: 'all 0.2s',
    },
    controlButtonDanger: {
      color: theme.dangerRed,
    },
    speedControl: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      fontSize: '0.85rem',
    },
    speedSlider: {
      width: '120px',
      height: '3px',
      borderRadius: '2px',
      backgroundColor: theme.cellBg,
      outline: 'none',
      cursor: 'pointer',
      WebkitAppearance: 'none' as const,
      appearance: 'none' as const,
    },
    footer: {
      textAlign: 'center' as const,
      fontSize: '0.8rem',
      color: theme.textSecondary,
    },
    modalOverlay: {
      position: 'fixed' as const,
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(2px)',
    },
    modalCard: {
      backgroundColor: theme.panelBg,
      border: `1px solid ${theme.border}`,
      borderRadius: '6px',
      padding: '32px',
      maxWidth: '400px',
      textAlign: 'center' as const,
    },
    modalTitle: {
      fontSize: '1.2rem',
      fontWeight: 'bold',
      marginBottom: '24px',
      color: theme.textPrimary,
    },
    modalButtons: {
      display: 'flex',
      gap: '12px',
      justifyContent: 'center',
    },
  };

  return (
    <div style={styles.body}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap');

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        button:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        }

        button:active {
          transform: translateY(0);
        }

        .cell-button:hover {
          background-color: ${theme.cellHover} !important;
        }

        .speed-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: ${theme.textPrimary};
          cursor: pointer;
        }

        .speed-slider::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: ${theme.textPrimary};
          cursor: pointer;
          border: none;
        }

        @keyframes beadPulse {
          0% {
            transform: scale(1.15);
            box-shadow: 0 0 0 3px rgba(255, 255, 255, 1);
          }
          100% {
            transform: scale(1);
            box-shadow: 0 0 0 3px rgba(255, 255, 255, 0);
          }
        }
      `}</style>

      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.headerContent}>
            <h1 style={styles.title}>MENACE</h1>
            <div style={styles.subtitle}>
              Matchbox Educable Noughts And Crosses Engine — Donald Michie, 1961
            </div>
            <div style={styles.description}>
              A machine that learns. No code. No rules. Just matchboxes and coloured beads.
            </div>
          </div>
          <button
            style={styles.toggleButton}
            onClick={() => setIsDarkMode(!isDarkMode)}
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <div
              style={{
                ...styles.toggleCircle,
                transform: isDarkMode ? 'translateX(0)' : 'translateX(24px)',
              }}
            />
          </button>
        </div>

        <div style={styles.main}>
          <div style={styles.panel}>
            <div style={styles.panelTitle}>Game Board</div>
            <div style={{ ...styles.gameStatus, color: getGameStatus().color }}>
              {getGameStatus().text}
            </div>
            <div style={styles.board}>
              {gameState.board.map((cell, index) => (
                <button
                  key={index}
                  className="cell-button"
                  style={{
                    ...styles.cell,
                    cursor: gameState.currentPlayer === 'O' && !cell && !gameState.winner ? 'pointer' : 'default',
                    pointerEvents: gameState.currentPlayer === 'X' || gameState.menaceIsThinking ? 'none' : 'auto',
                  }}
                  onClick={() => handlePlayerMove(index)}
                >
                  {cell}
                </button>
              ))}
            </div>
            <button style={styles.gameButton} onClick={resetGame}>
              New Game
            </button>
          </div>

          <div style={styles.panel}>
            <div style={styles.panelTitle}>Current Matchbox</div>
            <div style={styles.positionGuideLabel}>Position Guide</div>
            <div style={styles.positionGuide}>
              {[[0, 1, 2], [3, 4, 5], [6, 7, 8]].map((row, rowIndex) => (
                <div key={`row-${rowIndex}`} style={styles.positionGuideRow}>
                  {row.map((pos) => {
                    const beadStyle = beadColorsAndBorders[pos];
                    return (
                      <div key={`guide-${pos}`} style={styles.positionGuideCell}>
                        <div
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            backgroundColor: beadStyle.color,
                            border: `1.5px solid ${beadStyle.border}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.6rem',
                            fontWeight: 'bold',
                            color: beadStyle.textColor,
                          }}
                        >
                          {michiePositions[pos]}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div style={styles.matchboxContainer}>
              <div style={styles.beadsWrapper}>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((pos) => {
                  const count = currentBoxBeads[pos];
                  const beadStyle = beadColorsAndBorders[pos];
                  return (
                    <div key={`pos-${pos}`}>
                      {Array.from({ length: count }).map((_, beadIndex) => {
                        const beadKey = `bead-${pos}-${beadIndex}`;
                        const position = beadPositions[beadKey] || { x: 0, y: 0 };
                        const isOccupied = gameState.board[pos] !== null;
                        const isSelected = selectedBead === pos;
                        return (
                          <div
                            key={beadKey}
                            style={{
                              position: 'absolute',
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: isOccupied ? '#555555' : beadStyle.color,
                              border: `2px solid ${beadStyle.border}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.75rem',
                              fontWeight: 'bold',
                              color: isOccupied ? '#777777' : beadStyle.textColor,
                              transition: 'all 0.3s',
                              opacity: isOccupied ? 0.5 : 1,
                              left: `${position.x}px`,
                              top: `${position.y}px`,
                              transform: 'translate(-50%, -50%)',
                              ...(isSelected && beadIndex === 0
                                ? {
                                    boxShadow: '0 0 0 3px #ffffff',
                                    transform: 'translate(-50%, -50%) scale(1.15)',
                                    animation: 'beadPulse 1s ease-out',
                                  }
                                : {}),
                              cursor: 'default',
                            }}
                          >
                            {michiePositions[pos]}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={styles.donutChartContainer}>
              <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ marginTop: '16px' }}>
                {(() => {
                  const totalBeads = Object.values(currentBoxBeads).reduce((a, b) => a + b, 0);
                  let currentAngle = -Math.PI / 2;
                  const radius = 60;
                  const innerRadius = 35;

                  return [0, 1, 2, 3, 4, 5, 6, 7, 8].map((pos) => {
                    const beads = currentBoxBeads[pos];
                    const percentage = (beads / totalBeads) * 100;
                    const sliceAngle = (percentage / 100) * (2 * Math.PI);
                    const startAngle = currentAngle;
                    const endAngle = currentAngle + sliceAngle;

                    const x1 = 100 + radius * Math.cos(startAngle);
                    const y1 = 100 + radius * Math.sin(startAngle);
                    const x2 = 100 + radius * Math.cos(endAngle);
                    const y2 = 100 + radius * Math.sin(endAngle);
                    const ix1 = 100 + innerRadius * Math.cos(startAngle);
                    const iy1 = 100 + innerRadius * Math.sin(startAngle);
                    const ix2 = 100 + innerRadius * Math.cos(endAngle);
                    const iy2 = 100 + innerRadius * Math.sin(endAngle);

                    const largeArc = sliceAngle > Math.PI ? 1 : 0;

                    const pathData = [
                      `M ${ix1} ${iy1}`,
                      `L ${x1} ${y1}`,
                      `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
                      `L ${ix2} ${iy2}`,
                      `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix1} ${iy1}`,
                      'Z',
                    ].join(' ');

                    const beadColor = beadColorsAndBorders[pos].color;
                    const positionNumber = michiePositions[pos];

                    currentAngle = endAngle;

                    return (
                      <g key={`slice-${pos}`}>
                        <path
                          d={pathData}
                          fill={beadColor}
                          opacity="0.8"
                          style={{ cursor: 'pointer', transition: 'opacity 0.2s' }}
                          onMouseEnter={(e) => {
                            e.currentTarget.setAttribute('opacity', '1');
                            setHoveredSlice(pos);
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.setAttribute('opacity', '0.8');
                            setHoveredSlice(null);
                          }}
                        />
                      </g>
                    );
                  });
                })()}
              </svg>
              {hoveredSlice !== null && (
                <div style={styles.donutTooltip}>
                  Position {michiePositions[hoveredSlice]} — {currentBoxBeads[hoveredSlice]} beads · {((currentBoxBeads[hoveredSlice] / Object.values(currentBoxBeads).reduce((a, b) => a + b, 0)) * 100).toFixed(1)}% chance
                </div>
              )}
            </div>
          </div>

          <div style={styles.panel}>
            <div style={styles.panelTitle}>Learning</div>
            <div style={styles.stats}>
              <div style={styles.statBlock}>
                <div style={styles.statNumber}>{stats.gamesPlayed}</div>
                <div style={styles.statLabel}>GAMES PLAYED</div>
              </div>
              <div style={styles.statBlock}>
                <div style={styles.statNumber}>{stats.wins}</div>
                <div style={styles.statLabel}>WINS</div>
                <div style={styles.statPercentage}>
                  {stats.gamesPlayed > 0 ? ((stats.wins / stats.gamesPlayed) * 100).toFixed(1) : 0}%
                </div>
              </div>
              <div style={styles.statBlock}>
                <div style={styles.statNumber}>{stats.draws}</div>
                <div style={styles.statLabel}>DRAWS</div>
                <div style={styles.statPercentage}>
                  {stats.gamesPlayed > 0 ? ((stats.draws / stats.gamesPlayed) * 100).toFixed(1) : 0}%
                </div>
              </div>
              <div style={styles.statBlock}>
                <div style={styles.statNumber}>{stats.losses}</div>
                <div style={styles.statLabel}>LOSSES</div>
                <div style={styles.statPercentage}>
                  {stats.gamesPlayed > 0 ? ((stats.losses / stats.gamesPlayed) * 100).toFixed(1) : 0}%
                </div>
              </div>
            </div>
            <div style={styles.chartContainer}>
              {stats.history.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.history}>
                    <CartesianGrid stroke={theme.border} strokeDasharray="3 3" />
                    <XAxis dataKey="game" stroke={theme.textSecondary} tick={{ fontSize: 11, fill: theme.textSecondary }} />
                    <YAxis stroke={theme.textSecondary} tick={{ fontSize: 11, fill: theme.textSecondary }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme.panelBg,
                        border: `1px solid ${theme.border}`,
                        borderRadius: '4px',
                        color: theme.textPrimary,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke={theme.textPrimary}
                      isAnimationActive={true}
                      animationDuration={300}
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={styles.chartPlaceholder}>
                  Play games to see learning curve
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={styles.controls}>
          <button
            style={{
              ...styles.controlButton,
              backgroundColor: isTraining ? theme.cellBg : theme.cellBg,
              opacity: isTraining ? 0.8 : 1,
            }}
            onClick={() => setIsTraining(!isTraining)}
          >
            {isTraining ? 'Pause Training' : 'Auto-Train MENACE'}
          </button>
          <div style={styles.speedControl}>
            <span>Speed:</span>
            <input
              type="range"
              className="speed-slider"
              min="1"
              max="100"
              value={trainingSpeed}
              onChange={(e) => setTrainingSpeed(parseInt(e.target.value))}
              style={styles.speedSlider}
            />
            <span>{trainingSpeed}x</span>
          </div>
          <button
            style={{ ...styles.controlButton, ...styles.controlButtonDanger }}
            onClick={() => setShowResetModal(true)}
          >
            Reset MENACE
          </button>
        </div>

        <div style={styles.footer}>
          MENACE learns from every game. The more it plays, the smarter it gets.
        </div>
      </div>

      {showResetModal && (
        <div style={styles.modalOverlay} onClick={() => setShowResetModal(false)}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalTitle}>Reset MENACE?</div>
            <div style={styles.modalButtons}>
              <button
                style={styles.controlButton}
                onClick={() => setShowResetModal(false)}
              >
                Cancel
              </button>
              <button
                style={{ ...styles.controlButton, ...styles.controlButtonDanger }}
                onClick={resetMenace}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
