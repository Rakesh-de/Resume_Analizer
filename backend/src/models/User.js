import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 80
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student"
    },

    profile: {
      branch: {
        type: String,
        default: ""
      },

      cgpa: {
        type: Number,
        min: 0,
        max: 10,
        default: null
      },

      graduationYear: {
        type: Number,
        default: null
      },

      targetRole: {
        type: String,
        default: ""
      },

      skills: {
        type: [String],
        default: []
      }
    }
  },
  {
    timestamps: true
  }
);

// Never return password hash in API responses
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  }
});

const User = mongoose.model("User", userSchema);

export default User;