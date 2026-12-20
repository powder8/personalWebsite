/* Original practice questions written for this site. They test the same
   knowledge as the GB car theory test but are not copied from DVSA's
   licensed revision bank or any commercial bank.
   Format: Q(topic, question, [[option, why], ...], [correct indexes], extra)
   extra: { rule, sign (picture), signOpts (options are pictures) } */
(function () {
  'use strict';
  var BANK = [], count = {};
  function Q(topic, q, opts, ans, extra) {
    count[topic] = (count[topic] || 0) + 1;
    var o = { id: topic + '-' + (count[topic] < 10 ? '0' : '') + count[topic], topic: topic, q: q, opts: opts.map(function (x) { return { t: x[0], why: x[1] }; }), ans: ans };
    for (var k in extra || {}) o[k] = extra[k];
    BANK.push(o);
  }

  /* ---------------- Alertness ---------------- */
  var A = 'alertness';
  Q(A, 'You are about to pull out from the side of the road. What should you do just before moving off?', [
    ['Look over your shoulder to check the blind spot', 'Correct. Mirrors cannot show everything beside and behind you. A final look round covers the blind spot (Rule 159).'],
    ['Sound the horn to warn other traffic', 'No. The horn is for warning others of your presence when there is danger, not for moving off (Rule 112).'],
    ['Signal and move off straight away', 'No. A signal does not give you the right to move. Check it is safe first.'],
    ['Flash your headlights', 'No. Flashing headlights only tells others you are there (Rule 110). It does not make moving off safe.']
  ], [0], { rule: 'Rule 159' });
  Q(A, 'In what order should you carry out the routine before changing direction?', [
    ['Mirrors, signal, manoeuvre', 'Correct. Check what is around you, signal if it would help others, then make the move (Rule 161).'],
    ['Signal, mirrors, manoeuvre', 'No. If you signal before checking mirrors, you might signal when it is unsafe or mislead others.'],
    ['Manoeuvre, mirrors, signal', 'No. You need to know it is safe before you move.'],
    ['Signal, manoeuvre, mirrors', 'No. Checking mirrors after the move is too late.']
  ], [0], { rule: 'Rule 161' });
  Q(A, 'You are on a long motorway journey and start to feel sleepy. What should you do?', [
    ['Leave at the next exit and stop somewhere safe to rest', 'Correct. Stop somewhere safe as soon as you can. Never stop on the hard shoulder to rest (Rule 91).'],
    ['Stop on the hard shoulder for a short sleep', 'No. The hard shoulder is only for emergencies. Stopping there to rest is dangerous.'],
    ['Open a window and keep going to your destination', 'No. Fresh air only helps briefly. You need to stop and rest.'],
    ['Speed up to finish the journey sooner', 'No. That adds risk when you are already less alert.']
  ], [0], { rule: 'Rule 91' });
  Q(A, 'How long a break is recommended after every two hours of driving?', [
    ['At least 15 minutes', 'Correct. The Highway Code recommends a break of at least 15 minutes after every two hours of driving (Rule 91).'],
    ['At least 5 minutes', 'No. That is too short to restore your concentration.'],
    ['At least 1 hour', 'No. You may need more, but the recommended minimum is 15 minutes.'],
    ['No break is needed on a motorway', 'No. Motorways are where tiredness causes many serious crashes.']
  ], [0], { rule: 'Rule 91' });
  Q(A, 'When may you use a hand-held mobile phone while driving?', [
    ['To call 999 in a genuine emergency when it is unsafe or impractical to stop', 'Correct. That and making a contactless payment while stationary are the only exceptions (Rule 149).'],
    ['When you are stopped in a traffic queue', 'No. The ban applies whenever you are driving, including when stopped in traffic.'],
    ['When you are using it as a sat nav', 'No. You MUST NOT hold a phone for any purpose while driving. Mount it in a cradle instead.'],
    ['When the phone is in flight mode', 'No. The ban applies even when the phone\'s communication functions are off.']
  ], [0], { rule: 'Rule 149' });
  Q(A, 'Your phone rings while you are driving with a hands-free kit. What is the safest thing to do?', [
    ['Let it go to voicemail and call back after stopping somewhere safe', 'Correct. Hands-free calls still distract you. It is safest not to take calls while driving (Rule 149).'],
    ['Answer it, because hands-free is always allowed', 'No. It is legal, but it distracts you, and you can still be prosecuted for not having proper control.'],
    ['Pull onto the hard shoulder to answer', 'No. The hard shoulder is for emergencies only.'],
    ['Answer it and keep the call short', 'No. Even a short call takes your attention away from the road.']
  ], [0], { rule: 'Rule 149' });
  Q(A, 'You are supervising a learner driver. May you use a hand-held phone?', [
    ['No, it is illegal while supervising a learner', 'Correct. The hand-held ban covers supervisors too (Rule 149).'],
    ['Yes, because you are not the one driving', 'No. As the supervisor you are responsible for the learner\'s safety.'],
    ['Yes, but only for short calls', 'No. There is no exception for short calls.'],
    ['Only if the learner is driving below 30 mph', 'No. The rule applies at any speed.']
  ], [0], { rule: 'Rule 149' });
  Q(A, 'When should you set your sat nav?', [
    ['Before you start your journey', 'Correct. Program it before setting off so it does not distract you (Rule 150).'],
    ['While waiting at traffic lights', 'No. You are still driving while waiting at lights.'],
    ['While driving slowly on a quiet road', 'No. It takes your attention and eyes away from the road.'],
    ['Whenever you take a wrong turn', 'No. If you need to change it, stop somewhere safe first.']
  ], [0], { rule: 'Rule 150' });
  Q(A, 'You are dazzled by low, bright sunlight. What should you do?', [
    ['Slow down, and stop if you need to', 'Correct. Reduce speed so you can stop within the distance you can see (Rule 93).'],
    ['Speed up to get out of the sun quickly', 'No. You cannot see hazards, so going faster increases the risk.'],
    ['Switch on your hazard warning lights and keep going', 'No. Hazard lights are not for this.'],
    ['Close one eye until your vision clears', 'No. This reduces your vision further and affects your judgement of distance.']
  ], [0], { rule: 'Rule 93' });
  Q(A, 'From what distance must you be able to read a car number plate in good daylight?', [
    ['20 metres', 'Correct. You MUST be able to read a number plate from 20 metres, with glasses or lenses if you need them (Rule 92).'],
    ['10 metres', 'No. The legal standard is 20 metres.'],
    ['30 metres', 'No. The legal standard is 20 metres.'],
    ['45 metres', 'No. 45 metres is the distance for a warning triangle on a normal road.']
  ], [0], { rule: 'Rule 92' });
  Q(A, 'You are waiting to emerge from a junction. Your view to the right is partly blocked by the windscreen pillar. What should you do?', [
    ['Move your head to look around the pillar', 'Correct. Pillars can hide a motorcyclist, cyclist or pedestrian. Change your viewpoint before you go (Rule 211).'],
    ['Rely on your mirrors', 'No. Mirrors do not show the road to the side you are joining.'],
    ['Pull out quickly to reduce the risk', 'No. Pulling out without seeing is dangerous.'],
    ['Sound your horn and pull out', 'No. The horn does not make it safe to pull out blind.']
  ], [0], { rule: 'Rule 211' });
  Q(A, 'A driver in front signals left just before a side road on the left. What should you be aware of?', [
    ['They may be stopping just after the side road rather than turning into it', 'Correct. Signals can be misleading. Wait to see what the driver actually does.'],
    ['They are certain to turn left into the side road', 'No. Never assume a signal means what you expect.'],
    ['They are signalling for you to overtake', 'No. Drivers should not use indicators to invite others to overtake.'],
    ['Their indicator is faulty and should be ignored', 'No. Take signals seriously, but don\'t rely on them alone.']
  ], [0]);
  Q(A, 'Before opening your car door on a busy road, what should you do? Select two answers.', [
    ['Check mirrors and look round for cyclists and motorcyclists', 'Correct. Opening a door in front of a cyclist can cause serious injury (Rule 239).'],
    ['Open the door with the hand furthest from it', 'Correct. The "Dutch reach" makes you turn your body and look behind (Rule 239).'],
    ['Open it quickly so others can see it', 'No. Open it slowly after checking.'],
    ['Sound the horn first', 'No. You MUST NOT use the horn while stationary unless another road user poses a danger (Rule 112).']
  ], [0, 1], { rule: 'Rule 239' });
  Q(A, 'Which of these is most likely to distract you while driving?', [
    ['Reading a map or adjusting the radio', 'Correct. These take your attention and eyes off the road (Rule 148).'],
    ['Using your mirrors regularly', 'No. Regular mirror checks are part of safe driving.'],
    ['Keeping both hands on the wheel', 'No. That helps you keep control.'],
    ['Scanning the road ahead', 'No. Scanning is how you spot hazards early.']
  ], [0], { rule: 'Rule 148' });
  Q(A, 'May you wear tinted glasses when driving at night?', [
    ['No, not if they restrict your vision', 'Correct. Tinted glasses, lenses or visors that restrict vision MUST NOT be used at night or in poor visibility (Rule 94).'],
    ['Yes, they reduce glare from headlights', 'No. They also reduce the light reaching your eyes, so you see less.'],
    ['Yes, but only on motorways', 'No. Motorways are no exception.'],
    ['Only if you have a prescription', 'No. Prescription tinted lenses restrict vision just the same.']
  ], [0], { rule: 'Rule 94' });

  /* ---------------- Attitude ---------------- */
  var B = 'attitude';
  Q(B, 'According to the hierarchy of road users, who has the greatest responsibility to reduce danger?', [
    ['Those who can cause the greatest harm', 'Correct. Rule H1 places the greatest responsibility on drivers of vehicles that can do the most harm.'],
    ['Pedestrians, because they are the most numerous', 'No. Pedestrians are the most vulnerable, so others must take more care around them.'],
    ['Cyclists, because they travel between cars', 'No. Cyclists have some responsibility, but less than drivers.'],
    ['Whoever was on the road first', 'No. Responsibility depends on the potential to cause harm (Rule H1).']
  ], [0], { rule: 'Rule H1' });
  Q(B, 'You are turning left into a side road. A pedestrian is waiting to cross it. What should you do?', [
    ['Give way to the pedestrian', 'Correct. Since 2022 you should give way to pedestrians crossing or waiting to cross a road you are turning into (Rule H2).'],
    ['Turn first, because you have priority', 'No. Traffic on the main road no longer has priority over pedestrians crossing a side road.'],
    ['Sound your horn so they wait', 'No. That is aggressive and wrong. They should be allowed to cross.'],
    ['Flash your headlights to wave them across', 'No. Flashing headlights should only show you are there (Rule 110). Just wait.']
  ], [0], { rule: 'Rule H2' });
  Q(B, 'You are turning left at a junction. A cyclist is going straight ahead on your left. What should you do?', [
    ['Wait behind and let the cyclist go first', 'Correct. Don\'t cut across cyclists going ahead when you turn (Rule H3).'],
    ['Overtake the cyclist, then turn in front of them', 'No. This is the dangerous "left hook". Rule H3 says not to cut across them.'],
    ['Sound the horn and turn', 'No. The horn does not give you priority.'],
    ['Turn quickly before the cyclist reaches the junction', 'No. You might misjudge their speed and hit them.']
  ], [0], { rule: 'Rule H3' });
  Q(B, 'A driver behind you is following very closely. What should you do?', [
    ['Increase the gap to the vehicle in front', 'Correct. A bigger gap ahead lets you slow down more gently, giving the tailgater time to react.'],
    ['Brake sharply to warn them', 'No. This could cause a collision.'],
    ['Speed up to get away from them', 'No. Never let someone push you into driving faster than is safe.'],
    ['Move over without signalling', 'No. Always check mirrors and signal before moving over.']
  ], [0]);
  Q(B, 'What is the minimum time gap to leave behind the vehicle in front on a fast, dry road?', [
    ['Two seconds', 'Correct. Leave at least a two-second gap on high-speed roads and in tunnels (Rule 126).'],
    ['One second', 'No. That is too close to react and stop in time.'],
    ['Four seconds', 'No. Four seconds is right on wet roads or for large vehicles in tunnels, but the minimum in the dry is two.'],
    ['Ten seconds', 'No. A gap up to ten times bigger may be needed on ice.']
  ], [0], { rule: 'Rule 126' });
  Q(B, 'Another driver is overtaking you. What should you do?', [
    ['Keep a steady speed or slow down to let them pass', 'Correct. Never obstruct or speed up when being overtaken (Rule 168).'],
    ['Speed up so they have to drop back', 'No. That is dangerous and could cause a head-on collision.'],
    ['Move towards the centre of the road', 'No. That blocks them and puts both of you at risk.'],
    ['Flash your headlights at them', 'No. That could be misunderstood and is not what headlights are for.']
  ], [0], { rule: 'Rule 168' });
  Q(B, 'You are driving a slow vehicle on a narrow road and a long queue builds up behind you. What should you do?', [
    ['Pull in where it is safe and let the traffic pass', 'Correct. Don\'t hold up a long queue (Rule 169).'],
    ['Keep going: the others can wait', 'No. Frustrated drivers may overtake dangerously.'],
    ['Speed up beyond what is safe for your vehicle', 'No. Never go faster than is safe.'],
    ['Wave the traffic past', 'No. You may not be able to see whether it is safe for them.']
  ], [0], { rule: 'Rule 169' });
  Q(B, 'At night in a built-up area, between what times MUST you not use your horn (unless another road user poses a danger)?', [
    ['11.30 pm and 7 am', 'Correct. Rule 112 sets these times for built-up areas.'],
    ['10 pm and 6 am', 'No. The Highway Code says 11.30 pm to 7 am.'],
    ['Midnight and 6 am', 'No. The Highway Code says 11.30 pm to 7 am.'],
    ['9 pm and 7 am', 'No. The Highway Code says 11.30 pm to 7 am.']
  ], [0], { rule: 'Rule 112' });
  Q(B, 'You see an ambulance with flashing blue lights behind you. You are at red traffic lights. What should you do?', [
    ['Stay where you are unless you can move safely and legally to let it pass', 'Correct. Help it through, but don\'t break the law, such as going through a red light (Rule 219).'],
    ['Drive through the red light to clear the way', 'No. You could cause a collision and commit an offence.'],
    ['Mount the pavement immediately', 'No. That could endanger pedestrians.'],
    ['Brake hard and stop in the middle of the junction', 'No. That blocks the junction.']
  ], [0], { rule: 'Rule 219' });
  Q(B, 'A bus at a bus stop is signalling to pull out. What should you do?', [
    ['Give way to the bus if it is safe to do so', 'Correct. Give priority to buses pulling away from stops when you can do so safely (Rule 223).'],
    ['Speed up to pass it before it moves', 'No. That is dangerous and discourteous.'],
    ['Sound your horn so the driver waits', 'No. That is aggressive and not what the horn is for.'],
    ['Overtake it on the left', 'No. Passengers may be getting off on the left.']
  ], [0], { rule: 'Rule 223' });
  Q(B, 'At a zebra crossing a pedestrian is waiting on the pavement. What should you do?', [
    ['Give way and let them cross', 'Correct. Since 2022 you should give way to people waiting to cross at a zebra, and you MUST give way once they are on it (Rule 195).'],
    ['Drive on, because they have not stepped onto the crossing', 'No. The 2022 changes say you should give way to people waiting.'],
    ['Wave them across', 'No. Don\'t wave people across: there may be danger you cannot see. Just stop and wait.'],
    ['Sound your horn to let them know you are coming', 'No. That could frighten them.']
  ], [0], { rule: 'Rule 195' });
  Q(B, 'At a pelican crossing the amber light is flashing. What MUST you do?', [
    ['Give way to any pedestrians on the crossing', 'Correct. If there are none, you may go with caution (Rule 196).'],
    ['Stop and wait for green', 'No. On flashing amber you may go if the crossing is clear.'],
    ['Drive on, because you have priority', 'No. Pedestrians on the crossing have priority.'],
    ['Wave the pedestrians across', 'No. Don\'t wave people across. Wait for them to cross.']
  ], [0], { rule: 'Rule 196' });
  Q(B, 'Another driver flashes their headlights at you at a junction. What should you do?', [
    ['Check it is safe before acting: they may not be inviting you to go', 'Correct. Never assume flashing headlights is a signal to go (Rule 111).'],
    ['Pull out immediately', 'No. They might mean something else, or the road might not be clear.'],
    ['Flash your headlights back', 'No. That could cause more confusion.'],
    ['Sound your horn in thanks', 'No. The horn is for warning of your presence.']
  ], [0], { rule: 'Rule 111' });
  Q(B, 'What should you do when following a learner driver who stalls at a junction?', [
    ['Be patient and give them time', 'Correct. Learners may make mistakes. Be patient and allow extra room (Rule 217).'],
    ['Sound your horn to hurry them', 'No. It will make them more nervous.'],
    ['Overtake them at the junction', 'No. Overtaking at or near a junction is dangerous (Rule 167).'],
    ['Drive close behind so they move off', 'No. That is intimidating and dangerous.']
  ], [0], { rule: 'Rule 217' });
  Q(B, 'Which statement about the speed limit is true?', [
    ['It is the maximum, and it may not be safe to drive at it', 'Correct. Drive at a speed that suits the conditions (Rule 125).'],
    ['It is a target speed you should keep to', 'No. A limit is a maximum, not a target.'],
    ['You may go 10% over it when overtaking', 'No. You MUST NOT exceed a speed limit.'],
    ['It only applies in daylight', 'No. Limits apply at all times unless a sign says otherwise.']
  ], [0], { rule: 'Rule 125' });

  /* ---------------- Safety and your vehicle ---------------- */
  var C = 'safety-vehicle';
  Q(C, 'What is the minimum legal tread depth for car tyres?', [
    ['1.6 mm across the central three-quarters, around the whole tyre', 'Correct. This is the legal minimum in Annex 6.'],
    ['1 mm across the full width', 'No. 1 mm applies to motorcycles and large vehicles. Cars need 1.6 mm.'],
    ['2 mm across the central half', 'No. The law requires 1.6 mm across the central three-quarters.'],
    ['3 mm across the full width', 'No. Many experts suggest changing tyres before 3 mm, but the legal minimum is 1.6 mm.']
  ], [0], { rule: 'Annex 6' });
  Q(C, 'When should you check your tyre pressures?', [
    ['When the tyres are cold', 'Correct. Tyres warm up as you drive, which raises the pressure and gives a false reading.'],
    ['After a long motorway journey', 'No. The tyres will be warm and the reading too high.'],
    ['Only at your MOT', 'No. Check them regularly, at least every couple of weeks and before long journeys.'],
    ['Only when a tyre looks flat', 'No. Tyres can be badly under-inflated before it shows.']
  ], [0]);
  Q(C, 'What does an anti-lock braking system (ABS) do?', [
    ['Stops the wheels locking so you can still steer while braking hard', 'Correct. ABS helps you keep steering control in an emergency stop (Rule 120).'],
    ['Always shortens your stopping distance', 'No. Don\'t assume it stops you more quickly, especially on loose or wet surfaces (Rule 120).'],
    ['Lets you brake later into bends', 'No. Always brake before a bend.'],
    ['Removes the need to keep a safe gap', 'No. You still need a safe following distance.']
  ], [0], { rule: 'Rule 120' });
  Q(C, 'Your car bounces several times after you press down on one corner. What is the most likely fault?', [
    ['Worn shock absorbers', 'Correct. Worn shock absorbers cause bouncing and longer stopping distances, and make the car less stable.'],
    ['Under-inflated tyres', 'No. Low pressure affects grip and steering but does not cause repeated bouncing.'],
    ['A faulty exhaust', 'No. The exhaust does not affect how the car bounces.'],
    ['Worn brake pads', 'No. Brake pads do not affect the suspension.']
  ], [0]);
  Q(C, 'Why is coasting (driving with the clutch pressed down or in neutral) wrong?', [
    ['It reduces your control of the vehicle', 'Correct. You lose engine braking and steering can be less responsive (Rule 122).'],
    ['It damages the clutch', 'No. The main concern is control, not wear.'],
    ['It uses more fuel', 'No. The reason it is wrong is that you have less control.'],
    ['It makes the engine overheat', 'No. That is not the reason.']
  ], [0], { rule: 'Rule 122' });
  Q(C, 'How should a head restraint be adjusted?', [
    ['With the rigid part about level with your eyes or the top of your ears', 'Correct. Positioned like this it protects your neck in a rear-end collision.'],
    ['As low as possible so you can see behind', 'No. A low restraint can increase neck injury in a collision.'],
    ['Resting on your shoulders', 'No. It must support your head, not your shoulders.'],
    ['It does not matter as long as it is fitted', 'No. A badly adjusted restraint gives little protection.']
  ], [0], { rule: 'Rule 97' });
  Q(C, 'Where must you never fit a rear-facing baby seat?', [
    ['In a seat protected by an active frontal airbag', 'Correct. An airbag can seriously injure or kill a baby in a rear-facing seat (Rule 101).'],
    ['In the rear seat', 'No. The rear seat is the safest place.'],
    ['Behind the driver', 'No. That is a safe place for a properly fitted seat.'],
    ['In a car with Isofix points', 'No. Isofix points make fitting child seats easier and safer.']
  ], [0], { rule: 'Rule 101' });
  Q(C, 'Who is responsible for making sure a 12-year-old passenger wears a seat belt?', [
    ['The driver', 'Correct. Drivers are responsible for passengers under 14 (Rules 99–100).'],
    ['The child', 'No. Under 14, the driver is responsible.'],
    ['The child\'s parent, even if they are not in the car', 'No. The driver is responsible.'],
    ['Nobody, because seat belts are optional in the back', 'No. Seat belts MUST be worn where fitted.']
  ], [0], { rule: 'Rule 99' });
  Q(C, 'A child is 120 cm tall and 9 years old. How must they travel in a car?', [
    ['In the correct child restraint', 'Correct. Children up to 135 cm or their 12th birthday, whichever is first, MUST use the right restraint (Rule 99).'],
    ['With an adult seat belt only', 'No. They are under 135 cm and under 12, so they need a child restraint.'],
    ['On an adult\'s lap', 'No. This is extremely dangerous.'],
    ['In the front seat without a restraint', 'No. A restraint is required.']
  ], [0], { rule: 'Rule 99' });
  Q(C, 'Which of these helps protect the environment? Select two answers.', [
    ['Avoid harsh acceleration and braking', 'Correct. Smooth driving uses less fuel and causes less pollution.'],
    ['Remove an empty roof box', 'Correct. A roof box increases drag and fuel use.'],
    ['Leave the engine running while you wait', 'No. Don\'t leave an engine running unnecessarily (Rule 123).'],
    ['Drive in a low gear for longer', 'No. Changing up early saves fuel.']
  ], [0, 1], { rule: 'Rule 123' });
  Q(C, 'How should you dispose of used engine oil?', [
    ['Take it to a local authority recycling site', 'Correct. Used oil is hazardous and must be disposed of properly.'],
    ['Pour it down a drain', 'No. This pollutes water and is illegal.'],
    ['Put it in household waste', 'No. Oil needs special disposal.'],
    ['Burn it in a garden bonfire', 'No. This creates toxic fumes.']
  ], [0]);
  Q(C, 'What does a catalytic converter do?', [
    ['Reduces harmful exhaust gases', 'Correct. It converts some of the most harmful exhaust gases into less harmful ones.'],
    ['Increases engine power', 'No. Its job is to reduce pollution.'],
    ['Reduces engine noise', 'No. The silencer does that.'],
    ['Improves braking', 'No. It is part of the exhaust system.']
  ], [0]);
  Q(C, 'You are leaving your car parked. How can you reduce the risk of theft?', [
    ['Lock it, take the key and keep valuables out of sight', 'Correct. Don\'t give thieves a reason or an easy chance.'],
    ['Leave the window slightly open for ventilation', 'No. An open window makes it easier to break in.'],
    ['Leave the documents in the glove box', 'No. Documents could help a thief sell the car.'],
    ['Park in a dark, quiet place', 'No. Choose a well-lit, busy place where possible.']
  ], [0]);
  Q(C, 'You are charging an electric car from a home charge point at the kerb. What should you take care about?', [
    ['That the cable does not create a trip hazard for pedestrians', 'Correct. Avoid trailing cables across the pavement and put them away neatly after use (Rule 239).'],
    ['That the car\'s engine is running', 'No. An electric car has no engine to run while charging.'],
    ['That the hazard warning lights are on', 'No. They are not needed for charging.'],
    ['That you park facing against the traffic', 'No. At night you MUST NOT park against the flow unless in a recognised space (Rule 248).']
  ], [0], { rule: 'Rule 239' });
  Q(C, 'You have just driven through a flood. What should you do first?', [
    ['Test your brakes gently', 'Correct. Water can make brakes less effective. Test them at low speed (Rule 121).'],
    ['Check your tyre pressures', 'No. Brakes are the immediate concern.'],
    ['Switch on your hazard lights', 'No. That is not needed.'],
    ['Accelerate hard to dry the engine', 'No. Test the brakes at low speed instead.']
  ], [0], { rule: 'Rule 121' });
  Q(C, 'A tyre bursts while you are driving. What should you do?', [
    ['Hold the steering wheel firmly and let the car slow down gradually', 'Correct. Braking hard can make you lose control. Steer smoothly and stop at the side of the road.'],
    ['Brake as hard as you can', 'No. Harsh braking with a burst tyre can make the car swerve.'],
    ['Steer sharply towards the kerb', 'No. Sharp steering can cause a loss of control.'],
    ['Keep driving to the next garage', 'No. Stop safely as soon as you can.']
  ], [0]);

  /* ---------------- Safety margins ---------------- */
  var D = 'safety-margins';
  Q(D, 'What is the typical overall stopping distance at 30 mph?', [
    ['23 metres', 'Correct. 9 m thinking plus 14 m braking, about six car lengths (Rule 126).'],
    ['12 metres', 'No. 12 metres is the stopping distance at 20 mph.'],
    ['36 metres', 'No. 36 metres is the stopping distance at 40 mph.'],
    ['53 metres', 'No. 53 metres is the stopping distance at 50 mph.']
  ], [0], { rule: 'Rule 126' });
  Q(D, 'What is the typical overall stopping distance at 70 mph?', [
    ['96 metres', 'Correct. 21 m thinking plus 75 m braking, about 24 car lengths (Rule 126).'],
    ['73 metres', 'No. 73 metres is the distance at 60 mph.'],
    ['75 metres', 'No. 75 metres is just the braking distance at 70 mph. Add 21 m thinking distance.'],
    ['53 metres', 'No. That is the distance at 50 mph.']
  ], [0], { rule: 'Rule 126' });
  Q(D, 'What is the typical overall stopping distance at 50 mph?', [
    ['53 metres', 'Correct. 15 m thinking plus 38 m braking (Rule 126).'],
    ['36 metres', 'No. That is the distance at 40 mph.'],
    ['38 metres', 'No. That is only the braking distance at 50 mph.'],
    ['73 metres', 'No. That is the distance at 60 mph.']
  ], [0], { rule: 'Rule 126' });
  Q(D, 'What is the typical thinking distance at 40 mph?', [
    ['12 metres', 'Correct. Thinking distance is about 0.3 × speed in mph: 12 m at 40 mph (Rule 126).'],
    ['9 metres', 'No. That is the thinking distance at 30 mph.'],
    ['24 metres', 'No. That is the braking distance at 40 mph.'],
    ['36 metres', 'No. That is the total stopping distance at 40 mph.']
  ], [0], { rule: 'Rule 126' });
  Q(D, 'What is the typical braking distance at 60 mph?', [
    ['55 metres', 'Correct. Add 18 m thinking distance for a total of 73 m (Rule 126).'],
    ['38 metres', 'No. That is the braking distance at 50 mph.'],
    ['73 metres', 'No. That is the total stopping distance at 60 mph.'],
    ['75 metres', 'No. That is the braking distance at 70 mph.']
  ], [0], { rule: 'Rule 126' });
  Q(D, 'What is the typical overall stopping distance at 20 mph?', [
    ['12 metres', 'Correct. 6 m thinking plus 6 m braking, about three car lengths (Rule 126).'],
    ['6 metres', 'No. That is only the thinking (or the braking) distance at 20 mph.'],
    ['23 metres', 'No. That is the distance at 30 mph.'],
    ['18 metres', 'No. That is the thinking distance at 60 mph.']
  ], [0], { rule: 'Rule 126' });
  Q(D, 'By how much should you at least increase your gap on wet roads?', [
    ['Double it', 'Correct. Stopping distances are at least double on wet roads (Rules 126 and 227).'],
    ['Increase it by a quarter', 'No. That is not enough.'],
    ['Ten times', 'No. Up to ten times applies on icy roads.'],
    ['No change is needed with good tyres', 'No. Even good tyres lose grip on wet roads.']
  ], [0], { rule: 'Rule 227' });
  Q(D, 'How much greater can stopping distances be on icy roads?', [
    ['Up to ten times greater', 'Correct. Rule 230 says stopping distances can be ten times greater than on dry roads.'],
    ['Twice as great', 'No. Double applies to wet roads. Ice is much worse.'],
    ['Three times as great', 'No. On ice it can be up to ten times.'],
    ['About the same with ABS', 'No. ABS cannot create grip on ice.']
  ], [0], { rule: 'Rule 230' });
  Q(D, 'Your steering suddenly feels very light on a wet road. What should you do?', [
    ['Ease off the accelerator and slow down gradually', 'Correct. The tyres are probably aquaplaning. Let the speed fall so they can regain grip (Rule 227).'],
    ['Brake hard', 'No. Braking hard while aquaplaning can cause a skid.'],
    ['Steer sharply to find grip', 'No. Sharp steering can cause loss of control when grip returns.'],
    ['Accelerate through the water', 'No. More speed makes aquaplaning worse.']
  ], [0], { rule: 'Rule 227' });
  Q(D, 'The rear of your car skids to the right. What should you do?', [
    ['Ease off the cause and steer smoothly to the right', 'Correct. Steer in the direction of the skid to recover (Rule 119).'],
    ['Steer to the left', 'No. That makes the skid worse.'],
    ['Brake firmly', 'No. Braking can make the skid worse. Release the brake.'],
    ['Accelerate hard', 'No. Harsh acceleration can cause or worsen a skid.']
  ], [0], { rule: 'Rule 119' });
  Q(D, 'You must drive in snow. How should you move off?', [
    ['Gently, in a higher gear than usual', 'Correct. A higher gear reduces wheelspin (Rule 231).'],
    ['With high engine revs in first gear', 'No. This makes the wheels spin.'],
    ['With the handbrake partly on', 'No. That could damage the car and does not help grip.'],
    ['Quickly, to get through the snow', 'No. Harsh acceleration causes wheelspin.']
  ], [0], { rule: 'Rule 231' });
  Q(D, 'When MUST you use headlights in fog?', [
    ['When visibility is seriously reduced, generally less than 100 metres', 'Correct. Rule 226.'],
    ['When visibility is less than 500 metres', 'No. The Highway Code gives 100 metres as the guide.'],
    ['Only at night', 'No. Fog can seriously reduce visibility in daytime too.'],
    ['Only on motorways', 'No. It applies on all roads.']
  ], [0], { rule: 'Rule 226' });
  Q(D, 'Why should you switch off rear fog lights when the fog clears?', [
    ['They can dazzle drivers behind and hide your brake lights', 'Correct. You MUST NOT use fog lights unless visibility is seriously reduced (Rule 114).'],
    ['They drain the battery quickly', 'No. That is not the reason.'],
    ['They make your car look like an emergency vehicle', 'No. That is not the reason.'],
    ['They are only legal on motorways', 'No. They may be used on any road when visibility is seriously reduced.']
  ], [0], { rule: 'Rule 114' });
  Q(D, 'You are driving in a tunnel and traffic stops. What gap should you leave to the vehicle ahead?', [
    ['At least 5 metres', 'Correct. Rule 126 says to leave at least a 5-metre gap when you stop in a tunnel.'],
    ['At least 1 metre', 'No. That is too close if there is a fire or an incident.'],
    ['At least 20 metres', 'No. The Highway Code says at least 5 metres.'],
    ['No gap is needed in a tunnel', 'No. A gap is needed to get past or away in an emergency.']
  ], [0], { rule: 'Rule 126' });
  Q(D, 'On a windy day, which road users are most likely to be blown off course? Select two answers.', [
    ['Cyclists', 'Correct. Cyclists can be blown sideways by gusts (Rule 232).'],
    ['Motorcyclists', 'Correct. Motorcyclists are also affected by strong gusts (Rule 232).'],
    ['Drivers of heavy saloon cars', 'No. Cars are less affected than two-wheelers and high-sided vehicles.'],
    ['Pedestrians on the pavement', 'No. The concern is vehicles being blown into your path.']
  ], [0, 1], { rule: 'Rule 232' });
  Q(D, 'When is the best time to brake for a bend?', [
    ['Before the bend, while travelling in a straight line', 'Correct. Braking in a bend can unbalance the car and cause a skid.'],
    ['While going round the bend', 'No. Braking in the bend reduces grip for steering.'],
    ['After the bend', 'No. You need to be at a safe speed before you enter it.'],
    ['It does not matter with ABS', 'No. ABS does not change the physics of cornering.']
  ], [0]);

  /* ---------------- Hazard awareness ---------------- */
  var E = 'hazard-awareness';
  Q(E, 'You are driving past a row of parked cars in a residential street. What should you be most aware of?', [
    ['Children stepping out from between the cars', 'Correct. Parked cars hide children, who may run out without looking (Rule 207).'],
    ['The colour of the parked cars', 'No. That is not a hazard.'],
    ['Whether the parked cars are taxed', 'No. That is not your concern while driving.'],
    ['The cars\' number plates', 'No. Watch for people and doors, not plates.']
  ], [0], { rule: 'Rule 207' });
  Q(E, 'A ball bounces into the road ahead. What should you do?', [
    ['Slow down and be ready to stop for a child', 'Correct. A child may chase the ball into the road without looking.'],
    ['Drive around the ball', 'No. The ball is a clue that someone may follow it.'],
    ['Sound your horn and keep going', 'No. The child may not hear or react in time.'],
    ['Speed up to pass before anyone comes', 'No. This is very dangerous.']
  ], [0]);
  Q(E, 'You see an ice-cream van parked ahead. What hazard should you expect?', [
    ['Children running into the road', 'Correct. Children focused on the van may cross without looking.'],
    ['The van pulling out at speed', 'No. The bigger risk is children around it.'],
    ['Loud music from the van', 'No. That is not the hazard.'],
    ['A traffic queue behind the van', 'No. Children are the main danger.']
  ], [0]);
  Q(E, 'Traffic ahead on a dual carriageway is using hazard warning lights. What does this usually mean?', [
    ['There is a hazard or queue ahead', 'Correct. Drivers may use hazard lights briefly on a motorway or unrestricted dual carriageway to warn of a hazard ahead (Rule 116).'],
    ['The drivers want to overtake', 'No. Hazard lights are not an overtaking signal.'],
    ['Their cars have broken down', 'No. Moving vehicles using hazard lights are warning you of something ahead.'],
    ['They are thanking you', 'No. Hazard lights should not be used to say thank you.']
  ], [0], { rule: 'Rule 116' });
  Q(E, 'What is the drink-drive limit in England and Wales, measured in breath?', [
    ['35 microgrammes of alcohol per 100 ml of breath', 'Correct (Rule 95). The blood limit is 80 mg per 100 ml.'],
    ['22 microgrammes per 100 ml of breath', 'No. That is the limit in Scotland.'],
    ['50 microgrammes per 100 ml of breath', 'No. 50 mg per 100 ml is Scotland\'s blood limit, not England\'s breath limit.'],
    ['80 microgrammes per 100 ml of breath', 'No. 80 mg is the blood limit in England and Wales.']
  ], [0], { rule: 'Rule 95' });
  Q(E, 'What is the drink-drive limit in Scotland, measured in blood?', [
    ['50 mg of alcohol per 100 ml of blood', 'Correct (Rule 95). The breath limit is 22 microgrammes per 100 ml.'],
    ['80 mg per 100 ml of blood', 'No. That is the limit in England and Wales.'],
    ['35 mg per 100 ml of blood', 'No. 35 is the breath limit in England and Wales.'],
    ['There is no limit: any alcohol is an offence', 'No. Scotland has a lower limit, not a zero limit.']
  ], [0], { rule: 'Rule 95' });
  Q(E, 'How does alcohol affect your driving? Select two answers.', [
    ['It slows your reactions', 'Correct. Your thinking distance increases.'],
    ['It makes you overconfident', 'Correct. You may take risks you would not normally take.'],
    ['It improves your concentration', 'No. Alcohol reduces concentration.'],
    ['It sharpens your judgement of speed', 'No. It makes your judgement of speed and distance worse.']
  ], [0, 1], { rule: 'Rule 95' });
  Q(E, 'Your doctor has given you medicine that may cause drowsiness. What should you do?', [
    ['Ask your doctor or pharmacist whether you should drive', 'Correct. You MUST NOT drive under the influence of medicine that impairs you (Rule 96).'],
    ['Drive, but only for short journeys', 'No. Even short journeys are dangerous if you are impaired.'],
    ['Drink coffee to stay alert and drive', 'No. Coffee does not cancel out the effects of medicine.'],
    ['Drive only at night when roads are quiet', 'No. Night driving adds tiredness.']
  ], [0], { rule: 'Rule 96' });
  Q(E, 'What is the minimum ban for a drink-driving conviction?', [
    ['12 months', 'Correct. Disqualification is mandatory, for at least 12 months (Annex 5).'],
    ['6 months', 'No. Six months is the minimum ban for reaching 12 points.'],
    ['3 months', 'No. The minimum ban for drink driving is 12 months.'],
    ['There is no ban, only a fine', 'No. A ban is mandatory.']
  ], [0], { rule: 'Annex 5' });
  Q(E, 'You are approaching a bus that has stopped at a bus stop on your side of the road. What hazard should you look for?', [
    ['Pedestrians walking out from in front of the bus', 'Correct. Passengers who have just got off may cross in front of the bus without looking.'],
    ['The bus reversing', 'No. Buses rarely reverse at stops.'],
    ['The bus driver waving you past', 'No. Don\'t rely on signals from other drivers. Check it is safe yourself.'],
    ['Oil on the road', 'No. People are the main hazard here.']
  ], [0]);
  Q(E, 'You are driving on a country road and see horse droppings on the road. What does this suggest?', [
    ['Horses may be nearby, perhaps around the next bend', 'Correct. Be ready to slow down to 10 mph or less and pass wide (Rule 215).'],
    ['The road is closed to vehicles', 'No. It is a clue, not a sign.'],
    ['The road is slippery so you should speed up', 'No. Speeding up is never the answer.'],
    ['A farmer has just driven past', 'No. Look out for horses.']
  ], [0], { rule: 'Rule 215' });
  Q(E, 'Why are warning signs useful in spotting hazards?', [
    ['They tell you about hazards before you can see them', 'Correct. A warning triangle gives you time to adjust before you reach the hazard.'],
    ['They show you the speed limit', 'No. Speed limits are shown on circular signs.'],
    ['They show where you can park', 'No. Parking information is on rectangular signs.'],
    ['They only apply to large vehicles', 'No. They apply to everyone.']
  ], [0]);
  Q(E, 'In the hazard perception test, what happens if you click continuously or in a pattern during a clip?', [
    ['You score zero for that clip', 'Correct. The system detects this and you get no marks for the clip.'],
    ['You lose 5 points from your total', 'No. You simply score zero for that clip.'],
    ['The clip restarts', 'No. You only get one attempt at each clip.'],
    ['You score full marks for that clip', 'No. You score zero.']
  ], [0]);
  Q(E, 'How many developing hazards are there in the 14 clips of the hazard perception test?', [
    ['15', 'Correct. Each clip has at least one, and one clip has two.'],
    ['14', 'No. One clip has two developing hazards, so there are 15.'],
    ['20', 'No. There are 15.'],
    ['28', 'No. There are 15.']
  ], [0]);
  Q(E, 'You feel angry after an argument. What should you do before driving?', [
    ['Calm down first, because anger affects your driving', 'Correct. Strong emotions affect concentration and judgement.'],
    ['Drive fast to release the tension', 'No. This is dangerous.'],
    ['Play loud music to distract yourself', 'No. That adds distraction.'],
    ['Drive straight away so you can get away from the situation', 'No. Wait until you feel calmer.']
  ], [0]);

  /* ---------------- Vulnerable road users ---------------- */
  var F = 'vulnerable';
  Q(F, 'What is the minimum space you should leave when overtaking a cyclist at speeds up to 30 mph?', [
    ['1.5 metres', 'Correct. Leave more at higher speeds (Rule 163).'],
    ['1 metre', 'No. The Highway Code says at least 1.5 metres.'],
    ['50 centimetres', 'No. That is dangerously close.'],
    ['As much as a car door width', 'No. That is advice for passing parked cars. For cyclists it is at least 1.5 m.']
  ], [0], { rule: 'Rule 163' });
  Q(F, 'You see a horse rider ahead. What is the maximum speed you should pass at?', [
    ['10 mph', 'Correct. Slow to no more than 10 mph and leave at least 2 metres (Rule 215).'],
    ['20 mph', 'No. That is too fast and could frighten the horse.'],
    ['15 mph', 'No. The Highway Code says a maximum of 10 mph.'],
    ['30 mph', 'No. That is far too fast to pass a horse.']
  ], [0], { rule: 'Rule 215' });
  Q(F, 'How much space should you leave when passing a horse rider?', [
    ['At least 2 metres', 'Correct (Rules 163 and 215).'],
    ['At least 1 metre', 'No. Horses can be startled and move suddenly. Give at least 2 metres.'],
    ['At least 1.5 metres', 'No. 1.5 metres is for cyclists at up to 30 mph. Horses need at least 2 metres.'],
    ['At least 5 metres', 'No. Give as much as you can, but the minimum guide is 2 metres.']
  ], [0], { rule: 'Rule 215' });
  Q(F, 'A pedestrian is carrying a white cane with a red band. What does this mean?', [
    ['They are deafblind', 'Correct. Rule 207.'],
    ['They are blind but can hear well', 'No. A plain white cane shows a person is blind or partially sighted.'],
    ['They are an elderly person', 'No. The cane shows a sensory impairment, not age.'],
    ['They are a school crossing patrol', 'No. School crossing patrols use a "Stop for children" sign.']
  ], [0], { rule: 'Rule 207' });
  Q(F, 'A cyclist is riding in the middle of the lane on a quiet road. Why might they do this?', [
    ['To make themselves seen and discourage unsafe overtaking', 'Correct. The Highway Code advises this on quiet roads, in slow traffic and near junctions (Rule 72).'],
    ['They are lost', 'No. It is a recommended position.'],
    ['They are about to stop', 'No. It is a normal position for visibility and safety.'],
    ['It is illegal and you should sound your horn', 'No. It is allowed and recommended in these situations.']
  ], [0], { rule: 'Rule 72' });
  Q(F, 'You are on a roundabout. A cyclist is on the roundabout ahead of you in the left lane. What should you do?', [
    ['Give them priority and don\'t overtake them within their lane', 'Correct. Cyclists may stay in the left lane when going round (Rule 186).'],
    ['Overtake them on the right as quickly as possible', 'No. Cutting in front of them as they go round is dangerous.'],
    ['Sound your horn so they move over', 'No. They are entitled to their position.'],
    ['Assume they will take the first exit', 'No. They may be going round and signal right to show this.']
  ], [0], { rule: 'Rule 186' });
  Q(F, 'You are waiting at red traffic lights with an advanced stop line. Where should you stop?', [
    ['At the first white line, leaving the area ahead clear for cyclists', 'Correct. Motorists MUST stop at the first white line on amber or red (Rule 178).'],
    ['At the second white line', 'No. The area between the lines is for cyclists.'],
    ['Inside the cycle area, if no cyclists are there', 'No. You should stop at the first line.'],
    ['Anywhere, if you are turning left', 'No. The rule applies whichever way you are turning.']
  ], [0], { rule: 'Rule 178' });
  Q(F, 'Why should you look out for motorcyclists before emerging from a junction?', [
    ['They are small and easy to miss', 'Correct. Always look out for them before you emerge (Rule 211).'],
    ['They always travel faster than cars', 'No. The issue is how hard they are to see.'],
    ['They have no brakes', 'No. Motorcycles have good brakes.'],
    ['They must give way to you', 'No. You must not pull out in front of any approaching vehicle.']
  ], [0], { rule: 'Rule 211' });
  Q(F, 'A school crossing patrol shows a "Stop for children" sign. What MUST you do?', [
    ['Stop', 'Correct. You MUST stop when a school crossing patrol shows this sign (Rule 210).'],
    ['Slow down and drive past carefully', 'No. You MUST stop.'],
    ['Sound your horn and continue', 'No. You MUST stop.'],
    ['Stop only if children are on the crossing', 'No. You MUST stop whenever the sign is shown.']
  ], [0], { rule: 'Rule 210' });
  Q(F, 'You are driving on a country road with no pavement and see people walking towards you on your side. What should you do?', [
    ['Slow down and pass with at least 2 metres where possible', 'Correct. Pedestrians in the road need room and low speed (Rule 163).'],
    ['Sound your horn so they step aside', 'No. That could startle them.'],
    ['Keep your speed and position', 'No. You need to slow down and give them room.'],
    ['Flash your headlights', 'No. Flashing headlights is only to show you are there.']
  ], [0], { rule: 'Rule 163' });
  Q(F, 'Who are the road users most likely to be injured in a collision? Select two answers.', [
    ['Pedestrians', 'Correct. Rule 204 lists pedestrians, cyclists, motorcyclists and horse riders.'],
    ['Motorcyclists', 'Correct. They are among the most vulnerable (Rule 204).'],
    ['Lorry drivers', 'No. Large vehicles protect their drivers.'],
    ['Bus passengers', 'No. They are much less vulnerable than people without a vehicle around them.']
  ], [0, 1], { rule: 'Rule 204' });
  Q(F, 'What is the maximum road speed of a powered mobility scooter?', [
    ['8 mph', 'Correct. They travel at a maximum of 8 mph on the road (Rule 220).'],
    ['4 mph', 'No. 4 mph is for pavement use. On the road they can do 8 mph.'],
    ['15 mph', 'No. They are limited to 8 mph.'],
    ['20 mph', 'No. They are limited to 8 mph.']
  ], [0], { rule: 'Rule 220' });
  Q(F, 'You see a flock of sheep in the road on a moorland road. What should you do?', [
    ['Slow down, and stop if necessary', 'Correct. Animals are unpredictable. Give them time and room (Rule 214).'],
    ['Sound your horn to clear them', 'No. This frightens animals and makes them unpredictable.'],
    ['Drive through them slowly without stopping', 'No. You may need to stop and wait.'],
    ['Rev your engine to move them along', 'No. This could cause them to bolt.']
  ], [0], { rule: 'Rule 214' });
  Q(F, 'You are about to turn into a side road. An older pedestrian has started to cross it. What should you do?', [
    ['Wait and let them cross at their own pace', 'Correct. Pedestrians who have started to cross have priority (Rules H2 and 170).'],
    ['Sound your horn so they hurry', 'No. Be patient. Older people may need more time (Rule 207).'],
    ['Drive slowly around them', 'No. Wait until they have crossed.'],
    ['Flash your headlights', 'No. Just wait.']
  ], [0], { rule: 'Rule 170' });
  Q(F, 'When overtaking a motorcyclist, how much room should you give?', [
    ['At least as much as you would give a car', 'Correct. Rule 212.'],
    ['Less than a car, because they are narrow', 'No. They may need to move to avoid hazards.'],
    ['Exactly 50 cm', 'No. That is far too close.'],
    ['You should not overtake motorcyclists', 'No. You may overtake when it is safe, giving plenty of room.']
  ], [0], { rule: 'Rule 212' });

  /* ---------------- Other types of vehicle ---------------- */
  var G2 = 'other-vehicles';
  Q(G2, 'A long lorry in front of you is signalling left but moves out to the right. What should you do?', [
    ['Stay back and give it room to turn', 'Correct. Long vehicles may need to swing out to make a turn (Rule 221).'],
    ['Overtake it on the left', 'No. You could be trapped as it turns.'],
    ['Sound your horn to warn the driver', 'No. The driver is making room to turn.'],
    ['Overtake it on the right', 'No. The lorry may be about to turn across you.']
  ], [0], { rule: 'Rule 221' });
  Q(G2, 'Why should you keep well back when following a large vehicle? Select two answers.', [
    ['So you can see further ahead', 'Correct. Staying back improves your view of the road ahead (Rule 222).'],
    ['So the driver can see you in their mirrors', 'Correct. If you cannot see the driver\'s mirrors, they cannot see you.'],
    ['To get a slipstream and save fuel', 'No. Following closely is dangerous.'],
    ['To stop other cars overtaking you', 'No. That is not a reason.']
  ], [0, 1], { rule: 'Rule 222' });
  Q(G2, 'What does a flashing amber beacon on a vehicle tell you?', [
    ['It is slow-moving, or stationary, or carries an abnormal load', 'Correct. For example tractors, gritters and breakdown vehicles (Rule 225).'],
    ['It is a police car', 'No. Police use blue lights.'],
    ['It is a doctor on call', 'No. Doctors may use green lights.'],
    ['It has priority over all traffic', 'No. Amber beacons are a warning, not a priority signal.']
  ], [0], { rule: 'Rule 225' });
  Q(G2, 'What colour flashing light might a doctor on an emergency call use?', [
    ['Green', 'Correct. Doctors on call may use green beacons (Rule 219).'],
    ['Blue', 'No. Blue is used by police, fire, ambulance and some other emergency services.'],
    ['Amber', 'No. Amber is for slow-moving vehicles and traffic officers.'],
    ['Red', 'No. Red flashing lights are used on some emergency vehicles, but green is the doctor\'s colour.']
  ], [0], { rule: 'Rule 219' });
  Q(G2, 'Why do trams present a particular danger?', [
    ['They are quiet and cannot steer to avoid you', 'Correct (Rules 223 and 300–307).'],
    ['They always travel very fast', 'No. The issue is that they are quiet and fixed to their rails.'],
    ['They have no brakes', 'No. Trams have brakes but need a long distance to stop.'],
    ['They can only be driven at night', 'No. Trams run at all hours.']
  ], [0], { rule: 'Rule 223' });
  Q(G2, 'You are overtaking a large lorry on a windy day. What should you expect?', [
    ['Your car may be buffeted as you pass', 'Correct. Gusts and turbulence around large vehicles can push you off course (Rule 232).'],
    ['The lorry will speed up', 'No. That is not the main risk.'],
    ['Your engine will cut out', 'No. That does not happen.'],
    ['You will need less space than usual', 'No. Allow more space.']
  ], [0], { rule: 'Rule 232' });
  Q(G2, 'A gritter is spreading salt on the road ahead. What should you do?', [
    ['Keep well back and don\'t overtake unless it is safe', 'Correct. Salt and grit thrown up can damage your car and the road beyond may not yet be treated.'],
    ['Overtake it as soon as possible', 'No. The road ahead is likely to be more slippery.'],
    ['Follow closely to drive on the fresh grit', 'No. Keep well back to avoid damage.'],
    ['Sound your horn so it pulls over', 'No. The gritter is doing its job.']
  ], [0]);
  Q(G2, 'At a roundabout, a long vehicle is in the left lane but signalling right. Why?', [
    ['It may need to straddle lanes to get round', 'Correct. Long vehicles may take a different course or straddle lanes (Rule 187).'],
    ['The driver has made a mistake', 'No. This is a normal technique for long vehicles.'],
    ['It is about to break down', 'No. That is not the reason.'],
    ['It is giving you permission to pass', 'No. Don\'t pass alongside it.']
  ], [0], { rule: 'Rule 187' });
  Q(G2, 'What is the national speed limit for a car towing a caravan on a single carriageway?', [
    ['50 mph', 'Correct. Rule 124.'],
    ['60 mph', 'No. 60 mph is the towing limit on dual carriageways and motorways.'],
    ['40 mph', 'No. The limit is 50 mph.'],
    ['70 mph', 'No. That is the limit for cars not towing on dual carriageways and motorways.']
  ], [0], { rule: 'Rule 124' });
  Q(G2, 'You are following a motorcyclist on an uneven road. Why should you keep a good distance?', [
    ['They may need to swerve or stop suddenly to avoid potholes', 'Correct. Two-wheelers are more affected by road surfaces.'],
    ['Motorcycles cannot brake quickly', 'No. Motorcycles can stop quickly.'],
    ['Their exhaust fumes are toxic', 'No. That is not the reason.'],
    ['To stay out of their mirrors', 'No. You want them to see you.']
  ], [0]);
  Q(G2, 'What is the speed limit for a goods vehicle over 7.5 tonnes on a motorway in England?', [
    ['60 mph', 'Correct. Rule 124.'],
    ['70 mph', 'No. 70 mph applies to goods vehicles up to 7.5 tonnes (unless articulated or towing).'],
    ['50 mph', 'No. 50 mph applies on single carriageways.'],
    ['56 mph', 'No. Some lorries are fitted with limiters, but the legal limit is 60 mph.']
  ], [0], { rule: 'Rule 124' });
  Q(G2, 'A bus lane sign shows times of operation. What does this mean?', [
    ['You should not drive in the lane during those times unless signs allow it', 'Correct. Outside the times, the lane can be used by other traffic (Rule 141).'],
    ['You may never use the lane', 'No. Outside the times shown, it can usually be used.'],
    ['Only taxis may use it during those times', 'No. The signs show which vehicles may use it.'],
    ['You may use it to overtake at any time', 'No. During its hours you should not drive in it.']
  ], [0], { rule: 'Rule 141' });

  /* ---------------- Vehicle handling ---------------- */
  var H = 'handling';
  Q(H, 'How should you drive through a flooded road or ford?', [
    ['Slowly, in a low gear, keeping the engine speed up', 'Correct. Then test your brakes when you are through (Rule 121).'],
    ['Quickly, to get through before water gets in', 'No. Speed creates a bow wave that can flood the engine.'],
    ['In a high gear to avoid wheelspin', 'No. A low gear with higher engine speed keeps water out of the exhaust.'],
    ['With the clutch pressed down', 'No. You need drive to the wheels.']
  ], [0], { rule: 'Rule 121' });
  Q(H, 'Why should you use a lower gear going down a long, steep hill?', [
    ['Engine braking helps control your speed', 'Correct. It also stops the brakes overheating and fading.'],
    ['It uses less fuel', 'No. The reason is control.'],
    ['It makes the car quieter', 'No. It makes the engine louder.'],
    ['It is required by law', 'No. It is a safety technique.']
  ], [0]);
  Q(H, 'When may you use hazard warning lights while driving?', [
    ['On a motorway or unrestricted dual carriageway, to warn of a hazard ahead', 'Correct. Only for long enough for the warning to be seen (Rule 116).'],
    ['When parking on double yellow lines', 'No. Hazard lights do not make illegal parking legal.'],
    ['To thank another driver', 'No. That is not a proper use.'],
    ['When driving slowly in fog', 'No. Use dipped headlights and fog lights if needed.']
  ], [0], { rule: 'Rule 116' });
  Q(H, 'You are driving on a single-track road. A car approaches and the passing place is on your right. What should you do?', [
    ['Wait opposite the passing place to let the car pull in or pass', 'Correct. Pull into a passing place on your left, or wait opposite one on your right (Rule 155).'],
    ['Pull into the passing place on your right', 'No. Use passing places on your left. Wait opposite one on your right.'],
    ['Reverse to the previous junction', 'No. That is not usually necessary.'],
    ['Flash your headlights to make them reverse', 'No. Headlights are only to show you are there.']
  ], [0], { rule: 'Rule 155' });
  Q(H, 'You are driving in an area with road humps. What should you do?', [
    ['Keep your speed down throughout the area and don\'t overtake', 'Correct (Rule 153).'],
    ['Speed up between the humps', 'No. The humps are there to keep speeds low all the way through.'],
    ['Drive with two wheels on the pavement to avoid them', 'No. This is dangerous and illegal.'],
    ['Overtake slower vehicles between humps', 'No. You should not overtake in traffic-calmed areas.']
  ], [0], { rule: 'Rule 153' });
  Q(H, 'There are loose chippings on the road after resurfacing. What should you do?', [
    ['Slow down and keep well back from the vehicle in front', 'Correct. Stones flicked up can damage vehicles and injure people.'],
    ['Drive at normal speed: chippings do not affect grip', 'No. They reduce grip and can be thrown up.'],
    ['Overtake slow vehicles to avoid the stones', 'No. Overtaking throws up more stones.'],
    ['Brake hard to warn drivers behind', 'No. That could cause a collision.']
  ], [0]);
  Q(H, 'You are dazzled by the headlights of an oncoming car at night. What should you do?', [
    ['Slow down, and stop if necessary', 'Correct. Don\'t look directly at the lights.'],
    ['Flash your headlights at them', 'No. That dazzles them too.'],
    ['Switch to main beam', 'No. That could dazzle them and cause a collision.'],
    ['Close your eyes briefly', 'No. Never close your eyes while driving.']
  ], [0]);
  Q(H, 'When should you use dipped headlights during the day?', [
    ['When visibility is seriously reduced, such as in heavy rain or fog', 'Correct. Rule 226.'],
    ['Never in daylight', 'No. Use them whenever visibility is poor.'],
    ['Only on motorways', 'No. Use them on any road when visibility is poor.'],
    ['Only if your car has no daytime running lights', 'No. Daytime running lights may not include rear lights.']
  ], [0], { rule: 'Rule 226' });
  Q(H, 'You are in road works with a temporary 50 mph limit. What MUST you do?', [
    ['Keep to 50 mph or less', 'Correct. You MUST NOT exceed a temporary maximum speed limit (Rule 288).'],
    ['Keep to the normal limit if no workers are visible', 'No. Temporary limits apply at all times.'],
    ['Switch lanes to pass queues', 'No. Don\'t switch lanes to overtake queuing traffic (Rule 288).'],
    ['Drive on the hard shoulder', 'No. Only if signs direct you to.']
  ], [0], { rule: 'Rule 288' });
  Q(H, 'Why is driving on a road with wet leaves dangerous?', [
    ['Leaves reduce grip, so braking and steering are affected', 'Correct. Leave more distance and brake gently.'],
    ['Leaves hide the road markings permanently', 'No. Grip is the main issue.'],
    ['Leaves can block your exhaust', 'No. That is not a risk.'],
    ['Leaves make tyres wear faster', 'No. The danger is reduced grip.']
  ], [0]);
  Q(H, 'In an emergency stop in a car with ABS, what should you do?', [
    ['Brake firmly and keep the pedal pressed down', 'Correct. ABS stops the wheels locking so you can steer (Rules 118 and 120).'],
    ['Pump the brake pedal', 'No. That is a technique for cars without ABS.'],
    ['Pull the handbrake hard', 'No. That can cause a skid.'],
    ['Brake gently', 'No. In an emergency, brake firmly.']
  ], [0], { rule: 'Rule 120' });
  Q(H, 'What can happen to the road surface in very hot weather?', [
    ['It can soften and become slippery, especially after rain', 'Correct. Rule 237.'],
    ['It becomes grippier than usual', 'No. It can become slippery.'],
    ['Road markings disappear', 'No. That does not happen.'],
    ['Nothing changes', 'No. Heat can affect steering and braking.']
  ], [0], { rule: 'Rule 237' });

  /* ---------------- Motorway rules ---------------- */
  var M = 'motorway';
  Q(M, 'Which of these MUST NOT use a motorway? Select two answers.', [
    ['A learner driver with a friend who has held a licence for 10 years', 'Correct. Learner car drivers may only use motorways with an approved driving instructor in a dual-control car (Rule 253).'],
    ['A motorcycle under 50 cc', 'Correct. Rule 253.'],
    ['A car towing a caravan', 'No. They may use motorways, but not the right lane of a motorway with three or more lanes.'],
    ['A coach', 'No. Coaches may use motorways.']
  ], [0, 1], { rule: 'Rule 253' });
  Q(M, 'You are joining a motorway from a slip road. What should you do?', [
    ['Give priority to traffic on the motorway and match its speed', 'Correct. Rule 259.'],
    ['Expect traffic on the motorway to move over for you', 'No. Traffic may move over if it is safe, but you must give way.'],
    ['Stop at the end of the slip road and wait for a gap', 'No. Use the slip road to match speed. Stopping is dangerous.'],
    ['Use the hard shoulder to build up speed', 'No. Don\'t use the hard shoulder to join (Rule 259).']
  ], [0], { rule: 'Rule 259' });
  Q(M, 'Which lane should you normally use on a motorway with three lanes?', [
    ['The left lane', 'Correct. Keep in the left lane unless overtaking (Rule 264).'],
    ['The middle lane', 'No. Staying in the middle lane when the left is clear is lane hogging.'],
    ['The right lane', 'No. The right lane is for overtaking.'],
    ['Any lane, as long as you keep to the limit', 'No. Keep left unless overtaking.']
  ], [0], { rule: 'Rule 264' });
  Q(M, 'When may you overtake on the left on a motorway?', [
    ['When traffic is moving slowly in queues and the lane on your right is moving more slowly', 'Correct. Rule 268.'],
    ['Whenever the left lane is clear', 'No. Overtake on the right only.'],
    ['When the car on your right is slow', 'No. Wait for it to move over.'],
    ['At night only', 'No. Time of day makes no difference.']
  ], [0], { rule: 'Rule 268' });
  Q(M, 'A red X is shown above your lane on a smart motorway. What does it mean?', [
    ['The lane is closed: you MUST NOT drive in it', 'Correct. Move to an open lane in good time (Rule 258).'],
    ['Slow down to 40 mph', 'No. A red X closes the lane completely.'],
    ['Use the lane only to overtake', 'No. You MUST NOT drive in it.'],
    ['The lane ends in 1 mile', 'No. It is closed from the sign.']
  ], [0], { rule: 'Rule 258' });
  Q(M, 'An overhead gantry shows 50 inside a red ring. What does it mean?', [
    ['A mandatory speed limit of 50 mph', 'Correct. A speed in a red ring is a legal limit (Rule 261).'],
    ['An advisory speed of 50 mph', 'No. Advisory speeds have no red ring.'],
    ['A minimum speed of 50 mph', 'No. Minimum speeds are on blue signs.'],
    ['Your average speed', 'No. It is a legal limit.']
  ], [0], { rule: 'Rule 261' });
  Q(M, 'Flashing amber lights are shown on a motorway sign. What should you do?', [
    ['Reduce speed until you have passed the hazard', 'Correct. Rule 257.'],
    ['Leave at the next exit', 'No. Unless the sign says so, just slow down.'],
    ['Move onto the hard shoulder', 'No. Only use it in an emergency or when directed.'],
    ['Stop immediately', 'No. That would be dangerous. Red lights mean stop.']
  ], [0], { rule: 'Rule 257' });
  Q(M, 'What colour are the reflective studs between the hard shoulder and the left lane?', [
    ['Red', 'Correct. Red studs mark the left edge of the carriageway (Rule 132).'],
    ['White', 'No. White studs mark lane lines.'],
    ['Amber', 'No. Amber studs are next to the central reservation.'],
    ['Green', 'No. Green studs mark slip roads and lay-bys.']
  ], [0], { rule: 'Rule 132' });
  Q(M, 'What colour are the reflective studs next to the central reservation?', [
    ['Amber', 'Correct. Rule 132.'],
    ['Red', 'No. Red studs are on the left edge.'],
    ['Green', 'No. Green studs are at slip roads.'],
    ['Blue', 'No. Blue studs are not used for this.']
  ], [0], { rule: 'Rule 132' });
  Q(M, 'Your car breaks down on a motorway. What is the first thing you should try to do?', [
    ['Move left and, if you can, get onto the hard shoulder or into an emergency area', 'Correct. "Go left" (Rule 277).'],
    ['Stop where you are and put out a warning triangle', 'No. Never use a warning triangle on a motorway (Rule 276).'],
    ['Try to repair the car in the lane', 'No. This is extremely dangerous.'],
    ['Walk to the next exit', 'No. Get to a place of relative safety near your vehicle and call for help.']
  ], [0], { rule: 'Rule 277' });
  Q(M, 'You have stopped on the hard shoulder after a breakdown. Where should you wait?', [
    ['Behind the safety barrier, away from the traffic', 'Correct. Leave by the left-hand doors if it is safe (Rule 277).'],
    ['In the car with your seat belt on', 'No. This is only advised if you cannot get out safely.'],
    ['Next to the car, on the hard shoulder', 'No. Vehicles sometimes hit cars on the hard shoulder.'],
    ['In front of the car, waving to warn traffic', 'No. Keep well away from traffic.']
  ], [0], { rule: 'Rule 277' });
  Q(M, 'You break down in a live lane of a smart motorway and cannot get out safely. What should you do?', [
    ['Stay in the car with seat belts and hazard lights on, and call 999', 'Correct. Rule 277.'],
    ['Get out and stand behind the car', 'No. This puts you at great risk.'],
    ['Put a warning triangle behind the car', 'No. Never use one on a motorway.'],
    ['Wave at drivers to slow down', 'No. Stay in the vehicle and call 999.']
  ], [0], { rule: 'Rule 277' });
  Q(M, 'Who MUST NOT use the right-hand lane of a motorway with three or more lanes? Select two answers.', [
    ['A car towing a trailer', 'Correct. Rule 265.'],
    ['A goods vehicle over 7.5 tonnes', 'Correct. Rule 265.'],
    ['A motorcycle', 'No. Motorcycles may use it to overtake.'],
    ['An estate car', 'No. Cars may use it to overtake.']
  ], [0, 1], { rule: 'Rule 265' });
  Q(M, 'What do countdown markers at the side of a motorway show?', [
    ['The distance to the next exit', 'Correct. They mark 300, 200 and 100 yards to the exit.'],
    ['The distance to the next service area', 'No. Service areas have their own signs.'],
    ['The distance to the next emergency phone', 'No. Marker posts show the direction to the nearest phone.'],
    ['The speed limit ahead', 'No. They show distance, not speed.']
  ], [0]);
  Q(M, 'You have just left a motorway. Why should you check your speedometer?', [
    ['You may be going faster than you think', 'Correct. After driving fast, slower speeds feel slower than they are.'],
    ['To check your fuel consumption', 'No. That is not the reason.'],
    ['Because speedometers are less accurate on slip roads', 'No. The speedometer is fine. Your perception is not.'],
    ['Because the national limit increases', 'No. Limits on other roads are usually lower.']
  ], [0]);
  Q(M, 'What MUST you never do on a motorway?', [
    ['Reverse, cross the central reservation or drive against the traffic', 'Correct. Rule 263.'],
    ['Use the right lane to overtake', 'No. You may use it to overtake (unless restricted).'],
    ['Drive at 70 mph in good conditions', 'No. 70 mph is the national limit for cars.'],
    ['Use an emergency area in an emergency', 'No. That is exactly what they are for.']
  ], [0], { rule: 'Rule 263' });

  /* ---------------- Rules of the road ---------------- */
  var R = 'rules';
  Q(R, 'What is the national speed limit for a car on a single carriageway road?', [
    ['60 mph', 'Correct. Rule 124.'],
    ['70 mph', 'No. That is for dual carriageways and motorways.'],
    ['50 mph', 'No. That is for cars towing on single carriageways.'],
    ['40 mph', 'No. The national limit is 60 mph.']
  ], [0], { rule: 'Rule 124' });
  Q(R, 'What is the default speed limit on roads with street lights in Wales?', [
    ['20 mph', 'Correct. Wales changed the default to 20 mph in September 2023 (Rule 124).'],
    ['30 mph', 'No. 30 mph is the default in England and Scotland.'],
    ['40 mph', 'No. The default in Wales is 20 mph.'],
    ['25 mph', 'No. The default in Wales is 20 mph.']
  ], [0], { rule: 'Rule 124' });
  Q(R, 'When may you enter a yellow box junction?', [
    ['When your exit road is clear', 'Correct. Rule 174.'],
    ['When the traffic lights are green, even if your exit is blocked', 'No. A green light does not mean your exit is clear.'],
    ['Whenever the vehicle in front moves forward', 'No. You must be able to clear the box.'],
    ['Only when turning left', 'No. The rule is about whether your exit is clear.']
  ], [0], { rule: 'Rule 174' });
  Q(R, 'You want to turn right at a yellow box junction. Oncoming traffic is stopping you. What may you do?', [
    ['Wait in the box', 'Correct. You may wait in the box when only oncoming traffic stops you turning right (Rule 174).'],
    ['Wait behind the box', 'Not required. You may wait in it when only oncoming traffic stops you.'],
    ['Reverse out of the box', 'No. Never reverse at a junction.'],
    ['Turn left instead', 'No. You may wait in the box to turn right.']
  ], [0], { rule: 'Rule 174' });
  Q(R, 'The traffic lights show red and amber together. What does this mean?', [
    ['Stop: don\'t go until green shows', 'Correct. Rule 175.'],
    ['Go if the junction is clear', 'No. Wait for green.'],
    ['The lights are faulty', 'No. Red and amber is part of the normal sequence.'],
    ['Go if you are turning left', 'No. Only a green filter arrow lets you go on red.']
  ], [0], { rule: 'Rule 175' });
  Q(R, 'The lights change to amber as you approach. When may you keep going?', [
    ['When you have crossed the stop line or are so close that stopping might cause a collision', 'Correct. Rule 175.'],
    ['Whenever no one is behind you', 'No. You must stop unless you are too close to stop safely.'],
    ['When you are in a hurry', 'No. That is never a reason.'],
    ['Amber always means go faster', 'No. Amber means stop.']
  ], [0], { rule: 'Rule 175' });
  Q(R, 'What MUST you do at a STOP sign?', [
    ['Stop at the line, even if the road is clear', 'Correct. Rule 171.'],
    ['Slow down and go if it is clear', 'No. That is a give way. A STOP sign means you MUST stop.'],
    ['Stop only if traffic is coming', 'No. You MUST always stop at the line.'],
    ['Sound your horn and go', 'No. You MUST stop.']
  ], [0], { rule: 'Rule 171' });
  Q(R, 'You are approaching a roundabout to take the first exit. What should you normally do?', [
    ['Signal left and approach in the left lane', 'Correct. Keep to the left on the roundabout (Rule 186).'],
    ['Signal right and approach in the right lane', 'No. That is for exits to the right.'],
    ['Give no signal', 'No. Signal left for the first exit.'],
    ['Approach in any lane', 'No. Use the left lane unless signs say otherwise.']
  ], [0], { rule: 'Rule 186' });
  Q(R, 'At a roundabout, who normally has priority?', [
    ['Traffic approaching from your right', 'Correct. Rule 185.'],
    ['Traffic approaching from your left', 'No. Give way to the right.'],
    ['Whoever reaches the roundabout first', 'No. Give way to traffic from the right.'],
    ['The largest vehicle', 'No. Size does not give priority.']
  ], [0], { rule: 'Rule 185' });
  Q(R, 'At a mini-roundabout, what MUST you do?', [
    ['Pass round the central markings', 'Correct, unless you are driving a large vehicle that cannot (Rule 188).'],
    ['Drive straight over the central marking', 'No. All vehicles MUST pass round it except those physically unable to.'],
    ['Stop before entering, even if clear', 'No. Give way to traffic from the right, but you need not stop if clear.'],
    ['Make a U-turn if you missed your turning', 'No. U-turns at mini-roundabouts are discouraged.']
  ], [0], { rule: 'Rule 188' });
  Q(R, 'Within what distance of a junction should you not park?', [
    ['10 metres', 'Correct, unless in an authorised parking space (Rule 243).'],
    ['5 metres', 'No. The Highway Code says 10 metres.'],
    ['15 metres', 'No. The Highway Code says 10 metres.'],
    ['20 metres', 'No. The Highway Code says 10 metres.']
  ], [0], { rule: 'Rule 243' });
  Q(R, 'Where should you not park? Select two answers.', [
    ['On a bend', 'Correct. Rule 243.'],
    ['Near the brow of a hill', 'Correct. Rule 243.'],
    ['In a marked parking bay', 'No. That is where you should park.'],
    ['On a quiet residential road away from junctions', 'No. This can be acceptable if it causes no obstruction.']
  ], [0, 1], { rule: 'Rule 243' });
  Q(R, 'You park on a road with a 40 mph limit at night. What MUST you do?', [
    ['Show parking lights', 'Correct. On roads with a limit over 30 mph you MUST display parking lights (Rule 249).'],
    ['Use hazard warning lights', 'No. Use parking lights.'],
    ['Park facing against the traffic', 'No. You MUST NOT do this at night unless in a recognised space (Rule 248).'],
    ['Leave dipped headlights on', 'No. Parking lights are what is required.']
  ], [0], { rule: 'Rule 249' });
  Q(R, 'When may you cross double white lines where the line nearest you is solid? Select two answers.', [
    ['To pass a stationary vehicle', 'Correct. Rule 129.'],
    ['To overtake a cyclist travelling at 10 mph or less', 'Correct. Rule 129.'],
    ['To overtake a slow car doing 25 mph', 'No. You MUST NOT cross to overtake a car.'],
    ['Whenever the road ahead looks clear', 'No. Solid lines nearest you mean you MUST NOT cross except in the listed cases.']
  ], [0, 1], { rule: 'Rule 129' });
  Q(R, 'On a three-lane single carriageway, what is the middle lane for?', [
    ['Overtaking or turning right only', 'Correct. Remember oncoming traffic may use it too (Rule 135).'],
    ['Normal driving', 'No. Keep to the left lane.'],
    ['Slow vehicles', 'No. Slow vehicles should keep left.'],
    ['Parking', 'No. You should not park there.']
  ], [0], { rule: 'Rule 135' });
  Q(R, 'Why should you never reverse from a side road into a main road?', [
    ['It is dangerous: you cannot see well and traffic on the main road does not expect it', 'Correct. Rule 201.'],
    ['It is allowed if you signal', 'No. Don\'t do it.'],
    ['It damages the gearbox', 'No. The issue is danger to others.'],
    ['It is fine on quiet roads', 'No. Rule 201 makes no exception.']
  ], [0], { rule: 'Rule 201' });
  Q(R, 'The amber lights start flashing at a level crossing as you approach. What MUST you do?', [
    ['Stop, unless you have already crossed the white line', 'Correct. Then wait for the red lights. Rule 293.'],
    ['Speed up to cross before the barrier comes down', 'No. This is extremely dangerous.'],
    ['Zigzag round the barriers', 'No. Never do this.'],
    ['Stop on the crossing', 'No. Never stop on the crossing.']
  ], [0], { rule: 'Rule 293' });
  Q(R, 'A train passes the level crossing, but the red lights keep flashing. What should you do?', [
    ['Keep waiting: another train is coming', 'Correct. You MUST wait (Rule 293).'],
    ['Cross now the train has gone', 'No. Another train may be approaching.'],
    ['Phone the signal operator', 'Only if the lights flash for a long time with no train. First, keep waiting.'],
    ['Drive round the barrier', 'No. This is illegal and could be fatal.']
  ], [0], { rule: 'Rule 293' });
  Q(R, 'What MUST you not do on the zig-zag lines at a pedestrian crossing? Select two answers.', [
    ['Park', 'Correct. Rule 191.'],
    ['Overtake the moving vehicle nearest the crossing', 'Correct. Rule 191.'],
    ['Drive', 'No. You can drive over them normally.'],
    ['Use dipped headlights', 'No. That is fine.']
  ], [0, 1], { rule: 'Rule 191' });
  Q(R, 'Where MUST you not park on the pavement, even where no signs prohibit it?', [
    ['In London and in Scotland', 'Correct. Elsewhere you should not, unless signs permit it (Rule 244).'],
    ['Only near schools', 'No. The rule is wider than that.'],
    ['Nowhere: pavement parking is always allowed', 'No. It is banned in London and Scotland.'],
    ['Only in Wales', 'No. The bans apply in London and Scotland.']
  ], [0], { rule: 'Rule 244' });

  /* ---------------- Road and traffic signs (written) ---------------- */
  var S = 'signs';
  Q(S, 'What do circular signs mainly do?', [
    ['Give orders', 'Correct. Circles give orders. Triangles warn, rectangles inform.'],
    ['Warn of hazards', 'No. That is triangles.'],
    ['Give directions', 'No. That is rectangles.'],
    ['Show tourist attractions', 'No. Those are brown rectangles.']
  ], [0]);
  Q(S, 'What shape is a warning sign?', [
    ['Triangle', 'Correct. Red-bordered triangles warn of hazards ahead.'],
    ['Circle', 'No. Circles give orders.'],
    ['Rectangle', 'No. Rectangles give information.'],
    ['Octagon', 'No. Only the STOP sign is an octagon.']
  ], [0]);
  Q(S, 'What colour are direction signs on primary routes?', [
    ['Green with yellow route numbers', 'Correct.'],
    ['Blue with white text', 'No. That is motorways.'],
    ['White with black text', 'No. That is non-primary and local routes.'],
    ['Brown with white text', 'No. That is tourist attractions.']
  ], [0]);
  Q(S, 'A sign has a yellow background with black text and an arrow. What is it most likely to show?', [
    ['A temporary diversion route', 'Correct. Yellow signs are used for temporary routes and road works.'],
    ['A motorway exit', 'No. Motorway signs are blue.'],
    ['A tourist attraction', 'No. Those are brown.'],
    ['A permanent speed limit', 'No. Speed limits are circles with a red ring.']
  ], [0]);
  Q(S, 'What is the order of traffic lights after green?', [
    ['Amber, then red', 'Correct. After red comes red and amber, then green.'],
    ['Red and amber, then red', 'No. Red and amber comes after red.'],
    ['Red, then amber', 'No. Amber comes before red.'],
    ['Flashing amber, then red', 'No. Flashing amber is used at pelican crossings.']
  ], [0]);
  Q(S, 'Flashing red lights are showing at a fire station. What MUST you do?', [
    ['Stop', 'Correct. Flashing red lights mean you MUST stop, as at level crossings and swing bridges.'],
    ['Slow down and go if clear', 'No. You MUST stop.'],
    ['Sound your horn', 'No. Just stop.'],
    ['Pull onto the pavement', 'No. Stop at the line.']
  ], [0]);
  Q(S, 'What do yellow zig-zag lines outside a school mean?', [
    ['You should not stop on them, even to drop off or pick up children', 'Correct. Upright signs show the times when stopping is not allowed.'],
    ['You may stop briefly to drop off children', 'No. Don\'t stop on them during the times shown.'],
    ['They mark a cycle lane', 'No.'],
    ['They mark a bus stop', 'No.']
  ], [0]);
  Q(S, 'You MUST obey a signal given by which of these? Select two answers.', [
    ['A police officer', 'Correct. Rule 105.'],
    ['A school crossing patrol', 'Correct. Rules 105 and 210.'],
    ['A pedestrian waving you on', 'No. Use your own judgement. They may not see the danger.'],
    ['Another driver flashing headlights', 'No. Never assume this means go (Rule 111).']
  ], [0, 1], { rule: 'Rule 105' });
  Q(S, 'What does a white rectangular sign with black text and a black border show?', [
    ['Directions on a non-primary or local route', 'Correct.'],
    ['Directions on a motorway', 'No. Those are blue.'],
    ['An order you must obey', 'No. Orders are usually circular.'],
    ['A hazard ahead', 'No. Hazards are shown by triangles.']
  ], [0]);
  Q(S, 'Which colour of signs is used for tourist attractions?', [
    ['Brown', 'Correct.'],
    ['Green', 'No. Green is for primary routes.'],
    ['Blue', 'No. Blue is for motorways (and some information signs).'],
    ['Yellow', 'No. Yellow is for temporary signs.']
  ], [0]);

  /* ---------------- Essential documents ---------------- */
  var DOC = 'documents';
  Q(DOC, 'What are the requirements for someone supervising a learner driver in a car?', [
    ['Over 21, qualified for the vehicle, and held a full licence for 3 years', 'Correct.'],
    ['Over 18 and held a full licence for 1 year', 'No. They must be over 21 with 3 years\' experience.'],
    ['Over 25 and a qualified instructor', 'No. Friends and family can supervise if they meet the rules. Some insurers set their own age limits.'],
    ['Any full licence holder', 'No. There are age and experience rules.']
  ], [0]);
  Q(DOC, 'How long is your theory test pass certificate valid?', [
    ['2 years', 'Correct. Pass the practical test within 2 years, or take the theory test again.'],
    ['1 year', 'No. It is valid for 2 years.'],
    ['3 years', 'No. It is valid for 2 years.'],
    ['For life', 'No. It expires after 2 years.']
  ], [0]);
  Q(DOC, 'What is the legal minimum insurance cover for driving on the road?', [
    ['Third party', 'Correct. It covers injury to others and damage to their property.'],
    ['Comprehensive', 'No. Comprehensive gives more cover but is not the legal minimum.'],
    ['Third party, fire and theft', 'No. This adds cover but is not the legal minimum.'],
    ['None, if you drive carefully', 'No. You MUST have insurance.']
  ], [0]);
  Q(DOC, 'What does third party insurance cover?', [
    ['Injury to other people and damage to their property', 'Correct.'],
    ['Damage to your own car', 'No. That needs comprehensive cover.'],
    ['Theft of your car', 'No. That needs at least third party, fire and theft.'],
    ['Your own medical bills only', 'No.']
  ], [0]);
  Q(DOC, 'When does a new car need its first MOT?', [
    ['By the third anniversary of its first registration', 'Correct. Then every year (Annex 3).'],
    ['After one year', 'No. Most cars need their first MOT at 3 years.'],
    ['After 5 years', 'No. It is 3 years.'],
    ['Only when you sell it', 'No. MOTs are needed at 3 years and then annually.']
  ], [0], { rule: 'Annex 3' });
  Q(DOC, 'When may you drive a car without a valid MOT certificate?', [
    ['When driving to a pre-booked MOT test or to a garage for repairs needed to pass', 'Correct.'],
    ['For up to a month after it expires', 'No. There is no grace period.'],
    ['When driving to work', 'No.'],
    ['Never, under any circumstances', 'No. There are limited exceptions for a pre-booked test or repairs.']
  ], [0]);
  Q(DOC, 'You keep a car off the road and do not want to tax it. What MUST you do?', [
    ['Make a Statutory Off Road Notification (SORN)', 'Correct. Then you do not need to tax it.'],
    ['Nothing, as long as it is not driven', 'No. You must make a SORN.'],
    ['Cancel your insurance and tell the police', 'No. A SORN is what is required.'],
    ['Remove the number plates', 'No. Make a SORN.']
  ], [0]);
  Q(DOC, 'What document is the vehicle registration certificate?', [
    ['The V5C, or log book', 'Correct. It shows the registered keeper.'],
    ['The MOT certificate', 'No. That shows the vehicle passed its MOT.'],
    ['The insurance certificate', 'No. That shows you are insured.'],
    ['The driving licence', 'No. That shows you may drive.']
  ], [0]);
  Q(DOC, 'You passed your practical test 18 months ago and have just reached 6 penalty points. What happens?', [
    ['Your licence is revoked and you must pass both tests again', 'Correct. This applies to 6 or more points within 2 years of passing (Annex 5).'],
    ['Nothing until you reach 12 points', 'No. New drivers have a lower threshold.'],
    ['You get a warning letter', 'No. Your licence is revoked.'],
    ['You must take an extra course but keep your licence', 'No. Your licence is revoked.']
  ], [0], { rule: 'Annex 5' });
  Q(DOC, 'How many penalty points within 3 years normally lead to disqualification?', [
    ['12', 'Correct. The minimum ban is usually 6 months (Annex 5).'],
    ['6', 'No. 6 points within 2 years revokes a new driver\'s licence, but the general threshold is 12.'],
    ['9', 'No. The threshold is 12.'],
    ['15', 'No. The threshold is 12.']
  ], [0], { rule: 'Annex 5' });
  Q(DOC, 'What is the penalty for using a hand-held phone while driving?', [
    ['6 penalty points and a fine of up to £1,000', 'Correct (Annex 5).'],
    ['3 penalty points and a £100 fine', 'No. Points were raised to 6 in 2017.'],
    ['A warning only for a first offence', 'No.'],
    ['12 penalty points', 'No. It is 6.']
  ], [0], { rule: 'Annex 5' });
  Q(DOC, 'What is an insurance "excess"?', [
    ['The part of a claim you pay yourself', 'Correct.'],
    ['An extra charge for driving fast', 'No.'],
    ['A refund for not claiming', 'No. That is a no-claims discount.'],
    ['The maximum the insurer will pay', 'No.']
  ], [0]);
  Q(DOC, 'Which of these MUST you tell DVLA about? Select two answers.', [
    ['A change of address', 'Correct. Your licence and the vehicle log book must show your current address.'],
    ['A medical condition that could affect your driving', 'Correct.'],
    ['A change of car insurer', 'No. That is between you and your insurers.'],
    ['A new set of tyres', 'No.']
  ], [0, 1]);

  /* ---------------- Incidents, accidents and emergencies ---------------- */
  var I = 'incidents';
  Q(I, 'Your car breaks down on a normal two-way road. How far behind it should you place a warning triangle?', [
    ['At least 45 metres', 'Correct. Rule 276.'],
    ['At least 10 metres', 'No. That is too close to give enough warning.'],
    ['At least 100 metres', 'No. The Highway Code says at least 45 metres.'],
    ['Right next to the car', 'No. It would give drivers no time to react.']
  ], [0], { rule: 'Rule 276' });
  Q(I, 'You break down on a motorway. Should you use a warning triangle?', [
    ['No, never on a motorway', 'Correct. Placing one is too dangerous (Rule 276).'],
    ['Yes, 45 metres behind the car', 'No. That is for other roads.'],
    ['Yes, 150 metres behind the car', 'No. Never on a motorway.'],
    ['Only at night', 'No. Never on a motorway.']
  ], [0], { rule: 'Rule 276' });
  Q(I, 'You arrive first at a crash. What should you do first?', [
    ['Make sure you are safe and warn other traffic', 'Correct. Use hazard lights and make the area safe before helping (Rule 283).'],
    ['Move the injured people out of their cars', 'No. Don\'t move them unless they are in immediate danger.'],
    ['Leave, because the emergency services will come', 'No. Call 999 and help if you can.'],
    ['Take photos for the insurers', 'No. Safety comes first.']
  ], [0], { rule: 'Rule 283' });
  Q(I, 'At an incident, a motorcyclist is injured and still wearing a helmet. What should you do?', [
    ['Leave the helmet on unless it is essential to remove it', 'Correct. Removing it could worsen a neck injury (Rule 283).'],
    ['Remove the helmet so they can breathe', 'No. Only if it is essential and you are trained.'],
    ['Loosen the chin strap and pull it off', 'No. Don\'t remove it unless it is essential.'],
    ['Ask a passer-by to remove it', 'No.']
  ], [0], { rule: 'Rule 283' });
  Q(I, 'What does DR ABC stand for in first aid?', [
    ['Danger, Response, Airway, Breathing, Compressions', 'Correct. Annex 7.'],
    ['Doctor, Recovery, Airway, Bleeding, Circulation', 'No.'],
    ['Danger, Rescue, Ambulance, Bandage, Call', 'No.'],
    ['Drive, Report, Assist, Bleed, Comfort', 'No.']
  ], [0], { rule: 'Annex 7' });
  Q(I, 'How deep should you press when giving chest compressions to an adult?', [
    ['About 5 to 6 centimetres', 'Correct. About twice a second (Annex 7).'],
    ['About 1 to 2 centimetres', 'No. That is not deep enough.'],
    ['About 10 centimetres', 'No. That is too deep.'],
    ['As hard as possible', 'No. Aim for 5 to 6 cm.']
  ], [0], { rule: 'Annex 7' });
  Q(I, 'How fast should you give chest compressions?', [
    ['About twice a second', 'Correct. Annex 7.'],
    ['About once every two seconds', 'No. That is too slow.'],
    ['About five times a second', 'No. That is too fast.'],
    ['Once a minute', 'No.']
  ], [0], { rule: 'Annex 7' });
  Q(I, 'Someone has a burn. How long should you cool it with clean, cold water?', [
    ['At least 20 minutes', 'Correct. Annex 7.'],
    ['About 2 minutes', 'No. That is far too short.'],
    ['Until the water runs warm', 'No.'],
    ['You should not use water on burns', 'No. Cooling is the right first step.']
  ], [0], { rule: 'Annex 7' });
  Q(I, 'A casualty is bleeding heavily from a wound with no object in it. What should you do?', [
    ['Apply firm pressure over the wound', 'Correct. Use a clean pad if you can (Annex 7).'],
    ['Give them a hot drink', 'No. Don\'t give casualties anything to eat or drink.'],
    ['Leave it to clot by itself', 'No. Pressure is needed.'],
    ['Wash the wound with petrol', 'No.']
  ], [0], { rule: 'Annex 7' });
  Q(I, 'Why should you not give a casualty anything to eat or drink?', [
    ['They may need treatment, such as an anaesthetic, and could be sick or choke', 'Correct. The Highway Code says not to give casualties anything to eat or drink (Annex 7).'],
    ['It is against the law', 'No.'],
    ['Because it will warm them up too much', 'No.'],
    ['It does not matter: give them water', 'No. Don\'t give them anything.']
  ], [0]);
  Q(I, 'A lorry involved in a crash shows plain orange reflective plates. What does this tell you?', [
    ['It is carrying dangerous goods', 'Correct. Keep well away and give the details to the emergency services (Rule 284).'],
    ['It is a slow-moving vehicle', 'No. That is shown by amber beacons.'],
    ['It is a learner lorry', 'No.'],
    ['It has priority', 'No.']
  ], [0], { rule: 'Rule 284' });
  Q(I, 'You are involved in a collision and cannot give your details at the scene. When MUST you report it to the police?', [
    ['As soon as possible, and within 24 hours', 'Correct. Rule 286.'],
    ['Within 7 days', 'No. 7 days is for producing your insurance certificate.'],
    ['Within 48 hours', 'No. 24 hours.'],
    ['Only if someone was injured', 'No. Report it if you could not exchange details.']
  ], [0], { rule: 'Rule 286' });
  Q(I, 'You break down on a level crossing. What should you do first?', [
    ['Get everyone out and clear of the crossing', 'Correct. Then use the railway telephone (Rule 299).'],
    ['Try to restart the engine', 'No. Get people out first.'],
    ['Phone a breakdown company and wait in the car', 'No. Never stay in the vehicle.'],
    ['Push the car off the crossing', 'Only if there is time and no alarm. Get people out first.']
  ], [0], { rule: 'Rule 299' });
  Q(I, 'Your car catches fire. What should you do? Select two answers.', [
    ['Get everyone out and away from the car', 'Correct.'],
    ['Call 999', 'Correct.'],
    ['Open the bonnet to see the fire', 'No. Opening it lets in air that feeds the fire.'],
    ['Keep driving to the nearest garage', 'No. Stop and get out.']
  ], [0, 1]);
  Q(I, 'At an incident, what should you ask drivers to do?', [
    ['Switch off their engines and not smoke', 'Correct. Rule 283.'],
    ['Drive away quickly', 'No.'],
    ['Leave their engines running for the lights', 'No. Switch them off to reduce fire risk.'],
    ['Move the vehicles before the police arrive', 'No. Leave them unless they cause danger.']
  ], [0], { rule: 'Rule 283' });

  /* ---------------- Vehicle loading ---------------- */
  var L = 'loading';
  Q(L, 'Your caravan starts to snake from side to side. What should you do?', [
    ['Ease off the accelerator gently and slow down', 'Correct. Let the speed fall until it stabilises.'],
    ['Brake hard', 'No. Harsh braking can make it worse.'],
    ['Accelerate to pull it straight', 'No. That makes snaking worse.'],
    ['Steer sharply against it', 'No. Sharp steering can cause loss of control.']
  ], [0]);
  Q(L, 'What is the speed limit for a car towing a caravan on a motorway?', [
    ['60 mph', 'Correct. Rule 124.'],
    ['70 mph', 'No. The limit when towing is 60 mph.'],
    ['50 mph', 'No. 50 mph is the limit on single carriageways.'],
    ['40 mph', 'No.']
  ], [0], { rule: 'Rule 124' });
  Q(L, 'You are carrying a heavy load. What may you need to adjust? Select two answers.', [
    ['Tyre pressures', 'Correct. See the vehicle handbook (Rule 98).'],
    ['Headlight aim', 'Correct. A heavy load can raise the front so the lights dazzle others (Rule 98).'],
    ['The speedometer', 'No.'],
    ['The mirrors\' colour tint', 'No.']
  ], [0, 1], { rule: 'Rule 98' });
  Q(L, 'Who is responsible for making sure a vehicle is not overloaded?', [
    ['The driver', 'Correct. You MUST NOT overload your vehicle (Rule 98).'],
    ['The owner of the goods', 'No. The driver is responsible.'],
    ['The vehicle manufacturer', 'No.'],
    ['The police', 'No.']
  ], [0], { rule: 'Rule 98' });
  Q(L, 'How does a loaded roof rack affect your car?', [
    ['It makes the car less stable, especially in wind, and uses more fuel', 'Correct.'],
    ['It improves stability', 'No. Weight up high makes the car less stable.'],
    ['It has no effect', 'No.'],
    ['It improves fuel economy', 'No. It adds drag.']
  ], [0]);
  Q(L, 'How should you carry a dog in a car?', [
    ['Suitably restrained, for example with a harness, carrier or dog guard', 'Correct. Rule 57.'],
    ['Loose on the back seat', 'No. It could distract you or be injured.'],
    ['On the passenger\'s lap', 'No.'],
    ['In the boot of a saloon car with the lid closed', 'No. It needs ventilation and safety.']
  ], [0], { rule: 'Rule 57' });
  Q(L, 'Where should you put heavy items in a caravan?', [
    ['Low down and over the axle', 'Correct. This keeps the caravan stable.'],
    ['At the very back', 'No. Weight at the back makes snaking more likely.'],
    ['On the roof', 'No.'],
    ['In the overhead lockers', 'No. Keep heavy items low.']
  ], [0]);
  Q(L, 'You passed your car test in 2015. What is the heaviest trailer you can tow with a car?', [
    ['A trailer with a maximum authorised mass of up to 3,500 kg', 'Correct. This applies to licences passed on or after 1 January 1997.'],
    ['750 kg', 'No. Trailers over 750 kg need their own brakes, but you can tow up to 3,500 kg MAM.'],
    ['1,000 kg', 'No.'],
    ['8,250 kg', 'No. That combined limit is for licences passed before 1997.']
  ], [0]);
  Q(L, 'When do you need towing mirrors?', [
    ['When the trailer or caravan is wider than the rear of your car', 'Correct.'],
    ['Only on motorways', 'No.'],
    ['Only at night', 'No.'],
    ['Never: normal mirrors are enough', 'No. You must be able to see behind.']
  ], [0]);
  Q(L, 'What can make a caravan start to snake? Select two answers.', [
    ['Strong crosswinds', 'Correct.'],
    ['Being overtaken by a large vehicle', 'Correct. The air pressure from the lorry can unsettle the caravan.'],
    ['Driving slowly on a level road', 'No. That reduces the risk.'],
    ['Correct nose weight', 'No. Correct loading reduces the risk.']
  ], [0, 1]);
  Q(L, 'What should you check before towing a trailer? Select two answers.', [
    ['The load is secure and evenly spread', 'Correct. Rule 98.'],
    ['The trailer lights and indicators work', 'Correct.'],
    ['The radio is working', 'No.'],
    ['The trailer is the same colour as the car', 'No.']
  ], [0, 1], { rule: 'Rule 98' });

  window.TTBank = BANK;
})();
