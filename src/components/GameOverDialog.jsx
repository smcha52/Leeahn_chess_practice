import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

const REASON_TEXT = {
  checkmate: '체크메이트',
  stalemate: '스테일메이트 — 둘 수 있는 수가 없습니다',
  fiftyMove: '50수 규칙 — 무승부',
  repetition: '동형 반복 3회 — 무승부',
  material: '기물 부족 — 무승부',
};

export default function GameOverDialog({ open, status, onRestart, onClose }) {
  const winner = status.winner === 'w' ? '백(White)' : status.winner === 'b' ? '흑(Black)' : null;
  const headline = winner ? `${winner} 승리!` : '무승부';

  // 배경 터치/ESC 로는 닫히지 않게 한다 (모바일에서 실수로 닫혀 결과를 놓치는 문제 방지)
  const handleClose = (_event, reason) => {
    if (reason === 'backdropClick') return;
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} disableEscapeKeyDown maxWidth="xs" fullWidth>
      <DialogTitle sx={{ textAlign: 'center', pt: 3 }}>
        <Typography component="span" variant="h5" sx={{ fontWeight: 800 }}>
          {headline}
        </Typography>
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ textAlign: 'center', mb: 1 }}>
          {REASON_TEXT[status.reason] ?? '게임 종료'}
        </DialogContentText>
        <DialogContentText sx={{ textAlign: 'center', fontWeight: 600, color: 'text.primary' }}>
          다시 플레이 하시겠습니까?
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', pb: 3, gap: 1 }}>
        <Button onClick={onClose} color="inherit">
          아니요, 보드 보기
        </Button>
        <Button onClick={onRestart} variant="contained" size="large">
          네, 다시 플레이
        </Button>
      </DialogActions>
    </Dialog>
  );
}
