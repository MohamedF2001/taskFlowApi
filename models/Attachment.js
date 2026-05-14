import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    filePublicId: { type: String, required: true },
    fileType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  },
  { timestamps: true }
);

attachmentSchema.index({ task: 1 });
attachmentSchema.index({ uploadedBy: 1 });

const Attachment = mongoose.model('Attachment', attachmentSchema);
export default Attachment;
