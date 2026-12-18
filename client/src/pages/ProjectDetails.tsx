import ProgressBar from '../components/ProgressBar'
import Skeleton from '../components/Skeleton'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageTitle from '../components/PageTitle'
import Card from '../components/Card'
import Button from '../components/Button'
import type { SyntheticEvent } from 'react'

import {
  searchUsers,
  type SearchUser,
} from '../services/userService'

import { apiRequest } from '../services/api'
import {
  addProjectMember,
  getProjectMembers,
  removeProjectMember,
  type ProjectMember,
} from '../services/memberServices'
import {
  assignTask,
  createTask,
  getProjectTasks,
  updateTask,
  type Task,
} from '../services/taskService'
import { useAuth } from '../context/AuthContext'
import { formatDueDate, localCalendarDate } from '../utils/dates'

interface Project {
  _id: string
  name: string
  description?: string
  owner: string
  createdAt: string
  updatedAt: string
}

function ProjectDetails() {
  const { id } = useParams()
  if (!id) return <PageTitle title="Project not found" />
  return <ProjectDetailsContent key={id} id={id} />
}

function ProjectDetailsContent({ id }: { id: string }) {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const [members, setMembers] = useState<ProjectMember[]>([])
  const [userId, setUserId] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [userResults, setUserResults] = useState<SearchUser[]>([])
  const [searchingUsers, setSearchingUsers] = useState(false)
  const searchRevision = useRef(0)

  const [memberError, setMemberError] = useState('')
  const [memberLoading, setMemberLoading] = useState(false)
  const [membersLoading, setMembersLoading] = useState(true)

  const [tasks, setTasks] = useState<Task[]>([])
  const [taskError, setTaskError] = useState('')
  const [tasksLoading, setTasksLoading] = useState(true)

  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [taskPriority, setTaskPriority] = useState<
    'low' | 'medium' | 'high'
  >('medium')
  const [taskDueDate, setTaskDueDate] = useState('')
  const [creatingTask, setCreatingTask] = useState(false)
  const [createTaskError, setCreateTaskError] = useState('')

  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(
    null,
  )

  const [updateTaskError, setUpdateTaskError] = useState<{
    taskId: string
    message: string
  } | null>(null)

  const [assigningTaskId, setAssigningTaskId] = useState<string | null>(
    null,
  )

  const [assignTaskError, setAssignTaskError] = useState<{
    taskId: string
    message: string
  } | null>(null)

  useEffect(() => {
    let active = true

    apiRequest<{ project: Project }>(`/api/projects/${id}`)
      .then(({ project }) => { if (active) setProject(project) })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load project')
      })
      .finally(() => { if (active) setLoading(false) })

    getProjectMembers(id)
      .then((members) => { if (active) setMembers(members) })
      .catch((err: unknown) => {
        if (active) setMemberError(err instanceof Error ? err.message : 'Failed to load project members')
      })
      .finally(() => { if (active) setMembersLoading(false) })

    getProjectTasks(id)
      .then((tasks) => { if (active) setTasks(tasks) })
      .catch((err: unknown) => {
        if (active) setTaskError(err instanceof Error ? err.message : 'Failed to load project tasks')
      })
      .finally(() => { if (active) setTasksLoading(false) })

    return () => { active = false }
  }, [id])

  async function handleDelete() {
    if (!id) return

    const confirmed = window.confirm(
      'Are you sure you want to delete this project?',
    )

    if (!confirmed) return

    try {
      setDeleting(true)
      setDeleteError('')

      await apiRequest(`/api/projects/${id}`, {
        method: 'DELETE',
      })

      navigate('/projects')
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Failed to delete project',
      )
      setDeleting(false)
    }
  }

  async function handleUserSearch(value: string) {
    const revision = ++searchRevision.current
    setUserSearch(value)
    setUserId('')
    setUserResults([])
    setMemberError('')
    setSearchingUsers(Boolean(value.trim()))

    if (!value.trim()) return

    try {
      const results = await searchUsers(value.trim())
      if (revision === searchRevision.current) setUserResults(results)
    } catch (error) {
      if (revision === searchRevision.current) {
        setMemberError(error instanceof Error ? error.message : 'Failed to search users')
      }
    } finally {
      if (revision === searchRevision.current) setSearchingUsers(false)
    }
  }

  async function handleAddMember(
    event: React.SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!id || !userId.trim()) return

    try {
      ++searchRevision.current
      setSearchingUsers(false)
      setMemberLoading(true)
      setMemberError('')

      await addProjectMember(id, userId.trim())

      const updatedMembers = await getProjectMembers(id)

      setMembers(updatedMembers)
      setUserId('')
      setUserSearch('')
      setUserResults([])
    } catch (error) {
      setMemberError(
        error instanceof Error
          ? error.message
          : 'Failed to add project member',
      )
    } finally {
      setMemberLoading(false)
    }
  }

  async function handleRemoveMember(userId: string) {
    if (!id) return

    const confirmed = window.confirm(
      'Are you sure you want to remove this member?',
    )

    if (!confirmed) return

    try {
      setMemberLoading(true)
      setMemberError('')

      await removeProjectMember(id, userId)

      const updatedMembers = await getProjectMembers(id)

      setMembers(updatedMembers)
      setTasks((current) => current.map((task) => task.assignedTo === userId ? { ...task, assignedTo: undefined } : task))
    } catch (err) {
      setMemberError(
        err instanceof Error
          ? err.message
          : 'Failed to remove project member',
      )
    } finally {
      setMemberLoading(false)
    }
  }

  async function refreshTasks(projectId: string) {
    try {
      setTasksLoading(true)
      setTaskError('')

      const updatedTasks = await getProjectTasks(projectId)

      setTasks(updatedTasks)
    } catch (err) {
      setTaskError(
        err instanceof Error
          ? err.message
          : 'Failed to load project tasks',
      )
    } finally {
      setTasksLoading(false)
    }
  }

  async function handleCreateTask(
    event: SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (tasksLoading || taskError || creatingTask) return

    const trimmedTitle = taskTitle.trim()

    if (!trimmedTitle) {
      setCreateTaskError('Task title is required.')
      return
    }

    if (taskDueDate && taskDueDate < localCalendarDate()) {
      setCreateTaskError('Due date cannot be in the past.')
      return
    }

    try {
      setCreatingTask(true)
      setCreateTaskError('')

      const createdTask = await createTask({
        title: trimmedTitle,
        description: taskDescription || undefined,
        priority: taskPriority,
        project: id,
        dueDate: taskDueDate || undefined,
      })

      setTaskTitle('')
      setTaskDescription('')
      setTaskPriority('medium')
      setTaskDueDate('')

      setTasks((current) => [createdTask, ...current.filter((task) => task._id !== createdTask._id)])
    } catch (err) {
      setCreateTaskError(
        err instanceof Error
          ? err.message
          : 'Failed to create task',
      )
    } finally {
      setCreatingTask(false)
    }
  }

  async function handleUpdateTask(
    taskId: string,
    data: {
      status?: 'todo' | 'in-progress' | 'completed'
      priority?: 'low' | 'medium' | 'high'
    },
  ) {
    try {
      setUpdatingTaskId(taskId)
      setUpdateTaskError(null)

      const updatedTask = await updateTask(taskId, data)

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task._id === updatedTask._id ? updatedTask : task,
        ),
      )

    } catch (err) {
      setUpdateTaskError({
        taskId,
        message:
          err instanceof Error
            ? err.message
            : 'Failed to update task',
      })
    } finally {
      setUpdatingTaskId(null)
    }
  }

  async function handleAssignTask(
    taskId: string,
    memberId: string,
  ) {

    try {
      setAssigningTaskId(taskId)
      setAssignTaskError(null)

      const updatedTask = await assignTask(taskId, memberId || null)

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task._id === updatedTask._id ? updatedTask : task,
        ),
      )
    } catch (err) {
      setAssignTaskError({
        taskId,
        message:
          err instanceof Error
            ? err.message
            : 'Failed to assign task',
      })
    } finally {
      setAssigningTaskId(null)
    }
  }

  const totalTasks = tasks.length

  const completedTasks = tasks.filter(
    (task) => task.status === 'completed',
  ).length

  const inProgressTasks = tasks.filter(
    (task) => task.status === 'in-progress',
  ).length

  const todoTasks = tasks.filter(
    (task) => task.status === 'todo',
  ).length

  const progress = totalTasks === 0 ? 0 : Math.round(completedTasks / totalTasks * 100)
  const isOwner = project?.owner === user?.id
  const visibleUserResults = userResults.filter(
    (result) => result.id !== project?.owner && !members.some((member) => member._id === result.id),
  )
  const taskMutationPending = Boolean(updatingTaskId || assigningTaskId)

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl">
        <Skeleton label="Loading project..." rows={3} />
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="mx-auto max-w-6xl">
        <PageTitle
          title="Project Details"
          description="View project information."
        />

        <Card>
          <p className="text-sm text-error">
            {error || 'Project not found'}
          </p>

          <Link
            to="/projects"
            className="mt-4 inline-block text-sm font-medium text-ink underline hover:text-ink"
          >
            Back to Projects
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle
        title={project.name}
        description="View project details and manage this project."
      />

      {/* Project information */}
      <Card>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-ink">
              Description
            </h2>

            <p className="mt-2 max-w-3xl text-sm leading-6 text-secondary">
              {project.description || 'No description provided.'}
            </p>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
              <span>
                Created{' '}
                {new Date(project.createdAt).toLocaleDateString()}
              </span>

              <span>
                Updated{' '}
                {new Date(project.updatedAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/projects" className="button-secondary">
              Back to Projects
            </Link>

            {isOwner && (
              <Button type="button" variant="danger" disabled={deleting} onClick={handleDelete}>
                {deleting ? 'Deleting...' : 'Delete Project'}
              </Button>
            )}
          </div>
        </div>

        {deleteError && (
          <p className="mt-5 rounded-lg border border-error-line bg-error-soft p-3 text-sm text-error">
            {deleteError}
          </p>
        )}
      </Card>

      {/* Project progress */}
      <div className="mt-6 rounded-xl border border-line bg-surface p-4 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Project Progress
            </h2>

            <p className="mt-1 text-sm text-muted">
              Track completed tasks for this project.
            </p>
          </div>

          {!tasksLoading && !taskError && (
            <span className="text-2xl font-semibold text-ink">
              {progress}%
            </span>
          )}
        </div>

        {tasksLoading ? (
          <Skeleton label="Loading progress..." className="mt-4" rows={3} />
        ) : taskError ? (
          <p className="mt-4 rounded-lg border border-error-line bg-error-soft p-3 text-sm text-error">
            {taskError}
          </p>
        ) : (
          <div className="mt-4">
            <ProgressBar label={`${project.name} progress`} progress={progress} completedTasks={completedTasks} totalTasks={totalTasks} />

            <p className="mt-2 text-sm text-muted">
              {completedTasks} of {totalTasks} tasks
              completed
            </p>
          </div>
        )}
      </div>

      {/* Task statistics */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="transition-colors hover:border-control">
          <p className="text-sm text-muted">Total Tasks</p>

          {tasksLoading ? (
            <Skeleton label="Loading task count" className="mt-3 w-12" />
          ) : (
            <p className="mt-2 text-2xl font-semibold text-ink">{totalTasks}</p>
          )}
        </Card>

        <Card className="transition-colors hover:border-control">
          <p className="text-sm text-muted">To Do</p>

          {tasksLoading ? (
            <Skeleton label="Loading task count" className="mt-3 w-12" />
          ) : (
            <p className="mt-2 text-2xl font-semibold text-ink">{todoTasks}</p>
          )}
        </Card>

        <Card className="transition-colors hover:border-control">
          <p className="text-sm text-muted">In Progress</p>

          {tasksLoading ? (
            <Skeleton label="Loading task count" className="mt-3 w-12" />
          ) : (
            <p className="mt-2 text-2xl font-semibold text-brand">{inProgressTasks}</p>
          )}
        </Card>

        <Card className="transition-colors hover:border-control">
          <p className="text-sm text-muted">Completed</p>

          {tasksLoading ? (
            <Skeleton label="Loading task count" className="mt-3 w-12" />
          ) : (
            <p className="mt-2 text-2xl font-semibold text-success">{completedTasks}</p>
          )}
        </Card>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        {/* Team members */}
        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-ink">
              Team Members
            </h2>

            <p className="mt-1 text-sm text-muted">
              {isOwner ? 'Add users to collaborate on this project.' : 'People collaborating on this project.'}
            </p>
          </div>

          {isOwner && (
            <form
              onSubmit={handleAddMember}
              className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row"
            >
              <div className="relative min-w-0 flex-1">
                <input
                  type="text"
                  aria-label="Search team members by name or email"
                  value={userSearch}
                  disabled={memberLoading}
                  onChange={(event) =>
                    void handleUserSearch(event.target.value)
                  }
                  placeholder="Search by name or email..."
                  className="field"
                />

                {userSearch.trim() && !userId && (
                  <div className="relative z-20 mt-2 max-h-60 w-full overflow-y-auto rounded-lg sm:absolute border border-line bg-surface shadow-popover">
                    {searchingUsers ? (
                      <Skeleton label="Searching..." className="px-4 py-3" rows={3} />
                    ) : visibleUserResults.length === 0 ? (
                      <p className="px-4 py-3 text-sm text-muted">
                        No users found.
                      </p>
                    ) : (
                      visibleUserResults.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => {
                            ++searchRevision.current
                            setSearchingUsers(false)
                            setUserId(user.id)
                            setUserSearch(user.name)
                            setUserResults([])
                          }}
                          className="block w-full border-b border-line px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-subtle"
                        >
                          <p className="text-sm font-medium text-ink">
                            {user.name}
                          </p>

                          <p className="mt-1 text-xs text-muted">
                            {user.email}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <Button
                type="submit"
                disabled={memberLoading || !userId || membersLoading}
                className="sm:min-w-[120px]"
              >
                {memberLoading ? 'Adding...' : 'Add Member'}
              </Button>
            </form>
          )}

          {memberError && (
            <p className="mt-3 rounded-lg border border-error-line bg-error-soft p-3 text-sm text-error">
              {memberError}
            </p>
          )}

          <div className="mt-5 space-y-3">
            {membersLoading ? (
              <Skeleton label="Loading team members..." rows={3} />
            ) : members.length === 0 ? (
              <div className="rounded-lg border border-dashed border-line p-6 text-center">
                <p className="text-sm text-secondary">
                  No team members yet.
                </p>
              </div>
            ) : (
              members.map((member) => (
                <div
                  key={member._id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-line bg-canvas p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      {member.name}
                    </p>

                    <p className="mt-1 truncate text-sm text-muted">
                      {member.email}
                    </p>
                  </div>

                  {isOwner && (
                    <Button type="button" variant="danger" disabled={memberLoading || taskMutationPending || tasksLoading} onClick={() => handleRemoveMember(member._id)}>
                      Remove
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Create task */}
        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-ink">
              Create Task
            </h2>

            <p className="mt-1 text-sm text-muted">
              Add a new task to this project.
            </p>
          </div>

          <form
            onSubmit={handleCreateTask}
            className="space-y-5"
          >
            {createTaskError && (
              <p className="rounded-lg border border-error-line bg-error-soft p-3 text-sm text-error">
                {createTaskError}
              </p>
            )}

            <div>
              <label htmlFor="taskTitle" className="mb-2 block text-sm font-medium text-ink">Title</label>

              <input
                id="taskTitle"
                type="text"
                value={taskTitle}
                onChange={(event) => setTaskTitle(event.target.value)}
                placeholder="Enter task title"
                required
                className="field"
              />
            </div>

            <div>
              <label htmlFor="taskDescription" className="mb-2 block text-sm font-medium text-ink">Description</label>

              <textarea
                id="taskDescription"
                value={taskDescription}
                onChange={(event) =>
                  setTaskDescription(event.target.value)
                }
                placeholder="Enter task description"
                rows={3}
                className="field resize-y"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="taskPriority" className="mb-2 block text-sm font-medium text-ink">Priority</label>

                <select
                  id="taskPriority"
                  value={taskPriority}
                  onChange={(event) =>
                    setTaskPriority(
                      event.target.value as
                        | 'low'
                        | 'medium'
                        | 'high',
                    )
                  }
                  className="field"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label htmlFor="taskDueDate" className="mb-2 block text-sm font-medium text-ink">Due Date</label>

                <input
                  id="taskDueDate"
                  type="date"
                  value={taskDueDate}
                  onChange={(event) => setTaskDueDate(event.target.value)}
                  className="field"
                />
              </div>
            </div>

            <Button type="submit" disabled={creatingTask || tasksLoading || Boolean(taskError)}>
              {creatingTask ? 'Creating...' : 'Create Task'}
            </Button>
          </form>
        </Card>
      </div>

      {/* Tasks list */}
      <Card className="mt-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-ink">
              Tasks
            </h2>

            <p className="mt-1 text-sm text-muted">
              Manage tasks and track their progress.
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-subtle px-3 py-1 text-xs font-medium text-secondary">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        {taskError && (
          <div className="mb-4 rounded-lg border border-error-line bg-error-soft p-3">
            <p className="text-sm text-error">
              {taskError}
            </p>

            <button
              type="button"
              onClick={() => {
                if (id) {
                  void refreshTasks(id)
                }
              }}
              disabled={tasksLoading}
              className="mt-2 text-sm font-medium text-error underline transition-colors hover:text-error-hover"
            >
              {tasksLoading ? 'Retrying...' : 'Try again'}
            </button>
          </div>
        )}

        {tasksLoading ? (
          <Skeleton label="Loading tasks..." rows={3} />
        ) : tasks.length === 0 && !taskError ? (
          <div className="rounded-lg border border-dashed border-line p-8 text-center">
            <p className="text-sm font-medium text-secondary">
              No tasks yet.
            </p>

            <p className="mt-1 text-xs text-muted">
              Create a task above to start working on this project.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="rounded-xl border border-line bg-canvas p-4 transition-colors hover:border-muted"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <Link to={`/tasks/${task._id}`}>
                      <h3 className="font-semibold text-ink transition-colors hover:text-brand">
                        {task.title}
                      </h3>
                    </Link>

                    {task.description && (
                      <p className="mt-2 text-sm leading-6 text-muted">
                        {task.description}
                      </p>
                    )}
                  </div>

                  <select
                    aria-label={`Status for ${task.title}`}
                    value={task.status}
                    disabled={taskMutationPending || memberLoading}
                    onChange={(event) =>
                      void handleUpdateTask(task._id, {
                        status: event.target.value as
                          | 'todo'
                          | 'in-progress'
                          | 'completed',
                      })
                    }
                    className="field w-auto max-w-full py-2 text-xs"
                  >
                    <option value="todo">Todo</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <select
                    aria-label={`Priority for ${task.title}`}
                    value={task.priority}
                    disabled={taskMutationPending || memberLoading}
                    onChange={(event) =>
                      void handleUpdateTask(task._id, {
                        priority: event.target.value as
                          | 'low'
                          | 'medium'
                          | 'high',
                      })
                    }
                    className="field w-auto max-w-full py-2 text-xs"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>

                  {task.dueDate && (
                    <span className="rounded-lg bg-surface px-3 py-2 text-xs text-muted">
                      Due:{' '}
                      {formatDueDate(task.dueDate)}
                    </span>
                  )}

                  <select
                    aria-label={`Assignee for ${task.title}`}
                    value={task.assignedTo || ''}
                    disabled={!isOwner || membersLoading || memberLoading || taskMutationPending}
                    onChange={(event) =>
                      void handleAssignTask(
                        task._id,
                        event.target.value,
                      )
                    }
                    className="field w-auto max-w-full py-2 text-xs"
                  >
                    <option value="">Unassigned</option>

                    {task.assignedTo && !members.some((member) => member._id === task.assignedTo) && (
                      <option value={task.assignedTo}>Former member</option>
                    )}

                    {members.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                {updateTaskError?.taskId === task._id && (
                  <p className="mt-3 rounded-lg border border-error-line bg-error-soft p-2 text-xs text-error">
                    {updateTaskError.message}
                  </p>
                )}

                {assignTaskError?.taskId === task._id && (
                  <p className="mt-3 rounded-lg border border-error-line bg-error-soft p-2 text-xs text-error">
                    {assignTaskError.message}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

export default ProjectDetails