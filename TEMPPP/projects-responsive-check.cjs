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
    page.setDefaultTimeout(7000)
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
    
    const status = page.getByLabel('Project status')
    const active = status.getByRole('button', { name: 'Active', exact: true })
    const completed = status.getByRole('button', { name: 'Completed', exact: true })
    assert.equal(await active.getAttribute('aria-pressed'), 'true')
    await completed.tap()
    assert.equal(await completed.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.getByText(/No completed projects yet/).count(), 1)
    await active.tap()
    await status.getByRole('button', { name: 'New project', exact: true }).tap()
    const dialog = page.getByRole('dialog', { name: 'New project' })
    await dialog.getByRole('textbox', { name: 'Project name' }).waitFor({ state: 'visible' })
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).tap()
    const cards = page.getByRole('article')
    const cardBoxes = await cards.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()))
    assert.equal(cardBoxes.length, 3)
    const sameRow = cardBoxes[0].top === cardBoxes[1].top
    assert.equal(sameRow, device === 'tablet')
    const detailsLink = page.getByRole('button', { name: 'Open Workspace refresh', exact: true })
    await detailsLink.tap()
    const checklist = page.getByLabel('Project checklist')
    const notes = page.getByLabel('Project notes')
    const [tasksBox, notesBox] = await Promise.all([checklist.boundingBox(), notes.boundingBox()])
    assert.equal(tasksBox.y < notesBox.y, device === 'phone')
    assert.equal(await checklist.evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(21, 21, 23)')
    assert.equal(await notes.evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(21, 21, 23)')
    await checklist.getByRole('textbox', { name: 'New task' }).fill('Plan the review')
    await checklist.getByRole('button', { name: 'Add task', exact: true }).tap()
    const completeTask = checklist.getByRole('checkbox', { name: 'Complete task Plan the review' })
    await completeTask.tap()
    assert.equal(await checklist.getByRole('checkbox', { name: 'Reopen task Plan the review' }).isChecked(), true)
    await notes.getByRole('button', { name: 'New note', exact: true }).tap()
    await notes.getByRole('textbox', { name: 'Note title', exact: true }).fill('Mobile check')
    await notes.getByRole('textbox', { name: 'Note content', exact: true }).first().fill('**Planning checkpoint**')
    await notes.getByRole('button', { name: 'Open note fullscreen', exact: true }).tap()
    const fullscreen = page.getByRole('dialog', { name: 'Mobile check' })
    await fullscreen.getByRole('button', { name: 'Preview', exact: true }).tap()
    assert.equal(await fullscreen.getByText('Planning checkpoint', { exact: true }).count(), 1)
    await fullscreen.getByRole('button', { name: 'Close dialog', exact: true }).tap()
    await page.getByRole('button', { name: 'Back to projects', exact: true }).tap()
    await detailsLink.waitFor({ state: 'visible' })
    assert.equal(await page.locator('main').evaluate(element => element.scrollWidth <= element.clientWidth), true)
    console.log('Projects responsive interactions passed in ' + device)
    
    if (process.env.DASHBOARD_REVEAL_TEXT) await page.getByText(process.env.DASHBOARD_REVEAL_TEXT, { exact: true }).first().scrollIntoViewIfNeeded({ timeout: 6000 })
    if (process.env.DASHBOARD_RETURN_TODAY) {
      await page.locator('nav[aria-label="Primary"] button[data-view="overview"]:visible').tap({ timeout: 6000 })
      await page.getByRole('region', { name: 'Clock', exact: true }).waitFor({ timeout: 10000 })
    }
    await page.mouse.move(1, 1)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), [viewport.width, viewport.height, 2])
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
    await fs.rm(profile, { recursive: true, force: true })
  }
}
capture().catch(error => { console.error(error); process.exitCode = 1 })
