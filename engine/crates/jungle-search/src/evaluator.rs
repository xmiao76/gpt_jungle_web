//! Deterministic evaluation implementations.

use jungle_core::{
    BLUE_TRAPS, BOARD_SIZE, Piece, PieceKind, Position, RED_TRAPS, Side, WATER_MASK, neighbors,
    opponent_den, river_jumps, trap_owner,
};
use thiserror::Error;

// A surviving rat restricts the elephant even from the river. The high
// mobility of a lion makes it particularly valuable on the two long banks.
pub(super) const PIECE_VALUES: [i32; 9] = [0, 330, 240, 295, 355, 450, 670, 1000, 1350];

pub trait Evaluator: Send + Sync {
    /// Return a score from the side-to-move's perspective.
    fn evaluate(&self, position: &Position) -> i32;
    fn id(&self) -> &'static str;
}

#[derive(Clone, Copy, Debug, Default)]
pub struct ClassicalEvaluator;

impl Evaluator for ClassicalEvaluator {
    fn evaluate(&self, position: &Position) -> i32 {
        let us = position.side_to_move();
        let phase = 16 - position.all_occupancy().count_ones() as i32;
        let rats = position.piece_bitboard(Piece::new(us, PieceKind::Rat))
            | position.piece_bitboard(Piece::new(us.opponent(), PieceKind::Rat));
        let score = evaluate_side(position, us, rats, phase)
            - evaluate_side(position, us.opponent(), rats, phase);
        (score + 10).clamp(-45_000, 45_000)
    }

    fn id(&self) -> &'static str {
        "classical-v5"
    }
}

// All three entrances are traps. An adjacent home piece of *any* rank can
// guard one. Two well placed sentries can cover the entire den.
fn evaluate_side(position: &Position, side: Side, rats: u64, phase: i32) -> i32 {
    let ours = position.occupancy(side);
    let theirs = position.occupancy(side.opponent());
    let target = opponent_den(side);
    let mut score = 0;
    let mut closest = 12;
    let mut attackers = 0;
    let mut remaining = ours;
    let mut attacked = 0;
    while remaining != 0 {
        let square = remaining.trailing_zeros() as u8;
        remaining &= remaining - 1;
        let piece = position.piece_at(square).unwrap();
        let kind = piece.kind();
        let rank = kind.rank() as usize;
        let distance = i32::from(manhattan(square, target));
        closest = closest.min(distance);
        score += PIECE_VALUES[rank];
        let file = (square % 7).abs_diff(3);
        let advance = 8 - i32::from((square / 7).abs_diff(target / 7));
        let mobile = rank >= 6;
        score += advance * if mobile { 26 } else { 10 } + (3 - i32::from(file)) * 9;
        if distance <= 4 {
            attackers += 1;
            score += (5 - distance) * (24 + 3 * phase + if mobile { 21 } else { 0 });
        }
        if trap_owner(square) == Some(side.opponent()) {
            // Threats with a forced answer are resolved in quiescence.
            score += 240;
        }
        match kind {
            PieceKind::Rat => {
                if position.piece_bitboard(Piece::new(side.opponent(), PieceKind::Elephant)) != 0 {
                    score += 180;
                }
                if WATER_MASK & (1 << square) != 0 {
                    score += 36;
                }
            }
            PieceKind::Elephant if rats & theirs == 0 => score += 210,
            _ => {}
        }

        // Count reachable squares, jumps, and actual threats in one walk.
        // The capture test includes the shoreline, rank and trap exceptions.
        let mut visit = |dst: u8, jump: bool| {
            let bit = 1u64 << dst;
            if theirs & bit != 0 {
                if attacked & bit == 0 && position.can_capture(square, dst) {
                    let victim = position.piece_at(dst).unwrap();
                    attacked |= bit;
                    let value = PIECE_VALUES[victim.kind().rank() as usize];
                    let mutual = position.can_capture(dst, square);
                    score += if mutual { 12 } else { value / 6 + 18 };
                }
            } else if ours & bit == 0
                && dst != jungle_core::own_den(side)
                && (kind == PieceKind::Rat || WATER_MASK & bit == 0)
            {
                score += if jump {
                    24 + (distance - i32::from(manhattan(dst, target))).max(0) * 24
                } else {
                    6
                };
            }
        };
        for &dst in neighbors(square).as_slice() {
            visit(dst, false);
        }
        if matches!(kind, PieceKind::Lion | PieceKind::Tiger) {
            for jump in river_jumps(square).as_slice() {
                if jump.allowed_for(kind) && jump.path_mask & rats == 0 {
                    visit(jump.destination, true);
                }
            }
        }
    }
    let traps = if side == Side::Red {
        BLUE_TRAPS
    } else {
        RED_TRAPS
    };
    for trap in traps {
        let mut guards = 0;
        let mut poised = false;
        for &sq in neighbors(trap).as_slice() {
            let bit = 1 << sq;
            guards += i32::from(theirs & bit != 0);
            poised |= ours & bit != 0;
        }
        if guards == 0 {
            score += 36;
            if poised {
                score += if side == position.side_to_move() {
                    630
                } else {
                    280
                };
            } else if closest <= 3 {
                score += 68;
            }
        }
    }
    score += (12 - closest) * (19 + 5 * phase);
    if closest <= 4 {
        score += (5 - closest) * (67 + 8 * phase) + (attackers - 1) * 85;
    }
    score
}

#[inline]
fn manhattan(first: u8, second: u8) -> u8 {
    let (first_row, first_col) = (first / 7, first % 7);
    let (second_row, second_col) = (second / 7, second % 7);
    first_row.abs_diff(second_row) + first_col.abs_diff(second_col)
}

#[derive(Debug, Error, Clone, Eq, PartialEq)]
pub enum QuantizedModelError {
    #[error("hidden size must be between 1 and 256")]
    InvalidHiddenSize,
    #[error("input weight count does not match 16 * 63 * hidden_size")]
    InvalidInputWeights,
    #[error("hidden bias count does not match hidden_size")]
    InvalidHiddenBias,
    #[error("output weight count does not match hidden_size")]
    InvalidOutputWeights,
    #[error("quantization scale must be positive")]
    InvalidScale,
}

#[derive(Clone, Debug)]
struct QuantizedModel {
    hidden_size: usize,
    input_weights: Box<[i16]>,
    hidden_bias: Box<[i32]>,
    output_weights: Box<[i16]>,
    output_bias: i32,
    scale: i32,
}

/// Pluggable integer piece-square network with a deterministic classical
/// fallback. No untrained network is ever used implicitly.
#[derive(Clone, Debug, Default)]
pub struct QuantizedEvaluator {
    model: Option<QuantizedModel>,
    fallback: ClassicalEvaluator,
}

impl QuantizedEvaluator {
    pub fn fallback() -> Self {
        Self::default()
    }

    #[allow(clippy::too_many_arguments)]
    pub fn from_weights(
        hidden_size: usize,
        input_weights: Vec<i16>,
        hidden_bias: Vec<i32>,
        output_weights: Vec<i16>,
        output_bias: i32,
        scale: i32,
    ) -> Result<Self, QuantizedModelError> {
        if !(1..=256).contains(&hidden_size) {
            return Err(QuantizedModelError::InvalidHiddenSize);
        }
        if input_weights.len() != 16 * BOARD_SIZE * hidden_size {
            return Err(QuantizedModelError::InvalidInputWeights);
        }
        if hidden_bias.len() != hidden_size {
            return Err(QuantizedModelError::InvalidHiddenBias);
        }
        if output_weights.len() != hidden_size {
            return Err(QuantizedModelError::InvalidOutputWeights);
        }
        if scale <= 0 {
            return Err(QuantizedModelError::InvalidScale);
        }
        Ok(Self {
            model: Some(QuantizedModel {
                hidden_size,
                input_weights: input_weights.into_boxed_slice(),
                hidden_bias: hidden_bias.into_boxed_slice(),
                output_weights: output_weights.into_boxed_slice(),
                output_bias,
                scale,
            }),
            fallback: ClassicalEvaluator,
        })
    }

    pub fn is_fallback(&self) -> bool {
        self.model.is_none()
    }

    fn evaluate_model(model: &QuantizedModel, position: &Position) -> i32 {
        let mut hidden = model.hidden_bias.to_vec();
        for square in 0..BOARD_SIZE {
            let code = position.board_codes()[square];
            if code == 0 {
                continue;
            }
            let feature = (code as usize - 1) * BOARD_SIZE + square;
            let offset = feature * model.hidden_size;
            for (unit, value) in hidden.iter_mut().enumerate() {
                *value += i32::from(model.input_weights[offset + unit]);
            }
        }
        let mut output = model.output_bias;
        for (unit, value) in hidden.into_iter().enumerate() {
            let activated = value.clamp(0, 127);
            output = output.saturating_add(activated * i32::from(model.output_weights[unit]));
        }
        let absolute = (output / model.scale).clamp(-45_000, 45_000);
        if position.side_to_move() == Side::Blue {
            absolute
        } else {
            -absolute
        }
    }
}

impl Evaluator for QuantizedEvaluator {
    fn evaluate(&self, position: &Position) -> i32 {
        self.model.as_ref().map_or_else(
            || self.fallback.evaluate(position),
            |model| Self::evaluate_model(model, position),
        )
    }

    fn id(&self) -> &'static str {
        if self.model.is_some() {
            "quantized-piece-square-v1"
        } else {
            "classical-v3-fallback"
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use jungle_core::Session;

    #[test]
    fn classical_evaluation_is_color_symmetric_at_start() {
        let position = Position::initial();
        let score = ClassicalEvaluator.evaluate(&position);
        assert!(
            score.abs() < 200,
            "initial score should be near balanced: {score}"
        );
    }

    #[test]
    fn two_sentries_cover_the_three_den_entrances() {
        let p = |sq| {
            Position::from_piece_placements_checked(
                &[
                    (17, Piece::new(Side::Red, PieceKind::Lion)),
                    (sq, Piece::new(Side::Blue, PieceKind::Dog)),
                    (5, Piece::new(Side::Blue, PieceKind::Cat)),
                ],
                Side::Red,
            )
            .unwrap()
        };
        assert!(ClassicalEvaluator.evaluate(&p(1)) > ClassicalEvaluator.evaluate(&p(9)) + 300);
    }

    #[test]
    fn rat_capturing_an_elephant_wins_material_even_if_recaptured() {
        let mut session = Session::new();
        for (origin, destination) in [
            (48, 41),
            (0, 1),
            (41, 34),
            (1, 2),
            (34, 27),
            (20, 19),
            (27, 20),
            (18, 17),
            (20, 13),
            (6, 13),
        ] {
            session.apply_coordinates(origin, destination).unwrap();
        }
        assert!(ClassicalEvaluator.evaluate(session.position()) < -250);
    }

    #[test]
    fn quantized_model_validates_shape_and_fallback_is_exact() {
        let fallback = QuantizedEvaluator::fallback();
        let position = Position::initial();
        assert!(fallback.is_fallback());
        assert_eq!(
            fallback.evaluate(&position),
            ClassicalEvaluator.evaluate(&position)
        );
        assert_eq!(
            QuantizedEvaluator::from_weights(4, vec![], vec![0; 4], vec![0; 4], 0, 1)
                .expect_err("shape"),
            QuantizedModelError::InvalidInputWeights
        );
    }

    #[test]
    fn zero_quantized_model_is_deterministic() {
        let hidden = 4;
        let model = QuantizedEvaluator::from_weights(
            hidden,
            vec![0; 16 * BOARD_SIZE * hidden],
            vec![1; hidden],
            vec![1; hidden],
            0,
            1,
        )
        .expect("model");
        let position = Position::initial();
        assert_eq!(model.evaluate(&position), -4);
        assert_eq!(model.evaluate(&position), model.evaluate(&position));
    }
}
