import mongoose from 'mongoose'
import type { IProject } from '../models/Project.js'

export function validateTaskFields(data: Record<string, unknown>, creating = false): string | undefined {
  const { title, description, status, priority, assignedTo, dueDate } = data

  if ((creating || title !== undefined) && (typeof title !== 'string' || !title.trim())) return 'Title is required'
  if (description !== undefined && description !== null && typeof description !== 'string') return 'Invalid task description'
  if (status !== undefined && status !== 'todo' && status !== 'in-progress' && status !== 'completed') return 'Invalid status'
  if (priority !== undefined && priority !== 'low' && priority !== 'medium' && priority !== 'high') return 'Invalid priority'
  if (assignedTo !== undefined && assignedTo !== null && (typeof assignedTo !== 'string' || !mongoose.isObjectIdOrHexString(assignedTo))) return 'Invalid assigned user ID'
  if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
    if (typeof dueDate !== 'string' || !Number.isFinite(Date.parse(dueDate))) return 'Invalid due date'
    if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate) && new Date(dueDate).toISOString().slice(0, 10) !== dueDate) return 'Invalid due date'
  }
}

export function canAssignTask(project: IProject, userId: string, assignedTo: string | null) {
  if (project.owner.toString() !== userId) return { status: 403, message: 'Only the project owner can assign tasks' }
  if (assignedTo !== null && !project.members.some((member) => member.equals(assignedTo))) {
    return { status: 400, message: 'User is not a member of this project' }
  }
}
