// What a page mounts: the opening scene, and a way's scene wherever a page has a place for one.
//
// The opening scene is the one thing on the site that moves by itself and keeps moving, so it has a
// switch, and the switch is kept: a reader who stops it is shown nothing that starts by itself, on
// this visit or the next, until they start it again. Every other scene plays once and stands on what
// it made: on the home page when its way is chosen, on a page that is read while doing the work only
// when it is asked to.
import { createRoot } from 'react-dom/client'
import { Hero } from './Hero'
import { Way, isWay, labelOf, type Showing } from './Ways'

const KEPT = 'dsc-scenes'
let quiet = (() => {
  try {
    return localStorage.getItem(KEPT) === 'still'
  } catch {
    return false
  }
})()
const keep = (still: boolean) => {
  quiet = still
  try {
    if (still) localStorage.setItem(KEPT, 'still')
    else localStorage.removeItem(KEPT)
  } catch {
    // A browser that keeps nothing: the switch holds for this page.
  }
}
/** A reader who asked for no motion: every scene is its poster, and the stylesheet shows no switch. */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const ICON = {
  pause: '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2.5 1.5H5v9H2.5zM7 1.5h2.5v9H7z"/></svg>',
  play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M3 1.2v9.6L10.6 6z"/></svg>',
}

/** moving: its script runs. still: it stands, not played yet or stopped. played: it ran, and stands on its last frame. */
type Standing = 'moving' | 'still' | 'played'

/** The switch a scene's box gets, beside the scene and not in it. It says what a press does: stop what moves, or play what stands. */
function switchFor(box: Element, press: () => void) {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'pause' })
  button.addEventListener('click', press)
  box.append(button)
  return (standing: Standing) => {
    button.dataset.standing = standing
    button.innerHTML = standing === 'moving' ? ICON.pause : `${ICON.play}<span>${standing === 'played' ? 'Play again' : 'Play'}</span>`
    // Its words are its name; with no words, the name says the one thing it does.
    if (standing === 'moving') button.setAttribute('aria-label', 'Pause')
    else button.removeAttribute('aria-label')
  }
}

const hero = document.getElementById('hero-demo')
if (hero) {
  // The place is a picture from here on: until now it was an empty box.
  hero.setAttribute('role', 'img')
  const root = createRoot(hero)
  const show = switchFor(hero.parentElement!, () => {
    keep(!quiet)
    draw()
  })
  const draw = () => {
    root.render(<Hero playing={!quiet} />)
    show(quiet ? 'still' : 'moving')
  }
  draw()
}

for (const host of document.querySelectorAll<HTMLElement>('.scene[data-way]')) {
  const root = createRoot(host)
  /** waiting: on its first frame, until most of it is in view. The rest are the switch's. */
  let standing: Standing | 'waiting' = 'still'
  /** Counts the plays: another number is another stage, so a scene that ran can run again from its start. */
  let run = 0
  const SHOWS: Record<typeof standing, Showing> = { waiting: 'start', moving: 'play', played: 'play', still: 'end' }
  const draw = () => {
    const way = host.dataset.way
    if (!isWay(way)) return
    // The place is a picture from here on, and says in words what the picture shows.
    host.setAttribute('role', 'img')
    host.setAttribute('aria-label', labelOf(way))
    const mine = run
    root.render(<Way key={`${way} ${run}`} way={way} show={SHOWS[standing]} onEnd={() => mine === run && standing === 'moving' && stand('played')} />)
    show(standing === 'waiting' ? 'still' : standing)
  }
  const play = () => {
    run++
    stand('moving')
  }
  const stand = (as: typeof standing) => {
    standing = as
    draw()
  }
  const show = switchFor(host.parentElement!, () => (standing === 'moving' ? stand('still') : play()))
  // Read while doing the work, a scene stands on what it ends with and waits to be asked.
  if (reduced || host.hasAttribute('data-press')) {
    draw()
    continue
  }
  // Chosen from a list: it plays once most of it is in view, and again each time the list names another way.
  const rest = () => stand(quiet ? 'still' : 'waiting')
  rest()
  let seen = false
  const arriving = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio < 0.6) return
      arriving.disconnect()
      seen = true
      if (!quiet) play()
    },
    { threshold: 0.6 },
  )
  arriving.observe(host)
  new MutationObserver(() => (seen && !quiet ? play() : rest())).observe(host, { attributes: true, attributeFilter: ['data-way'] })
}
