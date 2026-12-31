/* Openface: the content of every area.
   This is the only file you need to edit to change names, text or pictures.

   Pictures are listed in the order they are shown:
     still('file', [x, z], face, wide, 'What it shows')
     file   = assets/web/<file>.jpg and <file>-thumb.jpg
     Leave stills as [] for an area without a picture of its own; its button is then hidden.
     [x, z] = where the camera stands, in metres (see below)
     face   = where it looks on the plan: 0 = up, 90 = right, 180 = down, 270 = left
     wide   = angle of view in degrees

   Metres: x = 0 at the front of the kitchen block, growing towards Soi 14; z = 0 at the boundary on the kitchen side, growing towards the car lane.
   shape = outline of the area on the isometric picture, in its pixels: iso-closed.jpg for level 1, iso-open.jpg for levels 2 and 3.   at = where its label points
   plan = outline of the area on the key plan.   map = larger area shown beside the pictures.
   high = lies above its neighbours.   level: 1 = arrival, 2 = café, 3 = garden */
(() => {
const still = (file, from, face, wide, note) => ({ src: `assets/web/${file}.jpg`, thumb: `assets/web/${file}-thumb.jpg`, from, face, wide, note });
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const HALL = box(4.6, 6, 22.4, 17.6), GARDEN = box(18.6, 6, 34.6, 18.6);

window.OPENFACE_ROOMS = [
  {
    id: 'facade', level: 1, name: 'Façade and zen garden',
    shape: [[575, 1175], [610, 1150], [610, 1030], [690, 940], [785, 872], [900, 962], [1190, 1130], [1145, 1170], [1145, 1355], [1060, 1400], [980, 1435], [930, 1427], [660, 1238]], at: [905, 1235],
    text: 'A sweeping tiled roof lands beside a white textured block. Stone steps cross raked gravel, rocks and light planting to the door, with the counter bar on show behind glass.',
    includes: 'Stone path, entrance canopy, street-facing bar window',
    materials: ['Curved roof tiles', 'Textured white render', 'Dark timber', 'White gravel'],
    stills: [still('facade', [-2.5, 16.2], 62, 78, 'Tiled roof, white block and zen garden')],
    plan: [[0, 6.45], [6.95, 6.45], [6.95, 9.3], [4.95, 9.3], [4.95, 13.8], [6.95, 13.8], [6.95, 16.8], [1.6, 16.8], [0, 15.2]], map: box(-5, 5, 10, 19)
  },
  {
    id: 'counter', level: 2, name: 'Counter bar',
    shape: [[856, 842], [950, 792], [1345, 1068], [1345, 1212], [1262, 1252], [1240, 1300], [1050, 1235], [884, 1128], [884, 1010], [856, 1000]], at: [950, 1068],
    text: 'A long stainless steel counter, lit from below, runs the length of the front window. Baristas work in view of both the hall and the zen garden outside.',
    includes: 'Espresso bar, till, merchandise shelves around the column',
    materials: ['Brushed steel', 'Dark timber columns', 'Pebble plinth'],
    stills: [still('counter', [10.9, 14.6], 342, 84, 'Steel counter, lit from below')],
    plan: [[5.05, 9.4], [7.05, 9.4], [7.05, 6.5], [9.4, 6.5], [9.4, 16.65], [7.1, 16.65], [7.1, 13.7], [5.05, 13.7]], map: HALL
  },
  {
    id: 'hall', level: 2, name: 'Café hall',
    shape: [[1040, 885], [1155, 825], [1300, 745], [1370, 800], [1385, 850], [1520, 960], [1290, 1075], [1180, 1000]], at: [1330, 870],
    text: 'The main room sits under the full height of the roof, its white ceiling folding down between heavy timber beams. Square tables gather in fours around low dividers.',
    includes: 'Tables for four, tables for two, low storage dividers',
    materials: ['Polished concrete', 'Timber beams', 'Textured ceiling', 'Terrazzo tables'],
    stills: [still('hall', [8.2, 16], 46, 88, 'Timber beams under the folded white ceiling')],
    plan: box(9.45, 6.55, 16.15, 14.5), map: HALL
  },
  {
    id: 'communal', level: 2, name: 'Communal table',
    shape: [[1330, 765], [1395, 690], [1440, 690], [1590, 800], [1640, 900], [1600, 950], [1530, 965], [1385, 850], [1370, 800]], at: [1530, 890],
    text: 'One long timber table is threaded between two columns, facing the garden through full-width glass. Five seats on each side.',
    includes: 'Ten seats, garden view',
    materials: ['Solid timber top', 'Steel-framed chairs', 'Tan leather'],
    stills: [still('communal', [21.3, 11.6], 270, 80, 'Long timber table between two columns')],
    plan: box(16.15, 6.55, 18.95, 14.5), map: HALL
  },
  {
    id: 'banquette', level: 2, name: 'Banquette',
    shape: [[1295, 1175], [1290, 1075], [1520, 960], [1620, 925], [1658, 965], [1658, 1035], [1590, 1088], [1420, 1190], [1345, 1200]], at: [1470, 1085],
    text: 'A curved leather bench wraps the long side of the room below a low strip window, with the tree outside framed in the gable above.',
    includes: 'Curved bench, four round tables',
    materials: ['Channelled leather', 'Terrazzo', 'Fluted wall', 'Fabric panels'],
    stills: [still('banquette', [12.9, 11.8], 180, 88, 'Curved bench below the gable window')],
    plan: box(9.45, 14.5, 18.95, 16.7), map: HALL
  },
  {
    id: 'kitchen', level: 2, name: 'Kitchen and pass',
    shape: [[952, 795], [1035, 745], [1155, 825], [1060, 880], [1000, 900], [952, 860]], at: [1070, 815],
    text: 'The kitchen runs behind the hall, inside the white block, and opens to it through one glowing window, with bread and pastries on show and orders handed over at the counter.',
    includes: 'Open bakery window, check-out point, staff lockers behind',
    materials: ['Stacked stone tile', 'Concrete counter', 'Textured hood'],
    stills: [still('hall-bar', [16.3, 16.5], 337, 88, 'Glowing pass in the stone tile wall')],
    plan: box(9.1, 6.42, 16.9, 7.9), map: box(-.6, 1, 20, 17.4)
  },
  {
    id: 'balcony', level: 2, name: 'Balcony',
    shape: [[1035, 745], [1035, 695], [1192, 608], [1312, 695], [1312, 742], [1155, 825]], at: [1165, 735],
    text: 'A small balcony projects from the upper floor to meet the supporting beam. It stands over the pass and looks down the whole hall under the ridge.',
    includes: 'Glass balustrade, view of the hall',
    materials: ['Clear glass', 'Polished floor', 'Timber beam'],
    stills: [still('balcony', [12.9, 14.3], 0, 88, 'Balcony under the ridge')],
    plan: box(10.65, 7.05, 15.25, 9.5), high: true, map: HALL
  },
  {
    id: 'veranda', level: 3, name: 'Veranda',
    shape: [[1375, 555], [1445, 516], [1730, 715], [1730, 800], [1782, 838], [1930, 765], [2012, 838], [1862, 925], [1862, 970], [1800, 1005], [1770, 995], [1375, 690]], at: [1640, 790],
    text: 'Deep eaves shelter a walkway along the garden side of the café, edged with a timber step made for sitting. Sliding doors open the hall straight onto it.',
    includes: 'Timber sitting step, covered walkway, sliding doors',
    materials: ['Timber decking', 'Round-ended roof tiles', 'Stone post bases'],
    stills: [still('garden', [28.8, 11.4], 270, 86, 'Timber step and deep eaves, from the lawn')],
    plan: [[19.2, 6.5], [21.05, 6.5], [21.05, 14.05], [24.6, 14.05], [24.6, 16.8], [19.2, 16.8]], map: GARDEN
  },
  {
    id: 'garden', level: 3, name: 'Main garden',
    shape: [[1455, 520], [1785, 340], [1960, 345], [2200, 500], [1930, 668], [1930, 765], [1782, 838], [1730, 800], [1730, 715]], at: [1810, 560],
    text: 'A 110 m² lawn held between the café, the pavilion and a wall of textured mirror that doubles the green. Shown on an ordinary day and with a live band playing.',
    includes: 'Lawn, large tree, mirror wall',
    materials: ['Grass', 'Textured mirror', 'White render'],
    stills: [still('garden-pavilion', [26, 7.8], 180, 88, 'Open lawn framed by the pavilion and café'), still('garden-stage', [26, 7.8], 180, 88, 'Live band playing, with the pavilion as a stage')],
    plan: box(21.15, 6.5, 34.05, 13.95), map: GARDEN
  },
  {
    id: 'pavilion', level: 3, name: 'Pavilion',
    shape: [[1930, 668], [2246, 494], [2334, 550], [2336, 676], [2014, 838], [1930, 782]], at: [2110, 700],
    text: 'A slim glazed room with a bar counter facing the lawn. Its folding doors slide away and the same room becomes a stage.',
    includes: 'Garden bar seats, folding glass front, stage',
    materials: ['Dark timber', 'Polished plaster', 'Stacked stone tile', 'Steel stools'],
    stills: [still('pavilion', [31.2, 16.3], 300, 88, 'Bar counter facing the lawn')],
    plan: box(24.65, 14.1, 31.95, 16.85), map: GARDEN
  }
];
})();
