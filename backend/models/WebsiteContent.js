const mongoose = require('mongoose');

const websiteContentSchema = new mongoose.Schema(
  {
    page: {
      type: String,
      required: true,
      unique: true,
      enum: ['home', 'about', 'contact', 'support'],
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    contentUrdu: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    seo: {
      title: { type: String, trim: true, maxlength: 160 },
      description: { type: String, trim: true, maxlength: 300 },
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
    },
    publishedContent: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    publishedContentUrdu: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    publishedSeo: {
      title: { type: String, trim: true, maxlength: 160 },
      description: { type: String, trim: true, maxlength: 300 },
    },
    seoUrdu: {
      title: { type: String, trim: true, maxlength: 160 },
      description: { type: String, trim: true, maxlength: 300 },
    },
    publishedSeoUrdu: {
      title: { type: String, trim: true, maxlength: 160 },
      description: { type: String, trim: true, maxlength: 300 },
    },
    publishedAt: Date,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WebsiteContent', websiteContentSchema);
