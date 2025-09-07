import mongoose, { Document, Schema } from "mongoose";

export interface IFile extends Document {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
  description?: string;
  tags: string[];
  uploadedBy: mongoose.Types.ObjectId;
  isPublic: boolean;
  downloadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateFileDto {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
  description?: string;
  tags?: string[];
  uploadedBy: string;
  isPublic?: boolean;
}

export interface UpdateFileDto {
  description?: string;
  tags?: string[];
  isPublic?: boolean;
}

const fileSchema = new Schema<IFile>(
  {
    filename: {
      type: String,
      required: true,
      unique: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimetype: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: [0, "File size cannot be negative"],
    },
    path: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    tags: [
      {
        type: String,
        maxlength: [50, "Each tag cannot exceed 50 characters"],
      },
    ],
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    downloadCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better query performance
fileSchema.index({ uploadedBy: 1 });
fileSchema.index({ tags: 1 });
fileSchema.index({ isPublic: 1 });
fileSchema.index({ createdAt: -1 });
fileSchema.index({ size: 1 });

// Virtual for file type category
fileSchema.virtual("fileType").get(function () {
  if (this.mimetype.startsWith("image/")) return "image";
  if (this.mimetype.startsWith("video/")) return "video";
  if (this.mimetype.startsWith("audio/")) return "audio";
  if (this.mimetype.startsWith("text/")) return "text";
  if (this.mimetype.includes("pdf")) return "document";
  if (this.mimetype.includes("word") || this.mimetype.includes("document"))
    return "document";
  return "other";
});

// Virtual for formatted file size
fileSchema.virtual("formattedSize").get(function () {
  const bytes = this.size;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  if (bytes === 0) return "0 Bytes";
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
});

// Static method to find files by type
(fileSchema.statics as any).findByType = function (fileType: string) {
  return this.find({ fileType: fileType });
};

// Static method to find public files
(fileSchema.statics as any).findPublic = function () {
  return this.find({ isPublic: true });
};

// Instance method to increment download count
(fileSchema.methods as any).incrementDownload = function () {
  this.downloadCount += 1;
  return this.save();
};

// Pre-save middleware to validate file size
fileSchema.pre("save", function (next) {
  if (this.size > 5 * 1024 * 1024) {
    // 5MB limit
    next(new Error("File size exceeds 5MB limit"));
  }
  next();
});

export const File = mongoose.model<IFile>("File", fileSchema);
