/**
 * How to do each built-in exercise. `{lower}` becomes the prescribed lowering time.
 * General beginner guidance, not reviewed by a coach.
 */
export interface Guide {
  /** For benches with an adjustable back. */
  bench?: 'flat' | 'incline' | 'upright'
  setup: string[]
  steps: string[]
  mistakes: string[]
  breathing: string
}

const PUSH = 'Breathe in as you lower, out as you push.'
const PULL = 'Breathe out as you pull, in as you lower.'
const STAND = 'Breathe in and brace before you go down, out as you stand up.'
const LIFT = 'Breathe out as you lift, in as you lower.'
const HOLD = 'Keep taking slow breaths. Don’t hold your breath.'

function guide(
  setup: string[],
  steps: string[],
  mistakes: string[],
  breathing: string,
  bench?: Guide['bench'],
): Guide {
  return { setup, steps, mistakes, breathing, ...(bench && { bench }) }
}

export const guides: ReadonlyMap<string, Guide> = new Map(
  Object.entries({
    // Squat
    'db-goblet-squat': guide(
      [
        'Cup the top end of one dumbbell with both hands and hold it upright against your chest, elbows pointing down.',
        'Feet shoulder-width apart, toes turned out a little.',
      ],
      [
        'Brace your stomach and keep your chest up.',
        'Sit down between your heels for {lower} s, knees following your toes.',
        'Stop when your thighs are about level with the floor, or earlier if your heels lift.',
        'Push through your whole foot to stand tall.',
      ],
      [
        'Knees caving inward.',
        'Heels lifting off the floor.',
        'Letting the dumbbell drift away from your chest, which pulls you forward.',
      ],
      STAND,
    ),
    'leg-press': guide(
      [
        'Sit with your lower back flat against the pad.',
        'Feet shoulder-width apart in the middle of the platform.',
      ],
      [
        'Release the safety catches.',
        'Lower the platform for {lower} s until your knees are bent to about 90°.',
        'Push through your whole foot, stopping just short of locked knees.',
      ],
      [
        'Locking your knees hard at the top.',
        'Lower back peeling off the pad at the bottom.',
        'Pushing your knees with your hands.',
      ],
      PUSH,
    ),
    'barbell-back-squat': guide(
      [
        'Set the rack so the bar sits just below shoulder height, with safety bars at hip height.',
        'Rest the bar across your upper back, not your neck. Feet shoulder-width apart.',
      ],
      [
        'Stand up with the bar, step back and brace.',
        'Sit down for {lower} s, knees following your toes.',
        'Stand up, keeping the bar over the middle of your feet.',
      ],
      [
        'Skipping the safety bars.',
        'Knees caving inward.',
        'Hips rising much faster than your chest.',
      ],
      STAND,
    ),
    'leg-extension': guide(
      [
        'Sit with your knees in line with the machine’s pivot.',
        'The roller rests on the front of your ankles.',
      ],
      ['Straighten your legs until almost locked.', 'Pause, then lower for {lower} s.'],
      ['Kicking the weight up.', 'Lifting your hips off the seat.'],
      LIFT,
    ),
    'band-squat': guide(
      [
        'Stand on the band with feet shoulder-width apart.',
        'Hold the handles at your shoulders.',
      ],
      [
        'Brace and keep your chest up.',
        'Sit down for {lower} s, knees following your toes.',
        'Stand up against the band.',
      ],
      [
        'Feet too narrow on the band.',
        'Knees caving inward.',
        'Leaning forward as the band pulls.',
      ],
      STAND,
    ),
    'bodyweight-squat': guide(
      [
        'Feet shoulder-width apart, toes turned out a little.',
        'Arms straight out in front for balance.',
      ],
      [
        'Sit down between your heels for {lower} s.',
        'Keep your chest up and knees following your toes.',
        'Stand up tall.',
      ],
      [
        'Heels lifting.',
        'Knees caving inward.',
        'Dropping quickly instead of controlling it.',
      ],
      STAND,
    ),

    // Hinge
    'db-romanian-deadlift': guide(
      [
        'Stand tall holding a dumbbell in each hand in front of your thighs, palms facing you.',
        'Feet hip-width apart, knees slightly bent.',
      ],
      [
        'Push your hips back as if closing a car door, for {lower} s.',
        'Slide the dumbbells down close to your legs, back flat.',
        'Stop when you feel a strong stretch in the back of your thighs, around mid-shin.',
        'Drive your hips forward to stand tall.',
      ],
      [
        'Rounding your back.',
        'Turning it into a squat by bending your knees more.',
        'Letting the dumbbells drift away from your legs.',
      ],
      'Breathe in and brace before you hinge, out as you stand up.',
    ),
    'barbell-romanian-deadlift': guide(
      [
        'Hold the bar in front of your thighs, hands just outside your legs.',
        'Feet hip-width apart, knees slightly bent.',
      ],
      [
        'Push your hips back for {lower} s, sliding the bar down your thighs.',
        'Stop at a strong hamstring stretch with your back still flat.',
        'Drive your hips forward to stand tall.',
      ],
      [
        'Rounding your back.',
        'Letting the bar drift forward.',
        'Leaning back at the top.',
      ],
      'Breathe in and brace before you hinge, out as you stand up.',
    ),
    'db-hip-thrust': guide(
      [
        'Sit on the floor with your upper back against the long edge of the bench.',
        'Rest one dumbbell across your hips and hold it there. Feet flat, knees bent.',
      ],
      [
        'Push through your heels and lift your hips until your body is level from shoulders to knees.',
        'Squeeze your glutes for a moment.',
        'Lower for {lower} s.',
      ],
      [
        'Arching your lower back at the top.',
        'Feet too far away or too close: shins should be upright at the top.',
        'Bench sliding: brace it against a wall.',
      ],
      LIFT,
      'flat',
    ),
    'cable-pull-through': guide(
      [
        'Face away from a low cable with the rope between your legs.',
        'Step forward until there is tension, feet wider than your hips.',
      ],
      [
        'Push your hips back for {lower} s, letting the rope travel between your legs.',
        'Drive your hips forward and stand tall, squeezing your glutes.',
      ],
      [
        'Pulling with your arms.',
        'Squatting instead of hinging.',
        'Leaning back at the top.',
      ],
      LIFT,
    ),
    'leg-curl': guide(
      [
        'Line your knees up with the machine’s pivot.',
        'The roller rests just above your heels.',
      ],
      ['Curl your heels towards your backside.', 'Pause, then return for {lower} s.'],
      ['Hips lifting off the pad.', 'Swinging the weight.'],
      LIFT,
    ),
    'band-good-morning': guide(
      [
        'Stand on the band and loop it behind your neck across your shoulders, or hold the handles at your shoulders.',
        'Feet hip-width apart, knees slightly bent.',
      ],
      [
        'Push your hips back for {lower} s with a flat back.',
        'Stop at a strong hamstring stretch.',
        'Drive your hips forward to stand.',
      ],
      [
        'Rounding your back.',
        'Pulling on your neck with the band.',
        'Bending your knees too much.',
      ],
      LIFT,
    ),
    'glute-bridge': guide(
      [
        'Lie on your back on the mat, knees bent and feet flat, hip-width apart.',
        'Arms by your sides.',
      ],
      [
        'Push through your heels to lift your hips until level with your knees.',
        'Squeeze your glutes for a moment.',
        'Lower for {lower} s.',
      ],
      ['Arching your lower back.', 'Pushing up through your toes.'],
      LIFT,
    ),

    // Lunge
    'db-reverse-lunge': guide(
      [
        'Stand tall with a dumbbell in each hand by your sides.',
        'Feet hip-width apart, with clear space behind you.',
      ],
      [
        'Step one foot back onto the ball of the foot.',
        'Lower for {lower} s until both knees are bent to about 90°.',
        'Push through your front heel to return. Do all reps on one side or alternate.',
      ],
      [
        'Stepping onto a tightrope: keep your feet hip-width apart.',
        'Banging your back knee on the floor.',
        'Pushing off the back foot instead of the front one.',
      ],
      STAND,
    ),
    'db-split-squat': guide(
      [
        'Stand in a long stride, back heel lifted, a dumbbell in each hand.',
        'Feet hip-width apart, not in one line.',
      ],
      [
        'Lower your back knee straight down for {lower} s.',
        'Stop just above the floor.',
        'Push through the front foot to stand. Finish one side, then switch.',
      ],
      ['Stride too short, so your front heel lifts.', 'Front knee caving inward.'],
      STAND,
    ),
    'db-bulgarian-split-squat': guide(
      [
        'Stand a long step in front of the bench and rest the top of your back foot on it.',
        'A dumbbell in each hand. Start without weights until you can balance.',
      ],
      [
        'Lower straight down for {lower} s until your front thigh is about level.',
        'Push through the front foot to stand. Finish one side, then switch.',
      ],
      [
        'Standing too close to the bench.',
        'Pushing off the back foot.',
        'Front knee caving inward.',
      ],
      STAND,
      'flat',
    ),
    'bodyweight-reverse-lunge': guide(
      ['Stand tall, feet hip-width apart, with clear space behind you.'],
      [
        'Step one foot back onto the ball of the foot.',
        'Lower for {lower} s until both knees are bent to about 90°.',
        'Push through your front heel to return.',
      ],
      ['Feet in one line, so you wobble.', 'Banging your back knee on the floor.'],
      STAND,
    ),

    // Horizontal push
    'db-bench-press': guide(
      [
        'Sit with the dumbbells on your thighs, then lie back and bring them to your chest.',
        'Feet flat on the floor, shoulder blades squeezed into the bench.',
      ],
      [
        'Press up until your arms are straight over your shoulders, palms facing your feet.',
        'Lower for {lower} s to the sides of your chest, elbows about 45° from your body.',
        'Press back up.',
      ],
      [
        'Elbows flared straight out to the sides.',
        'Bouncing out of the bottom.',
        'Lifting your hips off the bench.',
      ],
      PUSH,
      'flat',
    ),
    'db-incline-press': guide(
      [
        'Sit on the bench with the dumbbells on your thighs, then lie back and bring them to your upper chest.',
        'Feet flat on the floor, shoulder blades squeezed into the backrest.',
      ],
      [
        'Press up until your arms are straight above your shoulders, palms facing your feet.',
        'Lower for {lower} s to the sides of your upper chest, elbows about 45° from your body.',
        'Press straight back up.',
      ],
      [
        'Backrest too steep, which turns it into a shoulder press.',
        'Elbows flared straight out to the sides.',
        'Arching hard so your lower back leaves the bench.',
      ],
      PUSH,
      'incline',
    ),
    'chest-press-machine': guide(
      [
        'Set the seat so the handles are level with the middle of your chest.',
        'Feet flat, back against the pad.',
      ],
      [
        'Push the handles forward until your arms are almost straight.',
        'Return for {lower} s until you feel a gentle chest stretch.',
      ],
      ['Shoulders rolling forward.', 'Letting the weight slam back.'],
      PUSH,
    ),
    'barbell-bench-press': guide(
      [
        'Lie with your eyes under the bar, feet flat, safety bars or a spotter ready.',
        'Grip a little wider than your shoulders, thumbs wrapped around.',
      ],
      [
        'Unrack with straight arms.',
        'Lower for {lower} s to the middle of your chest.',
        'Press up and slightly back.',
      ],
      [
        'Pressing without safety bars or a spotter.',
        'Thumbs not wrapped around the bar.',
        'Bouncing the bar off your chest.',
      ],
      PUSH,
      'flat',
    ),
    'db-floor-press': guide(
      [
        'Lie on the mat, knees bent and feet flat.',
        'A dumbbell in each hand, upper arms resting on the floor about 45° from your body.',
      ],
      [
        'Press up until your arms are straight over your chest.',
        'Lower for {lower} s until your upper arms touch the floor.',
        'Pause, then press again.',
      ],
      ['Elbows flared straight out.', 'Letting your elbows bang the floor.'],
      PUSH,
    ),
    'band-chest-press': guide(
      [
        'Anchor the band behind you at chest height and stand in a staggered stance.',
        'Handles beside your chest.',
      ],
      [
        'Press forward until your arms are straight.',
        'Return for {lower} s with control.',
      ],
      ['Anchor that could slip: test it first.', 'Leaning into the band with your head.'],
      PUSH,
    ),
    'incline-push-up': guide(
      [
        'Hands on the edge of the bench, a little wider than your shoulders.',
        'Walk your feet back until your body is one straight line.',
      ],
      [
        'Lower your chest towards the bench for {lower} s, elbows about 45° from your body.',
        'Push back up.',
      ],
      [
        'Hips sagging or sticking up.',
        'Elbows flared straight out.',
        'Bench sliding: brace it against a wall.',
      ],
      PUSH,
      'flat',
    ),
    'push-up': guide(
      [
        'Hands under and a little wider than your shoulders.',
        'Straight line from head to heels. Drop to your knees if needed.',
      ],
      [
        'Lower for {lower} s until your chest is just above the floor.',
        'Push back up, keeping your body straight.',
      ],
      [
        'Hips sagging.',
        'Elbows flared straight out.',
        'Half reps: go as low as you can.',
      ],
      PUSH,
    ),

    // Vertical push
    'db-seated-shoulder-press': guide(
      [
        'Sit against the upright backrest, feet flat on the floor.',
        'Bring the dumbbells to shoulder height, palms forward, elbows slightly in front.',
      ],
      [
        'Press up until your arms are straight overhead.',
        'Lower for {lower} s to about ear level or just below.',
      ],
      [
        'Arching your lower back off the backrest.',
        'Elbows pulled far back behind you.',
        'Clanging the dumbbells together at the top.',
      ],
      PUSH,
      'upright',
    ),
    'db-standing-shoulder-press': guide(
      [
        'Feet hip-width apart, dumbbells at shoulder height, palms forward or facing each other.',
        'Squeeze your glutes and brace your stomach.',
      ],
      [
        'Press up until your arms are straight overhead.',
        'Lower to your shoulders for {lower} s.',
      ],
      ['Leaning back to push.', 'Using your knees to bounce the weight up.'],
      PUSH,
    ),
    'shoulder-press-machine': guide(
      ['Set the seat so the handles are at shoulder height.', 'Back against the pad.'],
      ['Press up until your arms are almost straight.', 'Lower for {lower} s.'],
      ['Arching your back.', 'Letting the weight slam down.'],
      PUSH,
    ),
    'barbell-overhead-press': guide(
      [
        'Take the bar from the rack at upper-chest height, grip just outside your shoulders.',
        'Feet hip-width apart, glutes and stomach tight.',
      ],
      [
        'Press straight up, moving your head back out of the way.',
        'Lock out with the bar over the middle of your feet.',
        'Lower to your upper chest for {lower} s.',
      ],
      ['Leaning far back.', 'Pressing the bar out in front of you.'],
      PUSH,
    ),
    'band-shoulder-press': guide(
      [
        'Stand on the band, handles at shoulder height, palms forward.',
        'Brace your stomach and squeeze your glutes.',
      ],
      ['Press up until your arms are straight.', 'Lower for {lower} s.'],
      ['Arching your lower back.', 'Band not secure under your feet.'],
      PUSH,
    ),
    'pike-push-up': guide(
      [
        'Start in a push-up position, then walk your feet in so your hips are high.',
        'Hands a little wider than your shoulders.',
      ],
      [
        'Lower the top of your head towards the floor, just in front of your hands, for {lower} s.',
        'Push back up.',
      ],
      ['Elbows flaring wide.', 'Hips dropping into an ordinary push-up.'],
      PUSH,
    ),

    // Horizontal pull
    'db-one-arm-row': guide(
      [
        'Put one knee and the same-side hand on the bench, other foot on the floor.',
        'Back flat and level, dumbbell hanging from your free arm, palm facing the bench.',
      ],
      [
        'Pull your elbow back towards your hip.',
        'Squeeze your shoulder blade for a moment.',
        'Lower for {lower} s until your arm is straight. Finish one side, then switch.',
      ],
      [
        'Twisting your body open to lift the weight.',
        'Rounding your back.',
        'Pulling towards your shoulder with your biceps.',
      ],
      PULL,
      'flat',
    ),
    'db-chest-supported-row': guide(
      [
        'Lie face down on the low incline, chest on the backrest, feet on the floor.',
        'A dumbbell in each hand, arms hanging straight down.',
      ],
      [
        'Pull your elbows up and back towards your hips.',
        'Squeeze your shoulder blades together.',
        'Lower for {lower} s.',
      ],
      [
        'Lifting your chest off the bench.',
        'Shrugging your shoulders towards your ears.',
      ],
      PULL,
      'incline',
    ),
    'db-bent-over-row': guide(
      [
        'Feet hip-width apart, knees slightly bent, a dumbbell in each hand.',
        'Hinge forward with a flat back until your chest faces the floor at about 45°.',
      ],
      [
        'Pull your elbows back towards your hips.',
        'Squeeze your shoulder blades, then lower for {lower} s.',
      ],
      ['Rounding your back.', 'Standing up with each rep.', 'Jerking the weights.'],
      PULL,
    ),
    'seated-cable-row': guide(
      [
        'Sit with feet on the plates, knees slightly bent.',
        'Sit tall with arms straight.',
      ],
      [
        'Pull the handle to your stomach, elbows close.',
        'Squeeze, then return for {lower} s.',
      ],
      ['Rocking your body back and forth.', 'Rounding your back as you reach.'],
      PULL,
    ),
    'row-machine': guide(
      [
        'Set the seat so the handles are level with your lower chest.',
        'Chest against the pad.',
      ],
      ['Pull your elbows back.', 'Squeeze, then return for {lower} s.'],
      ['Chest leaving the pad.', 'Shrugging your shoulders.'],
      PULL,
    ),
    'barbell-row': guide(
      [
        'Grip the bar just outside your legs, knees slightly bent.',
        'Hinge until your chest faces the floor at about 45°, back flat.',
      ],
      ['Pull the bar to your lower ribs.', 'Lower for {lower} s.'],
      ['Rounding your back.', 'Heaving your body to move the bar.'],
      PULL,
    ),
    'band-seated-row': guide(
      [
        'Sit on the mat, legs out, band looped around the soles of your feet.',
        'Sit tall with arms straight.',
      ],
      [
        'Pull the handles to your ribs, elbows close.',
        'Squeeze your shoulder blades.',
        'Return for {lower} s.',
      ],
      ['Band slipping off your feet: wrap it once.', 'Leaning back to pull.'],
      PULL,
    ),
    'band-face-pull': guide(
      [
        'Anchor the band at face height and hold the ends with palms facing down.',
        'Step back until there is tension.',
      ],
      [
        'Pull towards your forehead, elbows high and hands ending beside your ears.',
        'Return for {lower} s.',
      ],
      ['Dropping your elbows into a row.', 'Arching your back.'],
      PULL,
    ),

    // Vertical pull
    'lat-pulldown': guide(
      [
        'Set the thigh pad snug and grip a little wider than your shoulders.',
        'Sit tall, leaning back very slightly.',
      ],
      [
        'Pull your elbows down towards your ribs until the bar reaches your upper chest.',
        'Let it rise for {lower} s.',
      ],
      ['Pulling the bar behind your neck.', 'Swinging your body.'],
      PULL,
    ),
    'band-lat-pulldown': guide(
      [
        'Anchor the band high and kneel facing it on the mat.',
        'Arms straight up towards the anchor.',
      ],
      ['Pull your elbows down to your sides.', 'Squeeze, then return for {lower} s.'],
      ['Anchor that could slip: test it first.', 'Arching your back to pull.'],
      PULL,
    ),
    'band-assisted-pull-up': guide(
      [
        'Loop a band over the bar and put one knee or foot in it.',
        'Grip a little wider than your shoulders.',
      ],
      [
        'Pull your elbows down until your chin clears the bar.',
        'Lower for {lower} s until your arms are straight.',
      ],
      [
        'Letting go of the band with your leg while stretched: step out carefully.',
        'Kicking or swinging.',
      ],
      PULL,
    ),
    'pull-up': guide(
      [
        'Hang with hands a little wider than your shoulders, palms facing away.',
        'Legs still, stomach tight.',
      ],
      [
        'Pull your elbows down until your chin clears the bar.',
        'Lower for {lower} s to straight arms.',
      ],
      ['Swinging or kicking.', 'Dropping quickly.'],
      PULL,
    ),
    'db-pullover': guide(
      [
        'Lie along the bench with feet flat.',
        'Hold one dumbbell over your chest with both hands cupping the top end, elbows slightly bent.',
      ],
      [
        'Lower the dumbbell back over your head for {lower} s, keeping the same elbow bend.',
        'Stop at a comfortable stretch.',
        'Pull it back over your chest.',
      ],
      [
        'Bending and straightening your elbows.',
        'Ribs flaring and lower back arching.',
        'Losing grip: hold the head of the dumbbell firmly.',
      ],
      'Breathe in as you reach back, out as you pull over.',
      'flat',
    ),
    'db-floor-pullover': guide(
      [
        'Lie on the mat, knees bent and feet flat.',
        'Hold one dumbbell over your chest with both hands cupping the top end.',
      ],
      [
        'Lower it back over your head for {lower} s, elbows slightly bent.',
        'Stop just before it touches the floor.',
        'Pull it back over your chest.',
      ],
      ['Lower back arching.', 'Bending your elbows more to get lower.'],
      'Breathe in as you reach back, out as you pull over.',
    ),

    // Arms
    'db-curl': guide(
      [
        'Stand tall, a dumbbell in each hand, palms facing forward.',
        'Elbows resting by your sides.',
      ],
      [
        'Curl up without moving your elbows.',
        'Squeeze, then lower for {lower} s to straight arms.',
      ],
      [
        'Swinging your back.',
        'Elbows drifting forward.',
        'Stopping short at the bottom.',
      ],
      LIFT,
    ),
    'db-hammer-curl': guide(
      [
        'Stand tall, a dumbbell in each hand, palms facing each other.',
        'Elbows resting by your sides.',
      ],
      ['Curl up, keeping your palms facing in.', 'Lower for {lower} s.'],
      ['Swinging your back.', 'Elbows drifting forward.'],
      LIFT,
    ),
    'db-overhead-triceps-extension': guide(
      [
        'Sit or stand tall, holding one dumbbell overhead with both hands cupping the top end.',
        'Upper arms close to your ears.',
      ],
      [
        'Bend your elbows to lower it behind your head for {lower} s.',
        'Straighten your arms.',
      ],
      ['Elbows flaring wide.', 'Lower back arching.', 'Hitting your head: move slowly.'],
      LIFT,
    ),
    'cable-curl': guide(
      ['Set the cable low and stand facing it.', 'Elbows by your sides, palms up.'],
      ['Curl up without moving your elbows.', 'Lower for {lower} s.'],
      ['Leaning back.', 'Elbows drifting forward.'],
      LIFT,
    ),
    'cable-triceps-pushdown': guide(
      [
        'Set the cable high and stand close, elbows by your sides.',
        'Lean forward very slightly.',
      ],
      ['Push down until your arms are straight.', 'Return for {lower} s.'],
      ['Elbows moving.', 'Using your body weight to push.'],
      LIFT,
    ),
    'band-curl': guide(
      [
        'Stand on the band, handles by your sides, palms forward.',
        'Elbows resting by your sides.',
      ],
      ['Curl up without moving your elbows.', 'Lower for {lower} s.'],
      ['Swinging your back.', 'Letting the band snap you down.'],
      LIFT,
    ),
    'band-triceps-pushdown': guide(
      [
        'Anchor the band high and face it, elbows by your sides.',
        'Hold the ends with palms down.',
      ],
      ['Push down until your arms are straight.', 'Return for {lower} s.'],
      ['Elbows moving.', 'Anchor that could slip: test it first.'],
      LIFT,
    ),

    // Core
    'dead-bug': guide(
      [
        'Lie on your back, arms straight up, hips and knees bent to 90°.',
        'Press your lower back gently into the mat.',
      ],
      [
        'Reach one arm back and the opposite leg out for {lower} s.',
        'Return and switch sides.',
      ],
      [
        'Lower back lifting off the mat: reach less far.',
        'Rushing.',
        'Holding your breath.',
      ],
      'Breathe out as you reach away, in as you return.',
    ),
    plank: guide(
      [
        'Forearms on the mat, elbows under your shoulders.',
        'Toes down, body in a straight line.',
      ],
      [
        'Squeeze your glutes and brace as if about to be poked in the stomach.',
        'Hold still until the timer ends.',
      ],
      ['Hips sagging.', 'Hips piked up high.', 'Craning your neck forward.'],
      HOLD,
    ),
    'side-plank': guide(
      [
        'Lie on your side, forearm on the mat with your elbow under your shoulder.',
        'Feet stacked, or bend your knees to make it easier.',
      ],
      ['Lift your hips until your body is straight.', 'Hold, then switch sides.'],
      ['Hips dropping.', 'Rolling forward or back.'],
      HOLD,
    ),
    'reverse-crunch': guide(
      ['Lie on your back, hips and knees bent to 90°.', 'Arms flat by your sides.'],
      [
        'Curl your hips off the mat, bringing your knees towards your chest.',
        'Lower for {lower} s.',
      ],
      ['Swinging your legs for momentum.', 'Letting your lower back arch at the bottom.'],
      'Breathe out as you curl, in as you lower.',
    ),
    'pallof-press': guide(
      [
        'Anchor the band at chest height and stand side-on to it.',
        'Hold it at your chest, feet shoulder-width apart.',
      ],
      [
        'Press straight out and resist being turned.',
        'Hold for a moment, then bring it back for {lower} s.',
      ],
      ['Letting your body rotate.', 'Leaning away from the anchor.'],
      'Breathe out as you press, in as you return.',
    ),
    'cable-crunch': guide(
      ['Kneel below a high cable holding the rope beside your head.', 'Hips stay still.'],
      ['Curl your ribs down towards your hips.', 'Return for {lower} s.'],
      ['Sitting back with your hips.', 'Pulling with your arms.'],
      'Breathe out as you curl, in as you return.',
    ),
  }),
)
