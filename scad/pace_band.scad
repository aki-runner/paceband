// Race Pace Band  -  akirunner
// Thin band (2 layers, 0.4mm) printed face-down; text is a 1-layer inlay in a 2nd color.
// Wide only where the text is, narrow strap elsewhere (like a hospital wristband).
// Closed like a hospital wristband with a separate clip (stud + side flap) snapped into the band end from the skin side:
// put a strap hole over the stud, fold the flap over, click. The stud and flap end up on the outside.
// Split times are rounded DOWN to the second (always shows the faster time).

/* [Race] */
// Enter the goal as finish time or as pace
input_by = "time"; // [time:Finish time, pace:Pace per km]
// Goal time (h:mm:ss) - used when input = Finish time
goal_time = "2:59:59";
// Goal pace per km (m:ss) - used when input = Pace per km
goal_pace = "4:15";
// Race distance
distance = "full"; // [full:Full marathon, half:Half marathon, 10k:10 km, custom:Custom]
// Custom distance in km (used when distance = Custom)
custom_km = 30;
// Split every ... km
split_km = 5; // [1, 2, 2.5, 3, 5, 10]
// Label for the half-way split
half_label = "H";
// Add "K" after the split distance (5K, 10K ...)
show_k = false;
// Label for the finish line
fin_label = "G";
// What to show at the top of the band
header = "text"; // [text:Your text, goal:Goal time, none:Nothing]
// Your text at the top (A-Z, 0-9). Up to 4 letters = full size, up to about 7 = as big as the times
header_text = "KOBE";
// Text in the top slanted part, e.g. the year (leave empty for nothing)
taper_top = "2026";
// Show the pace per km (e.g. 4:15) in the bottom slanted part
taper_pace = true;

/* [Band] */
// Width of the wide part with the splits (mm). Text shrinks to fit.
band_w = 25; // [18:1:40]
// Wrist circumference where you wear it (mm)
wrist = 170; // [130:1:230]
// Width of the strap where there is no text (mm)
strap_w = 12; // [8:1:20]
// Band color
band_color = "#1A1A1A"; // color
// Text color
text_color = "#FFE800"; // color

/* [Snap] */
// One-piece snap: a short thick stud with a rounded head on the end square.
// The flap has a hole with small slits so it flexes over the head and clicks.
// Stud diameter (mm)
peg_d = 4.5;
// How much the head sticks out past the stud, per side (mm) - bigger holds harder
peg_lip = 0.25; // [0.1:0.05:0.6]
// Make the stud a little longer (mm) - more room for the folded flap
peg_extra = 0.6; // [0:0.1:1]
// Extra size of the flap hole (mm): 0 = snug on the stud
socket_fit = 0.1; // [-0.1:0.05:0.3]
// End square thickness (mm)
base_t = 0.8; // [0.4:0.2:1.6]
// Flap thickness (mm)
flap_t = 0.6; // [0.4:0.2:1.2]
// Hinge spine between the two fold lines = height of the stack it wraps around (mm)
hinge_span = 1.8; // [1.0:0.2:3.0]
// Size holes: spacing (mm)
adj_step = 7; // [6:0.5:12]
// Size holes: how many on each side of the set wrist size
adj_count = 3; // [0:1:6]

/* [Flex] */
// Cuts between the lap rows so the wide part bends too
flex = true;
// Cuts above and below the top text and under the finish row (they replace the divider line)
flex_extra = true;
// Cuts on the narrow strap too
flex_strap = true;
// Short cuts from both edges between the size holes so that part bends too
flex_holes = true;
// Distance between cuts on the strap (mm)
flex_pitch = 2.4; // [1.6:0.1:4]
// Cut width (mm) - keep >= 0.7 so the slicer leaves a real gap
flex_slit = 0.8; // [0.6:0.1:1.2]
// Bridge left between cuts (mm)
flex_bridge = 2.0; // [1.2:0.2:4]

/* [Advanced] */
// Gap between lap label and time
lap_gap = 2.0;
// Make the letters a little fatter so thin strokes still print (mm per side)
bolden = 0.06; // [0:0.02:0.15]
layer_h = 0.2;
// Number of layers (band thickness = layers x layer height)
layers = 2; // [2:1:4]
font_bold = "Inter:style=Bold";

/* [Output] */
// What to make: the band, or a small set to test the snap first
part = "all"; // [all:Pace band, snaptest:Snap test set]

/* [Hidden] */
$fn = 40;
use <fonts/Inter-Bold.otf>

// ---------------- helpers: string -> seconds
function _digits(s, i = 0, acc = 0) =
    i >= len(s) ? acc :
    let (c = ord(s[i]) - 48) (c >= 0 && c <= 9) ? _digits(s, i + 1, acc * 10 + c) : _digits(s, i + 1, acc);
function _split(s, sep = ":", i = 0, cur = "", out = []) =
    i >= len(s) ? concat(out, [cur]) :
    s[i] == sep ? _split(s, sep, i + 1, "", concat(out, [cur])) : _split(s, sep, i + 1, str(cur, s[i]), out);
function parse_time(t) =
    let (p = [for (x = _split(t)) _digits(x)], n = len(p))
    n == 3 ? p[0] * 3600 + p[1] * 60 + p[2] : n == 2 ? p[0] * 60 + p[1] : p[0];

function pad2(n) = n < 10 ? str("0", n) : str(n);
// floor = always the faster time
function hms(s, force_h = false) =
    let (t = floor(s + 1e-6), h = floor(t / 3600), m = floor((t % 3600) / 60), x = t % 60)
    (h > 0 || force_h) ? str(h, ":", pad2(m), ":", pad2(x)) : str(m, ":", pad2(x));

// ---------------- race data
DIST = distance == "full" ? 42.195 : distance == "half" ? 21.0975 : distance == "10k" ? 10 : custom_km;
PACE = input_by == "pace" ? parse_time(goal_pace) : parse_time(goal_time) / DIST;
GOAL = input_by == "pace" ? PACE * DIST : parse_time(goal_time);
GOAL_TXT = hms(GOAL, true);
HALF = 21.0975;
function klabel(k) = show_k ? str(k, "K") : str(k);
STEPS = [for (k = [split_km : split_km : DIST - 0.01]) k];
ITEMS = concat(
    [for (k = STEPS) each concat(
        [[klabel(k), hms(PACE * k)]],
        (DIST > 40 && k < HALF && k + split_km > HALF) ? [[half_label, hms(PACE * HALF)]] : [])],
    [[fin_label, hms(GOAL, true)]]);
PACE_TXT = hms(PACE);

// fixed-width slots for times: every digit gets the same width, so columns never shift
function cw(c, h) = (c == ":" || c == ".") ? 0.40 * h : (c == "/") ? 0.55 * h : (c == "m") ? 1.0 * h : 0.86 * h;
function _max0(v) = len(v) == 0 ? 0 : max(v);
function _sum(v) = len(v) == 0 ? 0 : [for (x = v) x] * [for (x = v) 1];
function tw(s, h) = _sum([for (i = [0 : len(s) - 1]) cw(s[i], h)]);
function pre(s, h, i) = i == 0 ? 0 : _sum([for (j = [0 : i - 1]) cw(s[j], h)]);
module mono(s, h, font, halign = "left") {
    w = tw(s, h);
    x0 = halign == "right" ? -w : halign == "center" ? -w / 2 : 0;
    for (i = [0 : len(s) - 1])
        translate([x0 + pre(s, h, i) + cw(s[i], h) / 2, 0]) text(s[i], size = h, font = font, halign = "center");
}

T = layer_h * layers;
CLIP_T = base_t;                      // end square thickness
FLAP_T = flap_t;                      // flap / cap thickness
NECK = 2 * T + FLAP_T + 0.25;         // stud length: band end + strap + flap
HOLE_D = peg_d + 2 * peg_lip + 0.2;    // strap holes: the head passes, the thin strap sits loose on the stud
module strap_hole() { circle(d = HOLE_D); }
module socket2d() {                    // flap hole + 4 slits so it flexes over the head
    circle(d = peg_d + socket_fit);
    for (a = [45 : 90 : 315]) rotate(a) translate([0, -0.25]) square([peg_d / 2 + 1.4, 0.5]);
}

// ---------------- snap end (worn coords: x along band, y across)
SN = 12;                              // square size
HG = 0.6;                             // width of each 1-layer fold line
HL = 2 * HG + hinge_span;             // hinge: fold line + stiff spine + fold line
// end square at x = 0..SN; the flap sits BESIDE it (across the band) and folds sideways over the strap,
// so the strap tail can run past freely (like a hospital wristband)
PX = SN / 2;                          // stud centre on the end square
FY = strap_w / 2 + HL + SN / 2;       // flap centre (y); folds onto y = 0 about y = strap_w/2 + HL/2
ADJ = [for (j = [-adj_count : adj_count]) PX + wrist + j * adj_step];
TAIL = 14;
L = ADJ[len(ADJ) - 1] + TAIL;
MID = PX + wrist / 2;                 // back of the wrist

// ---------------- TATE text block (view coords: x across band, y along band, up)
// base sizes, scaled down if they do not fit in band_w
T_MARGIN = 0.6;
LBL0 = 2.8; TIME0 = 3.5;
NEED = _max0([for (it = ITEMS) tw(it[0], LBL0)]) + _max0([for (it = ITEMS) tw(it[1], TIME0)]);
FIT = min(1, (band_w - 2 * T_MARGIN - lap_gap) / NEED);
LBL_H = LBL0 * FIT; TIME_H = TIME0 * FIT;
PITCH = flex ? max(TIME_H + 2.6, 5.6) : max(TIME_H + 1.8, 4.6);
GAP = PITCH - TIME_H;                 // empty space between two rows
// Inter Bold widths at size 1, used to fit the top text into the band
HCH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz -.:/";
HWD = [1.013, 0.897, 1.003, 0.98, 0.824, 0.796, 1.018, 1.013, 0.381, 0.793, 0.976, 0.767, 1.264, 1.034, 1.045, 0.879, 1.054, 0.891, 0.888, 0.905, 0.993, 1.013, 1.407, 1.001, 0.991, 0.901, 0.915, 0.585, 0.854, 0.876, 0.917, 0.867, 0.881, 0.789, 0.883, 0.881, 0.787, 0.855, 0.798, 0.855, 0.808, 0.54, 0.857, 0.844, 0.368, 0.368, 0.787, 0.368, 1.238, 0.844, 0.832, 0.855, 0.855, 0.552, 0.76, 0.497, 0.844, 0.813, 1.153, 0.787, 0.817, 0.777, 0.321, 0.634, 0.453, 0.453, 0.527];
function cwp(c) = let (i = search(c, HCH)) len(i) > 0 ? HWD[i[0]] : 1.0;
function ptw(s) = len(s) == 0 ? 0 : _sum([for (i = [0 : len(s) - 1]) cwp(s[i])]);
HAS_HDR = header == "goal" || (header == "text" && len(header_text) > 0);
HDR_W1 = header == "goal" ? tw(GOAL_TXT, 1) : ptw(header_text);
HDR_SIZE = HAS_HDR ? min(5.0, (band_w - 3) / HDR_W1) : 0;
HAS_TOP = HAS_HDR;
BLK_TOP = HDR_SIZE;
HDR_LINE = HAS_TOP ? 0 : GAP;                 // the lap rows hang below this
FLEX_X = flex_extra;
LAST_Y = HDR_LINE - PITCH * len(ITEMS);       // baseline of the finish row
TATE_W = band_w;
TATE_TOP = HAS_TOP ? BLK_TOP + (FLEX_X ? GAP / 2 : 0) : 0;
TATE_BOT = LAST_Y - (FLEX_X ? GAP / 2 : 0);
// Text in the slanted ends: starts 1 mm before the slant and is sized so its narrow side still fits.
// Half width of the slant ~ a line from (d = -1.5, band_w/2 - 0.4) to (d = 5.5, strap_w/2).
TP_H0 = band_w / 2 - 0.4;
TP_M = (TP_H0 - strap_w / 2) / 7;
function tp_size(s) = len(s) == 0 ? 0 : min(3.4, (2 * TP_H0 - TP_M - 1.6) / (ptw(s) + 2 * TP_M));
TP_TOP_H = tp_size(taper_top);
// usable width of the slant at distance d past the end of the wide part (for the cuts)
function taper_w(d) = 2 * min(band_w / 2, max(strap_w / 2, TP_H0 - TP_M * (d + 1.5))) - 0.4;
TP_PACE_H = taper_pace ? tp_size(PACE_TXT) : 0;
module tate_text_view() {
    W = TATE_W;
    if (HAS_HDR) {
        if (header == "goal") mono(GOAL_TXT, HDR_SIZE, font_bold, "center");
        else text(header_text, size = HDR_SIZE, font = font_bold, halign = "center");
    }
    if (TP_TOP_H > 0) translate([0, TATE_TOP + 2]) text(taper_top, size = TP_TOP_H, font = font_bold, halign = "center");
    if (TP_PACE_H > 0) translate([0, TATE_BOT - 2 - TP_PACE_H]) text(PACE_TXT, size = TP_PACE_H, font = font_bold, halign = "center");
    if (!FLEX_X && HAS_TOP) translate([-W / 2 + 3, -GAP / 2 - 0.4]) square([W - 6, 0.8]);   // divider when there are no cuts
    for (i = [0 : len(ITEMS) - 1])
        translate([0, HDR_LINE - PITCH * (i + 1)]) {
            translate([-W / 2 + T_MARGIN, 0]) text(ITEMS[i][0], size = LBL_H, font = font_bold);
            translate([W / 2 - T_MARGIN, 0]) mono(ITEMS[i][1], TIME_H, font_bold, "right");
        }
}

// ---------------- wide label section
W = TATE_W;
SEC = TATE_TOP - TATE_BOT + 6;   // length of the wide part
SEC0 = MID - SEC / 2; SEC1 = MID + SEC / 2;
module text2d() {
    offset(r = bolden) translate([MID, 0]) rotate(-90) translate([0, -(TATE_TOP + TATE_BOT) / 2]) tate_text_view();
}

// ---------------- outline
module rrect(x0, x1, w, r) { translate([x0 + r, -w / 2 + r]) offset(r = r) square([x1 - x0 - 2 * r, w - 2 * r]); }
module outline() {
    difference() {
        union() {
            rrect(0, L, strap_w, strap_w / 2 - 0.01);                       // strap (rounded ends)
            hull() {                                                        // wide label part with short tapers
                rrect(SEC0, SEC1, W, 3);
                rrect(SEC0 - 6, SEC1 + 6, strap_w, 1);
            }
        }
        for (x = ADJ) translate([x, 0]) strap_hole();
        translate([PX, 0]) socket2d();                                      // the clip snaps in here once
    }
}

// ---------------- flex cuts between lap rows (tate)
module flex_row(W, a) {        // a = 0: two closed slits, a = 1: centre slit + edge-open slits
    q = W / 2;
    if (a == 0) for (c = [-q / 2, q / 2]) translate([-flex_slit / 2, c - (q - flex_bridge) / 2]) square([flex_slit, q - flex_bridge]);
    else {
        translate([-flex_slit / 2, -(q - flex_bridge) / 2]) square([flex_slit, q - flex_bridge]);
        for (s = [-1, 1]) translate([-flex_slit / 2, s > 0 ? q / 2 + flex_bridge / 2 : -W / 2 - 1]) square([flex_slit, q / 2 - flex_bridge / 2 + 1]);
    }
}
module flex_cuts() {
    if (flex_strap) {
        // cuts start right next to the year / pace text in the slanted ends (0.8 mm clear) and run on along the strap
        top0 = TP_TOP_H > 0 ? SEC1 - 1 + TP_TOP_H + 0.8 + flex_slit / 2 : SEC1 + 0.5;
        top1 = ADJ[0] - HOLE_D / 2 - 3;
        if (top1 - top0 > flex_pitch)
            for (i = [0 : floor((top1 - top0) / flex_pitch)]) let (x = top0 + i * flex_pitch)
                translate([x, 0]) flex_row(x - SEC1 < 6 ? taper_w(x - SEC1) : strap_w, i % 2);
        bot0 = TP_PACE_H > 0 ? SEC0 + 1 - TP_PACE_H - 0.8 - flex_slit / 2 : SEC0 - 0.5;
        bot1 = SN + 4;
        if (bot0 - bot1 > flex_pitch)
            for (i = [0 : floor((bot0 - bot1) / flex_pitch)]) let (x = bot0 - i * flex_pitch)
                translate([x, 0]) flex_row(SEC0 - x < 6 ? taper_w(SEC0 - x) : strap_w, i % 2);
    }
    if (flex_holes) {                 // between the size holes: a short cut from each edge, 5 mm left in the middle
        hd = max(0, (strap_w - 5) / 2);
        for (i = [0 : len(ADJ) - 2]) translate([(ADJ[i] + ADJ[i + 1]) / 2, 0]) for (sd = [-1, 1])
            translate([-flex_slit / 2, sd > 0 ? strap_w / 2 - hd : -strap_w / 2 - 1]) square([flex_slit, hd + 1]);
    }
    if (FLEX_X)                       // above and below the top text, under the finish row
        translate([MID, 0]) rotate(-90) translate([0, -(TATE_TOP + TATE_BOT) / 2]) {
            if (HAS_TOP) {
                translate([0, -GAP / 2]) rotate(90) flex_row(W, 1);
                translate([0, BLK_TOP + GAP / 2]) rotate(90) flex_row(W, 0);
            }
            translate([0, LAST_Y - GAP / 2]) rotate(90) flex_row(W, (len(ITEMS) - 1) % 2);   // under the finish row
        }
    if (flex)
        translate([MID, 0]) rotate(-90) translate([0, -(TATE_TOP + TATE_BOT) / 2])
            for (i = [0 : len(ITEMS) - 2])
                translate([0, HDR_LINE - PITCH * (i + 1) - (PITCH - TIME_H) / 2]) rotate(90) flex_row(W, i % 2);
}

// ---------------- 3D (mirrored for face-down printing)
// stud with a rounded head (no sharp points)
module peg(lip = peg_lip, ext = peg_extra) {
    translate([PX, 0, CLIP_T - 0.01]) {
        cylinder(d1 = peg_d + 1.0, d2 = peg_d, h = 0.3);                // small fillet at the root
        cylinder(d = peg_d, h = NECK + ext + 0.01);
        translate([0, 0, NECK + ext]) {
            cylinder(d1 = peg_d + 2 * lip - 0.3, d2 = peg_d + 2 * lip, h = 0.25);    // catch
            translate([0, 0, 0.25]) scale([1, 1, 0.45]) intersection() {
                sphere(d = peg_d + 2 * lip);
                translate([0, 0, 50]) cube(100, center = true);
            }
        }
    }
}
// ---------------- clip (separate part, one colour, stud up). Push it into the band end from the skin side once;
// then the stud and the side flap are on the outside.
// Hinge = two crisp 1-layer fold lines with a stiff spine between them, so the flap folds
// 90 + 90 degrees around the stack (base + band end + strap) and lands right on the stud.
module clip(lip = peg_lip, marks = 0, span = hinge_span, ext = peg_extra) {
    hl = 2 * HG + span;
    fy = strap_w / 2 + hl + SN / 2;
    y0 = strap_w / 2;
    difference() {
        union() {
            linear_extrude(CLIP_T) rrect(0, SN, strap_w, 2);                                     // base square (skin side)
            translate([PX - 4, y0 - 0.3, 0]) cube([8, HG + 0.3, layer_h]);                         // fold line 1 (1 layer)
            translate([PX - 4, y0 + HG, 0]) cube([8, span, FLAP_T]);                              // spine
            translate([PX - 4, y0 + HG + span, 0]) cube([8, HG + 0.3, layer_h]);                  // fold line 2 (1 layer)
            linear_extrude(FLAP_T) difference() { translate([0, fy]) rrect(0, SN, SN, 2); translate([PX, fy]) socket2d(); }   // side flap
            peg(lip, ext);
        }
        if (marks > 0) for (i = [0 : marks - 1]) translate([2 + i * 2.2, fy + SN / 2 - 0.8, -0.1]) cube([1, 1, 2]);   // marks
    }
}
module band3d() {
    color(band_color) difference() {
        union() {
            linear_extrude(T) outline();
        }
        translate([0, 0, -0.01]) linear_extrude(layer_h + 0.01) text2d();
        translate([0, 0, -0.1]) linear_extrude(T + 0.2) flex_cuts();
    }
    color(text_color) linear_extrude(layer_h) text2d();
}
// ---------------- snap test set: 3 clips (hinge spine 1.4 / 1.8 / 2.2 = 1-3 notches), 3 band-end pieces, 3 strap pieces
module snap_test() {
    color(band_color) {
        for (i = [0 : 2]) translate([i * 20, 0, 0]) clip(peg_lip, i + 1, 1.4 + 0.4 * i);   // spine 1.4 / 1.8 / 2.2
        for (i = [0 : 2]) translate([i * 20, -strap_w - 3, 0])
            linear_extrude(T) difference() { rrect(0, 18, strap_w, strap_w / 2 - 0.01); translate([PX, 0]) socket2d(); }
        for (i = [0 : 2]) translate([i * 20 + 6, -2 * strap_w - 6, 0])
            linear_extrude(T) difference() { translate([-6, -strap_w / 2]) offset(r = 2) offset(delta = -2) square([16, strap_w]); strap_hole(); }
    }
}

if (part == "snaptest") snap_test();
else if (part == "band2d") difference() { outline(); flex_cuts(); }
else if (part == "text2d") text2d();
else if (part == "web_body") mirror([1, 0, 0]) translate([-L / 2, 0, 0]) difference() {
        linear_extrude(T) outline();
        translate([0, 0, -0.01]) linear_extrude(layer_h + 0.01) text2d();
        translate([0, 0, -0.1]) linear_extrude(T + 0.2) flex_cuts();
    }
else if (part == "web_text") mirror([1, 0, 0]) translate([-L / 2, 0, 0]) linear_extrude(layer_h) text2d();
else if (part == "web_clip") translate([-L / 2 + 4, W / 2 + 8, 0]) clip();
else {
    mirror([1, 0, 0]) translate([-L / 2, 0, 0]) band3d();
    color(band_color) translate([-L / 2 + 4, W / 2 + 8, 0]) clip();
}

echo(str("PACE BAND  ", header == "text" ? header_text : "", "  top=", round(HDR_SIZE * 10) / 10, "mm  ", GOAL_TXT, "  ", PACE_TXT, "  text=", round(TIME_H * 10) / 10, "/", round(LBL_H * 10) / 10, "mm ", "  W=", W, "  strap=", strap_w, "  L=", round(L), "  wide part=", round(SEC), "mm"));
echo(ITEMS);
