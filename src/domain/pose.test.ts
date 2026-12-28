import { expect, it } from 'vitest'
import { demos } from '../data/demos.ts'
import { builtinExercises } from '../data/exercises.ts'
import { guides } from '../data/guides.ts'
import { BODY, repAt, solveFigure, type Point } from './pose.ts'

const length = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1])

it.each([...demos])('%s: hands and feet reach their targets', (id, demo) => {
  expect(builtinExercises.map((e) => e.id)).toContain(id)
  for (const [lift, pose] of [
    [0, demo.lowered],
    [1, demo.lifted],
  ] as const) {
    const figure = solveFigure(demo, lift)
    // A target out of reach would leave the limb short of where it was drawn
    expect(length(figure.near.hand, pose.hands[0])).toBeLessThan(0.5)
    expect(length(figure.near.foot, pose.feet[0])).toBeLessThan(0.5)
  }
})

it.each([...demos])('%s: limbs keep their length all through a rep', (_, demo) => {
  for (const lift of [0, 0.25, 0.5, 0.75, 1]) {
    const { near, far } = solveFigure(demo, lift)
    for (const side of [near, far]) {
      expect(length(side.hip, side.knee)).toBeCloseTo(BODY.thigh)
      expect(length(side.shoulder, side.elbow)).toBeCloseTo(BODY.upperArm)
    }
  }
})

it('lowers at the prescribed tempo, then lifts', () => {
  expect(repAt('lifted', 0, 3)).toEqual({ lift: 1, phase: 'pause' })
  expect(repAt('lifted', 2.2, 3)).toMatchObject({ phase: 'lower' })
  expect(repAt('lifted', 2.2, 3).lift).toBeCloseTo(0.5)
  expect(repAt('lifted', 4.5, 3)).toMatchObject({ phase: 'lift' })
  // A row starts at the bottom, so it lifts first
  expect(repAt('lowered', 1, 3)).toMatchObject({ phase: 'lift' })
})

it('has a short, complete guide for every built-in exercise', () => {
  for (const { id } of builtinExercises) {
    const guide = guides.get(id)
    expect(guide, id).toBeDefined()
    expect(guide!.setup.length, id).toBeGreaterThanOrEqual(1)
    expect(guide!.setup.length, id).toBeLessThanOrEqual(2)
    expect(guide!.steps.length, id).toBeGreaterThanOrEqual(2)
    expect(guide!.steps.length, id).toBeLessThanOrEqual(4)
    expect(guide!.mistakes.length, id).toBeGreaterThanOrEqual(2)
    expect(guide!.mistakes.length, id).toBeLessThanOrEqual(3)
  }
  expect(guides.size).toBe(builtinExercises.length)
})
