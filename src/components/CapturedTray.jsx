import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Piece from './Piece';

const ORDER = ['q', 'r', 'b', 'n', 'p'];

export default function CapturedTray({ pieces, advantage }) {
  const sorted = [...pieces].sort(
    (a, b) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1]),
  );

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, minHeight: 26, flexWrap: 'wrap' }}>
      {sorted.map((p, i) => (
        <Piece key={`${p}-${i}`} piece={p} size="20px" />
      ))}
      {advantage > 0 && (
        <Typography variant="caption" sx={{ ml: 0.5, color: 'text.secondary', fontWeight: 700 }}>
          +{advantage}
        </Typography>
      )}
    </Box>
  );
}
