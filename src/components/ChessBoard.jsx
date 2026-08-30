import Box from '@mui/material/Box';
import Piece from './Piece';
import { FILES, findKing, squareName } from '../chess/engine';

const LIGHT = '#EBECD0';
const DARK = '#739552';

export default function ChessBoard({
  state,
  status,
  selected,
  targets,
  flipped,
  onSquareClick,
}) {
  const rows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
  const cols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];

  const last = state.lastMove;
  const mated = status.over && status.reason === 'checkmate';
  const checkedKing = status.check ? findKing(state.board, state.turn) : null;
  const targetMap = new Map(targets.map((m) => [`${m.to[0]},${m.to[1]}`, m]));

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 640,
        aspectRatio: '1 / 1',
        display: 'grid',
        gridTemplateColumns: 'repeat(8, 1fr)',
        gridTemplateRows: 'repeat(8, 1fr)',
        borderRadius: 2,
        overflow: 'hidden',
        boxShadow: '0 18px 50px rgba(0,0,0,0.45)',
        border: '4px solid #46311F',
      }}
    >
      {rows.map((r) =>
        cols.map((c) => {
          const isLight = (r + c) % 2 === 0;
          const piece = state.board[r][c];
          const isSelected = selected && selected[0] === r && selected[1] === c;
          const move = targetMap.get(`${r},${c}`);
          const isLastMove =
            last && ((last.from[0] === r && last.from[1] === c) || (last.to[0] === r && last.to[1] === c));
          const isChecked = checkedKing && checkedKing[0] === r && checkedKing[1] === c;
          const isCapture = Boolean(move && (move.captured || move.enPassant));

          return (
            <Box
              key={`${r}-${c}`}
              onClick={() => onSquareClick(r, c)}
              role="button"
              aria-label={squareName(r, c)}
              sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: isLight ? LIGHT : DARK,
                cursor: piece || move ? 'pointer' : 'default',
                transition: 'background-color 120ms ease',
                '&:hover': { filter: move || piece ? 'brightness(1.06)' : 'none' },
              }}
            >
              {isLastMove && (
                <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(255, 214, 61, 0.42)' }} />
              )}
              {isSelected && (
                <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(255, 235, 59, 0.55)' }} />
              )}
              {/* 체크는 붉은 번짐, 체크메이트는 진한 적색 + 링으로 확실히 구분 */}
              {isChecked && !mated && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'radial-gradient(circle, rgba(255,60,40,0.95) 0%, rgba(255,60,40,0.55) 45%, rgba(255,60,40,0) 72%)',
                  }}
                />
              )}
              {isChecked && mated && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    bgcolor: 'rgba(176, 0, 16, 0.92)',
                    boxShadow: 'inset 0 0 0 4px #FFD400',
                    animation: 'mateFlash 1.1s ease-in-out infinite',
                    '@keyframes mateFlash': {
                      '0%, 100%': { opacity: 1 },
                      '50%': { opacity: 0.62 },
                    },
                  }}
                />
              )}

              {/* 파일/랭크 좌표 표기 */}
              {c === (flipped ? 7 : 0) && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 2,
                    left: 4,
                    fontSize: 'clamp(8px, 1.4vw, 12px)',
                    fontWeight: 700,
                    color: isLight ? DARK : LIGHT,
                    opacity: 0.9,
                  }}
                >
                  {8 - r}
                </Box>
              )}
              {r === (flipped ? 0 : 7) && (
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: 1,
                    right: 4,
                    fontSize: 'clamp(8px, 1.4vw, 12px)',
                    fontWeight: 700,
                    color: isLight ? DARK : LIGHT,
                    opacity: 0.9,
                  }}
                >
                  {FILES[c]}
                </Box>
              )}

              <Piece piece={piece} size="clamp(26px, 6.2vw, 56px)" />

              {move && !isCapture && (
                <Box
                  sx={{
                    position: 'absolute',
                    width: '30%',
                    height: '30%',
                    borderRadius: '50%',
                    bgcolor: 'rgba(20, 20, 20, 0.28)',
                  }}
                />
              )}
              {move && isCapture && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: '6%',
                    borderRadius: '50%',
                    border: '5px solid rgba(20, 20, 20, 0.3)',
                  }}
                />
              )}
            </Box>
          );
        }),
      )}
    </Box>
  );
}
