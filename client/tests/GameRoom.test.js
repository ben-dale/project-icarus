import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { nextTick } from 'vue'

// Stands in for the server connection.
const { socket } = vi.hoisted(() => {
  const listeners = {}
  return {
    socket: {
      connected: false,
      listeners,
      on: (event, fn) => { listeners[event] = fn },
      off: (event) => { delete listeners[event] },
      emit: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn()
    }
  }
})
vi.mock('@/socket', () => ({ socket }))

import GameRoom from '@/views/GameRoom.vue'
import Home from '@/views/Home.vue'

enableAutoUnmount(afterEach)

const NAMES = ['Ann', 'Bob', 'Cat', 'Dan', 'Eve']
const ROLES = ['MERLIN', 'GUARD', 'GUARD', 'ASSASSIN', 'MINION']

function makeRoom(game = {}, room = {}) {
  return {
    id: 'r1',
    ownerId: '0',
    playerIds: NAMES.map((_, i) => String(i)),
    disconnectedPlayerIds: [],
    seatRequests: [],
    ...room,
    game: {
      closed: true,
      screen: 'GAME',
      state: '',
      result: '',
      settings: { percivalEnabled: false, morganaEnabled: false, oberonEnabled: false, questLogEnabled: true },
      questLogs: [2, 3, 3, 4, 4].map((requiredPlayers, i) => ({
        id: i + 1, requiredPlayers, sabotagesToFail: i == 3 ? 2 : 1, sabotages: 0, organiserId: '', playerIds: [], result: ''
      })),
      proposals: [],
      waitingFor: [],
      ...game,
      currentQuest: {
        id: 1, requiredPlayers: 2, disagreements: 0, organiserId: '0', proposedPlayerIds: [],
        proposalAccepted: false, votes: [], result: '', ...game.currentQuest
      }
    }
  }
}

async function receive(event, data) {
  socket.listeners[event](data)
  await nextTick()
}

async function open() {
  const wrapper = mount(GameRoom, { props: { roomId: 'r1' } })
  await receive('connect')
  return wrapper
}

// Opens the page as one of the five players, in the order the server sends.
async function openAs(index, room, { me = {}, players = {} } = {}) {
  const wrapper = await open()
  await receive('seated', { playerId: String(index), token: 'secret' })
  await receive('player-assigned', {
    id: String(index), vote: '', team: index < 3 ? 'GOOD' : 'EVIL', role: ROLES[index], metadata: [], ...me
  })
  await receive('players-updated', NAMES.map((name, i) => ({ id: String(i), name, ready: false, ...players[i] })))
  await receive('room-updated', room)
  return wrapper
}

const button = (wrapper, text) => wrapper.findAll('button').find(b => b.text().startsWith(text))
const sheet = (wrapper, title) => wrapper.find(`dialog[aria-label="${title}"]`)

beforeEach(() => {
  localStorage.clear()
  socket.emit.mockClear()
  socket.connect.mockClear()
  socket.disconnect.mockClear()
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue() } })
})

test('home page connects only when a lobby is created', async () => {
  const replace = vi.fn()
  const wrapper = mount(Home, { global: { mocks: { $router: { replace } } } })
  expect(socket.connect).not.toHaveBeenCalled()

  await button(wrapper, 'Create lobby').trigger('click')
  expect(socket.connect).toHaveBeenCalled()
  expect(socket.emit).toHaveBeenCalledWith('create-room', { type: 'resistance' })

  // Avalon is part of the same card, as it is based on The Resistance.
  expect(wrapper.findAll('section h2').map(h => h.text())).toStrictEqual(['Join a game', 'The Resistance'])
  expect(wrapper.text()).toContain('The Resistance with special roles')
  await button(wrapper, 'Create Avalon lobby').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('create-room', { type: 'avalon' })

  await receive('room-created', 'abc')
  expect(replace).toHaveBeenCalledWith({ name: 'GameRoom', params: { roomId: 'abc' } })

  await receive('create-failed')
  expect(wrapper.text()).toContain('Too many games')

  // The game page takes over the open connection.
  wrapper.unmount()
  expect(socket.disconnect).not.toHaveBeenCalled()
})

test('home page opens a game by its code', async () => {
  const push = vi.fn()
  const wrapper = mount(Home, { global: { mocks: { $router: { push } } } })
  await button(wrapper, 'Join').trigger('click')
  expect(push).not.toHaveBeenCalled()
  await wrapper.find('input').setValue(' bkrtm')
  await wrapper.find('input').trigger('keydown', { key: 'Enter' })
  expect(push).toHaveBeenCalledWith({ name: 'GameRoom', params: { roomId: 'BKRTM' } })
})

test('home page shows the credits on request', async () => {
  const wrapper = mount(Home)
  const credits = sheet(wrapper, 'Credits')
  expect(credits.attributes('open')).toBeUndefined()
  await button(wrapper, 'Credits').trigger('click')
  expect(credits.attributes('open')).toBeDefined()
  expect(credits.find('a[href="https://ben-dale.co.uk"]').text()).toBe('Ben Dale')
  expect(credits.find('a[href="https://game-icons.net"]').exists()).toBe(true)
})

test('joins with a name and remembers the seat', async () => {
  const wrapper = await open()
  await receive('room-updated', makeRoom({ closed: false, screen: 'LOBBY' }, { playerIds: [] }))
  await wrapper.find('input').setValue('Ann')
  await button(wrapper, 'Join').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-joined', { name: 'Ann', roomId: 'r1' })

  await receive('seated', { playerId: '0', token: 'secret' })
  await receive('connect') // the connection was lost and came back
  expect(socket.emit).toHaveBeenLastCalledWith('get-room', { roomId: 'r1', token: 'secret' })
})

test('takes a new seat under the same name when the old one was given up', async () => {
  localStorage.setItem('icarus.seat.r1', JSON.stringify({ token: 'old', name: 'Ann' }))
  await open()
  await receive('unseated')
  expect(socket.emit).toHaveBeenLastCalledWith('player-joined', { name: 'Ann', roomId: 'r1' })
  expect(JSON.parse(localStorage.getItem('icarus.seat.r1')).token).toBeUndefined()
})

test('explains missing, full and started games', async () => {
  let wrapper = await open()
  await receive('room-missing')
  expect(wrapper.text()).toContain('does not exist')

  wrapper = await open()
  await receive('room-updated', makeRoom({ closed: false, screen: 'LOBBY' }, { playerIds: [] }))
  await receive('join-failed', { reason: 'full' })
  expect(wrapper.text()).toContain('This game is full')

  wrapper = await open()
  await receive('room-updated', makeRoom())
  expect(wrapper.text()).toContain('can no longer be joined')
})

test('lobby: owner changes roles, shares the link and gets ready', async () => {
  const wrapper = await openAs(0, makeRoom({ closed: false, screen: 'LOBBY' }))
  expect(wrapper.text()).toContain('Game coder1')
  await button(wrapper, 'Morgana').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { settings: { morganaEnabled: true } } })

  await button(wrapper, 'Share').trigger('click')
  await nextTick()
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href)
  expect(button(wrapper, 'Copied!')).toBeDefined()

  await button(wrapper, 'Ready').trigger('click')
  expect(socket.emit.mock.calls.filter(([, data]) => data.ready === true).length).toBe(1)
})

test('lobby: everyone reads how the game works', async () => {
  for (const player of [0, 1]) {
    const wrapper = await openAs(player, makeRoom({ closed: false, screen: 'LOBBY' }))
    expect(wrapper.text()).toContain('Talking is how you play it')
  }
})

test('lobby: shows a QR code', async () => {
  const wrapper = await openAs(1, makeRoom({ closed: false, screen: 'LOBBY' }))
  expect(sheet(wrapper, 'Join the game').attributes('open')).toBeUndefined()
  await button(wrapper, 'QR code').trigger('click')
  expect(sheet(wrapper, 'Join the game').attributes('open')).toBeDefined()
  expect(wrapper.findComponent({ name: 'QrCode' }).props('text')).toBe(window.location.href)
})

test('lobby: other players cannot change roles', async () => {
  const wrapper = await openAs(1, makeRoom({ closed: false, screen: 'LOBBY' }))
  expect(button(wrapper, 'Morgana')).toBeUndefined()
})

test('role reveal shows Merlin the Evil team', async () => {
  const wrapper = await openAs(0, makeRoom({ screen: 'ROLE_REVEAL' }), { me: { metadata: ['3', '4'] } })
  expect(wrapper.text()).not.toContain('You are Merlin')
  expect(button(wrapper, 'Ready').attributes('disabled')).toBeDefined()

  const hold = button(wrapper, 'Hold')
  await hold.trigger('pointerdown')
  expect(wrapper.text()).toContain('You are Merlin')
  expect(wrapper.findAll('.sim-team-mate').map(e => e.text())).toStrictEqual(['Dan', 'Eve'])

  await hold.trigger('pointerup')
  expect(wrapper.text()).not.toContain('You are Merlin')
  await button(wrapper, 'Ready').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { ready: true })
})

test('role reveal: ready can be taken back after the page was loaded again', async () => {
  const wrapper = await openAs(0, makeRoom({ screen: 'ROLE_REVEAL' }), { players: { 0: { ready: true } } })
  await button(wrapper, 'Not ready').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { ready: false })
})

const ALL_ROLES = { percivalEnabled: true, morganaEnabled: true, oberonEnabled: true }

test.each([
  ['GUARD', {}, ['Loyal Servant of Arthur', 'do not know who anyone else is'], ['Evil Team']],
  ['MERLIN', {}, ['Nobody knows your identity'], ['Percival']],
  ['MERLIN', { percivalEnabled: true }, ['Percival knows your identity'], ['Morgana']],
  ['MERLIN', ALL_ROLES, ['Percival sees both you and Morgana'], []],
  ['PERCIVAL', { percivalEnabled: true }, ['You know who Merlin is'], ['Morgana']],
  ['PERCIVAL', ALL_ROLES, ['Merlin or Morgana', 'do not know which is which'], []],
  ['MINION', {}, ['Minion of Mordred', 'five teams in a row', 'Evil Team'], ['Oberon']],
  ['ASSASSIN', ALL_ROLES, ['you choose who you think is Merlin', 'Oberon is also Evil'], []],
  ['MORGANA', { morganaEnabled: true }, ['You are Morgana'], ['Percival', 'Oberon']],
  ['MORGANA', ALL_ROLES, ['Percival sees both you and Merlin', 'Oberon is also Evil'], []],
  ['OBERON', ALL_ROLES, ['do not know the other Evil players'], ['Evil Team', 'know each other']]
])('role text of %s with %o', async (role, settings, included, excluded) => {
  const team = ['GUARD', 'MERLIN', 'PERCIVAL'].includes(role) ? 'GOOD' : 'EVIL'
  const wrapper = await openAs(0, makeRoom({ screen: 'ROLE_REVEAL', settings }), { me: { role, team } })
  await button(wrapper, 'Hold').trigger('pointerdown')
  included.forEach(text => expect(wrapper.text()).toContain(text))
  excluded.forEach(text => expect(wrapper.text()).not.toContain(text))
})

test('explains the voting rules', async () => {
  let wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSAL', currentQuest: { disagreements: 3 } }))
  expect(wrapper.text()).toContain('A tie rejects the team')
  expect(wrapper.text()).toContain('five teams in a row are rejected')
  expect(wrapper.text()).not.toContain('If this team is rejected, Evil wins')
  wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSAL', currentQuest: { disagreements: 4 } }))
  expect(wrapper.text()).toContain('If this team is rejected, Evil wins')

  const proposedPlayerIds = ['0', '3']
  for (const [sabotagesToFail, shown] of [[1, false], [2, true]]) {
    for (const state of ['QUEST_STARTED', 'QUEST_RESULT_REVEAL']) {
      wrapper = await openAs(0, makeRoom({ state, currentQuest: { proposedPlayerIds, sabotagesToFail } }))
      expect(wrapper.text().includes('This quest only fails with two Sabotages')).toBe(shown)
    }
  }
})

test('a quest looks the same for Good and Evil', async () => {
  // Neither of the two is the owner, whose menu has one more button.
  const room = makeRoom({ state: 'QUEST_STARTED', currentQuest: { proposedPlayerIds: ['0', '3'] } }, { ownerId: '1' })
  const good = await openAs(0, room)
  const evil = await openAs(3, room)
  expect(good.html()).toBe(evil.html())
  await button(good, 'Succeed').trigger('click')
  await button(evil, 'Succeed').trigger('click')
  expect(good.html()).toBe(evil.html())
})

test.each([
  ['The Assassin identified Merlin', 0, ['SUCCEED', 'FAIL', 'SUCCEED', 'FAIL', 'SUCCEED']],
  ['Three quests have failed', 0, ['FAIL', 'SUCCEED', 'FAIL', 'FAIL']],
  ['Five teams in a row were rejected', 5, ['FAIL', 'FAIL']]
])('says why Evil won: %s', async (reason, disagreements, results) => {
  const wrapper = await openAs(0, finished(results, { result: 'EVIL', currentQuest: { disagreements } }))
  expect(wrapper.find('h1').text()).toBe(`${reason}. Evil has taken the win!`)
})

test('leader picks a team while the others wait', async () => {
  let wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSING' }))
  await button(wrapper, 'Bob').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { currentQuest: { playerIdToPropose: '1' } } })
  expect(button(wrapper, 'Propose team').attributes('disabled')).toBeDefined()

  wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSING', currentQuest: { proposedPlayerIds: ['0', '1'] } }))
  await button(wrapper, 'Propose team').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { ready: true })

  wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSING', waitingFor: ['0'] }))
  expect(wrapper.text()).toContain('Waiting for Ann.')
  expect(button(wrapper, 'Propose team')).toBeUndefined()
  expect(wrapper.text()).toContain('Ann leads Quest 1 and is choosing 2 players')
})

test('voting on a team, and the result', async () => {
  let wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSAL', currentQuest: { proposedPlayerIds: ['0', '1'] } }))
  await button(wrapper, 'Reject').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { approveProposal: false, ready: true })

  wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSAL_RESULT', waitingFor: ['0'], currentQuest: { proposedPlayerIds: ['0', '1'] } }), { players: { 2: { vote: 'APPROVE' } } })
  expect(wrapper.text()).toMatch(/Approve\s*Cat/)
  expect(wrapper.text()).toContain('Team rejected')
  expect(wrapper.text()).toContain('Proposed team: Ann and Bob')
  expect(button(wrapper, 'Continue')).toBeUndefined()

  wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSAL_RESULT', currentQuest: { proposalAccepted: true } }))
  expect(wrapper.text()).toContain('Team accepted')
  await button(wrapper, 'Continue').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { ready: true })
})

test('only Evil can sabotage, and only the team votes', async () => {
  const room = makeRoom({ state: 'QUEST_STARTED', currentQuest: { proposedPlayerIds: ['0', '3'] } })
  let wrapper = await openAs(0, room)
  expect(wrapper.text()).not.toContain('Good players can only')
  await button(wrapper, 'Sabotage').trigger('click')
  expect(wrapper.text()).toContain('Good players can only choose Succeed')
  expect(button(wrapper, 'Confirm').attributes('disabled')).toBeDefined()

  wrapper = await openAs(3, room)
  await button(wrapper, 'Sabotage').trigger('click')
  expect(socket.emit).not.toHaveBeenCalledWith('player-updated', expect.anything())
  await button(wrapper, 'Confirm').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { succeedQuest: false, ready: true })

  // Once confirmed it is final.
  wrapper = await openAs(3, room, { me: { vote: 'SABOTAGE' } })
  expect(button(wrapper, 'Confirm')).toBeUndefined()
  expect(button(wrapper, 'Sabotage').attributes('disabled')).toBeDefined()

  wrapper = await openAs(1, room)
  expect(wrapper.text()).toContain('The team is choosing in secret')
})

test('leader reveals the votes one by one', async () => {
  const votes = [{ choice: 'SABOTAGE', revealed: true }, { choice: '', revealed: false }]
  const wrapper = await openAs(0, makeRoom({ state: 'QUEST_RESULT_REVEAL', currentQuest: { votes } }))
  expect(wrapper.find('main').text()).toContain('Sabotage')
  await button(wrapper, 'Reveal').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { currentQuest: { voteToReveal: 1 } } })
})

test('asks who it was only after a failed quest', async () => {
  for (const [result, shown] of [['', false], ['SUCCEED', false], ['FAIL', true]]) {
    const wrapper = await openAs(1, makeRoom({ state: 'QUEST_RESULT_REVEAL', currentQuest: { result } }))
    expect(wrapper.text().includes('Who was it?')).toBe(shown)
  }
})

test('the Assassin chooses among Good while the others wait', async () => {
  const players = {}
  NAMES.forEach((_, i) => { players[i] = { team: i < 3 ? 'GOOD' : 'EVIL', role: i < 3 ? '' : ROLES[i] } })
  let wrapper = await openAs(3, makeRoom({ state: 'MERLIN_ID' }), { players })
  expect(button(wrapper, 'Eve')).toBeUndefined()
  await button(wrapper, 'Ann').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { currentQuest: { merlinIdToPropose: '0' } } })

  wrapper = await openAs(0, makeRoom({ state: 'MERLIN_ID' }), { players })
  expect(wrapper.text()).toContain('Dan and Eve are Evil')
  expect(wrapper.text()).toContain('Dan is the Assassin')
})

function finished(results, extra = {}) {
  const room = makeRoom({ state: 'GAME_OVER', ...extra })
  room.game.questLogs.forEach((log, i) => { log.result = results[i] || '' })
  return room
}
const everyRole = Object.fromEntries(ROLES.map((role, i) => [i, { role, team: i < 3 ? 'GOOD' : 'EVIL' }]))

test('game over shows all roles and the choice of the Assassin', async () => {
  const room = finished(['SUCCEED', 'SUCCEED', 'SUCCEED'], { result: 'GOOD', currentQuest: { proposedPlayerIds: ['1'] } })
  let wrapper = await openAs(1, room, { players: everyRole })
  expect(wrapper.text()).toContain('Good has taken the win')
  expect(wrapper.text()).toContain('The Assassin chose Bob.')
  expect(wrapper.text()).toMatch(/Ann\s*Merlin/)
  expect(wrapper.text()).toMatch(/Eve\s*Minion of Mordred/)
  expect(button(wrapper, 'Back to the lobby')).toBeUndefined()
  await button(wrapper, 'Play Again').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { ready: true })

  // Only the owner may change the roles, and has to tap twice.
  wrapper = await openAs(0, room, { players: everyRole })
  await button(wrapper, 'Back to the lobby').trigger('click')
  expect(socket.emit).not.toHaveBeenCalledWith('game-ended')
  await button(wrapper, 'Return everyone').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('game-ended')
})

test('shows the role only while the button is held', async () => {
  const wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSAL' }), { me: { metadata: ['3', '4'] } })
  expect(wrapper.text()).not.toContain('You are Merlin')
  const hold = button(wrapper, 'Hold')
  await hold.trigger('pointerdown')
  expect(wrapper.text()).toContain('You are Merlin')
  expect(wrapper.findAll('.sim-team-mate').map(e => e.text())).toStrictEqual(['Dan', 'Eve'])
  for (const end of ['pointerup', 'pointercancel', 'blur']) {
    await hold.trigger('pointerdown')
    await hold.trigger(end)
    expect(wrapper.text()).not.toContain('You are Merlin')
  }
})

test('board and vote history', async () => {
  const proposal = { questId: 1, leaderId: '4', playerIds: ['0', '4'], approvedIds: ['4'], rejectedIds: ['0', '1', '2', '3'], accepted: false }
  const room = makeRoom({ state: 'QUEST_PROPOSING', proposals: [proposal], currentQuest: { organiserId: '4', disagreements: 1 } })
  Object.assign(room.game.questLogs[0], { result: 'FAIL', sabotages: 2 })
  let wrapper = await openAs(0, room)
  expect(wrapper.text()).toContain('Rejected teams in a row: 1 of 5')
  expect(wrapper.text()).toContain('Leader: Eve, then Ann')
  expect(wrapper.text()).toContain('2 Sabotages')
  expect(wrapper.text()).not.toContain('Quest 4 only fails')
  expect(sheet(wrapper, 'Menu').attributes('open')).toBeUndefined()
  await button(wrapper, 'Menu').trigger('click')
  expect(sheet(wrapper, 'Menu').attributes('open')).toBeDefined()
  const history = sheet(wrapper, 'Menu').text()
  expect(history).toContain('Eve proposed Ann and Eve')
  expect(history).toContain('Rejected: Ann, Bob, Cat and Dan')

  room.game.settings.questLogEnabled = false
  wrapper = await openAs(0, room)
  expect(sheet(wrapper, 'Menu').text()).not.toContain('Vote history')
  expect(wrapper.text()).toContain('Leader: Eve')

  wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSING', currentQuest: { id: 4 } }))
  expect(wrapper.text()).toContain('Quest 4 only fails with two Sabotages')
})

test('only the owner can end a game from the menu', async () => {
  for (const game of [{ screen: 'ROLE_REVEAL' }, { state: 'QUEST_PROPOSAL' }]) {
    const wrapper = await openAs(0, makeRoom(game))
    expect(sheet(wrapper, 'Menu').text()).toContain('r1') // the game code
    await button(wrapper, 'Back to the lobby').trigger('click')
    expect(socket.emit).not.toHaveBeenCalledWith('game-ended')
    await button(wrapper, 'End this game').trigger('click')
    expect(socket.emit).toHaveBeenLastCalledWith('game-ended')
    socket.emit.mockClear()
    expect(button(await openAs(1, makeRoom(game)), 'Back to the lobby')).toBeUndefined()
  }
})

test('others can end a game only while the owner is missing', async () => {
  const missing = (id) => makeRoom({ state: 'QUEST_PROPOSAL' }, { disconnectedPlayerIds: [id] })
  let wrapper = await openAs(1, missing('2'))
  expect(button(wrapper, 'Back to the lobby')).toBeUndefined()
  expect(sheet(wrapper, 'Missing players').text()).toContain('Ann can take everyone back to the lobby')
  wrapper = await openAs(1, missing('0'))
  expect(button(wrapper, 'Back to the lobby')).toBeDefined()
})

test('says when the connection is lost and sends nothing until it is back', async () => {
  const wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSAL' }))
  expect(wrapper.text()).not.toContain('Connection lost')
  await receive('disconnect', 'transport close')
  expect(wrapper.text()).toContain('Connection lost. Reconnecting')
  socket.emit.mockClear()
  await button(wrapper, 'Approve').trigger('click')
  expect(socket.emit).not.toHaveBeenCalled()

  await receive('connect')
  expect(wrapper.text()).not.toContain('Connection lost')
  await button(wrapper, 'Approve').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { approveProposal: true, ready: true })

  // This is the only kind of loss the library does not recover from by itself.
  socket.connect.mockClear()
  await receive('disconnect', 'io server disconnect')
  expect(socket.connect).toHaveBeenCalled()
})

test('lobby: the owner removes a player', async () => {
  const wrapper = await openAs(0, makeRoom({ closed: false, screen: 'LOBBY' }))
  expect(button(wrapper, 'Ann')).toBeUndefined() // the owner
  await button(wrapper, 'Bob').trigger('click')
  await button(wrapper, 'Remove Bob').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-removed', { playerId: '1' })
  expect(button(await openAs(1, makeRoom({ closed: false, screen: 'LOBBY' })), 'Cat')).toBeUndefined()
})

test('lobby: a removed player is told and does not join again by themselves', async () => {
  const wrapper = await openAs(1, makeRoom({ closed: false, screen: 'LOBBY' }))
  socket.emit.mockClear()
  await receive('removed')
  expect(wrapper.text()).toContain('You were removed from the lobby')
  expect(wrapper.find('input').exists()).toBe(true)
  await receive('connect')
  expect(socket.emit.mock.calls).toStrictEqual([['get-room', { roomId: 'r1', token: undefined }]])
})

test('lobby: says who is missing, and roles can always be switched off', async () => {
  const settings = { percivalEnabled: false, morganaEnabled: true, oberonEnabled: true, questLogEnabled: true }
  const wrapper = await openAs(0, makeRoom({ closed: false, screen: 'LOBBY', settings }, { disconnectedPlayerIds: ['1'] }))
  expect(wrapper.text()).toContain('Waiting for Bob to reconnect.')
  expect(button(wrapper, 'Oberon').attributes('disabled')).toBeUndefined()
  settings.oberonEnabled = false
  await receive('room-updated', makeRoom({ closed: false, screen: 'LOBBY', settings }))
  expect(button(wrapper, 'Oberon').attributes('disabled')).toBeDefined()
})

test('a missing leader or Assassin can be dropped without errors', async () => {
  const error = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const evil = { 3: { team: 'EVIL', role: 'ASSASSIN' } }
  for (const [state, organiserId] of [['QUEST_PROPOSING', '4'], ['QUEST_PROPOSAL', '4'], ['QUEST_RESULT_REVEAL', '4'], ['MERLIN_ID', '0']]) {
    await openAs(0, makeRoom({ state, currentQuest: { organiserId } }), { players: evil })
    // The players arrive before the room that belongs to them.
    await receive('players-updated', NAMES.slice(0, 3).map((name, i) => ({ id: String(i), name, ready: false })))
  }
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
})

test('a name can only be used once', async () => {
  const wrapper = await open()
  await receive('room-updated', makeRoom({ closed: false, screen: 'LOBBY' }, { playerIds: [] }))
  await receive('join-failed', { reason: 'name' })
  expect(wrapper.text()).toContain('already has that name')
  expect(wrapper.find('input').exists()).toBe(true)
})

test('the game goes on without a player who left', async () => {
  const wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSING' }, { disconnectedPlayerIds: ['1'] }))
  expect(wrapper.text()).toContain('Bob has lost the connection')
  expect(wrapper.text()).toContain('select 2 players')
  expect(button(wrapper, 'Allow')).toBeUndefined()
  expect(sheet(wrapper, 'Missing players').attributes('open')).toBeUndefined()
  await button(wrapper, 'Bob has lost').trigger('click')
  expect(sheet(wrapper, 'Missing players').attributes('open')).toBeDefined()
  expect(sheet(wrapper, 'Missing players').text()).toContain('enter the code r1')
  await button(wrapper, 'Share link').trigger('click')
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href)
  await button(wrapper, 'Back to the lobby').trigger('click')
  await button(wrapper, 'End this game').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('game-ended')
})

test('players allow or deny that someone returns on another device', async () => {
  const asked = (approvedIds) => makeRoom({ state: 'QUEST_PROPOSING' }, {
    disconnectedPlayerIds: ['1'], seatRequests: [{ id: 'q1', playerId: '1', approvedIds, needed: 3 }]
  })
  const wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSING' }, { disconnectedPlayerIds: ['1'] }))
  const isOpen = () => sheet(wrapper, 'Missing players').attributes('open') !== undefined
  expect(isOpen()).toBe(false)
  await receive('room-updated', asked(['2']))
  expect(isOpen()).toBe(true) // by itself
  expect(wrapper.text()).toContain("take over Bob's seat")
  expect(wrapper.text()).toContain('Allowed by 1 of 3')
  await button(wrapper, 'Allow').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('seat-answered', { requestId: 'q1', allow: true })
  expect(isOpen()).toBe(false)
  await button(wrapper, 'Deny').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('seat-answered', { requestId: 'q1', allow: false })
  await receive('room-updated', asked(['2', '0']))
  expect(button(wrapper, 'Allow').attributes('disabled')).toBeDefined()
  expect(isOpen()).toBe(false)
})

test('vibrates only when it becomes your turn', async () => {
  const vibrate = vi.fn()
  Object.assign(navigator, { vibrate })
  const waiting = (...waitingFor) => makeRoom({ state: 'QUEST_PROPOSAL', waitingFor })
  await openAs(0, waiting('0', '1')) // already your turn when the page opens
  expect(vibrate).not.toHaveBeenCalled()
  await receive('room-updated', waiting('1'))
  await receive('room-updated', waiting('0'))
  expect(vibrate).toHaveBeenCalledTimes(1)
  await receive('room-updated', waiting('0', '2'))
  expect(vibrate).toHaveBeenCalledTimes(1)

  delete navigator.vibrate // iPhones
  await receive('room-updated', waiting('1'))
  await receive('room-updated', waiting('0'))
})

test('keeps the screen on during a game', async () => {
  const release = vi.fn()
  const request = vi.fn().mockResolvedValue({ release })
  Object.assign(navigator, { wakeLock: { request } })
  const wrapper = await openAs(0, makeRoom({ closed: false, screen: 'LOBBY' }))
  expect(request).not.toHaveBeenCalled()
  await receive('room-updated', makeRoom({ state: 'QUEST_PROPOSING' }))
  expect(request).toHaveBeenCalledTimes(1)
  document.dispatchEvent(new Event('visibilitychange')) // back from another app
  expect(request).toHaveBeenCalledTimes(2)
  await nextTick()
  wrapper.unmount()
  expect(release).toHaveBeenCalled()

  request.mockRejectedValue(new Error('battery low'))
  ;(await openAs(0, makeRoom({ state: 'QUEST_PROPOSING' }))).unmount()
  delete navigator.wakeLock
})

test('shows the link when the browser cannot copy it', async () => {
  delete navigator.clipboard
  const prompt = vi.spyOn(window, 'prompt').mockReturnValue(null)
  const wrapper = await openAs(0, makeRoom({ closed: false, screen: 'LOBBY' }))
  await button(wrapper, 'Share').trigger('click')
  expect(prompt).toHaveBeenCalledWith(expect.any(String), window.location.href)
  prompt.mockRestore()
})

test('returning on another device', async () => {
  const wrapper = await open()
  await receive('room-updated', makeRoom({}, { disconnectedPlayerIds: ['1'], absentPlayers: [{ id: '1', name: 'Bob' }] }))
  await button(wrapper, 'I am Bob').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('seat-requested', { playerId: '1', roomId: 'r1' })
  await receive('seat-pending', { playerId: '1' })
  expect(wrapper.text()).toContain('Waiting for the other players')
  await receive('seat-refused', { reason: 'denied' })
  expect(wrapper.text()).toContain('did not allow it')
  expect(socket.emit).toHaveBeenLastCalledWith('get-room', expect.objectContaining({ roomId: 'r1' }))

  await receive('seat-pending', { playerId: '1' })
  await receive('seated', { playerId: '1', token: 'new' })
  expect(JSON.parse(localStorage.getItem('icarus.seat.r1'))).toStrictEqual({ token: 'new', name: 'Bob' })
})

test('leaving the page closes the connection', async () => {
  const wrapper = await open()
  wrapper.unmount()
  expect(socket.disconnect).toHaveBeenCalled()
  expect(socket.listeners).toStrictEqual({})
})

const LOYAL = { me: { role: 'RESISTANCE', team: 'GOOD' } }
const SPY = { me: { role: 'SPY', team: 'EVIL', metadata: ['3', '4'] } }
const revealed = Object.fromEntries(NAMES.map((_, i) => [i, i < 3 ? { role: 'RESISTANCE', team: 'GOOD' } : { role: 'SPY', team: 'EVIL' }]))
const AVALON_WORDS = /\b(quests?|good|evil|merlin|assassin|arthur|mordred|avalon)\b/i

test('The Resistance never uses a word of Avalon', async () => {
  const proposal = { questId: 1, leaderId: '4', playerIds: ['0', '4'], approvedIds: ['4'], rejectedIds: ['0'], accepted: false }
  const quest = (more) => ({ id: 4, sabotagesToFail: 2, proposedPlayerIds: ['0', '3'], ...more })
  const games = [
    { screen: 'ROLE_REVEAL' },
    ...['QUEST_PROPOSING', 'QUEST_PROPOSAL', 'QUEST_PROPOSAL_RESULT', 'QUEST_STARTED'].map(state => ({ state, currentQuest: quest() })),
    { state: 'QUEST_PROPOSAL', currentQuest: quest({ disagreements: 4 }) },
    ...['SUCCEED', 'FAIL'].map(result => ({ state: 'QUEST_RESULT_REVEAL', currentQuest: quest({ result, votes: [{ choice: 'SABOTAGE', revealed: true }] }) })),
    ...['GOOD', 'EVIL'].map(result => ({ state: 'GAME_OVER', result }))
  ]
  for (const [index, side] of [[0, LOYAL], [1, LOYAL], [3, SPY]]) {
    for (const game of games) {
      const room = makeRoom({ type: 'resistance', proposals: [proposal], ...game }, { disconnectedPlayerIds: ['2'] })
      const wrapper = await openAs(index, room, { ...side, players: game.state == 'GAME_OVER' ? revealed : {} })
      const hold = button(wrapper, 'Hold')
      if (hold) {
        await hold.trigger('pointerdown')
        expect(wrapper.text()).toContain(index < 3 ? 'You are a Resistance Member' : 'You are a Spy')
        expect(wrapper.findAll('.sim-team-mate').length).toBe(index < 3 ? 0 : 2)
      }
      if (index == 0 && game.state == 'QUEST_STARTED') {
        await button(wrapper, 'Sabotage').trigger('click')
        expect(wrapper.text()).toContain('The Resistance can only choose Succeed')
      }
      expect(wrapper.text()).not.toMatch(AVALON_WORDS)
    }
  }
})

test('The Resistance: a mission looks the same for both sides', async () => {
  const room = makeRoom({ type: 'resistance', state: 'QUEST_STARTED', currentQuest: { proposedPlayerIds: ['0', '3'] } }, { ownerId: '1' })
  const loyal = await openAs(0, room, LOYAL)
  const spy = await openAs(3, room, SPY)
  expect(loyal.text()).toContain('You are on the mission')
  expect(loyal.html()).toBe(spy.html())
})

test('The Resistance says who won and why, without an Assassin', async () => {
  const over = (result, results, currentQuest) => finished(results, { type: 'resistance', result, currentQuest: { proposedPlayerIds: ['1'], ...currentQuest } })
  let wrapper = await openAs(0, over('GOOD', ['SUCCEED', 'SUCCEED', 'SUCCEED']), { players: revealed })
  expect(wrapper.find('h1').text()).toBe('Three missions have succeeded. The Resistance has won!')
  expect(wrapper.text()).toMatch(/Eve\s*Spy/)
  wrapper = await openAs(0, over('EVIL', ['FAIL', 'FAIL', 'FAIL']), { players: revealed })
  expect(wrapper.find('h1').text()).toBe('Three missions have failed. The Spies have won!')
  wrapper = await openAs(0, over('EVIL', [], { disagreements: 5 }), { players: revealed })
  expect(wrapper.find('h1').text()).toBe('Five teams in a row were rejected. The Spies have won!')
})

test('lobby: the owner switches between the games', async () => {
  const lobby = (type) => makeRoom({ closed: false, screen: 'LOBBY', type })
  const wrapper = await openAs(0, lobby('resistance'))
  expect(wrapper.find('h1').text()).toBe('The Resistance')
  expect(button(wrapper, 'Morgana')).toBeUndefined()
  expect(button(wrapper, 'Vote history')).toBeDefined()
  await button(wrapper, 'Avalon').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { type: 'avalon' } })
  await receive('room-updated', lobby('avalon'))
  expect(wrapper.find('h1').text()).toBe('Avalon')
  expect(wrapper.text()).toContain('It is The Resistance with special roles')
  expect(button(wrapper, 'Morgana')).toBeDefined()

  const other = await openAs(1, lobby('resistance'))
  expect(button(other, 'Avalon')).toBeUndefined()
  expect(other.text()).not.toMatch(AVALON_WORDS)
})

test('old links lead to the same game', async () => {
  const { default: router } = await import('@/router')
  await router.push('/avalon/3f0a9c1e')
  expect(router.currentRoute.value).toMatchObject({ name: 'GameRoom', path: '/game/3f0a9c1e', params: { roomId: '3f0a9c1e' } })
})
