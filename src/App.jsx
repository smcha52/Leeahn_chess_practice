import { useMemo, useState } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import UndoIcon from '@mui/icons-material/Undo';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import SwapVertIcon from '@mui/icons-material/SwapVert';

import ChessBoard from './components/ChessBoard';
import MoveHistory from './components/MoveHistory';
import CapturedTray from './components/CapturedTray';
import PromotionDialog from './components/PromotionDialog';
import GameOverDialog from './components/GameOverDialog';
import {
  createInitialState,
  applyMove,
  legalMoves,
  getStatus,
  toSan,
  sameSquare,
} from './chess/engine';

const theme = createTheme({
  palette: {
    mode: 'dark',
    background: { default: '#1B1A17', paper: '#26241F' },
    primary: { main: '#8FBC5A' },
    text: { primary: '#F2F0E8', secondary: '#A8A49A' },
  },
  typography: {
    fontFamily: '"Pretendard", "Noto Sans KR", system-ui, -apple-system, sans-serif',
  },
  shape: { borderRadius: 10 },
});

const REASON_LABEL = {
  checkmate: '체크메이트',
  stalemate: '스테일메이트',
  fiftyMove: '50수 규칙',
  repetition: '3회 반복',
  material: '기물 부족',
};

const INITIAL_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// 보드에 남은 기물을 초기 구성과 비교해 잡힌 기물 목록을 만든다
function computeCaptured(board) {
  const alive = { w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 } };
  for (const row of board) {
    for (const piece of row) {
      if (piece) alive[piece[0]][piece[1]] += 1;
    }
  }

  const result = { w: [], b: [] };
  for (const color of ['w', 'b']) {
    for (const type of ['q', 'r', 'b', 'n', 'p']) {
      // 프로모션으로 기물이 늘어난 경우 음수가 되지 않도록 보정
      const lost = Math.max(0, INITIAL_COUNT[type] - alive[color][type]);
      for (let i = 0; i < lost; i += 1) result[color].push(`${color}${type}`);
    }
  }
  return result;
}

const score = (pieces) => pieces.reduce((sum, p) => sum + VALUE[p[1]], 0);

export default function App() {
  const [history, setHistory] = useState(() => [createInitialState()]);
  const [sanList, setSanList] = useState([]);
  const [selected, setSelected] = useState(null);
  const [pending, setPending] = useState(null); // 프로모션 선택 대기 {moves, color}
  const [flipped, setFlipped] = useState(false);
  const [overOpen, setOverOpen] = useState(false);

  const state = history[history.length - 1];
  const status = useMemo(() => getStatus(state), [state]);
  const captured = useMemo(() => computeCaptured(state.board), [state.board]);

  const targets = useMemo(
    () => (selected ? legalMoves(state, selected) : []),
    [state, selected],
  );

  const commit = (move) => {
    const next = applyMove(state, move);
    setSanList((prev) => [...prev, toSan(state, move)]);
    setHistory((prev) => [...prev, next]);
    setSelected(null);
    setPending(null);
    // 수를 둔 그 자리에서 종료를 판정해 다이얼로그를 연다 (effect 로 미루지 않는다)
    if (getStatus(next).over) setOverOpen(true);
  };

  const handleSquareClick = (r, c) => {
    if (status.over || pending) return;

    const piece = state.board[r][c];

    if (selected) {
      const matches = targets.filter((m) => sameSquare(m.to, [r, c]));
      if (matches.length > 1 && matches[0].promotion) {
        setPending({ moves: matches, color: state.turn });
        return;
      }
      if (matches.length === 1) {
        commit(matches[0]);
        return;
      }
      if (sameSquare(selected, [r, c])) {
        setSelected(null);
        return;
      }
    }

    setSelected(piece && piece[0] === state.turn ? [r, c] : null);
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    setHistory((prev) => prev.slice(0, -1));
    setSanList((prev) => prev.slice(0, -1));
    setSelected(null);
    setPending(null);
    setOverOpen(false);
  };

  const handleRestart = () => {
    setHistory([createInitialState()]);
    setSanList([]);
    setSelected(null);
    setPending(null);
    setOverOpen(false);
  };

  const turnLabel = state.turn === 'w' ? '백(White)' : '흑(Black)';
  const whiteScore = score(captured.b) - score(captured.w);
  const winnerLabel =
    status.winner === 'w' ? '백(White)' : status.winner === 'b' ? '흑(Black)' : null;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          justifyContent: 'center',
          p: { xs: 2, md: 4 },
          background: 'radial-gradient(circle at 50% 0%, #2A2822 0%, #16150F 70%)',
        }}
      >
        <Stack spacing={3} sx={{ width: '100%', maxWidth: 1080 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: -0.5 }}>
              리안 체스
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              2인용 로컬 대국 · 캐슬링 · 앙파상 · 프로모션 · 무승부 규칙 모두 지원
            </Typography>
          </Box>

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={3}
            alignItems={{ xs: 'center', md: 'flex-start' }}
          >
            <Stack spacing={1} sx={{ width: '100%', maxWidth: 640 }}>
              {/* 상태바: 보드 바로 위에 두어 모바일에서도 항상 보이게 한다 */}
              <Paper
                elevation={0}
                sx={{
                  px: 2,
                  py: 1.25,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  border: '1px solid',
                  borderColor: status.over ? '#B00010' : 'rgba(255,255,255,0.08)',
                  bgcolor: status.over ? 'rgba(176,0,16,0.18)' : undefined,
                }}
              >
                {!status.over && (
                  <Box
                    sx={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      flexShrink: 0,
                      bgcolor: state.turn === 'w' ? '#FFFFFF' : '#25231F',
                      border: '2px solid #8FBC5A',
                    }}
                  />
                )}
                <Typography sx={{ fontWeight: 800 }}>
                  {status.over
                    ? `${REASON_LABEL[status.reason]} · ${winnerLabel ? `${winnerLabel} 승리!` : '무승부'}`
                    : `${turnLabel} 차례`}
                </Typography>
                {status.check && !status.over && (
                  <Chip label="체크!" color="error" size="small" sx={{ fontWeight: 700 }} />
                )}
              </Paper>

              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  {flipped ? '백(White)' : '흑(Black)'}
                </Typography>
                <CapturedTray
                  pieces={flipped ? captured.b : captured.w}
                  advantage={flipped ? Math.max(0, whiteScore) : Math.max(0, -whiteScore)}
                />
              </Stack>

              <Box sx={{ position: 'relative', width: '100%' }}>
                <ChessBoard
                  state={state}
                  status={status}
                  selected={selected}
                  targets={targets}
                  flipped={flipped}
                  onSquareClick={handleSquareClick}
                />

                {/* 다이얼로그를 닫아도 남는 결과 카드 — 종료 사실을 놓칠 수 없게 한다 */}
                {status.over && (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      p: 2,
                      pointerEvents: 'none',
                    }}
                  >
                    <Paper
                      elevation={8}
                      sx={{
                        pointerEvents: 'auto',
                        px: 3,
                        py: 2.5,
                        maxWidth: '92%',
                        textAlign: 'center',
                        bgcolor: 'rgba(18,17,14,0.96)',
                        border: '2px solid #B00010',
                      }}
                    >
                      <Typography variant="h5" sx={{ fontWeight: 900 }}>
                        {REASON_LABEL[status.reason]}
                      </Typography>
                      <Typography sx={{ fontWeight: 700, color: 'primary.main', mt: 0.5, mb: 2 }}>
                        {winnerLabel ? `${winnerLabel} 승리!` : '무승부'}
                      </Typography>
                      <Stack spacing={1}>
                        <Button
                          variant="contained"
                          startIcon={<RestartAltIcon />}
                          onClick={handleRestart}
                        >
                          다시 플레이
                        </Button>
                        <Button
                          size="small"
                          color="inherit"
                          startIcon={<UndoIcon />}
                          onClick={handleUndo}
                        >
                          한 수 무르기
                        </Button>
                      </Stack>
                    </Paper>
                  </Box>
                )}
              </Box>

              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  {flipped ? '흑(Black)' : '백(White)'}
                </Typography>
                <CapturedTray
                  pieces={flipped ? captured.w : captured.b}
                  advantage={flipped ? Math.max(0, -whiteScore) : Math.max(0, whiteScore)}
                />
              </Stack>
            </Stack>

            <Paper
              elevation={0}
              sx={{
                width: { xs: '100%', md: 340 },
                p: 2.5,
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <Stack spacing={2}>
                <Box>
                  <Typography variant="overline" sx={{ color: 'text.secondary' }}>
                    기보
                  </Typography>
                  <MoveHistory moves={sanList} />
                </Box>

                <Stack spacing={1}>
                  <Button
                    variant="outlined"
                    startIcon={<UndoIcon />}
                    onClick={handleUndo}
                    disabled={history.length <= 1}
                  >
                    한 수 무르기
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<SwapVertIcon />}
                    onClick={() => setFlipped((v) => !v)}
                  >
                    보드 뒤집기
                  </Button>
                  <Button variant="contained" startIcon={<RestartAltIcon />} onClick={handleRestart}>
                    새 게임
                  </Button>
                </Stack>

                <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
                  기물을 클릭하면 둘 수 있는 칸이 표시됩니다. 캐슬링은 킹을 두 칸 옆으로,
                  앙파상은 대각선 빈 칸으로 폰을 옮기면 됩니다.
                </Typography>
              </Stack>
            </Paper>
          </Stack>
        </Stack>
      </Box>

      <PromotionDialog
        open={Boolean(pending)}
        color={pending?.color ?? 'w'}
        onSelect={(type) => {
          const move = pending.moves.find((m) => m.promotion === type);
          if (move) commit(move);
        }}
        onCancel={() => setPending(null)}
      />

      <GameOverDialog
        open={overOpen && status.over}
        status={status}
        onRestart={handleRestart}
        onClose={() => setOverOpen(false)}
      />
    </ThemeProvider>
  );
}
