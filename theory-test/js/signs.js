/* Simplified SVG re-drawings of GB traffic signs, signals and road markings.
   Meanings and shape/colour rules are paraphrased from Know Your Traffic
   Signs and The Highway Code (OGL v3.0). These drawings are study aids, not
   official artwork. Each sign has:
   - name: what it means (the answer)
   - family: used to pick believable wrong answers from similar signs
   - look: a description of the picture for screen readers (no meaning)
   - why: how to recognise it */
(function () {
  'use strict';
  var RED = '#d4111e', BLUE = '#1d5bbf', GREEN = '#0b7a3b', BROWN = '#7a4a1e', YEL = '#ffd200';

  function wrap(inner, vb) {
    return '<svg viewBox="' + (vb || '0 0 100 100') + '" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">' + inner + '</svg>';
  }
  function at(x, y, s, inner) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' + inner + '</g>'; }

  /* ---- sign bodies ---- */
  function warn(glyph) {
    return wrap('<path d="M50 9 L93 85 Q94 89 90 89 L10 89 Q6 89 7 85 Z" fill="#fff" stroke="' + RED + '" stroke-width="8" stroke-linejoin="round"/>' + at(50, 62, 1, glyph));
  }
  function order(glyph, opts) {
    opts = opts || {};
    return wrap('<circle cx="50" cy="50" r="44" fill="' + (opts.fill || '#fff') + '" stroke="' + RED + '" stroke-width="10"/>' + (glyph ? at(50, 50, 1, glyph) : '') + (opts.slash ? '<line x1="22" y1="22" x2="78" y2="78" stroke="' + RED + '" stroke-width="8"/>' : ''));
  }
  function blueRound(glyph) {
    return wrap('<circle cx="50" cy="50" r="46" fill="' + BLUE + '" stroke="#fff" stroke-width="3"/>' + at(50, 50, 1, glyph));
  }
  function plate(bg, inner, vb) {
    return wrap('<rect x="3" y="3" width="94" height="' + (vb ? 54 : 94) + '" rx="8" fill="' + bg + '" stroke="#fff" stroke-width="3"/>' + inner, vb);
  }
  function gantry(inner) {
    return wrap('<rect x="4" y="4" width="92" height="92" rx="4" fill="#111"/>' + inner);
  }
  function txt(s, x, y, size, fill, weight) {
    return '<text x="' + x + '" y="' + y + '" font-family="Arial, Helvetica, sans-serif" font-size="' + size + '" font-weight="' + (weight || 700) + '" fill="' + (fill || '#000') + '" text-anchor="middle" dominant-baseline="central">' + s + '</text>';
  }

  /* ---- glyphs (drawn around 0,0, about 40 units across) ---- */
  var K = '#000';
  var G = {
    crossroads: '<rect x="-3.5" y="-19" width="7" height="38" fill="' + K + '"/><rect x="-17" y="-3.5" width="34" height="7" fill="' + K + '"/>',
    tjunction: '<rect x="-18" y="-17" width="36" height="7" fill="' + K + '"/><rect x="-3.5" y="-12" width="7" height="31" fill="' + K + '"/>',
    sideroad: '<rect x="-3.5" y="-19" width="7" height="38" fill="' + K + '"/><rect x="-17" y="-2" width="16" height="7" fill="' + K + '"/>',
    roundabout: '<g fill="none" stroke="' + K + '" stroke-width="4.5"><path d="M-12 -6 A13 13 0 0 1 6 -13"/><path d="M12 -2 A13 13 0 0 1 2 13"/><path d="M-6 12 A13 13 0 0 1 -13 -2"/></g><g fill="' + K + '"><path d="M5 -19 L13 -12 L3 -8 Z"/><path d="M17 3 L7 16 L3 7 Z"/><path d="M-18 6 L-18 -6 L-9 1 Z"/></g>',
    bendright: '<path d="M-6 19 L-6 3 Q-6 -12 10 -16" fill="none" stroke="' + K + '" stroke-width="7"/>',
    bendleft: '<path d="M6 19 L6 3 Q6 -12 -10 -16" fill="none" stroke="' + K + '" stroke-width="7"/>',
    doublebend: '<path d="M-4 19 Q-4 8 4 4 Q10 0 4 -6 Q-4 -12 4 -19" fill="none" stroke="' + K + '" stroke-width="6"/>',
    narrowsboth: '<g fill="none" stroke="' + K + '" stroke-width="5"><path d="M-12 19 L-12 4 L-5 -5 L-5 -19"/><path d="M12 19 L12 4 L5 -5 L5 -19"/></g>',
    narrowsright: '<g fill="none" stroke="' + K + '" stroke-width="5"><path d="M-9 19 L-9 -19"/><path d="M12 19 L12 4 L3 -5 L3 -19"/></g>',
    twoway: '<g fill="' + K + '"><path d="M-8 19 L-8 -6 L-14 -6 L-8 -18 L-2 -6 L-8 -6 Z" stroke="' + K + '" stroke-width="2"/><path d="M8 -19 L8 6 L2 6 L8 18 L14 6 L8 6 Z" stroke="' + K + '" stroke-width="2"/></g>',
    signals: '<rect x="-8" y="-20" width="16" height="38" rx="4" fill="' + K + '"/><circle cx="0" cy="-12" r="4.5" fill="' + RED + '"/><circle cx="0" cy="-1" r="4.5" fill="#f5a300"/><circle cx="0" cy="10" r="4.5" fill="#12a150"/>',
    hilldown: '<path d="M-20 -14 L20 16 L-20 16 Z" fill="' + K + '"/>' + txt('10%', 4, -6, 11, K),
    hillup: '<path d="M20 -14 L20 16 L-20 16 Z" fill="' + K + '"/>' + txt('10%', -6, -6, 11, K),
    humps: '<path d="M-20 12 Q-12 -6 -4 12 Q4 -6 12 12 L20 12 L20 16 L-20 16 Z" fill="' + K + '"/>',
    uneven: '<path d="M-20 12 Q-15 2 -10 12 Q-5 4 0 12 Q5 2 10 12 Q15 5 20 12 L20 16 L-20 16 Z" fill="' + K + '"/>',
    slippery: '<rect x="-7" y="-18" width="14" height="10" rx="3" fill="' + K + '"/><path d="M-6 -4 Q-14 4 -6 10 Q2 16 -6 20 M6 -4 Q-2 4 6 10 Q14 16 6 20" fill="none" stroke="' + K + '" stroke-width="3"/>',
    person: '<g stroke="' + K + '" stroke-width="3.6" stroke-linecap="round" fill="none"><line x1="0" y1="-9" x2="0" y2="3"/><line x1="0" y1="3" x2="-6" y2="14"/><line x1="0" y1="3" x2="6" y2="14"/><line x1="0" y1="-6" x2="-6" y2="1"/><line x1="0" y1="-6" x2="6" y2="-1"/></g><circle cx="0" cy="-14" r="4" fill="' + K + '"/>',
    bike: '<g stroke="' + K + '" stroke-width="2.6" fill="none"><circle cx="-10" cy="7" r="7"/><circle cx="10" cy="7" r="7"/><path d="M-10 7 L-3 -5 L7 -5 L10 7 M-3 -5 L0 7 L-10 7 M7 -5 L5 -10 M-5 -8 L0 -8"/></g>',
    gate: '<g fill="' + K + '"><rect x="-20" y="-6" width="40" height="5"/><rect x="-20" y="4" width="40" height="5"/><rect x="-18" y="-10" width="4" height="26"/><rect x="14" y="-10" width="4" height="26"/><rect x="-6" y="-8" width="3" height="20"/><rect x="4" y="-8" width="3" height="20"/></g>',
    roadworks: '<circle cx="-4" cy="-15" r="4" fill="' + K + '"/><path d="M-4 -10 L-6 4 L-12 14 M-6 4 L0 14 M-5 -7 L6 -2" stroke="' + K + '" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M6 -2 L12 10" stroke="' + K + '" stroke-width="2.5"/><path d="M8 16 Q14 6 20 16 Z" fill="' + K + '"/>',
    dualends: '<g fill="' + K + '"><rect x="-13" y="-19" width="6" height="38"/><rect x="7" y="-19" width="6" height="38"/><rect x="-2" y="4" width="4" height="15"/></g>',
    queues: '<g fill="' + K + '"><rect x="-8" y="-20" width="16" height="9" rx="2"/><rect x="-10" y="-7" width="20" height="11" rx="2"/><rect x="-12" y="7" width="24" height="12" rx="2"/></g>',
    tunnel: '<path d="M-20 18 L-20 0 Q-20 -18 0 -18 Q20 -18 20 0 L20 18 L12 18 L12 0 Q12 -10 0 -10 Q-12 -10 -12 0 L-12 18 Z" fill="' + K + '"/>',
    children: '<g stroke="' + K + '" stroke-width="3.2" stroke-linecap="round" fill="none"><line x1="-6" y1="-8" x2="-6" y2="4"/><line x1="-6" y1="4" x2="-11" y2="15"/><line x1="-6" y1="4" x2="-1" y2="15"/><line x1="-6" y1="-5" x2="1" y2="-1"/><line x1="7" y1="-2" x2="7" y2="7"/><line x1="7" y1="7" x2="3" y2="15"/><line x1="7" y1="7" x2="11" y2="15"/></g><circle cx="-6" cy="-13" r="3.6" fill="' + K + '"/><circle cx="7" cy="-6" r="3" fill="' + K + '"/>',
    zebra: '<g fill="' + K + '"><rect x="-20" y="12" width="6" height="5"/><rect x="-9" y="12" width="6" height="5"/><rect x="2" y="12" width="6" height="5"/><rect x="13" y="12" width="6" height="5"/></g><g transform="translate(0 -4) scale(0.85)"><g stroke="' + K + '" stroke-width="3.6" stroke-linecap="round" fill="none"><line x1="0" y1="-9" x2="0" y2="3"/><line x1="0" y1="3" x2="-6" y2="14"/><line x1="0" y1="3" x2="6" y2="14"/><line x1="0" y1="-6" x2="-6" y2="1"/><line x1="0" y1="-6" x2="6" y2="-1"/></g><circle cx="0" cy="-14" r="4" fill="' + K + '"/></g>'
  };
  function carRear(fill) {
    return '<g fill="' + fill + '"><path d="M-6 -6 L6 -6 L8 -1 L-8 -1 Z"/><rect x="-10" y="-1" width="20" height="9" rx="2"/><rect x="-9" y="8" width="4" height="4"/><rect x="5" y="8" width="4" height="4"/></g>';
  }
  function arrow(rot, color) {
    return '<g transform="rotate(' + rot + ')" fill="' + (color || '#fff') + '"><rect x="-4" y="-6" width="8" height="26"/><path d="M-13 -4 L0 -20 L13 -4 Z"/></g>';
  }
  function turnArrow(dir, color) {
    var m = dir === 'left' ? -1 : 1;
    return '<g fill="none" stroke="' + (color || '#fff') + '" stroke-width="8"><path d="M' + (-6 * m) + ' 22 L' + (-6 * m) + ' 0 Q' + (-6 * m) + ' -8 ' + (4 * m) + ' -8 L' + (8 * m) + ' -8"/></g><path d="M' + (6 * m) + ' -18 L' + (20 * m) + ' -8 L' + (6 * m) + ' 2 Z" fill="' + (color || '#fff') + '"/>';
  }

  /* ---- road markings: a short top-down stretch of road ---- */
  function road(inner) {
    return wrap('<rect x="0" y="0" width="100" height="100" fill="#4a4d55"/><rect x="0" y="0" width="8" height="100" fill="#8f9399"/><rect x="92" y="0" width="8" height="100" fill="#8f9399"/>' + inner);
  }
  function dashes(x, len, gap, w, color) {
    var s = '';
    for (var y = -gap; y < 100; y += len + gap) s += '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + len + '" fill="' + (color || '#fff') + '"/>';
    return s;
  }
  function solid(x, w, color) { return '<rect x="' + (x - w / 2) + '" y="0" width="' + w + '" height="100" fill="' + (color || '#fff') + '"/>'; }
  var hatch = (function () {
    var s = '<clipPath id="hc"><path d="M50 0 L64 50 L50 100 L36 50 Z"/></clipPath><g clip-path="url(#hc)" stroke="#fff" stroke-width="3">';
    for (var y = -40; y < 140; y += 10) s += '<line x1="30" y1="' + y + '" x2="70" y2="' + (y + 25) + '"/>';
    s += '</g><path d="M50 0 L64 50 L50 100 L36 50 Z" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 5"/>';
    return s;
  })();
  var box = (function () {
    var s = '<rect x="12" y="20" width="76" height="60" fill="none" stroke="' + YEL + '" stroke-width="3"/><g stroke="' + YEL + '" stroke-width="2.5">';
    for (var i = -60; i < 80; i += 12) { s += '<line x1="' + (12 + i) + '" y1="20" x2="' + (72 + i) + '" y2="80"/><line x1="' + (88 - i) + '" y1="20" x2="' + (28 - i) + '" y2="80"/>'; }
    return '<clipPath id="bc"><rect x="12" y="20" width="76" height="60"/></clipPath>' + s.replace('<g ', '<g clip-path="url(#bc)" ') + '</g>';
  })();
  function zig(x) {
    var p = 'M' + x + ' 0';
    for (var y = 0; y <= 100; y += 10) p += ' L' + (x + ((y / 10) % 2 ? 4 : -4)) + ' ' + y;
    return '<path d="' + p + '" fill="none" stroke="#fff" stroke-width="2.5"/>';
  }

  var S = [
    // Warning signs: triangles
    { id: 'w-cross', family: 'warning', name: 'Crossroads ahead', look: 'Red-bordered triangle with a black plus shape', svg: warn(G.crossroads) },
    { id: 'w-t', family: 'warning', name: 'T-junction ahead', look: 'Red-bordered triangle with a black T shape', svg: warn(G.tjunction), extra: 'The thicker line shows which road has priority. In this sign the road you are on meets a road across it.' },
    { id: 'w-side', family: 'warning', name: 'Side road joining from the left', look: 'Red-bordered triangle with a vertical bar and a short branch to the left', svg: warn(G.sideroad) },
    { id: 'w-rbt', family: 'warning', name: 'Roundabout ahead', look: 'Red-bordered triangle with three curved arrows in a circle', svg: warn(G.roundabout) },
    { id: 'w-bendr', family: 'warning', name: 'Bend to the right ahead', look: 'Red-bordered triangle with a line curving to the right', svg: warn(G.bendright) },
    { id: 'w-double', family: 'warning', name: 'Double bend ahead, first to the left', look: 'Red-bordered triangle with an S-shaped line', svg: warn(G.doublebend), extra: 'On the real sign the curve shows which way the first bend goes. It may be reversed.' },
    { id: 'w-narrow', family: 'warning', name: 'Road narrows on both sides', look: 'Red-bordered triangle with two lines that come closer together', svg: warn(G.narrowsboth) },
    { id: 'w-narrowr', family: 'warning', name: 'Road narrows on the right', look: 'Red-bordered triangle with one straight line and one line bending in from the right', svg: warn(G.narrowsright) },
    { id: 'w-twoway', family: 'warning', name: 'Two-way traffic straight ahead', look: 'Red-bordered triangle with one arrow up and one arrow down', svg: warn(G.twoway), extra: 'Often placed where a one-way street or dual carriageway ends.' },
    { id: 'w-signals', family: 'warning', name: 'Traffic signals ahead', look: 'Red-bordered triangle with a set of traffic lights', svg: warn(G.signals) },
    { id: 'w-hilldown', family: 'warning', name: 'Steep hill downwards (10% gradient)', look: 'Red-bordered triangle with a black slope falling to the right and "10%"', svg: warn(G.hilldown), extra: 'Use a lower gear so engine braking helps control your speed.' },
    { id: 'w-hillup', family: 'warning', name: 'Steep hill upwards (10% gradient)', look: 'Red-bordered triangle with a black slope rising to the right and "10%"', svg: warn(G.hillup) },
    { id: 'w-humps', family: 'warning', name: 'Road humps ahead', look: 'Red-bordered triangle with two bumps on a line', svg: warn(G.humps) },
    { id: 'w-uneven', family: 'warning', name: 'Uneven road', look: 'Red-bordered triangle with a wavy, bumpy line', svg: warn(G.uneven) },
    { id: 'w-slippery', family: 'warning', name: 'Slippery road', look: 'Red-bordered triangle with a car above two wavy skid lines', svg: warn(G.slippery) },
    { id: 'w-zebra', family: 'warning', name: 'Pedestrian crossing ahead', look: 'Red-bordered triangle with a walking figure above stripes', svg: warn(G.zebra) },
    { id: 'w-children', family: 'warning', name: 'Children going to or from school', look: 'Red-bordered triangle with two running figures, one smaller', svg: warn(G.children), extra: 'May have a plate with flashing amber lights. When they flash, children are likely to be crossing: slow down.' },
    { id: 'w-cycle', family: 'warning', name: 'Cycle route ahead', look: 'Red-bordered triangle with a bicycle', svg: warn(G.bike) },
    { id: 'w-gate', family: 'warning', name: 'Level crossing with barrier or gate ahead', look: 'Red-bordered triangle with a gate', svg: warn(G.gate) },
    { id: 'w-works', family: 'warning', name: 'Road works', look: 'Red-bordered triangle with a figure digging with a spade', svg: warn(G.roadworks) },
    { id: 'w-dualends', family: 'warning', name: 'Dual carriageway ends', look: 'Red-bordered triangle with two thick bars and a short central bar that stops', svg: warn(G.dualends) },
    { id: 'w-queues', family: 'warning', name: 'Traffic queues likely ahead', look: 'Red-bordered triangle with three cars, one behind the other', svg: warn(G.queues) },
    { id: 'w-tunnel', family: 'warning', name: 'Tunnel ahead', look: 'Red-bordered triangle with an arch', svg: warn(G.tunnel) },

    // Orders: circles with a red ring
    { id: 'o-noentry', family: 'order', name: 'No entry for vehicular traffic', look: 'Red disc with a white horizontal bar', svg: wrap('<circle cx="50" cy="50" r="46" fill="' + RED + '"/><rect x="18" y="41" width="64" height="18" fill="#fff"/>'), extra: 'Seen at the exit end of a one-way street.' },
    { id: 'o-30', family: 'order', name: 'Maximum speed 30 mph', look: 'White circle with a red ring and the number 30', svg: order(txt('30', 0, 2, 38)) },
    { id: 'o-20zone', family: 'order', name: 'Start of a 20 mph zone', look: 'White rectangle with a red-ringed 20 and the word ZONE', svg: wrap('<rect x="10" y="3" width="80" height="94" rx="6" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="50" cy="40" r="28" fill="#fff" stroke="' + RED + '" stroke-width="7"/>' + txt('20', 50, 42, 26) + txt('ZONE', 50, 83, 17)), extra: 'A zone covers a whole area. The limit applies until you see a sign marking the end of the zone.' },
    { id: 'o-nsl', family: 'order', name: 'National speed limit applies', look: 'White disc with a black diagonal band', svg: wrap('<circle cx="50" cy="50" r="45" fill="#fff" stroke="#222" stroke-width="2"/><clipPath id="ns"><circle cx="50" cy="50" r="45"/></clipPath><rect x="38" y="-20" width="18" height="140" fill="#000" transform="rotate(45 50 50)" clip-path="url(#ns)"/>'), extra: 'For a car: 60 mph on single carriageways, 70 mph on dual carriageways and motorways (Rule 124).' },
    { id: 'o-noright', family: 'order', name: 'No right turn', look: 'Red-ringed circle with a black arrow turning right, crossed by a red diagonal line', svg: order(turnArrow('right', '#000'), { slash: true }) },
    { id: 'o-noleft', family: 'order', name: 'No left turn', look: 'Red-ringed circle with a black arrow turning left, crossed by a red diagonal line', svg: order(turnArrow('left', '#000'), { slash: true }) },
    { id: 'o-nouturn', family: 'order', name: 'No U-turns', look: 'Red-ringed circle with a black U-shaped arrow, crossed by a red diagonal line', svg: order('<path d="M-10 20 L-10 -4 Q-10 -16 2 -16 Q12 -16 12 -4 L12 6" fill="none" stroke="#000" stroke-width="7"/><path d="M2 4 L12 18 L22 4 Z" fill="#000"/>', { slash: true }) },
    { id: 'o-noovertake', family: 'order', name: 'No overtaking', look: 'Red-ringed circle with a black car on the left and a red car on the right', svg: order(at(-12, 0, 1.2, carRear('#000')) + at(12, 0, 1.2, carRear(RED))) },
    { id: 'o-novehicles', family: 'order', name: 'No vehicles except bicycles being pushed', look: 'Plain white circle with a red ring and nothing inside', svg: order('') },
    { id: 'o-nocycling', family: 'order', name: 'No cycling', look: 'Red-ringed circle with a black bicycle', svg: order(G.bike) },
    { id: 'o-nopeds', family: 'order', name: 'No pedestrians', look: 'Red-ringed circle with a walking figure', svg: order(G.person) },
    { id: 'o-weight', family: 'order', name: 'No vehicles over the maximum gross weight shown (7.5 tonnes)', look: 'Red-ringed circle with "7.5T"', svg: order(txt('7.5T', 0, 2, 24)) },
    { id: 'o-height', family: 'order', name: 'No vehicles over the height shown', look: 'Red-ringed circle with black triangles at top and bottom and 14\'6"', svg: order('<path d="M-8 -22 L8 -22 L0 -14 Z M-8 22 L8 22 L0 14 Z" fill="#000"/>' + txt('14\'6"', 0, 1, 18)) },
    { id: 'o-width', family: 'order', name: 'No vehicles wider than the width shown', look: 'Red-ringed circle with black triangles at left and right and 6\'6"', svg: order('<path d="M-30 -7 L-30 7 L-22 0 Z M30 -7 L30 7 L22 0 Z" fill="#000"/>' + txt('6\'6"', 0, 1, 16)) },
    { id: 'o-nostop', family: 'order', name: 'No stopping (clearway)', look: 'Blue circle with a red ring and a red X', svg: wrap('<circle cx="50" cy="50" r="44" fill="' + BLUE + '" stroke="' + RED + '" stroke-width="10"/><path d="M24 24 L76 76 M76 24 L24 76" stroke="' + RED + '" stroke-width="9"/>'), extra: 'Not even to pick up or set down passengers during the times shown.' },
    { id: 'o-nowait', family: 'order', name: 'No waiting', look: 'Blue circle with a red ring and a single red diagonal line', svg: wrap('<circle cx="50" cy="50" r="44" fill="' + BLUE + '" stroke="' + RED + '" stroke-width="10"/><path d="M24 24 L76 76" stroke="' + RED + '" stroke-width="9"/>') },
    { id: 'o-stop', family: 'order', name: 'Stop and give way', look: 'Red octagon with the word STOP', svg: wrap('<path d="M31 4 L69 4 L96 31 L96 69 L69 96 L31 96 L4 69 L4 31 Z" fill="' + RED + '" stroke="#fff" stroke-width="3"/>' + txt('STOP', 50, 52, 26, '#fff')), extra: 'The only eight-sided sign. You MUST stop at the line even if the road looks clear.' },
    { id: 'o-giveway', family: 'order', name: 'Give way to traffic on the major road', look: 'Upside-down red-bordered triangle above a plate reading GIVE WAY', svg: wrap('<path d="M8 8 L92 8 L50 72 Z" fill="#fff" stroke="' + RED + '" stroke-width="8" stroke-linejoin="round"/><rect x="14" y="78" width="72" height="18" fill="#fff" stroke="#000" stroke-width="1.5"/>' + txt('GIVE WAY', 50, 87, 12)), extra: 'The only upside-down triangle.' },
    { id: 'o-lollipop', family: 'order', name: 'Stop: children crossing (school crossing patrol)', look: 'Round sign on a pole reading STOP with two children', svg: wrap('<circle cx="50" cy="50" r="45" fill="#fff" stroke="' + RED + '" stroke-width="6"/>' + txt('STOP', 50, 32, 18) + at(50, 64, 0.8, G.children)), extra: 'You MUST stop when a school crossing patrol shows this sign (Rule 210).' },

    // Mandatory: blue circles
    { id: 'm-ahead', family: 'mandatory', name: 'Ahead only', look: 'Blue circle with a white arrow pointing up', svg: blueRound(arrow(0)) },
    { id: 'm-turnleft', family: 'mandatory', name: 'Turn left ahead', look: 'Blue circle with a white arrow bending left', svg: blueRound(turnArrow('left')) },
    { id: 'm-keepleft', family: 'mandatory', name: 'Keep left', look: 'Blue circle with a white arrow pointing down and to the left', svg: blueRound(arrow(-135)) },
    { id: 'm-mini', family: 'mandatory', name: 'Mini-roundabout (give way to traffic from the right)', look: 'Blue circle with three white curved arrows going clockwise', svg: blueRound(G.roundabout.replace(/#000/g, '#fff')) },
    { id: 'm-mincycle', family: 'mandatory', name: 'Route for pedal cycles only', look: 'Blue circle with a white bicycle', svg: blueRound(G.bike.replace(/#000/g, '#fff')) },
    { id: 'm-minspeed', family: 'mandatory', name: 'Minimum speed 30 mph', look: 'Blue circle with a white number 30', svg: blueRound(txt('30', 0, 2, 38, '#fff')) },
    { id: 'm-bus', family: 'mandatory', name: 'Buses and cycles only', look: 'Blue circle with the word BUS and a white bicycle', svg: blueRound(txt('BUS', 0, -12, 18, '#fff') + at(0, 12, 0.8, G.bike.replace(/#000/g, '#fff'))) },

    // Information
    { id: 'i-oneway', family: 'info', name: 'One-way traffic', look: 'Blue rectangle with a white arrow pointing up', svg: wrap('<rect x="22" y="3" width="56" height="94" rx="4" fill="' + BLUE + '" stroke="#fff" stroke-width="3"/>' + at(50, 54, 1.4, arrow(0))), extra: 'A rectangle, so it gives information. Compare with the blue circle "Ahead only", which is an order.' },
    { id: 'i-nothrough', family: 'info', name: 'No through road', look: 'Blue square with a white upright bar topped by a red bar', svg: plate(BLUE, '<rect x="42" y="36" width="16" height="50" fill="#fff"/><rect x="24" y="18" width="52" height="16" fill="' + RED + '"/>') },
    { id: 'i-parking', family: 'info', name: 'Parking place', look: 'Blue square with a white letter P', svg: plate(BLUE, txt('P', 50, 52, 64, '#fff')) },
    { id: 'i-hospital', family: 'info', name: 'Hospital ahead with accident and emergency facilities', look: 'Blue square with a white H and a red cross', svg: plate(BLUE, txt('H', 40, 52, 56, '#fff') + '<rect x="66" y="40" width="16" height="5" fill="' + RED + '"/><rect x="71.5" y="34.5" width="5" height="16" fill="' + RED + '"/>') },
    { id: 'i-motorway', family: 'info', name: 'Direction sign on a motorway', look: 'Blue rectangle with white text M25', svg: plate(BLUE, txt('M25', 50, 50, 34, '#fff')), extra: 'Blue backgrounds are used for motorway direction signs.' },
    { id: 'i-primary', family: 'info', name: 'Direction sign on a primary route', look: 'Green rectangle with yellow text A1', svg: plate(GREEN, txt('A1', 50, 50, 40, YEL)), extra: 'Green signs with yellow route numbers mark primary routes.' },
    { id: 'i-local', family: 'info', name: 'Direction sign on a non-primary or local route', look: 'White rectangle with a black border and black text B1234', svg: wrap('<rect x="3" y="3" width="94" height="94" rx="8" fill="#fff" stroke="#000" stroke-width="3"/>' + txt('B1234', 50, 50, 24)) },
    { id: 'i-tourist', family: 'info', name: 'Tourist attraction', look: 'Brown rectangle with a white symbol', svg: plate(BROWN, '<path d="M30 70 L50 30 L70 70 Z" fill="#fff"/>' + txt('Castle', 50, 82, 13, '#fff')) },
    { id: 'i-countdown', family: 'info', name: 'Countdown markers to a motorway exit (300, 200 and 100 yards)', look: 'Three blue posts with three, two and one white diagonal bars', svg: wrap('<g>' + [0, 1, 2].map(function (i) {
      var x = 10 + i * 30, bars = '';
      for (var b = 0; b < 3 - i; b++) bars += '<rect x="' + (x + 2) + '" y="' + (26 + b * 16) + '" width="20" height="6" fill="#fff" transform="rotate(-25 ' + (x + 12) + ' ' + (29 + b * 16) + ')"/>';
      return '<rect x="' + x + '" y="14" width="24" height="72" fill="' + BLUE + '"/>' + bars;
    }).join('') + '</g>') },

    // Motorway signals
    { id: 's-redx', family: 'signal', name: 'Lane closed: do not drive in this lane (red X)', look: 'Black panel with a red X', svg: gantry('<path d="M26 26 L74 74 M74 26 L26 74" stroke="' + RED + '" stroke-width="10"/>'), extra: 'You MUST NOT drive in a lane closed by a red X (Rule 258). Cameras enforce it.' },
    { id: 's-50ring', family: 'signal', name: 'Mandatory speed limit of 50 mph', look: 'Black panel with a white 50 inside a red ring', svg: gantry('<circle cx="50" cy="50" r="34" fill="none" stroke="' + RED + '" stroke-width="7"/>' + txt('50', 50, 52, 32, '#fff')), extra: 'A speed in a red ring is a legal limit (Rule 261). A speed without a ring is advisory.' },
    { id: 's-moveleft', family: 'signal', name: 'Move into the lane the arrow points to', look: 'Black panel with a white diagonal arrow pointing down-left', svg: gantry(at(50, 50, 1.3, arrow(-135))) },
    { id: 's-amber', family: 'signal', name: 'Hazard ahead: reduce speed until past it', look: 'Black panel with four flashing amber lamps', svg: gantry([[30, 30], [70, 30], [30, 70], [70, 70]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="10" fill="#f5a300"/>'; }).join('')), extra: 'Flashing amber lights warn of a hazard such as fog, an incident or a queue (Rule 257).' },
    { id: 's-redlights', family: 'signal', name: 'Do not go beyond this signal in any lane', look: 'Black panel with a pair of flashing red lamps', svg: gantry('<circle cx="30" cy="50" r="12" fill="' + RED + '"/><circle cx="70" cy="50" r="12" fill="' + RED + '"/>'), extra: 'Red lights flashing above every lane mean you MUST stop (Rule 258).' },

    // Road markings
    { id: 'r-doublesolid', family: 'marking', name: 'Double white lines: you must not cross or straddle them', look: 'Road from above with two solid white centre lines', svg: road(solid(46, 3) + solid(54, 3)), extra: 'Exceptions include passing a stationary vehicle, or overtaking a cyclist, horse or road maintenance vehicle doing 10 mph or less (Rule 129).' },
    { id: 'r-solidnear', family: 'marking', name: 'Double white lines with the solid line nearest you: you must not cross it', look: 'Road from above with a solid line on the left and a broken line on the right of the centre', svg: road(solid(46, 3) + dashes(54, 10, 6, 3)), extra: 'You drive on the left, so the left line is the one nearest you.' },
    { id: 'r-brokennear', family: 'marking', name: 'Double white lines with the broken line nearest you: you may cross to overtake if safe', look: 'Road from above with a broken line on the left and a solid line on the right of the centre', svg: road(dashes(46, 10, 6, 3) + solid(54, 3)), extra: 'You must be able to complete the overtake before you reach a solid line on your side.' },
    { id: 'r-hazardline', family: 'marking', name: 'Hazard warning line: long dashes, short gaps', look: 'Road from above with a centre line of long dashes and short gaps', svg: road(dashes(50, 22, 5, 3)), extra: 'Do not cross it unless you can see the road is clear well ahead (Rule 127).' },
    { id: 'r-hatch', family: 'marking', name: 'Hatched area bordered by broken lines: do not enter unless necessary and safe', look: 'Road from above with a diamond of diagonal stripes bordered by a broken white line', svg: road(hatch), extra: 'If the border is a solid line, you MUST NOT enter except in an emergency (Rule 130).' },
    { id: 'r-box', family: 'marking', name: 'Yellow box junction: do not enter unless your exit is clear', look: 'Road from above with a yellow box filled with criss-cross yellow lines', svg: road(box), extra: 'You may wait in the box when you want to turn right and are only stopped by oncoming traffic (Rule 174).' },
    { id: 'r-zigzag', family: 'marking', name: 'Zig-zag lines at a crossing: no parking or overtaking the leading vehicle', look: 'Road from above with white zig-zag lines along both edges', svg: road(zig(14) + zig(86) + dashes(50, 6, 10, 3)), extra: 'You MUST NOT park on them at any time or overtake the moving vehicle nearest the crossing (Rules 191 and 243).' },
    { id: 'r-doubleyellow', family: 'marking', name: 'Double yellow lines: no waiting at any time', look: 'Road from above with two yellow lines along the kerb', svg: road('<rect x="10" y="0" width="2.5" height="100" fill="' + YEL + '"/><rect x="15" y="0" width="2.5" height="100" fill="' + YEL + '"/>' + dashes(50, 10, 8, 3)), extra: 'Unless signs show seasonal restrictions (Rule 238).' },
    { id: 'r-giveway', family: 'marking', name: 'Give way to traffic on the major road', look: 'Road from above with a double broken white line across your side of the road', svg: road('<g fill="#fff">' + [10, 22, 34].map(function (x) { return '<rect x="' + x + '" y="40" width="8" height="3"/><rect x="' + x + '" y="47" width="8" height="3"/>'; }).join('') + '</g><path d="M30 80 L20 62 L40 62 Z" fill="none" stroke="#fff" stroke-width="2"/>' + dashes(50, 8, 8, 3)), extra: 'An inverted triangle painted on the road often comes before the lines.' },
    { id: 'r-stopline', family: 'marking', name: 'Stop line at a STOP sign', look: 'Road from above with a single solid white line across your side and the word STOP', svg: road('<rect x="8" y="38" width="42" height="5" fill="#fff"/>' + txt('STOP', 29, 62, 14, '#fff') + dashes(50, 8, 8, 3)) },
    { id: 'r-keepclear', family: 'marking', name: 'Keep clear: do not stop in this area', look: 'Road from above with KEEP CLEAR painted in white', svg: road('<rect x="10" y="20" width="80" height="60" fill="none" stroke="#fff" stroke-width="2"/>' + txt('KEEP', 50, 40, 18, '#fff') + txt('CLEAR', 50, 62, 18, '#fff')), extra: 'Used to leave a gap for traffic using a side entrance or exit (Rule 151).' }
  ];

  var WHY = {
    warning: 'Triangles warn you of a hazard ahead.',
    order: 'Circles give orders. A red ring or red disc usually tells you what you must not do.',
    mandatory: 'Blue circles give a positive order: what you must do.',
    info: 'Rectangles give information or directions.',
    signal: 'Motorway signals on gantries or the central reservation set lane use and speed limits.',
    marking: 'Road markings give orders and warnings painted on the road surface.'
  };

  var byId = {};
  S.forEach(function (s) { s.why = WHY[s.family] + (s.extra ? ' ' + s.extra : ''); byId[s.id] = s; });

  // Several signs can be on screen at once, so clip-path ids are made unique.
  var uid = 0;
  function render(id) {
    var s = byId[id];
    if (!s) return '';
    uid++;
    return s.svg.replace(/id="(\w+)"/g, 'id="$1_' + uid + '"').replace(/url\(#(\w+)\)/g, 'url(#$1_' + uid + ')');
  }

  window.TTSigns = { list: S, byId: byId, WHY: WHY, svg: render };
})();
