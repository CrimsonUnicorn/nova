import { Link } from 'react-router-dom'
import ProgressBar from '../components/ProgressBar'
import Skeleton from '../components/Skeleton'
import { useEffect, useState } from 'react'
import PageTitle from '../components/PageTitle'
import Card from '../components/Card'
import { apiRequest } from '../services/api'
import { getProjectProgress } from '../services/projectProgressService'

interface Project {
  _id: string
  name: string
  description?: string
}

interface DashboardProject extends Project {
  progress: number
  totalTasks: number
  completedTasks: number
}

function Dashboard() {
  const [projects, setProjects] = useState<DashboardProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true)
        setError('')

        const data = await apiRequest<{ projects: Project[] }>(
          '/api/projects',
        )

        const projectsWithProgress = await Promise.all(
          data.projects.map(async (project) => {
            try {
              const progress = await getProjectProgress(project._id)

              return {
                ...project,
                progress: progress.progress,
                totalTasks: progress.totalTasks,
                completedTasks: progress.completedTasks,
              }
            } catch {
              return {
                ...project,
                progress: 0,
                totalTasks: 0,
                completedTasks: 0,
              }
            }
          }),
        )

        setProjects(projectsWithProgress)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load dashboard',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadDashboard()
  }, [])

  const totalProjects = projects.length

  const totalTasks = projects.reduce(
    (total, project) => total + project.totalTasks,
    0,
  )

  const completedTasks = projects.reduce(
    (total, project) => total + project.completedTasks,
    0,
  )

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <PageTitle
          title="Dashboard"
          className=""
          description="Overview of your team's productivity and projects."
        />
        <Link to="/projects" className="button-primary">View projects <span aria-hidden="true" className="ml-2">→</span></Link>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-error-line bg-error-soft p-4">
          <p className="text-sm text-error">{error}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 text-sm font-medium text-error underline transition-colors hover:text-error"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[
          { label: 'Total projects', value: totalProjects, description: 'In your workspace' },
          { label: 'Total tasks', value: totalTasks, description: 'Across all projects' },
          { label: 'Completed tasks', value: completedTasks, description: 'Across all projects' },
        ].map((metric, index) => (
          <Card key={metric.label} className={`transition-colors hover:border-control ${index === 2 ? 'col-span-2 sm:col-span-1' : ''}`}>
            <p className="text-sm font-medium text-secondary">{metric.label}</p>
            {loading ? (
              <Skeleton label={`Loading ${metric.label.toLowerCase()}`} className="mt-4 w-16" />
            ) : (
              <p className={`mt-4 text-4xl font-semibold tracking-tight ${index === 2 ? 'text-success' : 'text-ink'}`}>
                {metric.value}
              </p>
            )}
            <p className="mt-2 text-xs text-muted">{metric.description}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <Card>
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Project Progress
            </h2>

            <p className="mt-1 text-sm text-secondary">
              Track how your projects are moving forward.
            </p>
          </div>

          {loading ? (
            <Skeleton label="Loading projects..." className="mt-6" rows={3} />
          ) : projects.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-line p-8 text-center">
              <p className="text-sm text-secondary">
                No projects yet.
              </p>

              <p className="mt-1 text-xs text-muted">
                Create your first project to start tracking progress.
              </p>
              <Link to="/projects" className="button-secondary mt-4">Create a project</Link>
            </div>
          ) : (
            <div className="mt-6 divide-y divide-line">
              {projects.map((project) => (
                <div
                  key={project._id}
                  className="py-5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <Link to={`/projects/${project._id}`} className="block truncate text-sm font-semibold text-ink hover:text-brand">
                        {project.name}
                      </Link>

                      <p className="mt-1 text-xs text-muted">
                        {project.completedTasks} of{' '}
                        {project.totalTasks} tasks completed
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-medium text-brand">
                      {project.progress}%
                    </p>
                  </div>

                  <div className="mt-3">
                    <ProgressBar label={`${project.name} progress`} progress={project.progress} completedTasks={project.completedTasks} totalTasks={project.totalTasks} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

export default Dashboard