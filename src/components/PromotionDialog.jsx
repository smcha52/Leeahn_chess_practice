import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import Piece from './Piece';

const CHOICES = [
  { type: 'q', label: '퀸' },
  { type: 'r', label: '룩' },
  { type: 'b', label: '비숍' },
  { type: 'n', label: '나이트' },
];

export default function PromotionDialog({ open, color, onSelect, onCancel }) {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle sx={{ pb: 1 }}>승진할 기물을 선택하세요</DialogTitle>
      <DialogContent sx={{ pb: 3 }}>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          {CHOICES.map(({ type, label }) => (
            <ButtonBase
              key={type}
              onClick={() => onSelect(type)}
              sx={{
                flexDirection: 'column',
                gap: 0.5,
                p: 1.5,
                borderRadius: 2,
                bgcolor: '#EBECD0',
                border: '2px solid transparent',
                transition: 'all 120ms ease',
                '&:hover': { borderColor: '#739552', transform: 'translateY(-2px)' },
              }}
            >
              <Piece piece={`${color}${type}`} size="44px" />
              <Typography variant="caption" sx={{ color: '#3A3733', fontWeight: 700 }}>
                {label}
              </Typography>
            </ButtonBase>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
