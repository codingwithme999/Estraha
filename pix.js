// 3x5 font: each digit is one row (bits 4 2 1)
const FONT = Object.fromEntries(('0:75557 1:26227 2:71747 3:71717 4:55711 5:74717 6:74757 7:71111 8:75757 9:75717 ' +
  'A:25755 B:65656 C:34443 D:65556 E:74647 F:74644 G:34553 H:55755 I:72227 J:11152 K:55655 L:44447 M:57755 N:65555 ' +
  'O:25552 P:65644 Q:25563 R:65655 S:34216 T:72222 U:55557 V:55552 W:55775 X:55255 Y:55222 Z:71247 !:22202')
  .split(' ').map(s => [s[0], s.slice(2)]));
FONT[':'] = '02020'; FONT[' '] = '00000';
const INK = '#2a1f1a';
function text(g, str, x, y, scale = 1, color = INK) {
  g.fillStyle = color;
  for (const ch of str) {
    const rows = FONT[ch] || FONT[' '];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++)
      if (rows[r] & (4 >> c)) g.fillRect(x + c * scale, y + r * scale, scale, scale);
    x += 4 * scale;
  }
}
const SPRITES = {
  stand: ['#...##...#', '.#..##..#.', '..######..', '....##....', '....##....', '...#..#...', '..#....#..', '.#......#.'],
  tea: ['..#..#....', '...#..#...', '..........', '#######...', '#######.#.', '#######.#.', '#######...', '.#####....'],
  coffee: ['.########.', '##########', '.########.', '.#oooooo#.', '.#oooooo#.', '.########.', '..######..', '..######..'],
  cart: ['##........', '.#########', '.#oooooo#.', '..#oooo#..', '..######..', '..#.......', '..######..', '..##..##..']
};
const COLORS = { stand: '#3fa66b', tea: '#c8742c', coffee: '#8a5a3b', cart: '#d9577e' };
function sprite(g, id, x, y, scale = 2) {
  SPRITES[id].forEach((row, r) => [...row].forEach((p, c) => {
    if (p === '.') return;
    g.fillStyle = p === '#' ? INK : COLORS[id];
    g.fillRect(x + c * scale, y + r * scale, scale, scale);
  }));
}
