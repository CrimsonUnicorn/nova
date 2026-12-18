import Skeleton from '../components/Skeleton'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import PageTitle from '../components/PageTitle'
import Card from '../components/Card'
import { getTaskById, type Task } from '../services/taskService'
import {
  getTaskComments,
  createComment,
  deleteComment,
  type Comment,
} from '../services/commentService'
import { useAuth } from '../context/AuthContext'

function TaskDetails() {
  const { id } = useParams()
  const { user } = useAuth()

  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [comments, setComments] = useState<Comment[]>([])
  const [commentError, setCommentError] = useState('')
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentContent, setCommentContent] = useState('')
  const [commentSubmitting, setCommentSubmitting] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(
    null,
  )

  useEffect(() => {
    if (!id) {
      setError('Task ID is missing')
      setLoading(false)
      return
    }

    const taskId = id

    async function loadTask() {
      try {
        const data = await getTaskById(taskId)
        setTask(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load task',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadTask()
  }, [id])

  useEffect(() => {
    if (!id) return

    const taskId = id

    async function loadComments() {
      try {
        setCommentsLoading(true)
        setCommentError('')

        const data = await getTaskComments(taskId)

        setComments(data)
      } catch (err) {
        setCommentError(
          err instanceof Error
            ? err.message
            : 'Failed to load comments',
        )
      } finally {
        setCommentsLoading(false)
      }
    }

    void loadComments()
  }, [id])

  async function handleAddComment(
    event: React.SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!id) return

    const trimmedComment = commentContent.trim()

    if (!trimmedComment) {
      setCommentError('Comment cannot be empty.')
      return
    }

    try {
      setCommentSubmitting(true)
      setCommentError('')

      const newComment = await createComment(
        id,
        trimmedComment,
      )

      setComments((currentComments) => [
        ...currentComments,
        newComment,
      ])

      setCommentContent('')
    } catch (err) {
      setCommentError(
        err instanceof Error
          ? err.message
          : 'Failed to add comment',
      )
    } finally {
      setCommentSubmitting(false)
    }
  }

  async function handleDeleteComment(commentId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this comment?',
    )

    if (!confirmed) return

    try {
      setDeletingCommentId(commentId)
      setCommentError('')

      await deleteComment(commentId)

      setComments((currentComments) =>
        currentComments.filter(
          (comment) => comment._id !== commentId,
        ),
      )
    } catch (err) {
      setCommentError(
        err instanceof Error
          ? err.message
          : 'Failed to delete comment',
      )
    } finally {
      setDeletingCommentId(null)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl">
        <Skeleton label="Loading task..." rows={3} />
      </div>
    )
  }

  if (error || !task) {
    return (
      <div className="mx-auto max-w-6xl">
        <PageTitle
          title="Task Details"
          description="View task information."
        />

        <Card>
          <p className="text-sm text-error">
            {error || 'Task not found'}
          </p>

          {error && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 text-sm font-medium text-error underline transition-colors hover:text-error"
            >
              Try again
            </button>
          )}

          <Link
            to="/projects"
            className="button-secondary mt-4"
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
        title={task.title}
        description="View task details."
      />

      <Card>
        <div className="space-y-7">
          <div>
            <h2 className="text-sm font-medium text-secondary">
              Description
            </h2>

            <p className="mt-2 text-sm leading-7 text-ink">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-canvas p-4">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Status
              </h2>

              <p className={`mt-2 inline-flex rounded-md px-2 py-1 text-sm font-medium capitalize ${task.status === 'completed' ? 'bg-success-soft text-success' : task.status === 'in-progress' ? 'bg-brand-soft text-brand' : 'bg-subtle text-secondary'}`}>
                {task.status}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-canvas p-4">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Priority
              </h2>

              <p className={`mt-2 inline-flex rounded-md px-2 py-1 text-sm font-medium capitalize ${task.priority === 'high' ? 'bg-warning-soft text-warning' : 'bg-subtle text-secondary'}`}>
                {task.priority}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-canvas p-4">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Due Date
              </h2>

              <p className="mt-2 text-ink">
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString()
                  : 'No due date'}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-canvas p-4">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Assigned To
              </h2>

              <p className="mt-2 break-all font-mono text-sm text-ink">
                {task.assignedTo || 'Not assigned'}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Link to={`/projects/${task.project}`} className="button-secondary">
              Back to Project
            </Link>
          </div>
        </div>
      </Card>

      <Card className="mt-5">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-ink">
              Comments
            </h2>

            <p className="mt-1 text-sm text-secondary">
              Discuss this task with your team.
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-subtle px-3 py-1 text-xs font-medium text-secondary">
            {comments.length}{' '}
            {comments.length === 1 ? 'comment' : 'comments'}
          </span>
        </div>

        <form
          onSubmit={handleAddComment}
          className="mb-6"
        >
          <label
            htmlFor="comment"
            className="mb-2 block text-sm font-medium text-ink"
          >
            Add a comment
          </label>

          <textarea
            id="comment"
            value={commentContent}
            onChange={(event) =>
              setCommentContent(event.target.value)
            }
            placeholder="Write a comment..."
            rows={3}
            className="field resize-y"
          />

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={
                commentSubmitting || !commentContent.trim()
              }
              className="button-primary"
            >
              {commentSubmitting ? 'Adding...' : 'Add Comment'}
            </button>
          </div>
        </form>

        {commentError && (
          <div className="mb-4 rounded-lg border border-error-line bg-error-soft p-3">
            <p className="text-sm text-error">
              {commentError}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 text-sm font-medium text-error underline transition-colors hover:text-error"
            >
              Try again
            </button>
          </div>
        )}

        {commentsLoading ? (
          <Skeleton label="Loading comments..." rows={3} />
        ) : comments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line p-8 text-center">
            <p className="text-sm font-medium text-secondary">
              No comments yet.
            </p>

            <p className="mt-1 text-xs text-muted">
              Start the conversation about this task.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => (
              <div
                key={comment._id}
                className="rounded-xl border border-line bg-canvas p-4 transition-colors hover:border-muted"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      {comment.author.name}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {new Date(
                        comment.createdAt,
                      ).toLocaleString()}
                    </p>
                  </div>

                  {user?.id === comment.author._id && (
                    <button
                      type="button"
                      disabled={
                        deletingCommentId === comment._id
                      }
                      onClick={() =>
                        handleDeleteComment(comment._id)
                      }
                      className="shrink-0 text-xs font-medium text-error transition-colors hover:text-error-hover hover:underline disabled:cursor-not-allowed"
                    >
                      {deletingCommentId === comment._id
                        ? 'Deleting...'
                        : 'Delete'}
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm leading-6 text-secondary">
                  {comment.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

export default TaskDetails