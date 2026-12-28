import type { Demo } from '../domain/pose.ts'

/**
 * Side-view demos, keyed by exercise ID. The canvas is 240 × 180 with the floor at
 * y = 170. See docs/architecture.md for how to add one.
 */
export const demos: ReadonlyMap<string, Demo> = new Map<string, Demo>([
  [
    'db-goblet-squat',
    {
      start: 'lifted',
      lifted: {
        hip: [113, 84.5],
        torso: 3,
        hands: [[136, 43]],
        feet: [[114, 164]],
      },
      lowered: {
        hip: [88, 126],
        torso: 34,
        hands: [[136, 93]],
        feet: [[114, 164]],
      },
      bend: { knee: [1, -0.3], elbow: [-0.3, 1] },
      dumbbells: [{ hand: 'near', view: 'upright' }],
    },
  ],
  [
    'db-incline-press',
    {
      start: 'lifted',
      lifted: {
        hip: [128, 123],
        torso: -60,
        hands: [[86, 43]],
        feet: [[178, 164]],
      },
      lowered: {
        hip: [128, 123],
        torso: -60,
        hands: [[104, 86]],
        feet: [[178, 164]],
      },
      bend: { knee: [0, -1], elbow: [0.2, 1] },
      bench: {
        pads: [
          [
            [63, 100],
            [121, 134],
          ],
          [
            [123, 136],
            [151, 136],
          ],
        ],
        legs: [
          [82, 112],
          [144, 136],
        ],
      },
      dumbbells: [
        { hand: 'far', view: 'end' },
        { hand: 'near', view: 'end' },
      ],
    },
  ],
  [
    'db-one-arm-row',
    {
      start: 'lowered',
      lifted: {
        hip: [94, 89],
        torso: 79,
        hands: [
          [119, 96],
          [153, 128],
        ],
        feet: [
          [110, 164],
          [56, 127],
        ],
      },
      lowered: {
        hip: [94, 89],
        torso: 79,
        hands: [
          [146, 133],
          [153, 128],
        ],
        feet: [
          [110, 164],
          [56, 127],
        ],
      },
      bend: { knee: [1, 0], farKnee: [1, 1], elbow: [-1, -0.4], farElbow: [-1, 0] },
      toes: [
        [14, 2],
        [-12, 3],
      ],
      bench: {
        pads: [
          [
            [52, 138],
            [176, 138],
          ],
        ],
        legs: [
          [64, 140],
          [164, 140],
        ],
      },
      dumbbells: [{ hand: 'near', view: 'flat' }],
    },
  ],
  [
    'db-bench-press',
    {
      start: 'lifted',
      lifted: {
        hip: [130, 121],
        torso: -90,
        hands: [[80, 66]],
        feet: [[178, 164]],
      },
      lowered: {
        hip: [130, 121],
        torso: -90,
        hands: [[103, 101]],
        feet: [[178, 164]],
      },
      bend: { knee: [0, -1], elbow: [0.2, 1] },
      bench: {
        pads: [
          [
            [60, 135],
            [146, 135],
          ],
        ],
        legs: [
          [72, 137],
          [136, 137],
        ],
      },
      dumbbells: [
        { hand: 'far', view: 'end' },
        { hand: 'near', view: 'end' },
      ],
    },
  ],
  [
    'dead-bug',
    {
      // Near arm and far leg reach out, so the opposite sides are easy to tell apart
      start: 'lifted',
      lifted: {
        hip: [130, 156],
        torso: -90,
        neck: -90,
        hands: [
          [80, 100.1],
          [87, 97.1],
        ],
        feet: [
          [170, 116],
          [177, 113],
        ],
      },
      lowered: {
        hip: [130, 156],
        torso: -90,
        neck: -90,
        hands: [
          [24.5, 149],
          [87, 97.1],
        ],
        feet: [
          [170, 116],
          [214, 144],
        ],
      },
      bend: { knee: [-1, -1], elbow: [-1, -0.3] },
      swingArms: true,
      labels: { lower: 'Reach', lift: 'Return' },
      toes: [[2, -12]],
      mat: [42, 186],
      dumbbells: [],
    },
  ],
  [
    'db-romanian-deadlift',
    {
      start: 'lifted',
      lifted: {
        hip: [113, 84.5],
        torso: 3,
        hands: [[121, 89]],
        feet: [[114, 164]],
      },
      lowered: {
        hip: [88, 93],
        torso: 80,
        hands: [[122, 137]],
        feet: [[114, 164]],
      },
      bend: { knee: [1, 0], elbow: [-1, 0] },
      swingArms: true,
      labels: { lower: 'Hinge', lift: 'Stand' },
      dumbbells: [
        { hand: 'far', view: 'end' },
        { hand: 'near', view: 'end' },
      ],
    },
  ],
  [
    'db-seated-shoulder-press',
    {
      start: 'lowered',
      lifted: {
        hip: [110, 122],
        torso: 0,
        hands: [[122, 18]],
        feet: [[152, 164]],
      },
      lowered: {
        hip: [110, 122],
        torso: 0,
        hands: [[130, 63]],
        feet: [[152, 164]],
      },
      bend: { knee: [1, -1], elbow: [0, 1] },
      bench: {
        pads: [
          [
            [96, 68],
            [96, 132],
          ],
          [
            [99, 136],
            [130, 136],
          ],
        ],
        legs: [
          [101, 138],
          [126, 138],
        ],
      },
      dumbbells: [
        { hand: 'far', view: 'end' },
        { hand: 'near', view: 'end' },
      ],
    },
  ],
  [
    'db-pullover',
    {
      start: 'lifted',
      lifted: {
        hip: [130, 121],
        torso: -90,
        hands: [[84, 67.1]],
        feet: [[178, 164]],
      },
      lowered: {
        hip: [130, 121],
        torso: -90,
        hands: [[31, 98.6]],
        feet: [[178, 164]],
      },
      bend: { knee: [0, -1], elbow: [0.3, -1] },
      swingArms: true,
      labels: { lower: 'Reach back', lift: 'Pull over' },
      bench: {
        pads: [
          [
            [60, 135],
            [146, 135],
          ],
        ],
        legs: [
          [72, 137],
          [136, 137],
        ],
      },
      dumbbells: [{ hand: 'near', view: 'upright' }],
    },
  ],
  [
    'db-curl',
    {
      start: 'lowered',
      lifted: {
        hip: [113, 84.5],
        torso: 3,
        hands: [[135, 41]],
        feet: [[114, 164]],
      },
      lowered: {
        hip: [113, 84.5],
        torso: 3,
        hands: [[121, 90]],
        feet: [[114, 164]],
      },
      bend: { knee: [1, 0], elbow: [-1, 1] },
      swingArms: true,
      dumbbells: [
        { hand: 'far', view: 'end' },
        { hand: 'near', view: 'end' },
      ],
    },
  ],
  [
    'db-reverse-lunge',
    {
      start: 'lifted',
      lifted: {
        hip: [125, 85],
        torso: 3,
        hands: [[129, 90]],
        feet: [
          [127, 164],
          [134, 161],
        ],
      },
      lowered: {
        hip: [87, 124],
        torso: 5,
        hands: [[93, 129]],
        feet: [
          [127, 164],
          [51, 151],
        ],
      },
      bend: { knee: [1, -1], farKnee: [0.5, 1], elbow: [-1, 0] },
      labels: { lower: 'Lower', lift: 'Stand' },
      toes: [
        [14, 2],
        [6, 13],
      ],
      dumbbells: [
        { hand: 'far', view: 'flat' },
        { hand: 'near', view: 'flat' },
      ],
    },
  ],
  [
    'db-chest-supported-row',
    {
      start: 'lowered',
      lifted: {
        hip: [100, 112],
        torso: 60,
        hands: [[124, 106]],
        feet: [[46, 162]],
      },
      lowered: {
        hip: [100, 112],
        torso: 60,
        hands: [[144, 142.8]],
        feet: [[46, 162]],
      },
      bend: { knee: [1, 1], elbow: [-1, -0.5] },
      toes: [[9, 6]],
      bench: {
        pads: [
          [
            [104, 126],
            [150, 99],
          ],
          [
            [82, 135],
            [105, 135],
          ],
        ],
        legs: [
          [90, 137],
          [134, 110],
        ],
      },
      dumbbells: [
        { hand: 'far', view: 'flat' },
        { hand: 'near', view: 'flat' },
      ],
    },
  ],
  [
    'side-plank',
    {
      // Seen from the front: the near arm props the body up, the other rests on top
      start: 'lowered',
      hold: true,
      lifted: {
        hip: [123.7, 143.2],
        torso: -77,
        neck: -77,
        hands: [
          [103, 161],
          [122, 134],
        ],
        feet: [[201.5, 161]],
      },
      lowered: {
        hip: [118.9, 156],
        torso: -61,
        neck: -61,
        hands: [
          [103, 161],
          [118, 146],
        ],
        feet: [[198.5, 161]],
      },
      bend: { knee: [0, 1], elbow: [-1, 0.6], farElbow: [0, -1] },
      toes: [[10, 2]],
      mat: [50, 222],
      dumbbells: [],
    },
  ],
])
