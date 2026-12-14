
import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        taskTitle: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        projectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
        },
        employeeId: {
            type: String,
            required: true,
            trim: true,
        },
        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium",
        },
        dueDate: {
            type: String,
            required: true,
        },
        status: {
            type: String,
            enum: ["Pending", "In Progress", "Completed"],
            default: "Pending",
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.models.Task ||
    mongoose.model("Task", taskSchema);
