import type { Request, Response } from 'express'
import Project from '../models/Project.js'
import User from '../models/User.js'
import Task from '../models/Task.js'
import Comment from '../models/Comment.js'
import mongoose from 'mongoose'

export async function createProject(
    req: Request,
    res: Response,
) {
    try {
        const { name, description } = req.body ?? {}

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                message: 'Project name is required',
            })
        }

        if (name.trim().length > 100) {
            return res.status(400).json({ message: 'Project name must be 100 characters or less' })
        }
        if (description !== undefined && description !== null && typeof description !== 'string') {
            return res.status(400).json({ message: 'Invalid project description' })
        }

        if (!req.userId) {
            return res.status(401).json({
                message: 'Authentication required',
            })
        }

        const project = await Project.create({
            name: name.trim(),
            description:
                typeof description === 'string'
                    ? description.trim()
                    : undefined,
            owner: req.userId,
        })

        return res.status(201).json({
            message: 'Project created successfully',
            project,
        })
    } catch (error) {
        console.error('Create project error:', error)

        return res.status(500).json({
            message: 'Failed to create project',
        })
    }
}

export async function getProjects(
    req: Request,
    res: Response,
) {
    try {
        if (!req.userId) {
            return res.status(401).json({
                message: 'Authentication required',
            })
        }

        const projects = await Project.find({
            $or: [{ owner: req.userId }, { members: req.userId }],
        }).sort({ createdAt: -1 })

        return res.status(200).json({
            projects,
        })
    } catch (error) {
        console.error('Get projects error:', error)

        return res.status(500).json({
            message: 'Failed to fetch projects',
        })
    }
}

export async function getProjectById(
  req: Request,
  res: Response,
) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        message: 'Authentication required',
      })
    }

    const { id } = req.params

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        message: 'Invalid project ID',
      })
    }

    const project = await Project.findOne({
      _id: id,
      $or: [{ owner: req.userId }, { members: req.userId }],
    })

    if (!project) {
      return res.status(404).json({
        message: 'Project not found',
      })
    }

    return res.status(200).json({
      project,
    })
  } catch (error) {
    console.error('Get project error:', error)

    return res.status(500).json({
      message: 'Failed to fetch project',
    })
  }
}

export async function updateProject(
  req: Request,
  res: Response,
) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        message: 'Authentication required',
      })
    }

    const { id } = req.params
    const { name, description } = req.body ?? {}

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        message: 'Invalid project ID',
      })
    }

    if (
      name !== undefined &&
      (typeof name !== 'string' || !name.trim())
    ) {
      return res.status(400).json({
        message: 'Project name cannot be empty',
      })
    }

    if (typeof name === 'string' && name.trim().length > 100) {
      return res.status(400).json({ message: 'Project name must be 100 characters or less' })
    }
    if (description !== undefined && description !== null && typeof description !== 'string') {
      return res.status(400).json({ message: 'Invalid project description' })
    }

    const project = await Project.findOne({
      _id: id,
      owner: req.userId,
    })

    if (!project) {
      return res.status(404).json({
        message: 'Project not found',
      })
    }

    if (name !== undefined) {
      project.name = name.trim()
    }

    if (description !== undefined) {
      project.description =
        typeof description === 'string'
          ? description.trim()
          : undefined
    }

    await project.save()

    return res.status(200).json({
      message: 'Project updated successfully',
      project,
    })
  } catch (error) {
    console.error('Update project error:', error)

    return res.status(500).json({
      message: 'Failed to update project',
    })
  }
}

export async function deleteProject(
  req: Request,
  res: Response,
) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        message: 'Authentication required',
      })
    }

    const { id } = req.params

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        message: 'Invalid project ID',
      })
    }

    const project = await Project.findOne({
      _id: id,
      owner: req.userId,
    })

    if (!project) {
      return res.status(404).json({
        message: 'Project not found',
      })
    }

    // Keep the project available for retry if dependent cleanup fails.
    const tasks = await Task.find({ project: id }).select('_id')
    if (tasks.length > 0) {
      await Comment.deleteMany({ task: { $in: tasks.map((task) => task._id) } })
    }
    await Task.deleteMany({ project: id })
    const deleted = await Project.findOneAndDelete({ _id: id, owner: req.userId })
    if (!deleted) {
      return res.status(404).json({ message: 'Project not found' })
    }

    return res.status(200).json({
      message: 'Project deleted successfully',
    })
  } catch (error) {
    console.error('Delete project error:', error)

    return res.status(500).json({
      message: 'Failed to delete project',
    })
  }
}

export async function addProjectMember(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { id } = req.params
    const { userId } = req.body ?? {}

    if (!mongoose.isObjectIdOrHexString(id)) {
      res.status(400).json({ message: 'Invalid project ID' })
      return
    }

    if (typeof userId !== 'string' || !mongoose.isObjectIdOrHexString(userId)) {
      res.status(400).json({ message: 'Invalid user ID' })
      return
    }

    if (!req.userId) {
      res.status(401).json({ message: 'Unauthorized' })
      return
    }

    const project = await Project.findOne({
      _id: id,
      owner: req.userId,
    })

    if (!project) {
      res.status(404).json({ message: 'Project not found' })
      return
    }

    const normalizedUserId = new mongoose.Types.ObjectId(userId).toString()

    if (project.owner.toString() === normalizedUserId) {
      res.status(400).json({ message: 'Project owner cannot be added as a member' })
      return
    }

    if (project.members.some((member) => member.toString() === normalizedUserId)) {
      res.status(400).json({ message: 'User is already a project member' })
      return
    }

    if (!await User.exists({ _id: normalizedUserId })) {
      res.status(404).json({ message: 'User not found' })
      return
    }

    const updatedProject = await Project.findOneAndUpdate(
      { _id: id, owner: req.userId, members: { $ne: normalizedUserId } },
      { $addToSet: { members: normalizedUserId } },
      { new: true },
    )

    if (!updatedProject) {
      res.status(400).json({ message: 'User could not be added to this project' })
      return
    }

    res.status(200).json(updatedProject)
  } catch (error) {
    console.error('Add project member error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getProjectMembers(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { id } = req.params

    if (!mongoose.isObjectIdOrHexString(id)) {
      res.status(400).json({ message: 'Invalid project ID' })
      return
    }

    if (!req.userId) {
      res.status(401).json({ message: 'Unauthorized' })
      return
    }

    const project = await Project.findOne({
      _id: id,
      $or: [{ owner: req.userId }, { members: req.userId }],
    }).populate('members', 'name email')

    if (!project) {
      res.status(404).json({ message: 'Project not found' })
      return
    }

    res.status(200).json(project.members)
  } catch (error) {
    console.error('Get project members error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

export async function removeProjectMember(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { id, userId } = req.params

    if (!mongoose.isObjectIdOrHexString(id)) {
      res.status(400).json({ message: 'Invalid project ID' })
      return
    }

    if (!mongoose.isObjectIdOrHexString(userId)) {
      res.status(400).json({ message: 'Invalid user ID' })
      return
    }

    if (!req.userId) {
      res.status(401).json({ message: 'Unauthorized' })
      return
    }

    const project = await Project.findOne({
      _id: id,
      owner: req.userId,
    })

    if (!project) {
      res.status(404).json({ message: 'Project not found' })
      return
    }

    const normalizedUserId = new mongoose.Types.ObjectId(userId as string).toString()
    const memberExists = project.members.some((member) => member.toString() === normalizedUserId)

    if (!memberExists) {
      res.status(404).json({
        message: 'User is not a project member',
      })
      return
    }

    // Clear assignments before removing membership so failed cleanup can be retried.
    await Task.updateMany({ project: id, assignedTo: normalizedUserId }, { $unset: { assignedTo: 1 } })
    await Project.updateOne(
      { _id: id, owner: req.userId },
      { $pull: { members: normalizedUserId } },
    )

    res.status(200).json({
      message: 'Project member removed successfully',
    })
  } catch (error) {
    console.error('Remove project member error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

