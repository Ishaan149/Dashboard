const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('/Users/ishaankurmi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')

const [view = 'overview', output = view, device = 'phone', clickText] = process.argv.slice(2)
const sizes = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
}
assert.ok(Object.hasOwn(sizes, device), 'Use phone or tablet')
const viewport = sizes[device]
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
    viewport,
    isMobile: true,
    hasTouch: true,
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
      if (view === 'settings' && device === 'phone') {
        await page.getByRole('button', { name: 'More options', exact: true }).tap({ timeout: 6000 })
        await page.getByRole('menuitem', { name: 'Settings', exact: true }).tap({ timeout: 6000 })
      } else {
        await page.locator(`nav[aria-label="Primary"] button[data-view="${view}"]:visible`).tap({ timeout: 6000 })
      }
      await page.getByRole('heading', { name: entries[view], exact: true }).first().waitFor({ state: 'attached', timeout: 8000 })
      await page.waitForFunction(() => {
        const entry = document.querySelector('main > div > div > :first-child')
        return entry && entry.getAttribute('role') !== 'status' && !entry.getAttribute('aria-busy') && !entry.querySelector('[aria-busy=true]')
      }, { timeout: 8000 })
    }
    if (clickText) await page.getByText(clickText, { exact: true }).first().tap({ timeout: 6000 })
    if (process.env.DASHBOARD_REVEAL_TEXT) await page.getByText(process.env.DASHBOARD_REVEAL_TEXT, { exact: true }).first().scrollIntoViewIfNeeded({ timeout: 6000 })

    const tracker = page.locator('[aria-label="Seven-day habit grid"]')
    assert.ok(await tracker.evaluate(element => element.scrollWidth > element.clientWidth))
    if (process.env.DASHBOARD_REVEAL_TEXT) {
      assert.ok(await tracker.evaluate(element => element.scrollLeft > 0))
      const habitHeader = tracker.getByRole('columnheader', { name: 'Habit', exact: true })
      assert.ok(await habitHeader.evaluate(element => {
        const bounds = element.getBoundingClientRect()
        const regionBounds = element.closest('[aria-label="Seven-day habit grid"]').getBoundingClientRect()
        const topmost = document.elementFromPoint(bounds.left + 15, bounds.top + bounds.height / 2)
        return Math.abs(bounds.left - regionBounds.left) < 1 && topmost?.closest('th') === element
      }))
      const todayCheck = tracker.getByRole('row', { name: /Morning walk/ }).getByRole('checkbox').last()
      assert.equal(await todayCheck.getAttribute('aria-checked'), 'true')
      await todayCheck.tap()
      assert.equal(await todayCheck.getAttribute('aria-checked'), 'false')
      await todayCheck.tap()
      assert.equal(await todayCheck.getAttribute('aria-checked'), 'true')
    }
    if (process.env.DASHBOARD_RETURN_TODAY) {
      await page.locator('nav[aria-label="Primary"] button[data-view="overview"]:visible').tap({ timeout: 6000 })
      await page.getByRole('region', { name: 'Clock', exact: true }).waitFor({ timeout: 10000 })
    }
    if (!clickText) await page.touchscreen.tap(1, 1)
    await page.mouse.move(1, 1)
    await page.waitForTimeout(350)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const screenshot = path.join(__dirname, 'responsive', output + '-' + device + '.png')
    const png = await page.screenshot({ path: screenshot, animations: 'disabled', timeout: 12000 })
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [viewport.width * 2, viewport.height * 2])
    assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), [viewport.width, viewport.height, 2])
    assert.deepEqual(errors, [])
    console.log(screenshot)
  } finally {
    await context.close()
    await fs.rm(profile, { recursive: true, force: true })
  }
}
capture().catch(error => { console.error(error); process.exitCode = 1 })
