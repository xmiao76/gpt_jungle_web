#![cfg(feature = "arena")]
use crate::Snapshot;
use jungle_core::{BLUE_DEN, BLUE_TRAPS, RED_DEN, RED_TRAPS, Side};

const WIDTH: usize = 448;
const BOARD: usize = WIDTH * 576 * 4;
const TILE: usize = 64 * 64 * 4;
const BANNER: usize = 320 * 72 * 4;
const ATLAS: &[u8; BOARD + 20 * TILE + 3 * BANNER] =
    include_bytes!(concat!(env!("OUT_DIR"), "/atlas.rgba"));

struct Canvas(Vec<u8>);
impl Canvas {
    fn image(&mut self, src: &[u8], width: usize, x: usize, y: usize) {
        for (row, pixels) in src.chunks_exact(4 * width).enumerate() {
            let start = 4 * ((y + row) * WIDTH + x);
            for (source, dest) in pixels
                .chunks_exact(4)
                .zip(self.0[start..].chunks_exact_mut(4))
            {
                let alpha = u32::from(source[3]);
                if alpha == 0 {
                    continue;
                }
                for c in 0..3 {
                    dest[c] =
                        ((u32::from(source[c]) * alpha + u32::from(dest[c]) * (255 - alpha) + 127)
                            / 255) as u8;
                }
            }
        }
    }

    fn tile(&mut self, id: usize, (x, y): (usize, usize)) {
        let start = BOARD + id * TILE;
        self.image(&ATLAS[start..start + TILE], 64, x, y);
    }

    fn mark(&mut self, (x, y): (usize, usize)) {
        for v in 0..64 {
            for u in 0..64 {
                let edge = u.min(63 - u).min(v).min(63 - v);
                let p = ((v + y) * WIDTH + x + u) * 4;
                let px = &mut self.0[p..p + 3];
                if edge == 0 || edge == 4 {
                    px.copy_from_slice(&[163, 97, 16])
                } else if edge < 4 {
                    px.copy_from_slice(&[255, 245, 124])
                } else {
                    for (c, to) in px.iter_mut().zip([255, 210, 40]) {
                        *c = ((u16::from(*c) * 2 + to) / 3) as u8;
                    }
                }
            }
        }
    }
}
pub fn frame(s: &Snapshot, flipped: bool, progress: u16, fixture: bool) -> Vec<u8> {
    let mut c = Canvas(ATLAS[..BOARD].to_vec());
    let coords = |i: usize| {
        let d = if flipped { 62 - i } else { i };
        ((d % 7) * 64, (d / 7) * 64)
    };
    for (id, traps) in [BLUE_TRAPS, RED_TRAPS].iter().enumerate() {
        for &sq in traps {
            c.tile(id, coords(sq as usize))
        }
    }
    c.tile(2, coords(BLUE_DEN as usize));
    c.tile(3, coords(RED_DEN as usize));

    let last = s.history.last().filter(|m| m.src < 63 && m.dst < 63);
    if let Some(m) = last {
        c.mark(coords(usize::from(m.src)));
        c.mark(coords(usize::from(m.dst)));
    }
    let mut moving = None;
    for (i, &code) in s.board.iter().take(63).enumerate() {
        if !(1..=16).contains(&code) {
            continue;
        }
        let tile = 3 + usize::from(code);
        let (x, y) = coords(i);
        if let Some(m) = last
            && usize::from(m.dst) == i
            && progress < 1000
        {
            let (ox, oy) = coords(usize::from(m.src));
            let t = f32::from(progress) / 1000.;
            let t = t * t * (3. - 2. * t);
            let blend =
                |a: usize, b: usize| (a as f32 + (b as f32 - a as f32) * t).round() as usize;
            moving = Some((tile, (blend(ox, x), blend(oy, y))));
        } else {
            c.tile(tile, (x, y));
        }
    }
    if let Some((tile, pos)) = moving {
        c.tile(tile, pos);
    }
    if fixture {
        for px in c.0.chunks_exact_mut(4) {
            let l = ((u16::from(px[0]) + u16::from(px[1]) + u16::from(px[2])) / 3) as u8;
            px[0] = l / 2;
            px[1] = l;
            px[2] = l.saturating_add(30);
        }
    }
    if s.status != "playing" {
        let id = s.winner.map_or(2, Side::index);
        let start = BOARD + 20 * TILE + id * BANNER;
        c.image(&ATLAS[start..start + BANNER], 320, 64, 252);
    }
    c.0
}
