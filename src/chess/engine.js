// 체스 규칙 엔진 (캐슬링 / 앙파상 / 프로모션 / 무승부 규칙 포함)
// 보드 표현: board[row][col], row 0 = 8랭크, col 0 = a파일
// 기물 표현: 2글자 문자열. 'wk' = 백 킹, 'bp' = 흑 폰. 빈 칸은 null.

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const KNIGHT_DIRS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const QUEEN_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];

const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const opponent = (color) => (color === 'w' ? 'b' : 'w');
const cloneBoard = (board) => board.map((row) => row.slice());

export const squareName = (r, c) => `${FILES[c]}${8 - r}`;
export const sameSquare = (a, b) => a[0] === b[0] && a[1] === b[1];

export function createInitialState() {
  const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c += 1) {
    board[0][c] = `b${back[c]}`;
    board[1][c] = 'bp';
    board[6][c] = 'wp';
    board[7][c] = `w${back[c]}`;
  }

  const state = {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    ep: null, // 앙파상으로 잡을 수 있는 목표 칸 [row, col]
    halfmove: 0, // 50수 규칙 카운터 (반수)
    fullmove: 1,
    repetition: {},
    lastMove: null,
  };
  state.repetition[positionKey(state)] = 1;
  return state;
}

function positionKey(state) {
  const pieces = state.board.map((row) => row.map((p) => p || '.').join('')).join('');
  const cast = `${state.castling.wK ? 'K' : ''}${state.castling.wQ ? 'Q' : ''}` +
    `${state.castling.bK ? 'k' : ''}${state.castling.bQ ? 'q' : ''}` || '-';
  const ep = state.ep ? FILES[state.ep[1]] : '-';
  return `${pieces}|${state.turn}|${cast}|${ep}`;
}

export function findKing(board, color) {
  const target = `${color}k`;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (board[r][c] === target) return [r, c];
    }
  }
  return null;
}

// (r, c) 칸이 by 색에게 공격받고 있는지 판정
export function isAttacked(board, r, c, by) {
  // 폰: 백 폰은 위로(행 감소) 잡으므로, 공격자는 r+1 행에 있다
  const pawnRow = r + (by === 'w' ? 1 : -1);
  for (const dc of [-1, 1]) {
    if (inside(pawnRow, c + dc) && board[pawnRow][c + dc] === `${by}p`) return true;
  }

  for (const [dr, dc] of KNIGHT_DIRS) {
    if (inside(r + dr, c + dc) && board[r + dr][c + dc] === `${by}n`) return true;
  }

  for (const [dr, dc] of QUEEN_DIRS) {
    if (inside(r + dr, c + dc) && board[r + dr][c + dc] === `${by}k`) return true;
  }

  const slide = (dirs, types) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr;
      let cc = c + dc;
      while (inside(rr, cc)) {
        const p = board[rr][cc];
        if (p) {
          if (p[0] === by && types.includes(p[1])) return true;
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
    return false;
  };

  if (slide(BISHOP_DIRS, ['b', 'q'])) return true;
  if (slide(ROOK_DIRS, ['r', 'q'])) return true;
  return false;
}

export function isInCheck(state, color = state.turn) {
  const king = findKing(state.board, color);
  if (!king) return false;
  return isAttacked(state.board, king[0], king[1], opponent(color));
}

// 킹 안전성을 고려하지 않은 이동 후보
function pseudoMoves(state, r, c) {
  const { board } = state;
  const piece = board[r][c];
  if (!piece) return [];

  const color = piece[0];
  const type = piece[1];
  const moves = [];
  const add = (tr, tc, extra = {}) => {
    moves.push({ from: [r, c], to: [tr, tc], piece, captured: board[tr][tc], ...extra });
  };

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;
    const one = r + dir;

    if (inside(one, c) && !board[one][c]) {
      if (one === promoRow) {
        for (const q of ['q', 'r', 'b', 'n']) add(one, c, { promotion: q });
      } else {
        add(one, c);
        const two = r + dir * 2;
        if (r === startRow && !board[two][c]) add(two, c, { double: true });
      }
    }

    for (const dc of [-1, 1]) {
      const tr = one;
      const tc = c + dc;
      if (!inside(tr, tc)) continue;
      const target = board[tr][tc];
      if (target && target[0] !== color) {
        if (tr === promoRow) {
          for (const q of ['q', 'r', 'b', 'n']) add(tr, tc, { promotion: q });
        } else {
          add(tr, tc);
        }
      } else if (!target && state.ep && state.ep[0] === tr && state.ep[1] === tc) {
        // 앙파상: 잡히는 폰은 목적지가 아니라 시작 행에 있다
        moves.push({
          from: [r, c],
          to: [tr, tc],
          piece,
          captured: `${opponent(color)}p`,
          enPassant: true,
        });
      }
    }
    return moves;
  }

  if (type === 'n' || type === 'k') {
    const dirs = type === 'n' ? KNIGHT_DIRS : QUEEN_DIRS;
    for (const [dr, dc] of dirs) {
      const tr = r + dr;
      const tc = c + dc;
      if (!inside(tr, tc)) continue;
      const target = board[tr][tc];
      if (target && target[0] === color) continue;
      add(tr, tc);
    }

    if (type === 'k') moves.push(...castlingMoves(state, color));
    return moves;
  }

  const dirs = type === 'b' ? BISHOP_DIRS : type === 'r' ? ROOK_DIRS : QUEEN_DIRS;
  for (const [dr, dc] of dirs) {
    let rr = r + dr;
    let cc = c + dc;
    while (inside(rr, cc)) {
      const target = board[rr][cc];
      if (target && target[0] === color) break;
      add(rr, cc);
      if (target) break;
      rr += dr;
      cc += dc;
    }
  }
  return moves;
}

// 캐슬링: 권리 유지 + 사이 칸 비어있음 + 킹이 지나는 칸이 공격받지 않음
function castlingMoves(state, color) {
  const { board, castling } = state;
  const row = color === 'w' ? 7 : 0;
  const foe = opponent(color);
  const moves = [];

  if (board[row][4] !== `${color}k`) return moves;
  if (isAttacked(board, row, 4, foe)) return moves;

  const kingSide = color === 'w' ? castling.wK : castling.bK;
  if (
    kingSide &&
    board[row][7] === `${color}r` &&
    !board[row][5] && !board[row][6] &&
    !isAttacked(board, row, 5, foe) &&
    !isAttacked(board, row, 6, foe)
  ) {
    moves.push({ from: [row, 4], to: [row, 6], piece: `${color}k`, captured: null, castle: 'k' });
  }

  const queenSide = color === 'w' ? castling.wQ : castling.bQ;
  if (
    queenSide &&
    board[row][0] === `${color}r` &&
    !board[row][1] && !board[row][2] && !board[row][3] &&
    !isAttacked(board, row, 3, foe) &&
    !isAttacked(board, row, 2, foe)
  ) {
    moves.push({ from: [row, 4], to: [row, 2], piece: `${color}k`, captured: null, castle: 'q' });
  }

  return moves;
}

export function applyMove(state, move) {
  const board = cloneBoard(state.board);
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  const color = move.piece[0];
  const type = move.piece[1];

  board[fr][fc] = null;
  if (move.enPassant) board[fr][tc] = null;
  board[tr][tc] = move.promotion ? `${color}${move.promotion}` : move.piece;

  if (move.castle === 'k') {
    board[tr][5] = board[tr][7];
    board[tr][7] = null;
  } else if (move.castle === 'q') {
    board[tr][3] = board[tr][0];
    board[tr][0] = null;
  }

  const castling = { ...state.castling };
  if (type === 'k') {
    if (color === 'w') { castling.wK = false; castling.wQ = false; }
    else { castling.bK = false; castling.bQ = false; }
  }
  if (type === 'r') {
    if (color === 'w' && fr === 7) {
      if (fc === 0) castling.wQ = false;
      if (fc === 7) castling.wK = false;
    }
    if (color === 'b' && fr === 0) {
      if (fc === 0) castling.bQ = false;
      if (fc === 7) castling.bK = false;
    }
  }
  // 룩이 잡히면 해당 방향 캐슬링 권리도 소멸
  if (tr === 7 && tc === 0) castling.wQ = false;
  if (tr === 7 && tc === 7) castling.wK = false;
  if (tr === 0 && tc === 0) castling.bQ = false;
  if (tr === 0 && tc === 7) castling.bK = false;

  const next = {
    board,
    turn: opponent(color),
    castling,
    ep: move.double ? [(fr + tr) / 2, fc] : null,
    halfmove: type === 'p' || move.captured ? 0 : state.halfmove + 1,
    fullmove: color === 'b' ? state.fullmove + 1 : state.fullmove,
    repetition: { ...state.repetition },
    lastMove: move,
  };

  const key = positionKey(next);
  next.repetition[key] = (next.repetition[key] || 0) + 1;
  return next;
}

// 실제로 둘 수 있는 수. from 을 주면 해당 기물의 수만 반환
export function legalMoves(state, from = null) {
  const result = [];
  const cells = [];

  if (from) {
    cells.push(from);
  } else {
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) cells.push([r, c]);
    }
  }

  for (const [r, c] of cells) {
    const piece = state.board[r][c];
    if (!piece || piece[0] !== state.turn) continue;
    for (const move of pseudoMoves(state, r, c)) {
      const after = applyMove(state, move);
      const king = findKing(after.board, state.turn);
      if (king && isAttacked(after.board, king[0], king[1], opponent(state.turn))) continue;
      result.push(move);
    }
  }
  return result;
}

function hasInsufficientMaterial(board) {
  const minors = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p || p[1] === 'k') continue;
      if (p[1] === 'p' || p[1] === 'r' || p[1] === 'q') return false;
      minors.push({ piece: p, dark: (r + c) % 2 === 1 });
    }
  }
  if (minors.length <= 1) return true; // K vs K, K+마이너 vs K
  if (minors.length === 2) {
    const [a, b] = minors;
    // 같은 색 칸의 비숍끼리는 메이트 불가
    return a.piece[1] === 'b' && b.piece[1] === 'b' && a.dark === b.dark;
  }
  return false;
}

export function getStatus(state) {
  const moves = legalMoves(state);
  const check = isInCheck(state);

  if (moves.length === 0) {
    if (check) {
      return { over: true, check: true, reason: 'checkmate', winner: opponent(state.turn) };
    }
    return { over: true, check: false, reason: 'stalemate', winner: null };
  }

  if (state.halfmove >= 100) {
    return { over: true, check, reason: 'fiftyMove', winner: null, moves };
  }
  if (Object.values(state.repetition).some((n) => n >= 3)) {
    return { over: true, check, reason: 'repetition', winner: null, moves };
  }
  if (hasInsufficientMaterial(state.board)) {
    return { over: true, check, reason: 'material', winner: null, moves };
  }

  return { over: false, check, reason: null, winner: null, moves };
}

// 대수 기보(SAN) 생성. state 는 수를 두기 직전 상태
export function toSan(state, move) {
  let san;

  if (move.castle === 'k') {
    san = 'O-O';
  } else if (move.castle === 'q') {
    san = 'O-O-O';
  } else {
    const type = move.piece[1];
    const dest = squareName(move.to[0], move.to[1]);

    if (type === 'p') {
      san = move.captured ? `${FILES[move.from[1]]}x${dest}` : dest;
      if (move.promotion) san += `=${move.promotion.toUpperCase()}`;
    } else {
      const rivals = legalMoves(state).filter(
        (m) =>
          m.piece === move.piece &&
          sameSquare(m.to, move.to) &&
          !sameSquare(m.from, move.from),
      );
      let disambig = '';
      if (rivals.length > 0) {
        const sameFile = rivals.some((m) => m.from[1] === move.from[1]);
        const sameRank = rivals.some((m) => m.from[0] === move.from[0]);
        if (!sameFile) disambig = FILES[move.from[1]];
        else if (!sameRank) disambig = String(8 - move.from[0]);
        else disambig = squareName(move.from[0], move.from[1]);
      }
      san = `${type.toUpperCase()}${disambig}${move.captured ? 'x' : ''}${dest}`;
    }
  }

  const after = applyMove(state, move);
  if (isInCheck(after)) {
    san += legalMoves(after).length === 0 ? '#' : '+';
  }
  return san;
}
