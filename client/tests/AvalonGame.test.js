import { mount } from '@vue/test-utils'
import { beforeEach, expect, test, vi } from 'vitest'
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

import AvalonGame from '@/views/AvalonGame.vue'
import Home from '@/views/Home.vue'

const NAMES = ['Ann', 'Bob', 'Cat', 'Dan', 'Eve']
const ROLES = ['MERLIN', 'GUARD', 'GUARD', 'ASSASSIN', 'MINION']

function makeRoom(game = {}, room = {}) {
  return {
    id: 'r1',
    ownerId: '0',
    playerIds: NAMES.map((_, i) => String(i)),
    disconnectedPlayerIds: [],
    rejoinCodes: {},
    ...room,
    game: {
      closed: true,
      screen: 'GAME',
      state: '',
      result: '',
      settings: { percivalEnabled: false, morganaEnabled: false, oberonEnabled: false, questLogEnabled: true },
      questLogs: [{ id: 1, requiredPlayers: 2, organiserId: '0', playerIds: ['0', '1'], result: 'SUCCEED' }],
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
  const wrapper = mount(AvalonGame, { props: { roomId: 'r1' } })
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
  expect(socket.emit).toHaveBeenCalledWith('init-avalon')

  await receive('avalon-created', 'abc')
  expect(replace).toHaveBeenCalledWith({ name: 'AvalonGame', params: { roomId: 'abc' } })

  // The game page takes over the open connection.
  wrapper.unmount()
  expect(socket.disconnect).not.toHaveBeenCalled()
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
  await button(wrapper, 'Morgana').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { settings: { morganaEnabled: true } } })

  await button(wrapper, 'Share').trigger('click')
  await nextTick()
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href)
  expect(button(wrapper, 'Copied!')).toBeDefined()

  await button(wrapper, 'Ready').trigger('click')
  expect(socket.emit.mock.calls.filter(([, data]) => data.ready === true).length).toBe(1)
})

test('lobby: other players cannot change roles', async () => {
  const wrapper = await openAs(1, makeRoom({ closed: false, screen: 'LOBBY' }))
  expect(button(wrapper, 'Morgana')).toBeUndefined()
})

test('role reveal shows Merlin the Evil team', async () => {
  const wrapper = await openAs(0, makeRoom({ screen: 'ROLE_REVEAL' }), { me: { metadata: ['3', '4'] } })
  expect(wrapper.text()).toContain('You are Merlin')
  expect(wrapper.findAll('.sim-team-mate').map(e => e.text())).toStrictEqual(['Dan', 'Eve'])
})

test('leader picks a team while the others wait', async () => {
  let wrapper = await openAs(0, makeRoom({ state: 'QUEST_PROPOSING' }))
  await button(wrapper, 'Bob').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { currentQuest: { playerIdToPropose: '1' } } })
  expect(button(wrapper, 'Ready').attributes('disabled')).toBeDefined()

  wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSING' }))
  expect(wrapper.text()).toContain('Ann is the current quest leader')
})

test('voting on a team, and the result', async () => {
  let wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSAL', currentQuest: { proposedPlayerIds: ['0', '1'] } }))
  await button(wrapper, 'Reject').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { approveProposal: false })

  wrapper = await openAs(1, makeRoom({ state: 'QUEST_PROPOSAL_RESULT' }), { players: { 2: { vote: 'APPROVE' } } })
  expect(wrapper.text()).toMatch(/Approve\s*Cat/)
})

test('only Evil can sabotage, and only the team votes', async () => {
  const room = makeRoom({ state: 'QUEST_STARTED', currentQuest: { proposedPlayerIds: ['0', '3'] } })
  let wrapper = await openAs(0, room)
  expect(button(wrapper, 'Sabotage').attributes('disabled')).toBeDefined()

  wrapper = await openAs(3, room)
  await button(wrapper, 'Sabotage').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { succeedQuest: false })

  wrapper = await openAs(1, room)
  expect(wrapper.text()).toContain('The quest is underway')
})

test('leader reveals the votes one by one', async () => {
  const votes = [{ choice: 'SABOTAGE', revealed: true }, { choice: '', revealed: false }]
  const wrapper = await openAs(0, makeRoom({ state: 'QUEST_RESULT_REVEAL', currentQuest: { votes } }))
  expect(button(wrapper, 'Sabotage')).toBeDefined()
  await button(wrapper, 'Reveal').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { currentQuest: { voteToReveal: 1 } } })
})

test('the Assassin chooses among Good while the others wait', async () => {
  const players = {}
  NAMES.forEach((_, i) => { players[i] = { team: i < 3 ? 'GOOD' : 'EVIL', role: i < 3 ? '' : ROLES[i] } })
  let wrapper = await openAs(3, makeRoom({ state: 'MERLIN_ID' }), { players })
  expect(button(wrapper, 'Eve')).toBeUndefined()
  await button(wrapper, 'Ann').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('room-updated', { game: { currentQuest: { merlinIdToPropose: '0' } } })

  wrapper = await openAs(0, makeRoom({ state: 'MERLIN_ID' }), { players })
  expect(wrapper.text()).toContain('Dan is the Assassin')
})

test.each([['EVIL', 'Evil has taken the win'], ['GOOD', 'Good has taken the win']])('game over: %s', async (result, text) => {
  const wrapper = await openAs(0, makeRoom({ state: 'GAME_OVER', result }))
  expect(wrapper.text()).toContain(text)
  await button(wrapper, 'Play Again').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-updated', { ready: true })
})

test('shows a code for a player who left, and accepts one from another browser', async () => {
  const room = makeRoom({ state: 'QUEST_PROPOSING' }, { disconnectedPlayerIds: ['1'], rejoinCodes: { 1: 'ABCD2345' } })
  let wrapper = await openAs(0, room)
  expect(wrapper.text()).toContain('Bob has left the game')
  expect(wrapper.text()).toContain('ABCD2345')
  expect(wrapper.text()).not.toContain('Select 2 players')
  await button(wrapper, 'Copy link').trigger('click')
  expect(navigator.clipboard.writeText.mock.calls[0][0]).toContain('ABCD2345')

  wrapper = await open()
  await receive('room-updated', { ...room, rejoinCodes: undefined })
  await wrapper.find('input').setValue('ABCD2345')
  await button(wrapper, 'Rejoin').trigger('click')
  expect(socket.emit).toHaveBeenLastCalledWith('player-rejoined', { code: 'ABCD2345', roomId: 'r1' })
  await receive('join-failed', { reason: 'code' })
  expect(wrapper.text()).toContain('not valid')
})

test('leaving the page closes the connection', async () => {
  const wrapper = await open()
  wrapper.unmount()
  expect(socket.disconnect).toHaveBeenCalled()
  expect(socket.listeners).toStrictEqual({})
})
