const { test } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const Project = require('../dist/models/Project.js').default
const Task = require('../dist/models/Task.js').default
const Comment = require('../dist/models/Comment.js').default
const { deleteProject, removeProjectMember } = require('../dist/controllers/projectController.js')
const { deleteTask } = require('../dist/controllers/taskController.js')

const owner = new mongoose.Types.ObjectId().toString()
const member = new mongoose.Types.ObjectId()
const projectId = new mongoose.Types.ObjectId().toString()
const taskId = new mongoose.Types.ObjectId().toString()
const project = { owner, members: [member] }

async function call(controller, params) {
  const response = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body; return this },
  }
  await controller({ params, userId: owner }, response)
  return response
}

test('owner deletes dependent comments and tasks before the project', async (t) => {
  const calls = []
  t.mock.method(Project, 'findOne', async (filter) => {
    assert.deepEqual(filter, { _id: projectId, owner })
    return project
  })
  t.mock.method(Task, 'find', (filter) => {
    assert.deepEqual(filter, { project: projectId })
    return { select: async () => [{ _id: taskId }] }
  })
  t.mock.method(Comment, 'deleteMany', async (filter) => {
    assert.deepEqual(filter, { task: { $in: [taskId] } })
    calls.push('comments')
  })
  t.mock.method(Task, 'deleteMany', async (filter) => {
    assert.deepEqual(filter, { project: projectId })
    calls.push('tasks')
  })
  t.mock.method(Project, 'findOneAndDelete', async () => {
    calls.push('project')
    return project
  })
  assert.equal((await call(deleteProject, { id: projectId })).statusCode, 200)
  assert.deepEqual(calls, ['comments', 'tasks', 'project'])
})

test('a failed dependent cleanup does not delete the project', async (t) => {
  t.mock.method(Project, 'findOne', async () => project)
  t.mock.method(Task, 'find', () => ({ select: async () => [{ _id: taskId }] }))
  t.mock.method(Comment, 'deleteMany', async () => { throw new Error('Database unavailable') })
  const taskDelete = t.mock.method(Task, 'deleteMany', async () => {})
  const projectDelete = t.mock.method(Project, 'findOneAndDelete', async () => {})
  t.mock.method(console, 'error', () => {})
  assert.equal((await call(deleteProject, { id: projectId })).statusCode, 500)
  assert.equal(taskDelete.mock.callCount(), 0)
  assert.equal(projectDelete.mock.callCount(), 0)
})

test('unauthorized project deletion performs no dependent cleanup', async (t) => {
  t.mock.method(Project, 'findOne', async () => null)
  const taskFind = t.mock.method(Task, 'find', () => {})
  assert.equal((await call(deleteProject, { id: projectId })).statusCode, 404)
  assert.equal(taskFind.mock.callCount(), 0)
})

test('deleting a task removes its comments first', async (t) => {
  const calls = []
  t.mock.method(Task, 'findById', async () => ({ project: projectId }))
  t.mock.method(Project, 'findOne', async () => project)
  t.mock.method(Comment, 'deleteMany', async (filter) => {
    assert.deepEqual(filter, { task: taskId })
    calls.push('comments')
  })
  t.mock.method(Task, 'findByIdAndDelete', async () => calls.push('task'))
  assert.equal((await call(deleteTask, { id: taskId })).statusCode, 200)
  assert.deepEqual(calls, ['comments', 'task'])
})

test('removing a member clears only that member’s project task assignments', async (t) => {
  const calls = []
  t.mock.method(Project, 'findOne', async () => project)
  t.mock.method(Task, 'updateMany', async (filter, update) => {
    assert.deepEqual(filter, { project: projectId, assignedTo: member.toString() })
    assert.deepEqual(update, { $unset: { assignedTo: 1 } })
    calls.push('assignments')
  })
  t.mock.method(Project, 'updateOne', async (filter, update) => {
    assert.deepEqual(filter, { _id: projectId, owner })
    assert.deepEqual(update, { $pull: { members: member.toString() } })
    calls.push('member')
  })
  assert.equal((await call(removeProjectMember, { id: projectId, userId: member.toString() })).statusCode, 200)
  assert.deepEqual(calls, ['assignments', 'member'])
})
