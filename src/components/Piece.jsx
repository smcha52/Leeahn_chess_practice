import Box from '@mui/material/Box';

// 유니코드 체스 글리프(모두 채워진 형태)를 쓰고, 색은 채움/외곽선으로 구분한다.
const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };

const STYLE = {
  w: { color: '#FFFFFF', stroke: '#3A3733' },
  b: { color: '#25231F', stroke: '#0C0B09' },
};

export default function Piece({ piece, size = '1em', dragging = false }) {
  if (!piece) return null;
  const { color, stroke } = STYLE[piece[0]];

  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        fontSize: size,
        lineHeight: 1,
        color,
        WebkitTextStrokeWidth: '1.1px',
        WebkitTextStrokeColor: stroke,
        filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.35))',
        userSelect: 'none',
        pointerEvents: 'none',
        transform: dragging ? 'scale(1.08)' : 'none',
        transition: 'transform 120ms ease',
      }}
    >
      {GLYPHS[piece[1]]}
    </Box>
  );
}
