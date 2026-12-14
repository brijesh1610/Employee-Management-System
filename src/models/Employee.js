
import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema(
    {
        employeeId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            required: true,
        },

        department: {
            type: String,
            default: "",
        },

        designation: {
            type: String,
            default: "",
        },

        role: {
            type: String,
            default: "employee",
        },

        isActive: {
            type: Boolean,
            default: true,
        },
        mustChangePassword: {
    type: Boolean,
    default: false,
},
    },
    {
        timestamps: true,
    }
);

if (
    process.env.NODE_ENV !== "production" &&
    mongoose.models.Employee &&
    !mongoose.models.Employee.schema.path("mustChangePassword")
) {
    delete mongoose.models.Employee;
}

const Employee =
    mongoose.models.Employee ||
    mongoose.model("Employee", employeeSchema);

export default Employee;
