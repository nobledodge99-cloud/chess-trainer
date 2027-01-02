// Built-in openings.
const STARTERS = [
 {
  "name": "Italian Game (White)",
  "color": "w",
  "desc": "Quick development with the bishop aimed at f7, then a calm build-up.",
  "thumb": 5,
  "pgn": "1. e4 e5 2. Nf3 {Develops and attacks e5.} Nc6 3. Bc4 {Aims at f7.} Bc5 (3... Nf6 4. d3 {The quiet, solid setup.} Bc5 5. c3) 4. c3 {Prepares d4.} Nf6 5. d3 d6 6. O-O O-O"
 },
 {
  "name": "Queen's Gambit (White)",
  "color": "w",
  "desc": "Offer the c-pawn to take control of the center.",
  "thumb": 3,
  "pgn": "1. d4 d5 2. c4 {Offers a wing pawn for central control.} e6 (2... dxc4 3. e3 b5 4. a4 c6 5. axb5 cxb5 6. Qf3 {Wins material.}) (2... c6 3. Nf3 Nf6 4. Nc3) 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3"
 },
 {
  "name": "King's Gambit (White)",
  "color": "w",
  "desc": "Give up the f-pawn early for a fast, sharp attack.",
  "thumb": 3,
  "pgn": "1. e4 e5 2. f4 {Gives a pawn to open the f-file.} exf4 (2... Bc5 3. Nf3 {Stops ...Qh4+.} d6) 3. Nf3 g5 4. h4 g4 5. Ne5"
 },
 {
  "name": "Sicilian Najdorf (Black)",
  "color": "b",
  "desc": "A fighting reply to 1.e4 with ...a6 and counterplay.",
  "thumb": 10,
  "pgn": "1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 {The Najdorf move, controlling b5.} 6. Be3 (6. Bg5 e6 7. f4 Be7) e5 7. Nb3 Be6"
 },
 {
  "name": "Stafford Gambit (Black)",
  "color": "b",
  "desc": "Trade a pawn for quick development and nasty traps.",
  "thumb": 6,
  "pgn": "1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 {The gambit: a pawn for fast development. Objectively dubious, but full of traps.} 4. Nxc6 dxc6 5. d3 (5. Nc3 {Most natural developing move.} Bc5 6. Bc4 (6. h3 Qe7) (6. d3 Ng4 7. Be3 Nxe3 8. fxe3 Bxe3) Ng4 7. O-O Qh4 8. h3 Nxf2) (5. e5 {White kicks the knight.} Ne4 6. d3 (6. d4 Qh4 7. g3 Nxg3 8. fxg3 Qe4+) Bc5 7. dxe4 Bxf2+ 8. Ke2 Bg4+ 9. Kxf2 Qxd1) Bc5 6. Bg5 (6. Be2 h5 7. c3 (7. O-O Ng4 8. h3 Qd6 9. hxg4 hxg4 {Threatens ...Qh2 mate.}) Ng4) Nxe4 {The trap.} 7. Bxd8 (7. dxe4 Bxf2+ 8. Kxf2 Qxd1 {Black wins the queen.}) Bxf2+ 8. Ke2 Bg4#"
 },
 {
  "name": "Scholar's Mate (White)",
  "color": "w",
  "desc": "Queen and bishop go straight for f7, with a plan B if Black sees it.",
  "thumb": 5,
  "pgn": "1. e4 e5 (1... c5 {Sicilian: no quick mate here, so just develop.} 2. Bc4 e6 3. Nf3) 2. Bc4 Nc6 (2... Bc5 3. Qh5 Qe7 (3... g6 4. Qxe5+ Qe7 5. Qxh8 {Wins a rook.}) 4. Nf3) (2... Nf6 {Black develops first. No quick mate, so build up.} 3. d3 Nc6 4. Nf3) (2... d6 3. Qf3 Nc6 4. Qxf7#) 3. Qh5 {Threatens Qxf7 mate.} Nf6 (3... g6 4. Qf3 {Threatens f7 again.} Nf6 5. Ne2 Bg7 6. Nbc3) (3... d6 4. Qxf7#) (3... Qe7 {Black guards f7. Stop attacking and develop.} 4. Nc3 Nf6 5. Qd1) 4. Qxf7# {Only works if Black misses the threat.}"
 },
 {
  "name": "Traxler Counterattack (Black)",
  "color": "b",
  "desc": "Ignore the threat on f7 and hit back at f2.",
  "thumb": 8,
  "pgn": "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Bc5 {The Traxler: ignore the threat on f7 and counterattack f2.} 5. Nxf7 (5. Bxf7+ {The safest reply for White.} Ke7 6. Bb3 (6. Bd5 Rf8) Rf8) (5. d4 {White blocks the bishop.} d5 6. dxc5 (6. Bxd5 Nxd4) (6. exd5 Nxd4) dxc4) Bxf2+ 6. Kxf2 (6. Kf1 Qe7 7. Nxh8 d5 8. exd5 Nd4) Nxe4+ 7. Kg1 (7. Ke3 Qh4 8. g3 Nxg3 9. hxg3 Qd4+) (7. Kf1 Qh4 8. Qf3 Nd4) (7. Ke2 Nd4+ 8. Kd3 Nf2+) Qh4 8. g3 Nxg3 9. hxg3 (9. Nxh8 Nd4) Qxg3+ 10. Kf1 Rf8"
 },
 {
  "name": "Caro-Kann Defense (Black)",
  "color": "b",
  "desc": "A solid answer to 1.e4 that keeps the bishop free.",
  "thumb": 4,
  "pgn": "1. e4 c6 {Supports ...d5 without blocking the light-squared bishop.} 2. d4 (2. Nc3 {Two Knights.} d5 3. Nf3 Bg4 4. h3 Bxf3 5. Qxf3 e6) d5 3. Nc3 {Classical.} (3. e5 {Advance.} Bf5 4. Nf3 (4. Nc3 e6 5. g4 Bg6 6. Nge2 c5) (4. h4 h5 5. c4 e6) e6 5. Be2 c5 6. Be3 cxd4 7. Nxd4 Ne7) (3. exd5 {Exchange.} cxd5 4. Bd3 (4. c4 {Panov Attack.} Nf6 5. Nc3 e6 6. Nf3 Be7) Nc6 5. c3 Nf6 6. Bf4 Bg4) (3. f3 {Fantasy.} e6 4. Nc3 Bb4) dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 (6. Nf3 Nd7) h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6"
 },
 {
  "name": "Danish Gambit (White)",
  "color": "w",
  "desc": "Give up two pawns to aim both bishops at Black's king.",
  "thumb": 5,
  "pgn": "1. e4 e5 2. d4 exd4 3. c3 {Offer a second pawn to open lines for your bishops.} dxc3 (3... d5 {Black declines by striking back.} 4. exd5 Qxd5 5. cxd4 Nc6 6. Nf3 Bg4 7. Be2 Bb4+ 8. Nc3) (3... d3 {Black returns the pawn quietly.} 4. Bxd3 Nc6 5. Nf3 d6 6. O-O) (3... Qe7 4. cxd4 Qxe4+ 5. Be3) 4. Bc4 cxb2 (4... Nf6 5. Nxc3 Nc6 6. Nf3) (4... Nc6 5. Nxc3 d6 6. Nf3) 5. Bxb2 d5 (5... Bb4+ 6. Nc3 Nf6 7. Ne2) (5... d6 6. Qb3 {Double pressure on f7.} Qd7 7. Nc3) (5... Nf6 6. Nc3 Nc6 7. Nf3) 6. Bxd5 Nf6 (6... Qe7 7. Nf3) 7. Bxf7+ {Wins the queen back.} Kxf7 8. Qxd8 Bb4+ 9. Qd2 Bxd2+ 10. Nxd2"
 }
];
// Earlier versions of built-in lines, so saved copies get upgraded.
const OLD_PGN = {
 "Stafford Gambit (Black)": "1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 {The gambit: a pawn for fast development. Objectively dubious, but full of traps.} 4. Nxc6 dxc6 5. d3 (5. Nc3 Bc5 6. Bc4 Ng4 7. O-O Qh4 8. h3 h5) Bc5 6. Bg5 (6. Be2 h5 7. c3 Ng4) Nxe4 {The trap.} 7. Bxd8 (7. dxe4 Bxf2+ 8. Kxf2 Qxd1 {Black wins the queen.}) Bxf2+ 8. Ke2 Bg4#",
 "Scholar's Mate (White)": "1. e4 e5 2. Bc4 Nc6 (2... Bc5 3. Qh5 Qe7 4. Nf3) 3. Qh5 {Threatens Qxf7 mate.} Nf6 (3... g6 4. Qf3 {Threatens f7 again.} Nf6 5. Ne2) 4. Qxf7# {Only works if Black misses the threat.}",
 "Traxler Counterattack (Black)": "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Bc5 {The Traxler: ignore the threat on f7 and counterattack f2.} 5. Nxf7 (5. Bxf7+ Ke7 6. Bb3 Rf8) Bxf2+ 6. Kxf2 (6. Kf1 Qe7 7. Nxh8 d5 8. exd5 Nd4) Nxe4+ 7. Kg1 (7. Ke3 Qh4) Qh4 8. g3 Nxg3 9. hxg3 Qxg3+ 10. Kf1 Rf8",
 "Caro-Kann Defense (Black)": "1. e4 c6 {Supports ...d5 without blocking the light-squared bishop.} 2. d4 d5 3. Nc3 (3. e5 Bf5 4. Nf3 e6 5. Be2 c5) (3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6) dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6"
};
