const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('/Users/ishaankurmi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')

const [view = 'dayplanner', device = 'phone'] = process.argv.slice(2)
const viewports = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1468, height: 878 },
}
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
assert.ok(Object.hasOwn(viewports, device))

async function capture() {
  const profile = await fs.mkdtemp(path.join(__dirname, 'runtime', 'chrome-'))
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    viewport: viewports[device],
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
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('http://127.0.0.1:4181/Dashboard/')
    await page.getByRole('region', { name: 'Clock', exact: true }).waitFor({ timeout: 10000 })
    if (view !== 'overview') {
      await page.locator(`nav[aria-label="Primary"] button[data-view="${view}"]:visible`).click({ timeout: 6000 })
      await page.waitForFunction(() => document.querySelector('main > div > div > div') && !document.querySelector('main [aria-busy=true]'), { timeout: 8000 })
      await page.getByRole('heading', { name: entries[view], exact: true }).first().waitFor({ timeout: 8000 })
    }
    await page.evaluate(() => document.fonts.ready.then(() => true))

    const compareGeometry = async (state) => {
      const result = await page.evaluate(() => {
        const sheet = [...document.styleSheets].find(({ ownerNode }) =>
          ownerNode?.getAttribute('data-vite-dev-id')?.endsWith('/DayPlanner.module.css'))
        const styles = [...sheet.cssRules]
        const visualStart = styles.findIndex(entry => entry.style?.getPropertyValue('--planner-inset'))
        const visualRules = styles.slice(visualStart).map(entry => entry.cssText)
        const planner = document.querySelector(styles[0].selectorText)
        const desktop = window.innerWidth >= 1024
        const snapshot = () => [planner, ...planner.querySelectorAll('*')].map(element => {
          const box = element.getBoundingClientRect().toJSON()
          if (!desktop) return box
          const { background, border, borderRadius, boxShadow, color, outline } = getComputedStyle(element)
          return { box, background, border, borderRadius, boxShadow, color, outline }
        })
        const after = snapshot()
        visualRules.forEach(() => sheet.deleteRule(visualStart))
        sheet.insertRule(`@media (min-width: 1024px) { ${visualRules.join(' ')} }`, visualStart)
        const before = snapshot()
        sheet.deleteRule(visualStart)
        visualRules.forEach((rule, i) => sheet.insertRule(rule, visualStart + i))
        return { before, after }
      })
      assert.deepEqual(result.after, result.before, state)
    }

    const readBlocks = () => page.evaluate(() => JSON.parse(localStorage.getItem('dayplanner-blocks')))
    const focus = page.getByText('Focus session', { exact: true })
    await focus.waitFor()
    const block = focus.locator('../..')
    await compareGeometry('Timeline')

    const { x, y, width, height } = await block.boundingBox()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2, y + height / 2 + 16)
    await page.mouse.up()
    assert.equal((await readBlocks()).find(({ id }) => id === 'focus').startMinutes, 705)
    assert.equal((await readBlocks()).find(({ id }) => id === 'focus').endMinutes, 780)

    const { y: shiftedTop } = await block.boundingBox()
    await page.mouse.move(x + width / 2, shiftedTop + height - 3)
    await page.mouse.down()
    await page.mouse.move(x + width / 2, shiftedTop + height + 13)
    await page.mouse.up()
    assert.equal((await readBlocks()).find(({ id }) => id === 'focus').endMinutes, 795)

    await focus.click()
    const edit = page.getByPlaceholder('What are you doing?')
    await edit.waitFor()
    assert.equal(await edit.inputValue(), 'Focus session')
    await compareGeometry('Block editor')
    await page.getByTitle('New category', { exact: true }).click()
    await page.getByPlaceholder('Category name').waitFor()
    await compareGeometry('New category form')
    await page.getByRole('button', { name: 'Close', exact: true }).click()

    const range = page.getByRole('button', { name: 'Edit schedule hours', exact: true })
    await range.click()
    await page.getByRole('group', { name: 'Schedule hours', exact: true }).waitFor()
    await compareGeometry('Schedule hours popover')
    await range.click()
    await page.getByRole('button', { name: 'Clear', exact: true }).click()
    await compareGeometry('Clear confirmation')

    assert.deepEqual(errors, [])
    console.log(`${device}: Day Planner dimensions match in all checked states. Drag, resize, and edit passed.`)
  } finally {
    await context.close()
    await fs.rm(profile, { recursive: true, force: true })
  }
}
capture().catch(error => { console.error(error); process.exitCode = 1 })
