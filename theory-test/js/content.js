/* Lessons for the 14 DVSA theory test topics.
   Facts are paraphrased from The Highway Code (gov.uk, pages updated
   22 October 2025) and other gov.uk guidance, under the Open Government
   Licence v3.0. Rule numbers point to the Highway Code. "MUST" marks a
   legal requirement, as the Highway Code does. */
(function () {
  'use strict';

  /* own: a video made for this site. It plays from media/<own>.mp4 and the
     official YouTube video becomes a link under it. Without it, the official
     video is embedded. */
  function vid(id, title, by, own) { return { id: id, title: title, by: by, own: own }; }
  var DVSA = 'Driver and Vehicle Standards Agency (YouTube)';
  var NH = 'National Highways (YouTube)';

  var STOP_TABLE = '<table class="facts"><caption>Typical stopping distances (Rule 126). An average car length is 4 metres.</caption>' +
    '<thead><tr><th>Speed</th><th>Thinking</th><th>Braking</th><th>Total</th><th>Car lengths</th></tr></thead><tbody>' +
    '<tr><td>20 mph</td><td>6 m</td><td>6 m</td><td><b>12 m</b></td><td>3</td></tr>' +
    '<tr><td>30 mph</td><td>9 m</td><td>14 m</td><td><b>23 m</b></td><td>6</td></tr>' +
    '<tr><td>40 mph</td><td>12 m</td><td>24 m</td><td><b>36 m</b></td><td>9</td></tr>' +
    '<tr><td>50 mph</td><td>15 m</td><td>38 m</td><td><b>53 m</b></td><td>13</td></tr>' +
    '<tr><td>60 mph</td><td>18 m</td><td>55 m</td><td><b>73 m</b></td><td>18</td></tr>' +
    '<tr><td>70 mph</td><td>21 m</td><td>75 m</td><td><b>96 m</b></td><td>24</td></tr></tbody></table>' +
    '<p class="tip"><b>Pattern:</b> thinking distance in metres is the speed in mph × 0.3 (20 mph → 6 m, 70 mph → 21 m). Braking distance grows much faster: double the speed and braking distance roughly quadruples.</p>';

  var SPEED_TABLE = '<table class="facts"><caption>National speed limits in mph (Rule 124)</caption>' +
    '<thead><tr><th>Vehicle</th><th>Built-up areas</th><th>Single carriageway</th><th>Dual carriageway</th><th>Motorway</th></tr></thead><tbody>' +
    '<tr><td>Cars and motorcycles (and car-derived vans up to 2 tonnes laden)</td><td>30*</td><td>60</td><td>70</td><td>70</td></tr>' +
    '<tr><td>Cars towing caravans or trailers</td><td>30*</td><td>50</td><td>60</td><td>60</td></tr>' +
    '<tr><td>Buses, coaches and minibuses (up to 12 m long)</td><td>30*</td><td>50</td><td>60</td><td>70</td></tr>' +
    '<tr><td>Goods vehicles up to 7.5 tonnes</td><td>30*</td><td>50</td><td>60</td><td>70 (60 if articulated or towing)</td></tr>' +
    '<tr><td>Goods vehicles over 7.5 tonnes (England and Wales)</td><td>30*</td><td>50</td><td>60</td><td>60</td></tr></tbody></table>' +
    '<p class="small">* The 30 mph limit usually applies on roads with street lights. In Wales the default limit on these roads has been 20 mph since September 2023. Signs show where a different limit applies.</p>';

  var T = [
    {
      id: 'alertness', lessonSecs: 72, title: 'Alertness', icon: '👀',
      summary: 'Observation, mirrors, signals, distractions and tiredness.',
      lesson:
        '<h3>Look, then look again</h3>' +
        '<p>Most theory questions on alertness come down to one habit: know what is around you before you change anything. Use <b>Mirrors – Signal – Manoeuvre</b> (MSM) every time you move off, change lanes, turn, overtake, slow down or stop (Rule 161).</p>' +
        '<ul><li>Before moving off, use all mirrors and look round over your shoulder for the <b>blind spots</b> the mirrors cannot show (Rule 159).</li>' +
        '<li>Check mirrors early and often, so you always know what is behind you. Check them before you signal, not after.</li>' +
        '<li>Windscreen pillars can hide a pedestrian, cyclist or motorcyclist at a junction or roundabout. Move your head to look around them.</li>' +
        '<li>Before opening a door, look for cyclists and motorcyclists. Use the hand on the opposite side to the door (the "Dutch reach") so you turn your body and look back (Rule 239).</li></ul>' +
        '<h3>Signals</h3>' +
        '<p>Give clear signals in plenty of time, then cancel them (Rule 103). A signal does not give you any right to move. Only signal to warn or inform others, and watch for signals that could mislead you: a driver indicating left may be pulling in just past the side road, not turning into it.</p>' +
        '<p>Flash your headlights only to let other road users know you are there (Rule 110). Never assume someone else\'s flash means "go" (Rule 111).</p>' +
        '<h3>Junctions with a poor view</h3>' +
        '<p>Where your view is blocked by parked cars, buildings or hedges, creep forward slowly until you can see, ready to stop (Rule 170). Look out for motorcyclists and cyclists, who are easy to miss (Rule 211).</p>' +
        '<h3>Distractions</h3>' +
        '<div class="must"><p>You <b>MUST NOT</b> use a hand-held mobile phone, or a similar device such as a tablet, for any purpose while driving. This includes when you are stopped in traffic and when the device is offline. You <b>MUST NOT</b> use one while supervising a learner (Rule 149).</p>' +
        '<p>The only exceptions: calling 999 or 112 in a genuine emergency when it is unsafe or impractical to stop, and making a contactless payment while stationary.</p></div>' +
        '<p>Hands-free phones and sat navs are still distracting (Rule 150). Program the sat nav before you set off and stop somewhere safe to make or take calls. You can be prosecuted for not being in proper control even when hands-free.</p>' +
        '<p>Other distractions include loud music, eating, arguing with passengers, reading maps and adjusting the radio or other controls (Rule 148). Pull up safely before you deal with them.</p>' +
        '<h3>Tiredness</h3>' +
        '<ul><li>Don\'t start a long journey tired. A break of at least <b>15 minutes after every 2 hours</b> of driving is recommended (Rule 91).</li>' +
        '<li>If you feel sleepy, stop somewhere safe. On a motorway, leave at the next exit or services. Never stop on the hard shoulder for a rest.</li>' +
        '<li>Fresh air and a short burst of caffeine with a 15-minute rest help only briefly. They do not replace sleep.</li>' +
        '<li>Fatigue crashes are most common on long, monotonous roads such as motorways, especially at night and in the early afternoon.</li></ul>' +
        '<h3>Vision</h3>' +
        '<ul><li>You <b>MUST</b> be able to read a car number plate from <b>20 metres</b> in good daylight, with glasses or contact lenses if you need them (Rule 92).</li>' +
        '<li>If you are dazzled by bright sun or headlights, slow down and stop if you need to (Rule 93).</li>' +
        '<li>Don\'t wear tinted glasses or lenses when driving at night or in poor visibility (Rule 94).</li></ul>',
      flash: [
        ['What does MSM stand for?', 'Mirrors, Signal, Manoeuvre (Rule 161).'],
        ['How often should you take a break on a long journey?', 'At least 15 minutes after every 2 hours of driving (Rule 91).'],
        ['From how far must you be able to read a number plate?', '20 metres in good daylight (Rule 92).'],
        ['When may you use a hand-held phone while driving?', 'Only to call 999 or 112 in a genuine emergency when it is unsafe or impractical to stop, or to pay contactlessly while stationary (Rule 149).'],
        ['What is the only reason to flash your headlights?', 'To let other road users know you are there (Rule 110).'],
        ['Why look over your shoulder before moving off?', 'To check the blind spots your mirrors cannot show (Rule 159).'],
        ['What is the "Dutch reach"?', 'Opening a car door with the hand on the opposite side, so you turn and look for cyclists (Rule 239).'],
        ['You are dazzled by low sun. What should you do?', 'Slow down, and stop if necessary (Rule 93).']
      ]
    },
    {
      id: 'attitude', lessonSecs: 78, title: 'Attitude', icon: '🤝',
      summary: 'The hierarchy of road users, courtesy, following distances and priority.',
      lesson:
        '<h3>The hierarchy of road users (2022)</h3>' +
        '<p>Three rules added in January 2022 shape many questions:</p>' +
        '<ul><li><b>Rule H1:</b> Everyone should be considerate, but those who can cause the greatest harm have the greatest responsibility to reduce the danger they pose. Drivers of large vehicles carry the most, then cars, then motorcyclists, cyclists and horse riders. Pedestrians, especially children, older people and disabled people, are the most vulnerable.</li>' +
        '<li><b>Rule H2:</b> At a junction, give way to pedestrians who are crossing or waiting to cross the road you are turning into or out of. You <b>MUST</b> give way to pedestrians on a zebra crossing, and you should give way to people waiting to cross at one.</li>' +
        '<li><b>Rule H3:</b> Don\'t cut across cyclists, horse riders or horse-drawn vehicles going ahead when you turn into or out of a junction or change lane.</li></ul>' +
        '<h3>Keep your distance</h3>' +
        '<p>Leave at least a <b>two-second gap</b> to the vehicle in front on roads with fast-moving traffic and in tunnels. Double it on wet roads. On icy roads it may need to be up to <b>ten times</b> greater (Rule 126).</p>' +
        '<p>To measure it, note when the vehicle ahead passes a fixed point and say "Only a fool breaks the two-second rule". If you reach the point before you finish, drop back. If someone tailgates you, increase the gap ahead so you can brake more gently.</p>' +
        '<h3>Being overtaken and overtaking</h3>' +
        '<ul><li>If someone overtakes you, keep a steady speed or slow down. Never speed up (Rule 168).</li>' +
        '<li>If you drive a slow vehicle, pull in where it is safe to let a queue pass (Rule 169).</li>' +
        '<li>The speed limit is a maximum, not a target (Rule 125).</li></ul>' +
        '<h3>Courtesy and priority</h3>' +
        '<ul><li>Give priority to buses pulling out from stops when it is safe (Rule 223).</li>' +
        '<li>Be patient with learner, new and older drivers (Rules 216–217).</li>' +
        '<li>Don\'t use the horn aggressively. You <b>MUST NOT</b> sound it while stationary, or between <b>11.30 pm and 7 am</b> in a built-up area, unless another road user poses a danger (Rule 112).</li>' +
        '<li>Don\'t let others\' bad driving provoke you. Stay calm and let them go.</li>' +
        '<li>If another driver flashes their headlights at you, don\'t take it as an invitation to go. They may mean something else, or be signalling to someone else. Check it is safe yourself (Rule 111).</li></ul>' +
        '<h3>Emergency vehicles</h3>' +
        '<p>When you see or hear an emergency vehicle using flashing blue, red or green lights or sirens, help it pass, but do not break the law to do so: don\'t go through a red light, mount the kerb dangerously or stop on the brow of a hill (Rule 219).</p>' +
        '<h3>Crossings</h3>' +
        '<ul><li><b>Zebra:</b> give way to people waiting, and you MUST give way once they are on the crossing (Rule 195).</li>' +
        '<li><b>Pelican:</b> on flashing amber you <b>MUST</b> give way to pedestrians on the crossing. If there are none, go with caution (Rule 196).</li>' +
        '<li><b>Puffin and toucan:</b> no flashing amber; the lights stay red until pedestrians have crossed. Toucan crossings are shared with cyclists. Equestrian (pegasus) crossings are for horse riders.</li></ul>',
      flash: [
        ['What does Rule H1 say?', 'Those who can cause the greatest harm have the greatest responsibility to reduce the danger they pose to others.'],
        ['Rule H2: who gets priority at a junction you are turning into?', 'Pedestrians crossing or waiting to cross the road you are turning into or out of.'],
        ['What is the minimum gap in dry conditions on a fast road?', 'Two seconds (Rule 126).'],
        ['How much bigger should your gap be in the wet? On ice?', 'At least double in the wet, up to ten times on ice (Rule 126).'],
        ['What should you do when someone overtakes you?', 'Keep a steady speed or slow down. Never speed up (Rule 168).'],
        ['When must you not use your horn in a built-up area?', 'Between 11.30 pm and 7 am, and whenever stationary, unless another road user poses a danger (Rule 112).'],
        ['An ambulance with blue lights is behind you at a red light. Should you go through the red light?', 'No. Help it pass only where it is legal and safe (Rule 219).'],
        ['What does flashing amber mean at a pelican crossing?', 'Give way to pedestrians on the crossing. Go only if it is clear (Rule 196).']
      ]
    },
    {
      id: 'safety-vehicle', lessonSecs: 79, title: 'Safety and your vehicle', icon: '🔧',
      summary: 'Checks, tyres, brakes, warning lights, security and the environment.',
      videos: [vid('damj01nXcZU', '"Show me, tell me": show me questions 2026', DVSA, { file: 'show-me', title: 'Show me: the 7 questions' }), vid('uh8slnP76-w', '"Show me, tell me": tell me questions 2026', DVSA, { file: 'tell-me', title: 'Tell me: the safety checks to know' })],
      videoNote: 'The practical test asks these questions, but they cover the same vehicle checks the theory test asks about.',
      lesson:
        '<h3>Before you drive</h3>' +
        '<p>Make sure your vehicle is roadworthy and that you are fit to drive (Rule 97). Adjust your seat, mirrors and head restraint. The head restraint should be level with your eyes or the top of your ears and as close to the back of your head as is comfortable: it protects your neck in a collision.</p>' +
        '<p>A common checklist is <b>POWDER</b>: Petrol (fuel), Oil, Water (coolant and screen wash), Damage, Electrics (lights, indicators, horn), Rubber (tyres and wipers).</p>' +
        '<h3>Tyres</h3>' +
        '<div class="must"><p>Car tyres <b>MUST</b> have a tread depth of at least <b>1.6 mm</b> across the central three-quarters of the tread, in a continuous band around the whole circumference (Annex 6). They <b>MUST</b> be the right type and pressure for the vehicle and load, and free of cuts and bulges.</p></div>' +
        '<ul><li>Check pressures when the tyres are cold, and adjust them for heavy loads as the handbook says.</li>' +
        '<li>Under-inflated tyres wear faster, waste fuel and make steering and braking worse. Over-inflated tyres reduce grip.</li>' +
        '<li>If a tyre bursts, hold the steering wheel firmly, let the vehicle slow down gradually and stop at the side of the road.</li></ul>' +
        '<h3>Brakes, steering and suspension</h3>' +
        '<ul><li><b>ABS</b> (anti-lock brakes) stops the wheels locking so you can still steer while braking hard. It does not necessarily shorten your stopping distance, and on loose or wet surfaces distances can still be long (Rule 120).</li>' +
        '<li>After driving through deep water or a ford, test your brakes gently at low speed (Rule 121).</li>' +
        '<li>Worn shock absorbers make the car bounce, roll on bends and take longer to stop.</li>' +
        '<li>Power steering that suddenly feels heavy may mean a fault or low fluid.</li>' +
        '<li>Don\'t coast (drive with the clutch down or in neutral). It reduces control and engine braking (Rule 122).</li></ul>' +
        '<h3>Warning lights</h3>' +
        '<p>Know what each dashboard light means from the vehicle handbook. A red light (for example oil pressure or brake system) means stop as soon as it is safe. Lights, indicators and brake lights <b>MUST</b> work and be clean (Annex 6).</p>' +
        '<h3>Seat belts and children</h3>' +
        '<ul><li>You <b>MUST</b> wear a seat belt where fitted, unless exempt. The driver is responsible for passengers under 14 (Rules 99–100).</li>' +
        '<li>Children up to <b>135 cm</b> tall or their <b>12th birthday</b>, whichever comes first, <b>MUST</b> use the right child restraint (Rule 99).</li>' +
        '<li>You <b>MUST NOT</b> fit a rear-facing baby seat in a seat protected by an active frontal airbag (Rule 101).</li></ul>' +
        '<h3>Security</h3>' +
        '<p>Lock the car and remove the key, close windows, and take valuables with you or keep them out of sight. Park in well-lit places. An immobiliser and etching the registration number on the windows deter thieves.</p>' +
        '<h3>The environment</h3>' +
        '<ul><li>Don\'t leave the engine running unnecessarily while stationary (Rule 123).</li>' +
        '<li>Drive smoothly: plan ahead, avoid harsh acceleration and braking, change up gears early, and keep tyres correctly inflated.</li>' +
        '<li>Remove roof racks and boxes when not in use: they add drag and use more fuel.</li>' +
        '<li>A catalytic converter reduces harmful exhaust gases. Dispose of old oil and batteries at a recycling site, never in a drain.</li>' +
        '<li>When charging an electric vehicle, avoid trailing cables across pavements that could trip pedestrians (Rule 239).</li></ul>',
      flash: [
        ['Minimum tread depth for car tyres?', '1.6 mm across the central three-quarters, around the whole circumference (Annex 6).'],
        ['What does ABS let you do?', 'Keep steering while braking hard, because the wheels do not lock (Rule 120).'],
        ['What should you do after driving through a ford?', 'Test your brakes gently at low speed (Rule 121).'],
        ['Why is coasting dangerous?', 'It reduces your control and engine braking (Rule 122).'],
        ['Where should the head restraint be?', 'Level with your eyes or the top of your ears, close to the back of your head.'],
        ['Up to what height must a child use a child restraint?', '135 cm, or their 12th birthday if that comes first (Rule 99).'],
        ['Where must you never fit a rear-facing baby seat?', 'In a seat protected by an active frontal airbag (Rule 101).'],
        ['Name two eco-driving habits.', 'Plan ahead and drive smoothly, change up early, keep tyres inflated, remove an unused roof box, avoid idling.']
      ]
    },
    {
      id: 'safety-margins', lessonSecs: 80, title: 'Safety margins', icon: '📏',
      summary: 'Stopping distances, following gaps and driving in bad weather.',
      lesson:
        '<h3>Stopping distances</h3>' +
        '<p>Overall stopping distance = <b>thinking distance</b> (the distance you travel before you react) + <b>braking distance</b>. Never get closer than your overall stopping distance to the vehicle ahead (Rule 126). Learn this table: it appears in many questions.</p>' + STOP_TABLE +
        '<h3>Gaps</h3>' +
        '<ul><li>Two seconds in good conditions; at least double in the wet; up to ten times on ice (Rule 126).</li>' +
        '<li>In a tunnel, keep a two-second gap. Large vehicles should keep four seconds. If you stop in a tunnel, leave at least <b>5 metres</b> to the vehicle in front (Rule 126).</li></ul>' +
        '<h3>Wet roads (Rule 227)</h3>' +
        '<p>Stopping distances are at least double. If the steering suddenly feels light, the tyres may be <b>aquaplaning</b> on a film of water: ease off the accelerator and slow down gradually. Spray from large vehicles cuts your view, so drop back.</p>' +
        '<h3>Ice and snow (Rules 228–231)</h3>' +
        '<ul><li>Don\'t drive unless your journey is essential. Clear all windows, lights, mirrors and number plates, and snow from the roof.</li>' +
        '<li>Stopping distances can be <b>ten times</b> greater than on dry roads (Rule 230).</li>' +
        '<li>Use the highest gear you can, and accelerate, steer and brake gently. Steering that feels light and quiet tyre noise can mean ice.</li>' +
        '<li>To move off in snow, use a higher gear than usual to stop the wheels spinning.</li></ul>' +
        '<h3>Skids (Rule 119)</h3>' +
        '<p>Skids are caused by braking, accelerating or steering too harshly, or by going too fast for the conditions. To recover, remove the cause: release the brake or ease off the accelerator, and steer smoothly in the same direction as the skid. If the back of the car slides to the right, steer to the right.</p>' +
        '<h3>Fog (Rules 234–236)</h3>' +
        '<ul><li>You <b>MUST</b> use headlights when visibility is seriously reduced, generally less than <b>100 metres</b> (Rule 226).</li>' +
        '<li>You may use fog lights then, but you <b>MUST</b> switch them off when visibility improves, because they dazzle others and can hide your brake lights (Rule 114).</li>' +
        '<li>Don\'t hang on to the tail lights of the vehicle ahead: it gives a false sense of security.</li></ul>' +
        '<h3>Wind (Rules 232–233)</h3>' +
        '<p>Strong gusts affect high-sided vehicles, cyclists, motorcyclists and horse riders most. Watch for gaps between buildings, bridges and open stretches of road, and leave extra room when you pass them.</p>' +
        '<h3>Hills and bends</h3>' +
        '<p>Brake before a bend, while you are still travelling in a straight line, not in it. Going downhill, use a lower gear so engine braking helps control your speed. Overtaking uphill or near a bend needs more distance than you think.</p>',
      flash: [
        ['Total stopping distance at 30 mph?', '23 metres: 9 m thinking + 14 m braking (6 car lengths).'],
        ['Total stopping distance at 70 mph?', '96 metres: 21 m thinking + 75 m braking (24 car lengths).'],
        ['Total stopping distance at 50 mph?', '53 metres: 15 m thinking + 38 m braking.'],
        ['Thinking distance at 60 mph?', '18 metres.'],
        ['How much greater can stopping distances be on ice?', 'Up to ten times (Rules 126 and 230).'],
        ['How do you recover from a rear-wheel skid to the right?', 'Ease off the cause and steer smoothly to the right (Rule 119).'],
        ['When must you use headlights in fog?', 'When visibility is seriously reduced, generally under 100 metres (Rule 226).'],
        ['Steering suddenly goes light on a wet road. What is happening?', 'Aquaplaning. Ease off the accelerator and slow down gradually (Rule 227).'],
        ['Minimum gap when stopped in a tunnel?', '5 metres (Rule 126).']
      ]
    },
    {
      id: 'hazard-awareness', lessonSecs: 77, title: 'Hazard awareness', icon: '⚠️',
      summary: 'Spotting developing hazards, impairment by drink, drugs or health, and anticipation.',
      videos: [vid('SdQRkmdhwJs', 'Hazard perception test 2026: official DVSA guide', DVSA, { file: 'hazard-test', title: 'The hazard perception test: how it works' })],
      videoNote: 'The official video linked below is the one DVSA uses on gov.uk to introduce the hazard perception test.',
      lesson:
        '<h3>What is a developing hazard?</h3>' +
        '<p>A hazard is anything that might make you change speed, direction or stop. A <b>developing hazard</b> is one that is becoming a problem, such as a pedestrian walking towards the kerb or a car about to pull out. The earlier you spot one, the more time you have to respond.</p>' +
        '<p>Use a routine: <b>Look</b> (scan near, middle and far, and your mirrors), <b>Assess</b> (what could happen?), <b>Decide</b> (what will you do?), <b>Act</b>.</p>' +
        '<h3>Clues that a hazard is coming</h3>' +
        '<ul><li><b>Parked cars:</b> children can step out between them; doors can open; vehicles can pull out.</li>' +
        '<li><b>Schools, parks, ice-cream vans:</b> children run without looking (Rules 207 and 208).</li>' +
        '<li><b>A ball or a dog in the road:</b> expect a child or owner to follow.</li>' +
        '<li><b>Side roads and driveways:</b> vehicles may emerge.</li>' +
        '<li><b>Brake lights ahead, or hazard lights on a fast road:</b> a queue is forming.</li>' +
        '<li><b>A bus at a stop:</b> it may pull out, and passengers may walk out from in front of it.</li>' +
        '<li><b>Horse droppings, mud, gateways:</b> horses or farm vehicles may be near.</li>' +
        '<li><b>Warning signs:</b> they tell you what is ahead before you can see it.</li></ul>' +
        '<h3>Drink, drugs and medicine</h3>' +
        '<div class="must"><p>You <b>MUST NOT</b> drive with a breath alcohol level above <b>35 microgrammes per 100 ml</b> (blood <b>80 mg per 100 ml</b>) in England and Wales, or <b>22</b> (blood <b>50</b>) in Scotland (Rule 95). You <b>MUST NOT</b> drive under the influence of drugs or medicine, or with certain illegal drugs above specified limits in your blood (Rule 96).</p></div>' +
        '<ul><li>Alcohol slows reactions, impairs judgement of speed and distance and gives false confidence. It can stay in your body into the next morning.</li>' +
        '<li>Many medicines can cause drowsiness. Check the label and ask a doctor or pharmacist before you drive.</li>' +
        '<li>A drink-driving conviction means a ban of at least 12 months (Annex 5).</li></ul>' +
        '<h3>Your own state</h3>' +
        '<p>Don\'t drive when tired, ill, upset or angry. Tell DVLA about medical conditions that could affect your driving.</p>' +
        '<h3>The hazard perception test</h3>' +
        '<p>You watch 14 clips. Each has at least one developing hazard, and one clip has two: 15 in total. Click as soon as you see a hazard start to develop. Each scores up to 5 points, so the maximum is 75. The pass mark is 44. Clicking continuously or in a pattern scores zero for that clip, and you cannot replay or review clips. Practise with the simulator on this site.</p>',
      flash: [
        ['What makes a hazard "developing"?', 'It is starting to need a response from you, such as a change of speed or direction.'],
        ['England and Wales breath alcohol limit?', '35 microgrammes per 100 ml of breath (blood: 80 mg per 100 ml) (Rule 95).'],
        ['Scotland breath alcohol limit?', '22 microgrammes per 100 ml of breath (blood: 50 mg per 100 ml) (Rule 95).'],
        ['Minimum ban for drink driving?', '12 months (Annex 5).'],
        ['A ball bounces into the road. What should you expect?', 'A child chasing it.'],
        ['Hazard perception: number of clips and hazards?', '14 clips, 15 developing hazards (one clip has two).'],
        ['Hazard perception pass mark?', '44 out of 75.'],
        ['What happens if you click continuously or in a pattern?', 'You score zero for that clip.']
      ]
    },
    {
      id: 'vulnerable', lessonSecs: 75, title: 'Vulnerable road users', icon: '🚸',
      summary: 'Pedestrians, cyclists, motorcyclists, horse riders, animals and people who need extra care.',
      lesson:
        '<p>Pedestrians, cyclists, motorcyclists and horse riders are the road users most likely to be injured in a collision (Rule 204). Under the hierarchy of road users, you carry more responsibility than they do (Rule H1).</p>' +
        '<h3>Passing distances (Rule 163)</h3>' +
        '<table class="facts"><thead><tr><th>Passing</th><th>Space and speed</th></tr></thead><tbody>' +
        '<tr><td>Cyclists</td><td>At least <b>1.5 m</b> at speeds up to 30 mph; more at higher speeds</td></tr>' +
        '<tr><td>Horse riders and horse-drawn vehicles</td><td>At least <b>2 m</b>, at a speed under <b>10 mph</b></td></tr>' +
        '<tr><td>Pedestrians walking in the road</td><td>At least <b>2 m</b>, at low speed</td></tr></tbody></table>' +
        '<p>If you cannot give that space, wait behind.</p>' +
        '<h3>Pedestrians (Rules 205–210)</h3>' +
        '<ul><li>Give way to pedestrians crossing or waiting to cross a road you are turning into or out of (Rules H2 and 170).</li>' +
        '<li>Take extra care in busy shopping streets and near bus stops, where people may step out (Rule 206). Children and older people may misjudge your speed or step out without looking (Rule 207).</li>' +
        '<li>A white cane or a guide dog means a person is blind or partially sighted. A white cane with a red band, or a dog with a red and white harness, means they are deafblind (Rule 207).</li>' +
        '<li>Drive slowly near schools. Take care when passing a stopped bus showing a "School Bus" sign (Rule 209). You <b>MUST</b> stop when a school crossing patrol shows a "Stop for children" sign (Rule 210).</li>' +
        '<li>On rural roads without pavements, expect people walking in the road, often on your side, facing you.</li></ul>' +
        '<h3>Cyclists</h3>' +
        '<ul><li>Cyclists may ride in the centre of the lane on quiet roads, in slow traffic and when approaching junctions or road narrowings, to make themselves seen (Rule 72). They may ride two abreast (Rule 66).</li>' +
        '<li>Don\'t cut across a cyclist going ahead when you turn (Rule H3). Watch for them on your left before turning left.</li>' +
        '<li>At roundabouts, give priority to cyclists on the roundabout. Cyclists may stay in the left lane while signalling right to go round (Rule 186).</li>' +
        '<li>Advanced stop lines: wait at the first white line when the lights are red, leaving the area ahead for cyclists (Rule 178).</li>' +
        '<li>Don\'t drive or park in a cycle lane marked by a solid white line during its hours of operation (Rule 140).</li></ul>' +
        '<h3>Motorcyclists (Rules 211–213)</h3>' +
        '<p>They are small and easy to miss, especially at junctions. Always look out for them before you emerge. Give them as much room as a car when overtaking (Rule 212). In windy weather they can be blown off course.</p>' +
        '<h3>Horses and animals (Rules 214–215)</h3>' +
        '<ul><li>When you see a horse, slow to a maximum of <b>10 mph</b>. Be patient, don\'t sound your horn or rev your engine, and pass wide and slowly (Rule 215).</li>' +
        '<li>Riders may ride two abreast and may ride in the centre of the lane.</li>' +
        '<li>Slow down for animals in the road. If a herd is being moved, stop and switch off your engine if asked (Rule 214).</li></ul>' +
        '<h3>Other drivers needing care</h3>' +
        '<ul><li>Older drivers may have slower reactions (Rule 216). Learners may stall or brake suddenly (Rule 217).</li>' +
        '<li>Powered wheelchairs and mobility scooters are slow: on the road they travel at up to 8 mph. On a dual carriageway with a limit over 50 mph they must use a flashing amber beacon (Rules 220 and 225).</li>' +
        '<li>Electric vehicles such as milk floats and trams can be very quiet, so you may not hear them coming (Rule 224).</li></ul>',
      flash: [
        ['Minimum space when overtaking a cyclist at up to 30 mph?', '1.5 metres, more at higher speeds (Rule 163).'],
        ['Speed and space when passing a horse?', 'Under 10 mph and at least 2 metres (Rules 163 and 215).'],
        ['What does a white cane with a red band mean?', 'The person is deafblind (Rule 207).'],
        ['Must you stop for a school crossing patrol sign?', 'Yes. You MUST stop when they show "Stop for children" (Rule 210).'],
        ['Why might a cyclist ride in the middle of the lane?', 'To be seen and to stop unsafe overtaking: on quiet roads, in slow traffic and near junctions (Rule 72).'],
        ['Who has priority on a roundabout: you or a cyclist already on it?', 'The cyclist (Rule 186).'],
        ['Top road speed of a class 3 mobility scooter?', '8 mph (Rule 220).'],
        ['Which road users are most likely to be injured?', 'Pedestrians, cyclists, motorcyclists and horse riders (Rule 204).']
      ]
    },
    {
      id: 'other-vehicles', lessonSecs: 77, title: 'Other types of vehicle', icon: '🚌',
      summary: 'Lorries, buses, trams, motorcycles, slow and emergency vehicles.',
      lesson:
        '<h3>Large vehicles (Rules 221–222)</h3>' +
        '<ul><li>Long vehicles may need to move out to the right before turning left, or take up more than one lane at a roundabout. Don\'t try to squeeze past on the inside (Rules 186–187 and 221).</li>' +
        '<li>Drivers of large vehicles have large blind spots. If you cannot see the driver\'s mirrors, they cannot see you.</li>' +
        '<li>Drop back when following one: you will see further ahead, and the driver can see you (Rule 222).</li>' +
        '<li>When overtaking one, allow much more space and time. Watch for buffeting by wind, and spray in the wet.</li></ul>' +
        '<h3>Buses, coaches and trams (Rule 223)</h3>' +
        '<ul><li>Give priority to buses signalling to pull out from a stop, when it is safe.</li>' +
        '<li>Watch for passengers stepping out from in front of a stopped bus.</li>' +
        '<li>Trams cannot steer to avoid you and are almost silent. Don\'t drive in lanes reserved for trams. Take care crossing tram tracks, especially on two wheels (Rules 300–307).</li>' +
        '<li>Bus lanes: don\'t drive in one during its hours of operation unless signs allow it (Rule 141).</li></ul>' +
        '<h3>Slow vehicles</h3>' +
        '<ul><li>A flashing amber beacon warns that a vehicle is slow-moving or stopped, such as a tractor, gritter, or breakdown or maintenance vehicle, or that it is carrying an abnormal (very wide or long) load (Rule 225). Be ready to slow down.</li>' +
        '<li>Don\'t overtake a gritter or snow plough spreading salt unless it is safe and the road ahead is clear.</li>' +
        '<li>Expect slow farm vehicles on rural roads, and mud on the road near field entrances.</li></ul>' +
        '<h3>Emergency and incident vehicles (Rule 219)</h3>' +
        '<p>Police, fire and ambulance vehicles use blue lights. Doctors on call may use green lights. Highway authority traffic officers and recovery vehicles use flashing amber lights. Pull over safely and let them pass, without breaking the law.</p>' +
        '<h3>Motorcycles and cyclists</h3>' +
        '<p>They can be hard to see and may be affected by wind, potholes and road surfaces. When following a motorcycle, keep a good gap: it can stop more quickly than you expect, and the rider may need to swerve around hazards.</p>' +
        '<h3>Speed limits for other vehicles</h3>' + SPEED_TABLE,
      flash: [
        ['A lorry signals left but moves right first. Why?', 'To make room to turn left. Do not pass on the inside (Rule 221).'],
        ['When should you give priority to a bus?', 'When it signals to pull out from a stop, if it is safe (Rule 223).'],
        ['What does a flashing amber beacon on a vehicle mean?', 'A slow-moving vehicle, such as a tractor, gritter or breakdown truck (Rule 225).'],
        ['What colour lights may a doctor on call use?', 'Green (Rule 219).'],
        ['Why drop back behind a large vehicle?', 'To see further ahead and so the driver can see you in their mirrors (Rule 222).'],
        ['Speed limit for a car towing a caravan on a dual carriageway?', '60 mph (Rule 124).'],
        ['Why take extra care near trams?', 'They are quiet and cannot steer to avoid you (Rule 223 and Rules 300–307).']
      ]
    },
    {
      id: 'handling', lessonSecs: 81, title: 'Vehicle handling', icon: '🛞',
      summary: 'Control in different conditions, road surfaces, traffic calming and night driving.',
      lesson:
        '<h3>Control of the vehicle (Rules 117–122)</h3>' +
        '<ul><li>Brake early and lightly, then more firmly as needed, and ease off just before you stop (Rule 117).</li>' +
        '<li>In an emergency stop, brake firmly. With ABS, keep your foot down hard and steer if you need to (Rules 118 and 120).</li>' +
        '<li>Water can make brakes less effective. Test them after a flood or ford (Rule 121).</li>' +
        '<li>Coasting reduces control (Rule 122).</li></ul>' +
        '<h3>Fords and floods</h3>' +
        '<p>Check the depth before you enter. Drive through slowly in a low gear, keeping the engine speed up so water does not enter the exhaust, then test your brakes.</p>' +
        '<h3>Hills</h3>' +
        '<p>Going downhill, change to a lower gear to use engine braking and avoid overheating the brakes. On a steep uphill, the engine works harder, so select a lower gear before the climb.</p>' +
        '<h3>Road surfaces</h3>' +
        '<ul><li>Loose chippings: slow down and keep well back, because stones fly up.</li>' +
        '<li>Wet leaves, diesel spills, mud and ice reduce grip.</li>' +
        '<li>Tram rails and drain covers are slippery, especially for two-wheelers.</li></ul>' +
        '<h3>Traffic calming and rural roads</h3>' +
        '<ul><li>Road humps, chicanes and narrowings are there to slow you down. Keep speed down and don\'t overtake in these areas (Rule 153).</li>' +
        '<li>In residential streets, drive slowly. A 20 mph limit may apply (Rule 152).</li>' +
        '<li>On country roads, be ready for sharp bends, slow vehicles, pedestrians and horses (Rule 154).</li>' +
        '<li>On single-track roads, pull into a passing place on your left, or wait opposite one on your right, to let oncoming traffic pass, or to let traffic behind overtake (Rule 155). Don\'t park in passing places (Rule 156).</li></ul>' +
        '<h3>Night and visibility</h3>' +
        '<ul><li>Use dipped headlights at night in built-up areas and in dull daytime weather. Dip main beam to avoid dazzling others (Rules 113–116).</li>' +
        '<li>In the daytime, you <b>MUST</b> use headlights when visibility is seriously reduced, generally to less than 100 metres, for example in heavy rain, spray or fog (Rule 226).</li>' +
        '<li>If you are dazzled by oncoming headlights, slow down and stop if necessary.</li>' +
        '<li>Hazard warning lights: use them when stationary to warn of an obstruction. You <b>MUST NOT</b> use them while driving except on a motorway or unrestricted dual carriageway to warn traffic behind of a hazard ahead (Rule 116).</li></ul>' +
        '<h3>Road works and contraflows</h3>' +
        '<p>Obey all signs and temporary speed limits. Get into the correct lane early, keep a safe distance and don\'t change lanes in the works (Rule 288).</p>' +
        '<h3>Weather</h3>' +
        '<p>Rain, ice, fog, wind and heat all affect handling. See the safety margins lesson. In hot weather, the road surface can soften and become slippery after rain (Rule 237).</p>',
      flash: [
        ['How should you drive through a ford?', 'Slowly in a low gear with the engine speed up, then test your brakes.'],
        ['Why use a low gear going downhill?', 'Engine braking helps control speed and stops the brakes overheating.'],
        ['When may you use hazard lights while moving?', 'Only on a motorway or unrestricted dual carriageway, briefly, to warn of a hazard ahead (Rule 116).'],
        ['What should you do on a single-track road when a car comes the other way?', 'Pull into a passing place on your left, or wait opposite one on your right (Rule 155).'],
        ['May you overtake in a traffic-calmed area?', 'No, you should not (Rule 153).'],
        ['What should you do on loose chippings?', 'Slow down and keep well back from the vehicle ahead.']
      ]
    },
    {
      id: 'motorway', lessonSecs: 85, title: 'Motorway rules', icon: '🛣️',
      summary: 'Joining, lanes, signals, smart motorways and breakdowns.',
      videos: [
        vid('2zimOYQl5Wg', 'How do smart motorways work?', NH, { file: 'smart-motorways', title: 'How smart motorways work' }),
        vid('b7td-kvy0nM', 'Do you know what to do when you see a red X?', NH, { file: 'red-x', title: 'Red X: what it means and what to do' }),
        vid('WY6vNFKWsOE', 'What do the traffic signs and signals mean?', NH, { file: 'motorway-signals', title: 'Motorway signs and signals explained' }),
        vid('tPKMMysOQMk', 'National Highways emergency areas', NH, { file: 'emergency-areas', title: 'Emergency areas: when and how to use them' }),
        vid('RYgz9Rz5WDo', 'What if you break down on a motorway?', NH, { file: 'breakdown', title: 'Breaking down on a motorway: go left' }),
        vid('Seng1UI08wo', 'What if you break down in a \'live\' lane?', NH, { file: 'live-lane', title: 'Stopped in a live lane: what to do' })
      ],
      videoNote: 'Short explainers, each with a link to the official National Highways video. A British Sign Language version of the breakdown advice is also available: <a href="https://www.youtube.com/watch?v=KvWE6SxAj_A" target="_blank" rel="noopener">Breakdown advice in BSL</a>.',
      lesson:
        '<h3>Who MUST NOT use a motorway (Rule 253)</h3>' +
        '<p>Pedestrians, cyclists, horse riders, holders of provisional motorcycle licences, motorcycles under 50 cc, powered wheelchairs and mobility scooters, agricultural vehicles and some slow or oversized vehicles. Learner car drivers may only use motorways with an approved driving instructor in a car with dual controls showing L plates (D plates in Wales).</p>' +
        '<h3>Joining (Rule 259)</h3>' +
        '<p>Use the slip road to build up your speed to match traffic in the left lane. Give priority to traffic already on the motorway and merge into a safe gap. Don\'t cross solid white lines or use the hard shoulder to join.</p>' +
        '<h3>Lanes</h3>' +
        '<ul><li>Keep in the left lane unless overtaking. Return to it when you have passed slower vehicles (Rule 264).</li>' +
        '<li>Vehicles towing trailers, goods vehicles over 7.5 tonnes and some buses <b>MUST NOT</b> use the right-hand lane of a motorway with three or more lanes, except in some circumstances (Rule 265).</li>' +
        '<li>Overtake only on the right. Don\'t pass on the left unless traffic is moving slowly in queues and the lane on your right is moving more slowly (Rule 268).</li>' +
        '<li>You <b>MUST NOT</b> reverse, cross the central reservation or drive against the traffic (Rule 263).</li></ul>' +
        '<h3>Speed limits and signals</h3>' +
        '<ul><li>The national limit for cars is 70 mph (Rule 124). A speed shown inside a <b>red ring</b> on an overhead sign is a legal limit you <b>MUST NOT</b> exceed (Rule 261).</li>' +
        '<li><b>Flashing amber lights</b> warn of a hazard: reduce speed until past it (Rule 257).</li>' +
        '<li>A <b>red X</b>, or red lights flashing above your lane, means the lane is closed: you <b>MUST NOT</b> drive in it. Red lights above all lanes mean you <b>MUST NOT</b> go beyond the signal (Rule 258).</li></ul>' +
        '<h3>Reflective studs (Rule 132)</h3>' +
        '<table class="facts"><tbody><tr><td>Red</td><td>Left edge of the carriageway</td></tr><tr><td>White</td><td>Lane lines or the middle of the road</td></tr><tr><td>Amber</td><td>Next to the central reservation</td></tr><tr><td>Green</td><td>Slip roads and lay-bys joining the main carriageway</td></tr><tr><td>Green/yellow</td><td>Temporary lane changes, such as at road works</td></tr></tbody></table>' +
        '<h3>Hard shoulder and emergency areas</h3>' +
        '<ul><li>You <b>MUST NOT</b> use the hard shoulder except in an emergency or when told to by police, traffic officers or signs. On some smart motorways it is used as a running lane when signs say so (Rule 269).</li>' +
        '<li>Emergency areas have blue signs with an orange SOS symbol. Use them only in an emergency (Rule 270).</li>' +
        '<li>Don\'t stop on the carriageway, hard shoulder or verge except in an emergency or when told to (Rule 271).</li></ul>' +
        '<h3>Breaking down: "go left" (Rule 277)</h3>' +
        '<ol><li>Move into the left lane and, if you can, onto the hard shoulder or into an emergency area or a slip road. Switch on hazard warning lights.</li>' +
        '<li>If it is safe, leave the vehicle by the left-hand doors and wait behind the safety barrier, away from traffic. Leave animals in the vehicle.</li>' +
        '<li>Call for help. Emergency phones are linked to the control centre.</li>' +
        '<li><b>Don\'t</b> place a warning triangle on a motorway (Rule 276), and don\'t try even simple repairs.</li>' +
        '<li>If you cannot get out safely, or you stop in a live lane, stay in the vehicle with seat belts on and hazard lights on, and call 999.</li></ol>' +
        '<h3>Leaving</h3>' +
        '<p>Watch for the countdown markers (300, 200 and 100 yards to the exit), get into the left lane in good time, and signal left. On the slip road, check your speedometer: after fast driving, 30 mph can feel very slow.</p>',
      flash: [
        ['Can a learner drive on a motorway?', 'Only with an approved driving instructor in a dual-control car showing L plates (Rule 253).'],
        ['What does a red X above a lane mean?', 'The lane is closed. You MUST NOT drive in it (Rule 258).'],
        ['Is a speed in a red ring on a gantry advisory?', 'No. It is a legal limit (Rule 261).'],
        ['Colour of studs between the left lane and the hard shoulder?', 'Red.'],
        ['Colour of studs next to the central reservation?', 'Amber.'],
        ['Colour of studs at slip roads?', 'Green.'],
        ['Should you put out a warning triangle on a motorway?', 'No, never (Rule 276).'],
        ['Breakdown on a smart motorway: first action?', 'Go left: move left and into an emergency area, hard shoulder or slip road if you can (Rule 277).'],
        ['When may you pass on the left on a motorway?', 'Only in slow queues when the lane on your right is moving more slowly (Rule 268).'],
        ['What do countdown markers show?', 'The distance to the next exit: 300, 200 and 100 yards.']
      ]
    },
    {
      id: 'rules', lessonSecs: 94, title: 'Rules of the road', icon: '📘',
      summary: 'Speed limits, lines and lanes, junctions, roundabouts, crossings, parking and level crossings.',
      lesson:
        '<h3>Speed limits</h3>' + SPEED_TABLE +
        '<p>The limit is a maximum, not a target. Drive more slowly where conditions need it (Rule 125). In a <b>20 mph zone</b> the limit applies until you see the sign marking the end of the zone.</p>' +
        '<h3>Lines and lanes (Rules 127–132)</h3>' +
        '<ul><li><b>Hazard warning line</b> (long dashes, short gaps): don\'t cross it unless you can see the road is clear well ahead (Rule 127).</li>' +
        '<li><b>Double white lines, solid nearest you:</b> you <b>MUST NOT</b> cross or straddle them, except to enter a side road or property, pass a stationary vehicle, or overtake a cyclist, horse rider or road maintenance vehicle going at 10 mph or less (Rules 128–129).</li>' +
        '<li><b>Broken line nearest you:</b> you may cross to overtake if it is safe and you can finish before a solid line on your side.</li>' +
        '<li><b>Hatched areas:</b> if bordered by broken lines, don\'t enter unless necessary and safe. If bordered by a solid line, you <b>MUST NOT</b> enter except in an emergency (Rule 130).</li>' +
        '<li>On a three-lane single carriageway, use the middle lane only for overtaking or turning right (Rule 135).</li></ul>' +
        '<h3>Junctions (Rules 170–183)</h3>' +
        '<ul><li>At a <b>STOP</b> sign you <b>MUST</b> stop at the line, even if the road is clear (Rule 171). At a <b>GIVE WAY</b> sign or lines, give way to traffic on the major road (Rule 172).</li>' +
        '<li><b>Yellow box junctions:</b> you <b>MUST NOT</b> enter the box unless your exit is clear, except when turning right and only oncoming traffic is stopping you (Rule 174).</li>' +
        '<li><b>Traffic lights:</b> red = stop; red and amber = stop, don\'t go yet; green = go if the way is clear; amber = stop unless you have crossed the line or are so close that stopping might cause a collision (Rule 175). A green filter arrow lets you go in that direction whatever the main light shows (Rule 177).</li>' +
        '<li><b>Advanced stop lines:</b> stop at the first line on amber or red (Rule 178).</li>' +
        '<li><b>Turning right:</b> position just left of the centre line. When two vehicles turn right from opposite directions, passing right side to right side is generally safer (Rules 179–181).</li>' +
        '<li><b>Turning left:</b> watch for cyclists, motorcyclists and pedestrians on your left. Don\'t overtake just before turning left (Rules 182–183).</li></ul>' +
        '<h3>Roundabouts (Rules 184–190)</h3>' +
        '<ul><li>Give priority to traffic approaching from your right, unless signs or markings say otherwise (Rule 185).</li>' +
        '<li><b>First exit (left):</b> signal left and approach in the left lane, unless signs say otherwise. Keep left.</li>' +
        '<li><b>Exits to the right or full circle:</b> signal right and approach in the right lane. Stay right, then signal left after the exit before the one you want.</li>' +
        '<li><b>Exits in between:</b> select the right lane, normally with no signal on approach, and signal left after the exit before yours (Rule 186).</li>' +
        '<li><b>Mini-roundabouts:</b> the same rules. All vehicles <b>MUST</b> pass round the central markings, except large vehicles that cannot (Rule 188). U-turns on them are discouraged.</li></ul>' +
        '<h3>Pedestrian crossings (Rules 191–199)</h3>' +
        '<p>You <b>MUST NOT</b> park on a crossing or on the zig-zag lines, or overtake the moving vehicle nearest the crossing, or the one that has stopped to let people cross (Rule 191).</p>' +
        '<h3>Reversing (Rules 200–203)</h3>' +
        '<p>Never reverse from a side road into a main road (Rule 201). Don\'t reverse further than necessary. If you cannot see, get someone to guide you.</p>' +
        '<h3>Stopping and parking (Rules 238–252)</h3>' +
        '<ul><li>Double yellow lines: no waiting at any time. Single yellow: no waiting during the times on the nearby plates (Rule 238).</li>' +
        '<li>Don\'t stop or park within <b>10 metres</b> of a junction (except in an authorised space), near a school entrance, at a bus stop, on a bend, near the brow of a hill or hump bridge, opposite a traffic island, where you would block emergency access, or where the kerb is lowered for wheelchair users (Rule 243).</li>' +
        '<li>You <b>MUST NOT</b> park on the pavement in London or Scotland, and should not elsewhere unless signs permit it (Rule 244).</li>' +
        '<li>At night you <b>MUST NOT</b> park facing against the traffic flow unless in a recognised parking space (Rule 248). On roads with a limit over 30 mph you <b>MUST</b> use parking lights (Rule 249).</li></ul>' +
        '<h3>Level crossings (Rules 291–299)</h3>' +
        '<ul><li>You <b>MUST</b> always obey the flashing red stop lights. Keep going if you have already crossed the white line when the amber light comes on. If a train passes and the red lights keep flashing, another train is coming: wait (Rule 293).</li>' +
        '<li>Never stop on the crossing. Don\'t zigzag round half-barriers.</li>' +
        '<li>Open crossings have no gates, barriers or lights, only a "Give Way" sign: look both ways, listen and make sure it is clear (Rule 298).</li>' +
        '<li>If you break down on a crossing, get everyone out and clear of it straight away and use the railway telephone (Rule 299).</li></ul>',
      flash: [
        ['National limit for a car on a single carriageway?', '60 mph (Rule 124).'],
        ['Default built-up limit in Wales?', '20 mph (since September 2023).'],
        ['When may you enter a yellow box?', 'When your exit is clear, or when turning right and only oncoming traffic stops you (Rule 174).'],
        ['What does red and amber together mean?', 'Stop. Do not go until green (Rule 175).'],
        ['How close to a junction may you park?', 'Not within 10 metres, unless in an authorised space (Rule 243).'],
        ['Which lane for the first exit at a roundabout?', 'Left lane, signalling left (Rule 186).'],
        ['When may you cross double white lines with the solid line nearest you?', 'To enter a side road or property, pass a stationary vehicle, or overtake a cyclist, horse or road maintenance vehicle doing 10 mph or less (Rule 129).'],
        ['A train has passed but the level crossing lights keep flashing. Why?', 'Another train is coming. Keep waiting (Rule 293).'],
        ['Can you park facing the wrong way at night?', 'Not unless you are in a recognised parking space (Rule 248).'],
        ['What does a green filter arrow mean?', 'You may go in that direction whatever the other lights show (Rule 177).']
      ]
    },
    {
      id: 'signs', lessonSecs: 82, title: 'Road and traffic signs', icon: '🚦',
      summary: 'Sign shapes and colours, road markings, traffic lights and motorway signals.',
      lesson:
        '<h3>Shapes and colours</h3>' +
        '<table class="facts"><tbody>' +
        '<tr><td><b>Circles</b></td><td>Give orders. A red ring or red disc mostly tells you what you must not do. A blue circle tells you what you must do.</td></tr>' +
        '<tr><td><b>Triangles</b></td><td>Warn of a hazard ahead.</td></tr>' +
        '<tr><td><b>Rectangles</b></td><td>Give information and directions.</td></tr>' +
        '<tr><td><b>STOP</b></td><td>The only eight-sided sign.</td></tr>' +
        '<tr><td><b>GIVE WAY</b></td><td>The only upside-down triangle.</td></tr></tbody></table>' +
        '<p>Exceptions: a blue rectangle can give information (one-way street, parking), and blue round signs with a red ring and cross or slash are parking restrictions (no stopping, no waiting).</p>' +
        '<h3>Direction signs</h3>' +
        '<ul><li><b>Blue</b> background: motorways.</li><li><b>Green</b> with yellow route numbers: primary routes.</li><li><b>White</b> with black text: non-primary and local routes.</li><li><b>Brown</b>: tourist attractions.</li><li><b>Yellow</b> with black text: temporary signs, such as diversions.</li></ul>' +
        '<h3>Road markings</h3>' +
        '<ul><li>Markings across the road: a single solid white line is a stop line; a double broken line means give way.</li>' +
        '<li>Along the road: the more paint, the bigger the warning. Long dashes with short gaps are a hazard warning line.</li>' +
        '<li>White zig-zags mark the approach to a pedestrian crossing. Yellow zig-zags outside schools mean no stopping during the times shown, not even to drop off or pick up children.</li>' +
        '<li>Yellow lines along the kerb control waiting; yellow marks on the kerb control loading. Red lines mark red routes, where stopping is restricted.</li></ul>' +
        '<h3>Traffic lights and signals</h3>' +
        '<ul><li>Sequence: red → red and amber → green → amber → red.</li>' +
        '<li>Flashing red lights at level crossings, swing bridges, airfields and fire stations: you <b>MUST</b> stop.</li>' +
        '<li>On motorways and some dual carriageways, overhead signs set mandatory speeds (red ring), close lanes (red X) and warn of hazards (flashing amber).</li></ul>' +
        '<h3>Signals by police and other authorised people</h3>' +
        '<p>You <b>MUST</b> obey signals given by police officers, traffic officers, school crossing patrols and other authorised people, and the signs they use, such as a "Stop – Police" sign (Rules 105–108).</p>' +
        '<h3>Learn to recognise the signs</h3>' +
        '<p>Use the <b>sign flashcards</b> and the <b>Road and traffic signs quiz</b> in Practice. They show the main signs and markings with what each means. The official book is <a href="https://www.gov.uk/government/publications/know-your-traffic-signs" target="_blank" rel="noopener">Know Your Traffic Signs</a> (free on gov.uk).</p>' +
        '<div id="sign-gallery" class="sign-gallery" aria-label="Sign gallery"></div>',
      flash: [
        ['What does a triangular sign do?', 'Warns you of a hazard ahead.'],
        ['What does a red circle usually do?', 'Tells you what you must not do.'],
        ['What does a blue circle do?', 'Tells you what you must do.'],
        ['Which sign is eight-sided?', 'STOP.'],
        ['What colour are primary route direction signs?', 'Green with yellow route numbers.'],
        ['What colour are temporary signs?', 'Yellow with black text.'],
        ['What is the order of traffic lights?', 'Red, red and amber, green, amber, red.'],
        ['Yellow zig-zags outside a school mean?', 'No stopping during the times shown.']
      ]
    },
    {
      id: 'documents', lessonSecs: 77, title: 'Essential documents', icon: '📄',
      summary: 'Licences, learning to drive, insurance, tax, MOT and penalty points.',
      lesson:
        '<h3>Learning</h3>' +
        '<ul><li>You can apply for a provisional licence and take the theory test from age 17 (16 if you get the enhanced rate mobility component of PIP).</li>' +
        '<li>Your supervisor <b>MUST</b> be over 21, qualified to drive that type of vehicle, and have held a full licence for <b>3 years</b>. They must not use a hand-held phone while supervising.</li>' +
        '<li>Display L plates (D plates in Wales) front and back. The car must be taxed, have an MOT if needed and be insured for you.</li>' +
        '<li>Your theory test pass certificate lasts <b>2 years</b>. If you have not passed the practical test by then, you have to take the theory test again.</li></ul>' +
        '<h3>Insurance</h3>' +
        '<ul><li>You <b>MUST</b> have insurance to drive on the road. <b>Third party</b> is the legal minimum: it covers injury to others and damage to their property, not your own car.</li>' +
        '<li>Third party, fire and theft adds cover if your car is stolen or catches fire. Comprehensive also covers damage to your own car.</li>' +
        '<li>An <b>excess</b> is the part of a claim you pay yourself.</li>' +
        '<li>Driving without insurance can lead to an unlimited fine, penalty points and a ban.</li></ul>' +
        '<h3>Vehicle tax and registration</h3>' +
        '<ul><li>You <b>MUST</b> tax a vehicle kept or used on a public road. Paper tax discs are no longer used. If you keep a vehicle off the road and untaxed, you <b>MUST</b> make a Statutory Off Road Notification (<b>SORN</b>).</li>' +
        '<li>The <b>V5C</b> registration certificate (log book) shows the registered keeper. Tell DVLA when you buy or sell a vehicle or change your name or address.</li></ul>' +
        '<h3>MOT</h3>' +
        '<ul><li>Cars <b>MUST</b> normally have an MOT by the <b>third anniversary</b> of first registration, then every year (Annex 3).</li>' +
        '<li>Driving without a valid MOT can mean a fine of up to £1,000. You may drive to a pre-booked MOT test or to a garage for repairs needed to pass.</li>' +
        '<li>An MOT certificate shows the vehicle met minimum standards on the day of the test. It does not mean it is roadworthy afterwards.</li></ul>' +
        '<h3>Penalty points (Annex 5)</h3>' +
        '<ul><li>New drivers: if you get <b>6 or more points within 2 years</b> of passing your first practical test, your licence is revoked. You must apply for a provisional licence and pass both theory and practical tests again.</li>' +
        '<li>Any driver who gets <b>12 or more points within 3 years</b> faces disqualification, usually for at least 6 months.</li>' +
        '<li>Using a hand-held phone while driving: 6 points and a fine of up to £1,000.</li>' +
        '<li>Endorsements stay on your record for 4 or 11 years, depending on the offence.</li></ul>' +
        '<h3>Your licence</h3>' +
        '<ul><li>Tell DVLA about medical conditions that could affect your driving.</li>' +
        '<li>A police officer can ask to see your licence, insurance and MOT certificate. If you do not have them, you may be asked to take them to a police station within 7 days.</li></ul>',
      flash: [
        ['Requirements for a learner\'s supervisor?', 'Over 21, qualified for the vehicle, and held a full licence for 3 years.'],
        ['How long is a theory test certificate valid?', '2 years.'],
        ['Legal minimum insurance?', 'Third party.'],
        ['What is a SORN?', 'A Statutory Off Road Notification, for an untaxed vehicle kept off the road.'],
        ['When does a car need its first MOT?', 'By the third anniversary of its first registration (Annex 3).'],
        ['What happens to a new driver who gets 6 points within 2 years?', 'Their licence is revoked. They must retake both tests (Annex 5).'],
        ['What is the V5C?', 'The vehicle registration certificate (log book).'],
        ['Penalty for using a hand-held phone while driving?', '6 points and a fine of up to £1,000 (Annex 5).'],
        ['What is an insurance excess?', 'The amount of a claim you pay yourself.']
      ]
    },
    {
      id: 'incidents', lessonSecs: 99, title: 'Incidents, accidents and emergencies', icon: '🚑',
      summary: 'Breakdowns, warning triangles, what to do at an incident and first aid.',
      videos: [vid('RYgz9Rz5WDo', 'What if you break down on a motorway?', NH, { file: 'breakdown', title: 'Breaking down on a motorway: go left' }), vid('Seng1UI08wo', 'What if you break down in a \'live\' lane?', NH, { file: 'live-lane', title: 'Stopped in a live lane: what to do' })],
      videoNote: 'What to do if you break down, with links to the official National Highways advice.',
      lesson:
        '<h3>Breakdowns (Rules 274–276)</h3>' +
        '<ul><li>Get your vehicle off the road if you can. Switch on hazard warning lights to warn others. Use sidelights at night or in poor visibility.</li>' +
        '<li>Wear light-coloured or reflective clothing and keep well away from traffic. Don\'t stand between your vehicle and oncoming traffic.</li>' +
        '<li>On a normal road, place a warning triangle at least <b>45 metres</b> behind your vehicle on the same side of the road. <b>Never</b> use one on a motorway (Rule 276).</li>' +
        '<li>On a motorway, follow "go left" (Rule 277): see the motorway lesson.</li>' +
        '<li>On a level crossing, get everyone out and clear straight away, then call the signal operator on the railway telephone (Rule 299).</li></ul>' +
        '<h3>Arriving at an incident (Rule 283)</h3>' +
        '<ol><li>Use hazard warning lights to warn other traffic. Make sure you are safe first.</li>' +
        '<li>Ask drivers to switch off their engines and stop anyone smoking.</li>' +
        '<li>Call <b>999 or 112</b> with the location and the number of vehicles and casualties.</li>' +
        '<li>Don\'t move injured people from their vehicles unless they are in immediate danger.</li>' +
        '<li>Don\'t remove a motorcyclist\'s helmet unless it is essential and you are trained to do so.</li>' +
        '<li>Give first aid if you can. Stay until the emergency services arrive.</li></ol>' +
        '<h3>Dangerous goods (Rule 284)</h3>' +
        '<p>Vehicles carrying dangerous goods display <b>plain orange reflective plates</b> (hazard warning plates). If one is involved in an incident, keep well away, give the emergency services as much information about the labels as you can, and don\'t use a mobile phone close to a vehicle carrying flammable loads.</p>' +
        '<h3>If you are involved (Rules 286–287)</h3>' +
        '<ul><li>You <b>MUST</b> stop. Give your name, address and vehicle registration to anyone with reasonable grounds to ask.</li>' +
        '<li>If you do not give your details at the scene, you <b>MUST</b> report the incident to the police as soon as possible and in any case within <b>24 hours</b>.</li>' +
        '<li>If someone is injured and you do not produce your insurance certificate at the scene, report within 24 hours and produce the certificate within <b>7 days</b>.</li></ul>' +
        '<h3>First aid (Annex 7)</h3>' +
        '<p>Remember <b>DR ABC</b>:</p>' +
        '<ul><li><b>D</b>anger: protect yourself and the casualty from further danger.</li>' +
        '<li><b>R</b>esponse: try to get a response by asking questions and gently shaking their shoulders.</li>' +
        '<li><b>A</b>irway: if there is no response, tilt the head back gently and lift the chin to open the airway.</li>' +
        '<li><b>B</b>reathing: look and listen for breathing, and feel for breath on your cheek. If they are not breathing normally, start CPR (below).</li>' +
        '<li><b>C</b>irculation: check for severe bleeding, and apply firm pressure to the wound if there is nothing embedded in it.</li></ul>' +
        '<p><b>CPR (chest compressions):</b> For an adult, place the heel of one hand in the centre of the chest, the other hand on top, and press down about <b>5 to 6 cm</b>, about <b>twice a second</b>. Use gentler pressure for children and infants.</p>' +
        '<ul><li><b>Bleeding:</b> apply firm pressure to the wound, using a clean pad if you can, without pressing on anything embedded in it.</li>' +
        '<li><b>Burns:</b> cool with clean, cold water or another non-toxic liquid for at least <b>20 minutes</b>. Don\'t remove anything stuck to the burn.</li>' +
        '<li><b>Shock:</b> keep the casualty warm and reassure them. Don\'t give them anything to eat or drink: they may need treatment such as an anaesthetic in hospital, and food or drink could make them sick or choke.</li>' +
        '<li>A casualty who is breathing and unconscious can be placed in the recovery position, if it is safe to move them, to keep the airway open.</li></ul>' +
        '<h3>Fire</h3>' +
        '<p>If your vehicle catches fire, pull over, switch off the engine, get everyone out and call 999. Don\'t open the bonnet: it lets in air that feeds the fire.</p>',
      flash: [
        ['How far back should a warning triangle go on a normal road?', 'At least 45 metres (Rule 276).'],
        ['Should you use a warning triangle on a motorway?', 'No, never (Rule 276).'],
        ['What does DR ABC stand for?', 'Danger, Response, Airway, Breathing, Circulation (Annex 7).'],
        ['CPR on an adult: how deep and how fast?', 'About 5 to 6 cm, about twice a second (Annex 7).'],
        ['How long should you cool a burn?', 'At least 20 minutes (Annex 7).'],
        ['Should you remove an injured motorcyclist\'s helmet?', 'Not unless it is essential and you are trained (Rule 283).'],
        ['What do plain orange reflective plates on a lorry mean?', 'It carries dangerous goods (Rule 284).'],
        ['Deadline to report an incident to the police if you did not exchange details?', 'As soon as possible and within 24 hours (Rule 286).'],
        ['Why not open the bonnet if the engine is on fire?', 'It lets in air that feeds the fire.']
      ]
    },
    {
      id: 'loading', lessonSecs: 78, title: 'Vehicle loading', icon: '📦',
      summary: 'Safe loads, roof racks, passengers, pets and towing trailers and caravans.',
      lesson:
        '<h3>Your load (Rule 98)</h3>' +
        '<ul><li>You <b>MUST NOT</b> overload your vehicle or trailer. Loads <b>MUST</b> be secure and must not stick out dangerously. As the driver, this is your responsibility.</li>' +
        '<li>Overloading affects braking, steering and stability, and strains tyres and suspension.</li>' +
        '<li>Adjust tyre pressures and the aim of your headlights for a heavy load, as the handbook says.</li>' +
        '<li>Roof racks and boxes: keep the load light and secure. They make the car less stable in wind and use more fuel. Remove them when not needed.</li>' +
        '<li>Heavy items are safest low down and inside the car, not on the roof.</li></ul>' +
        '<h3>Passengers and pets</h3>' +
        '<ul><li>The driver is responsible for seat belts and child restraints for passengers under 14 (Rules 99–100).</li>' +
        '<li>Make sure dogs and other animals are suitably restrained so they cannot distract you or be injured in a sudden stop: a harness, pet carrier, dog cage or dog guard (Rule 57).</li></ul>' +
        '<h3>Towing</h3>' +
        '<ul><li>If you passed your car test on or after 1 January 1997, you can tow a trailer with a maximum authorised mass (MAM) of up to <b>3,500 kg</b>. Before 1997, you can usually drive a combined vehicle and trailer of up to 8,250 kg MAM.</li>' +
        '<li>Trailers over 750 kg loaded need their own brakes. A breakaway cable or secondary coupling is required.</li>' +
        '<li>Fit suitable towing mirrors if the trailer or caravan is wider than the rear of your car.</li>' +
        '<li>Before you set off, check that the load is secure and evenly spread, the coupling and breakaway cable are attached, and the trailer\'s lights and indicators work.</li>' +
        '<li>Speed limits for a car with a trailer or caravan: 50 mph on single carriageways, 60 mph on dual carriageways and motorways. You <b>MUST NOT</b> use the right-hand lane of a motorway with three or more lanes (Rules 124 and 265).</li>' +
        '<li>Load a caravan with heavy items low and over the axle. Get the nose weight right, as the manufacturer advises. A stabiliser helps but does not replace a well-loaded caravan.</li></ul>' +
        '<h3>Snaking</h3>' +
        '<p>If a caravan or trailer starts to swerve from side to side (snake), ease off the accelerator gently and let your speed fall. Don\'t brake hard or steer sharply. Then check the load and slow down.</p>' +
        '<p>Strong crosswinds, being overtaken by large vehicles and going downhill can all start snaking.</p>',
      flash: [
        ['What should you do if your caravan starts to snake?', 'Ease off the accelerator gently and slow down. Don\'t brake hard or steer sharply.'],
        ['Speed limit for a car towing on a motorway?', '60 mph (Rule 124).'],
        ['May a car towing a caravan use lane 3 of a three-lane motorway?', 'No (Rule 265).'],
        ['Maximum trailer MAM for a licence passed after 1 January 1997?', '3,500 kg.'],
        ['Where should heavy items go in a caravan?', 'Low down and over the axle.'],
        ['Must animals be restrained in a car?', 'They should be suitably restrained, for example with a harness or carrier (Rule 57).'],
        ['What else should you adjust for a heavy load?', 'Tyre pressures and headlight aim.']
      ]
    }
  ];

  window.TTContent = { topics: T, byId: T.reduce(function (m, t) { m[t.id] = t; return m; }, {}) };
})();
