import type { Request, Response } from 'express'
import mongoose from 'mongoose'
import Task from '../models/Task.js'
import Comment from '../models/Comment.js'
import Project from '../models/Project.js'
import { canAssignTask, validateTaskFields } from '../utils/taskValidation.js'

export async function createTask(req: Request, res: Response) {
    try {
        const { title, description, status, priority, project, assignedTo, dueDate } =
            req.body ?? {}


        if (!req.userId) {
            return res.status(401).json({
                message: 'Unauthorized',
            })
        }

        if (typeof title !== 'string' || !title.trim() || !project) {
            return res.status(400).json({
                message: 'Title and project are required',
            })
        }

        if (typeof project !== 'string' || !mongoose.isObjectIdOrHexString(project)) {
            return res.status(400).json({
                message: 'Invalid project ID',
            })
        }

        const validationError = validateTaskFields(req.body ?? {}, true)
        if (validationError) return res.status(400).json({ message: validationError })

        const existingProject = await Project.findOne({
            _id: project,
            $or: [
                { owner: req.userId },
                { members: req.userId },
            ],
        })

        if (!existingProject) {
            return res.status(404).json({
                message: 'Project not found',
            })
        }

        if (assignedTo != null) {
            const assignmentError = canAssignTask(existingProject, req.userId, assignedTo)
            if (assignmentError) return res.status(assignmentError.status).json({ message: assignmentError.message })
        }

        const task = await Task.create({
            title: title.trim(),
            description: description ?? undefined,
            status,
            priority,
            project,
            assignedTo: assignedTo ?? undefined,
            dueDate: dueDate || undefined,
        })

        return res.status(201).json({
            message: 'Task created successfully',
            task,
        })

    } catch (error) {
        console.error('Create task error:', error)

        return res.status(500).json({
            message: 'Failed to create task',
        })

    }
}

export async function getProjectTasks(req: Request, res: Response) {
    try {
        const projectId = Array.isArray(req.params.projectId)
            ? req.params.projectId[0]
            : req.params.projectId
        if (!req.userId) {
            return res.status(401).json({
                message: 'Unauthorized',
            })
        }
        if (!projectId || !mongoose.isObjectIdOrHexString(projectId)) {
            return res.status(400).json({
                message: 'Invalid project ID',
            })
        }
        const project = await Project.findOne({
            _id: projectId,
            $or: [
                { owner: req.userId },
                { members: req.userId },
            ],
        })
        if (!project) {
            return res.status(404).json({
                message: 'Project not found',
            })
        }
        const tasks = await Task.find({
            project: projectId,
        }).sort({ createdAt: -1 })
        return res.status(200).json({
            tasks,
        })

    } catch (error) {
        console.error('Get project tasks error:', error)
        return res.status(500).json({
            message: 'Failed to get project tasks',
        })
    }
}

export async function getTaskById(req: Request, res: Response) {
    try {
        const taskId = Array.isArray(req.params.id)
            ? req.params.id[0]
            : req.params.id

        if (!req.userId) {
            return res.status(401).json({
                message: 'Unauthorized',
            })
        }

        if (!taskId || !mongoose.isObjectIdOrHexString(taskId)) {
            return res.status(400).json({
                message: 'Invalid task ID',
            })
        }

        const task = await Task.findById(taskId)

        if (!task) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        const project = await Project.findOne({
            _id: task.project,
            $or: [
                { owner: req.userId },
                { members: req.userId },
            ],
        })

        if (!project) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        return res.status(200).json({
            task,
        })
    } catch (error) {
        console.error('Get task error:', error)

        return res.status(500).json({
            message: 'Failed to get task',
        })
    }
}

export async function updateTask(req: Request, res: Response) {
    try {
        const taskId = Array.isArray(req.params.id)
            ? req.params.id[0]
            : req.params.id

        const {
            title,
            description,
            status,
            priority,
            assignedTo,
            dueDate,
        } = req.body ?? {}

        if (!req.userId) {
            return res.status(401).json({
                message: 'Unauthorized',
            })
        }

        if (!taskId || !mongoose.isObjectIdOrHexString(taskId)) {
            return res.status(400).json({
                message: 'Invalid task ID',
            })
        }

        const task = await Task.findById(taskId)

        if (!task) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        const project = await Project.findOne({
            _id: task.project,
            $or: [
                { owner: req.userId },
                { members: req.userId },
            ],
        })

        if (!project) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        const validationError = validateTaskFields(req.body ?? {})
        if (validationError) return res.status(400).json({ message: validationError })

        if (assignedTo !== undefined) {
            const assignmentError = canAssignTask(project, req.userId, assignedTo)
            if (assignmentError) return res.status(assignmentError.status).json({ message: assignmentError.message })
            task.assignedTo = assignedTo === null ? undefined : new mongoose.Types.ObjectId(assignedTo)
        }

        if (title !== undefined) task.title = title.trim()
        if (description !== undefined) task.description = description ?? undefined
        if (status !== undefined) task.status = status
        if (priority !== undefined) task.priority = priority
        if (dueDate !== undefined) task.dueDate = dueDate || undefined

        await task.save()

        return res.status(200).json({
            message: 'Task updated successfully',
            task,
        })
    } catch (error) {
        console.error('Update task error:', error)

        return res.status(500).json({
            message: 'Failed to update task',
        })
    }
}

export async function deleteTask(req: Request, res: Response) {
    try {
        const taskId = Array.isArray(req.params.id)
            ? req.params.id[0]
            : req.params.id

        if (!req.userId) {
            return res.status(401).json({
                message: 'Unauthorized',
            })
        }

        if (!taskId || !mongoose.isObjectIdOrHexString(taskId)) {
            return res.status(400).json({
                message: 'Invalid task ID',
            })
        }

        const task = await Task.findById(taskId)

        if (!task) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        const project = await Project.findOne({
            _id: task.project,
            owner: req.userId,
        })

        if (!project) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        await Comment.deleteMany({ task: taskId })
        await Task.findByIdAndDelete(taskId)

        return res.status(200).json({
            message: 'Task deleted successfully',
        })
    } catch (error) {
        console.error('Delete task error:', error)

        return res.status(500).json({
            message: 'Failed to delete task',
        })
    }
}
export async function assignTask(req: Request, res: Response) {
    try {
        const taskId = Array.isArray(req.params.id)
            ? req.params.id[0]
            : req.params.id

        const { userId } = req.body ?? {}

        if (!req.userId) {
            return res.status(401).json({
                message: 'Unauthorized',
            })
        }

        if (!taskId || !mongoose.isObjectIdOrHexString(taskId)) {
            return res.status(400).json({
                message: 'Invalid task ID',
            })
        }

        if (userId !== null && (typeof userId !== 'string' || !mongoose.isObjectIdOrHexString(userId))) {
            return res.status(400).json({
                message: 'Invalid user ID',
            })
        }

        const task = await Task.findById(taskId)

        if (!task) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        const project = await Project.findOne({
            _id: task.project,
            owner: req.userId,
        })

        if (!project) {
            return res.status(404).json({
                message: 'Task not found',
            })
        }

        const assignmentError = canAssignTask(project, req.userId, userId)
        if (assignmentError) return res.status(assignmentError.status).json({ message: assignmentError.message })

        task.assignedTo = userId === null ? undefined : new mongoose.Types.ObjectId(userId)

        await task.save()

        return res.status(200).json({
            message: 'Task assigned successfully',
            task,
        })
    } catch (error) {
        console.error('Assign task error:', error)

        return res.status(500).json({
            message: 'Failed to assign task',
        })
    }
}
