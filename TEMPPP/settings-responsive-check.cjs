const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('/Users/ishaankurmi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')

const [view = 'overview', output = view, clickText] = process.argv.slice(2)
const entries = {
  overview: 'Clock',
  todo: 'To-Do',
  braindump: 'Brain Dump',
  projects: 'Projects',
  jobs: 'Job Applications',
  habits: 'Habits',
  dayplanner: 'Day Planner',
  settings: 'Settings',
}
assert.ok(Object.hasOwn(entries, view), 'Use a dashboard view ID')
assert.match(output, /^[\w-]+$/)

async function capture() {
  const profile = await fs.mkdtemp(path.join(__dirname, 'runtime', 'chrome-'))
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    viewport: { width: 1468, height: 878 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
    timezoneId: 'Asia/Riyadh',
    serviceWorkers: 'block',
    timeout: 12000,
  })
  try {
    await context.route(/^https?:\/\/(127\.0\.0\.1:8080|firestore\.googleapis\.com)\b/, route => route.abort())
    await context.route('https://api.open-meteo.com/**', route => route.fulfill({ json: { daily: { temperature_2m_max: [26], weather_code: [0] } } }))
    await context.addInitScript(() => {
      const now = new Date()
      const dateKey = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
      const today = dateKey(now)
      const yesterday = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
      const stamp = now.getTime()
      const habits = [{ id: 'walk', name: 'Morning walk' }, { id: 'read', name: 'Reading' }, { id: 'stretch', name: 'Stretch' }, { id: 'plan', name: 'Plan tomorrow' }]
      const project = (id, name, description, categoryId, icon, notes = [], tasks = []) => ({ id, name, description, categoryId, icon, notes, tasks, completed: false })
      const task = (id, text, done = false) => ({ id, text, done })
      const note = (id, title, content, favorite = false, quickNote = false) => ({ id, title, content, favorite, quickNote, createdAt: stamp, updatedAt: stamp })
      const store = {
        'todos-daily': { [today]: [task('read', 'Read the design notes'), task('archive', 'Archive last week’s notes', true)] },
        'todos-thisweek': [task('outline', 'Finish the planning outline'), task('review', 'Send the agenda for review', true)],
        'todos-longterm': [task('reference', 'Organize the reference library')],
        'todos-recurring': [{ id: 'weekly-goals', text: 'Review the weekly goals', createdDate: today, scheduleRevisions: [{ effectiveFrom: today, weekdays: [1, 2, 3, 4, 5, 6, 7] }] }],
        habits,
        habit_logs: { [today]: ['walk'], [yesterday]: ['read', 'stretch'] },
        job_applications: [
          { date: today, categories: { softwareEngineering: 2, backend: 1 }, emails: 2, linkedin: 1 },
          { date: yesterday, categories: { aiApplications: 1, data: 2 }, emails: 1, linkedin: 0 },
        ],
        job_note: 'Follow up on the platform role and keep a short list of teams to research.',
        'dayplanner-blocks': [
          { id: 'review', label: 'Sort the week’s notes', category: 'uni', startMinutes: 615, endMinutes: 660 },
          { id: 'focus', label: 'Focus session', category: 'work', startMinutes: 690, endMinutes: 765 },
          { id: 'training', label: 'Training and mobility', category: 'gym', startMinutes: 810, endMinutes: 870 },
        ],
        brainDumpPinnedNote: { title: 'Pinned note', content: 'Send the planning outline and bring the open questions to the next check-in.' },
        brainDumpNotes: [
          note('outline', 'Planning outline', '## This week\n\n- Gather notes for the next check-in\n- Share the first draft\n\nKeep a short list of open questions.', true),
          note('references', 'Reference links', 'Collect references for the next project.'),
          note('parking', 'Ideas to revisit', 'Try a shorter weekly review.', false, true),
        ],
        brainDumpActiveId: 'outline',
        projects: {
          categories: [{ id: 'work', name: 'Work', color: '#8DA6CE' }, { id: 'personal', name: 'Personal', color: '#B398C2' }],
          projects: [
            project('workspace', 'Workspace refresh', 'Plan and document improvements to the workspace.', 'work', 'folder', [note('kickoff', 'Kickoff notes', 'Start by writing down the open questions.')], [{ id: 'draft', text: 'Draft the project outline', completed: false }]),
            project('reading', 'Reading list', 'Collect upcoming books and reading notes.', 'personal', 'book'),
            project('resources', 'Reference library', 'Bring the shared resources together.', 'work', 'bookmark'),
          ],
        },
      }
      localStorage.setItem('dashboard-unlocked', 'true')
      localStorage.setItem('dashboard-preview-seeded', 'true')
      Object.entries(store).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)))
    })
    const page = context.pages()[0]
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('http://127.0.0.1:4181/Dashboard/')
    await page.getByRole('region', { name: 'Clock', exact: true }).waitFor({ timeout: 10000 })
    if (view !== 'overview') {
      await page.locator(`nav[aria-label="Primary"] button[data-view="${view}"]:visible`).click({ timeout: 6000 })
      await page.getByRole('region', { name: 'Settings', exact: true }).waitFor({ timeout: 8000 })
    }
    if (clickText) await page.getByText(clickText, { exact: true }).first().click({ timeout: 6000 })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const oldSettingsCSS = await fs.readFile(path.join(__dirname, 'settings-before-responsive.css'), 'utf8')
    for (const [width, height] of [[390, 844], [820, 1180], [1468, 878]]) {
      await page.setViewportSize({ width, height })
      const result = await page.evaluate(oldSettingsCSS => {
        const region = document.querySelector('section[aria-label="Settings"]')
        const style = [...document.querySelectorAll('style[data-vite-dev-id]')].find(element =>
          element.getAttribute('data-vite-dev-id').endsWith('/Settings.module.css'))
        const newSettingsCSS = style.textContent
        const names = new Map([...newSettingsCSS.matchAll(/\.(_(\w+)_\w+_\d+)/g)].map(([, full, name]) => [name, '.' + full]))
        assertNameMapNotEmpty(names)
        const elements = [region, ...region.querySelectorAll('*')]
        const geometry = () => elements.map(element => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return [x, y, width, height]
        })
        const visuals = () => elements.map(element => {
          const style = getComputedStyle(element)
          return [...style].map(name => style.getPropertyValue(name))
        })
        const after = { geometry: geometry(), visuals: visuals() }
        style.textContent = oldSettingsCSS.replace(/\.([a-zA-Z][a-zA-Z0-9]*)\b/g, (original, name) => names.get(name) ?? original)
        const before = { geometry: geometry(), visuals: visuals() }
        style.textContent = newSettingsCSS
        return { aligned: JSON.stringify(after.geometry) === JSON.stringify(before.geometry), visualMatch: JSON.stringify(after.visuals) === JSON.stringify(before.visuals) }

        function assertNameMapNotEmpty(names) {
          if (names.size === 0) throw new Error('Cannot compare the previous Settings stylesheet without its compiled class names')
        }
      }, oldSettingsCSS)
      assert.equal(result.aligned, true, `Geometry changed at ${width}px`)
      assert.equal(result.visualMatch, width === 1468, `Unexpected computed styles at ${width}px`)
      console.log(`Verified ${width}px Settings dimensions and ${width === 1468 ? 'matching desktop styles' : 'responsive visual styles'}.`)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    const settings = page.getByRole('region', { name: 'Settings' })
    const slate = settings.getByRole('button', { name: 'Slate' })
    await slate.click()
    assert.equal(await slate.getAttribute('aria-pressed'), 'true')
    const accent = settings.getByLabel('Choose accent color')
    assert.equal(await accent.inputValue(), '#8296b0')
    await accent.fill('#547882')
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--theme-accent')), '#547882')
    await settings.getByRole('button', { name: 'Forest' }).click()
    assert.equal(await accent.inputValue(), '#73b592')
    await settings.getByRole('button', { name: 'Lock Dashboard' }).click()
    await page.locator('#dashboard-password').waitFor({ timeout: 5000 })
    assert.deepEqual(errors, [])
    console.log('Settings presets, native color editing, and locking work at 390px.')
  } finally {
    await context.close()
    await fs.rm(profile, { recursive: true, force: true })
  }
}
capture().catch(error => { console.error(error); process.exitCode = 1 })
