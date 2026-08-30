import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export default function MoveHistory({ moves }) {
  const listRef = useRef(null);

  // scrollIntoView 는 페이지 전체를 스크롤시켜 보드가 밀리므로 컨테이너만 스크롤한다
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [moves.length]);

  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ no: i / 2 + 1, white: moves[i], black: moves[i + 1] });
  }

  return (
    <Box
      ref={listRef}
      sx={{
        height: 240,
        overflowY: 'auto',
        borderRadius: 1.5,
        bgcolor: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        px: 1,
        py: 0.5,
      }}
    >
      {pairs.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', p: 1 }}>
          아직 둔 수가 없습니다.
        </Typography>
      )}

      {pairs.map((p) => (
        <Box
          key={p.no}
          sx={{
            display: 'grid',
            gridTemplateColumns: '38px 1fr 1fr',
            alignItems: 'center',
            py: 0.35,
            fontVariantNumeric: 'tabular-nums',
            borderBottom: '1px solid rgba(255,255,255,0.04)',
          }}
        >
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {p.no}.
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {p.white ?? ''}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {p.black ?? ''}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
