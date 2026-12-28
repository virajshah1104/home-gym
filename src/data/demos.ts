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
])
