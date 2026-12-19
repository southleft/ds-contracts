// The three "ways to start" scenes (site/hero/ways). The page's script
// (scenes.tsx) puts one into each place a page marks with data-way.
import * as code from './ways/code'
import * as figma from './ways/figma'
import * as both from './ways/both'
import type { Showing } from './ways/parts'

const WAYS = { code, figma, both }

export type WayName = keyof typeof WAYS

/** Whether a name a page wrote is a way there is a scene for */
export const isWay = (name: string | undefined): name is WayName => !!name && name in WAYS

/** What a way's scene shows, in words, for whoever does not see it */
export const labelOf = (way: WayName) => WAYS[way].label

export type { Showing }

/**
 * One way's scene. Shown as 'play' it runs once from its start and then holds
 * its last frame, which is its poster; onEnd is called when it gets there.
 * 'start' is its first frame and 'end' its poster, both still.
 */
export function Way({ way, show, onEnd }: { way: WayName; show: Showing; onEnd?: () => void }) {
  const { Scene } = WAYS[way]
  return <Scene show={show} onEnd={onEnd} />
}
