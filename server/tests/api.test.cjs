const { test } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const Project = require('../dist/models/Project.js').default
const User = require('../dist/models/User.js').default
const Task = require('../dist/models/Task.js').default
const { login, register } = require('../dist/controllers/authController.js')
const { createComment } = require('../dist/controllers/commentController.js')
const { getProjects, getProjectById, getProjectMembers, addProjectMember, createProject } = require('../dist/controllers/projectController.js')
const { createTask, updateTask, assignTask } = require('../dist/controllers/taskController.js')
const { searchUsers } = require('../dist/controllers/userController.js')
const { validateTaskFields } = require('../dist/utils/taskValidation.js')

const owner = new mongoose.Types.ObjectId()
const member = new mongoose.Types.ObjectId()
const stranger = new mongoose.Types.ObjectId()
const projectId = new mongoose.Types.ObjectId().toString()
const taskId = new mongoose.Types.ObjectId().toString()
const project = { owner, members: [member] }

async function call(controller, request) {
  const response = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body; return this },
  }
  await controller({ params: {}, body: {}, userId: owner.toString(), ...request }, response)
  return response
}

test('invalid auth, comment and project inputs return 400 before database access', async () => {
  assert.equal((await call(login, { body: { email: 42, password: 'password' } })).statusCode, 400)
  assert.equal((await call(register, { body: { email: {}, name: 'Test', password: 'password' } })).statusCode, 400)
  assert.equal((await call(register, { body: { email: 'user@example.com', name: 'Test', password: 'short' } })).statusCode, 400)
  assert.equal((await call(createComment, { params: { taskId }, body: { content: {} } })).statusCode, 400)
  assert.equal((await call(createProject, { body: { name: 'x'.repeat(101) } })).statusCode, 400)
})

test('shared projects and member lists use owner-or-member access filters', async (t) => {
  const userId = member.toString()
  const access = [{ owner: userId }, { members: userId }]
  const list = t.mock.method(Project, 'find', (filter) => {
    assert.deepEqual(filter, { $or: access })
    return { sort: async () => [project] }
  })
  assert.equal((await call(getProjects, { userId })).statusCode, 200)
  assert.equal(list.mock.callCount(), 1)
  t.mock.method(Project, 'findOne', (filter) => {
    assert.deepEqual(filter, { _id: projectId, $or: access })
    return Object.assign(Promise.resolve(project), { populate: async () => project })
  })
  assert.equal((await call(getProjectById, { userId, params: { id: projectId } })).statusCode, 200)
  assert.equal((await call(getProjectMembers, { userId, params: { id: projectId } })).statusCode, 200)
})

test('unknown users cannot be added to projects', async (t) => {
  t.mock.method(Project, 'findOne', async () => project)
  t.mock.method(User, 'exists', async () => null)
  const result = await call(addProjectMember, { params: { id: projectId }, body: { userId: stranger.toString() } })
  assert.equal(result.statusCode, 404)
})

test('task validation rejects malformed fields and invalid dates', async () => {
  for (const body of [{ title: {} }, { status: 'finished' }, { priority: 3 }, { dueDate: '2026-02-30' }, { assignedTo: {} }]) {
    assert.ok(validateTaskFields(body))
  }
  assert.equal(validateTaskFields({ dueDate: '2026-12-18', priority: 'medium' }), undefined)
  assert.equal((await call(createTask, { body: { title: 'Task', project: projectId, status: 'finished' } })).statusCode, 400)
})

test('member task creation and updates cannot bypass assignment permissions', async (t) => {
  t.mock.method(Project, 'findOne', async () => project)
  const task = { project: projectId, save: async () => {} }
  t.mock.method(Task, 'findById', async () => task)
  const create = t.mock.method(Task, 'create', async (data) => data)
  assert.equal((await call(createTask, { userId: member.toString(), body: { title: 'Task', project: projectId, assignedTo: member.toString() } })).statusCode, 403)
  assert.equal(create.mock.callCount(), 0)
  assert.equal((await call(updateTask, { userId: member.toString(), params: { id: taskId }, body: { assignedTo: null } })).statusCode, 403)
  assert.equal((await call(updateTask, { params: { id: taskId }, body: { assignedTo: stranger.toString() } })).statusCode, 400)
  assert.equal((await call(updateTask, { params: { id: taskId }, body: { assignedTo: member.toString() } })).statusCode, 200)
  assert.equal(task.assignedTo.toString(), member.toString())
  assert.equal((await call(assignTask, { params: { id: taskId }, body: { userId: null } })).statusCode, 200)
  assert.equal(task.assignedTo, undefined)
  assert.equal((await call(updateTask, { userId: member.toString(), params: { id: taskId }, body: { status: 'completed' } })).statusCode, 200)
  assert.equal(task.status, 'completed')
  assert.equal((await call(createTask, { userId: member.toString(), body: { title: 'Task', project: projectId } })).statusCode, 201)
})

test('search uses literal text for regex metacharacters', async (t) => {
  t.mock.method(User, 'find', (filter) => {
    assert.equal(filter.$or[0].name.$regex, '\\[a\\.\\*\\]')
    return { select: () => ({ limit: async () => [] }) }
  })
  assert.equal((await call(searchUsers, { query: { search: '[a.*]' } })).statusCode, 200)
})
