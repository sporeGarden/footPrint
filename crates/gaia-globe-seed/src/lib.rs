//! Wave 18 redox — seed + mulberry32 + lat/lon project.
//! JS prototype lived in `gaia-globe-core.js`; TS peels in `hud-redox/globe-core`.
//! This crate is the Rust/primal home for the same math (petalTongue / WASM next).

#![forbid(unsafe_code)]

/// mulberry32 — deterministic PRNG (Tommy Ettinger, public domain).
#[derive(Clone, Debug)]
pub struct Mulberry32 {
    state: u32,
}

impl Mulberry32 {
    pub fn new(seed: u32) -> Self {
        Self { state: seed }
    }

    pub fn next_f64(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6d2b_79f5);
        let mut t = (self.state ^ (self.state >> 15)).wrapping_mul(self.state | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(61 | t));
        ((t ^ (t >> 14)) as u32 as f64) / 4294967296.0
    }

    pub fn range(&mut self, lo: f64, hi: f64) -> f64 {
        lo + self.next_f64() * (hi - lo)
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Projected {
    pub x: f64,
    pub y: f64,
    pub z: f64,
    pub scale: f64,
    pub visible: bool,
    pub depth: f64,
}

#[derive(Clone, Copy, Debug)]
pub struct ProjectBag {
    pub cx: f64,
    pub cy: f64,
    pub r: f64,
    pub rot_x: f64,
    pub rot_y: f64,
    pub inside: bool,
}

/// Orthographic + perspective project — HUD glass facet (not GIS coasts).
pub fn project(lat_deg: f64, lon_deg: f64, bag: ProjectBag) -> Projected {
    const DEG: f64 = std::f64::consts::PI / 180.0;
    let phi = lat_deg * DEG;
    let lam = lon_deg * DEG;
    let cp = phi.cos();
    let sp = phi.sin();
    let cl = (lam + bag.rot_y).cos();
    let sl = (lam + bag.rot_y).sin();
    let x = cp * sl;
    let y = sp * bag.rot_x.cos() - cp * cl * bag.rot_x.sin();
    let mut z = sp * bag.rot_x.sin() + cp * cl * bag.rot_x.cos();
    if bag.inside {
        z = -z;
    }
    let persp_d = 2.8;
    let scale = persp_d / (persp_d - z * 0.7);
    Projected {
        x: bag.cx + x * bag.r * scale,
        y: bag.cy - y * bag.r * scale,
        z,
        scale,
        visible: z > -0.2,
        depth: (1.0 + z) / 2.0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mulberry_deterministic() {
        let mut a = Mulberry32::new(0xdead_beef);
        let mut b = Mulberry32::new(0xdead_beef);
        assert_eq!(a.next_f64(), b.next_f64());
        assert_eq!(a.next_f64(), b.next_f64());
    }

    #[test]
    fn project_equator_frontish() {
        let p = project(
            0.0,
            0.0,
            ProjectBag {
                cx: 100.0,
                cy: 100.0,
                r: 50.0,
                rot_x: 0.0,
                rot_y: 0.0,
                inside: false,
            },
        );
        assert!(p.scale.is_finite());
    }
}
