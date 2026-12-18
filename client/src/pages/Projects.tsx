import Skeleton from '../components/Skeleton'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import PageTitle from '../components/PageTitle'
import Card from '../components/Card'
import Button from '../components/Button'
import { apiRequest } from '../services/api'

interface Project {
  _id: string
  name: string
  description?: string
  owner: string
  createdAt: string
  updatedAt: string
}

function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [createError, setCreateError] = useState('')

  const [loadVersion, setLoadVersion] = useState(0)

  useEffect(() => {
    let active = true

    apiRequest<{ projects: Project[] }>('/api/projects')
      .then(({ projects }) => {
        if (active) {
          setProjects(projects)
          setError('')
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load projects')
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [loadVersion])

  async function handleCreateProject(
    event: React.SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (loading || creating) return

    const trimmedName = name.trim()

    if (!trimmedName) {
      setCreateError('Project name is required')
      return
    }

    if (trimmedName.length > 100) {
      setCreateError('Project name must be 100 characters or less')
      return
    }

    try {
      setCreating(true)
      setCreateError('')

      const data = await apiRequest<{ project: Project }>(
        '/api/projects',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: trimmedName,
            description: description.trim(),
          }),
        },
      )

      setProjects((currentProjects) => [
        data.project,
        ...currentProjects,
      ])

      setName('')
      setDescription('')
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : 'Failed to create project',
      )
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle
        title="Projects"
        description="Manage your projects and track their progress."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card>
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Create Project
            </h2>

            <p className="mt-1 text-sm text-secondary">
              Start a new workspace for your team.
            </p>
          </div>

          <form
            onSubmit={handleCreateProject}
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="project-name"
                className="mb-2 block text-sm font-medium text-ink"
              >
                Name
              </label>

              <input
                id="project-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Website Redesign"
                className="field"
              />
            </div>

            <div>
              <label
                htmlFor="project-description"
                className="mb-2 block text-sm font-medium text-ink"
              >
                Description
              </label>

              <textarea
                id="project-description"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="What is this project about?"
                rows={3}
                className="field resize-y"
              />
            </div>

            {createError && (
              <div className="rounded-lg border border-error-line bg-error-soft px-3 py-2.5">
                <p className="text-sm text-error">
                  {createError}
                </p>
              </div>
            )}

            <Button type="submit" disabled={creating || loading}>
              {creating ? 'Creating...' : 'Create Project'}
            </Button>
          </form>
        </Card>

        <section className="min-w-0">
          {error && (
            <div className="mb-4 rounded-xl border border-error-line bg-error-soft p-4">
              <p className="text-sm text-error">{error}</p>

              <button
                type="button"
                onClick={() => {
                  setLoading(true)
                  setLoadVersion((version) => version + 1)
                }}
                disabled={loading}
                className="mt-2 text-sm font-medium text-error underline transition-colors hover:text-error-hover"
              >
                {loading ? 'Retrying...' : 'Try again'}
              </button>
            </div>
          )}

          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-ink">
                Your Projects
              </h2>

              <p className="mt-1 text-sm text-secondary">
                {projects.length} project
                {projects.length === 1 ? '' : 's'} in your workspace
              </p>
            </div>

            {loading && (
              <Card>
                <Skeleton label="Loading projects..." rows={3} />
              </Card>
            )}

            {!loading && projects.length === 0 && (
              <Card>
                <div className="py-6 text-center">
                  <p className="text-sm font-medium text-ink">
                    No projects yet
                  </p>

                  <p className="mt-1 text-sm text-muted">
                    Create your first project to get started.
                  </p>
                </div>
              </Card>
            )}

            {!loading && projects.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {projects.map((project) => (
                  <Card key={project._id} className="transition-colors hover:border-control">
                    <Link
                      to={`/projects/${project._id}`}
                      className="group block"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-ink transition-colors group-hover:text-brand">
                            {project.name}
                          </h3>
                        </div>

                        <span className="text-muted transition-colors duration-200 group-hover:text-brand">
                          →
                        </span>
                      </div>

                      <p className="mt-4 line-clamp-3 text-sm leading-6 text-secondary">
                        {project.description ||
                          'No description provided.'}
                      </p>

                      <div className="mt-6 border-t border-line pt-4">
                        <p className="text-xs text-muted">
                          Created{' '}
                          {new Date(
                            project.createdAt,
                          ).toLocaleDateString()}
                        </p>
                      </div>
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  )
}

export default Projects