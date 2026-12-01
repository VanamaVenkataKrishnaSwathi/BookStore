const mongoose = require('mongoose');

const deliveryAssignmentSchema = new mongoose.Schema(
  {
    person: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    taskType: {
      type: String,
      enum: ['collection', 'delivery'],
      required: true,
      index: true,
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      default: null,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled', 'reassigned'],
      default: 'active',
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

deliveryAssignmentSchema.index(
  { person: 1, status: 1 },
  {
    name: 'one_active_assignment_per_person',
    unique: true,
    partialFilterExpression: { status: 'active' },
  }
);
deliveryAssignmentSchema.index(
  { book: 1, status: 1 },
  {
    name: 'one_active_assignment_per_book',
    unique: true,
    partialFilterExpression: { status: 'active', taskType: 'collection' },
  }
);
deliveryAssignmentSchema.index(
  { order: 1, status: 1 },
  {
    name: 'one_active_assignment_per_order',
    unique: true,
    partialFilterExpression: { status: 'active', taskType: 'delivery' },
  }
);

module.exports = mongoose.model('DeliveryAssignment', deliveryAssignmentSchema);
