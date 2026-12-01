const DeliveryAssignment = require('../models/DeliveryAssignment');
const User = require('../models/User');
const Book = require('../models/Book');
const Order = require('../models/Order');

const clearStaleAssignmentLock = async (personId) => {
  const person = await User.findById(personId).select('+activeDeliveryAssignment');
  if (!person?.activeDeliveryAssignment) return;
  const activeAssignment = await DeliveryAssignment.exists({
    _id: person.activeDeliveryAssignment,
    person: person._id,
    status: 'active',
  });
  if (!activeAssignment) {
    await User.updateOne(
      { _id: person._id, activeDeliveryAssignment: person.activeDeliveryAssignment },
      { $set: { activeDeliveryAssignment: null } }
    );
  }
};

const createAssignment = async ({ personId, taskType, taskId, assignedBy }) => {
  const person = await User.findOne({
    _id: personId,
    role: 'delivery_boy',
    isActive: true,
  });
  if (!person) {
    const error = new Error('Select an active delivery person');
    error.statusCode = 400;
    throw error;
  }

  const [untrackedCollection, untrackedDelivery] = await Promise.all([
    taskType === 'collection'
      ? Book.exists({
          collectionPerson: person._id,
          collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
          _id: { $ne: taskId },
          collectionAssignment: null,
        })
      : Book.exists({
          collectionPerson: person._id,
          collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
          collectionAssignment: null,
        }),
    taskType === 'delivery'
      ? Order.exists({
          deliveryBoy: person._id,
          deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
          _id: { $ne: taskId },
          deliveryAssignment: null,
        })
      : Order.exists({
          deliveryBoy: person._id,
          deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
          deliveryAssignment: null,
        }),
  ]);
  if (untrackedCollection || untrackedDelivery) {
    const conflict = new Error('This delivery person already has an active assignment');
    conflict.statusCode = 409;
    throw conflict;
  }

  const existing = await DeliveryAssignment.findOne({
    taskType,
    [taskType === 'collection' ? 'book' : 'order']: taskId,
    status: 'active',
  });
  if (existing) {
    if (existing.person.toString() === person._id.toString()) return existing;
    const conflict = new Error('This task already has an active delivery assignment');
    conflict.statusCode = 409;
    throw conflict;
  }

  await clearStaleAssignmentLock(person._id);
  const assignment = new DeliveryAssignment({
    person: person._id,
    taskType,
    ...(taskType === 'collection' ? { book: taskId } : { order: taskId }),
    assignedBy,
    status: 'active',
  });
  try {
    await assignment.save();
  } catch (error) {
    if (error.code === 11000) {
      const conflict = new Error('This delivery person or task already has an active assignment');
      conflict.statusCode = 409;
      throw conflict;
    }
    throw error;
  }

  const claimed = await User.findOneAndUpdate(
    { _id: person._id, role: 'delivery_boy', isActive: true, activeDeliveryAssignment: null },
    { $set: { activeDeliveryAssignment: assignment._id } },
    { new: true }
  );
  if (!claimed) {
    await closeAssignment(assignment._id, 'cancelled');
    const conflict = new Error('This delivery person is inactive or already has an active assignment');
    conflict.statusCode = 409;
    throw conflict;
  }
  return assignment;
};

const reassign = async ({ assignmentId, personId, assignedBy }) => {
  const assignment = await DeliveryAssignment.findOne({ _id: assignmentId, status: 'active' });
  if (!assignment) {
    const error = new Error('The active assignment no longer exists');
    error.statusCode = 409;
    throw error;
  }
  if (assignment.person.toString() === personId.toString()) return assignment;

  const person = await User.findOne({
    _id: personId,
    role: 'delivery_boy',
    isActive: true,
  });
  if (!person) {
    const error = new Error('Select an active delivery person');
    error.statusCode = 400;
    throw error;
  }

  const [untrackedCollection, untrackedDelivery] = await Promise.all([
    Book.exists({
      collectionPerson: person._id,
      collectionAssignment: null,
      collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
    }),
    Order.exists({
      deliveryBoy: person._id,
      deliveryAssignment: null,
      deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
    }),
  ]);
  if (untrackedCollection || untrackedDelivery) {
    const conflict = new Error('This delivery person already has an active assignment');
    conflict.statusCode = 409;
    throw conflict;
  }

  await clearStaleAssignmentLock(person._id);
  const claimed = await User.findOneAndUpdate(
    { _id: person._id, role: 'delivery_boy', isActive: true, activeDeliveryAssignment: null },
    { $set: { activeDeliveryAssignment: assignment._id } },
    { new: true }
  );
  if (!claimed) {
    const conflict = new Error('This delivery person is inactive or already has an active assignment');
    conflict.statusCode = 409;
    throw conflict;
  }

  let updatedAssignment;
  try {
    updatedAssignment = await DeliveryAssignment.findOneAndUpdate(
      { _id: assignmentId, status: 'active', person: assignment.person },
      { $set: { person: person._id, assignedBy: assignedBy._id || assignedBy } },
      { new: true, runValidators: true }
    );
    if (!updatedAssignment) {
      const error = new Error('The active assignment no longer exists');
      error.statusCode = 409;
      throw error;
    }
  } catch (error) {
    await User.updateOne(
      { _id: person._id, activeDeliveryAssignment: assignment._id },
      { $set: { activeDeliveryAssignment: null } }
    );
    if (error.code === 11000) {
      const conflict = new Error('This delivery person already has an active assignment');
      conflict.statusCode = 409;
      throw conflict;
    }
    throw error;
  }
  await User.updateOne(
    { _id: assignment.person, activeDeliveryAssignment: assignment._id },
    { $set: { activeDeliveryAssignment: null } }
  );
  return updatedAssignment;
};

const closeAssignment = async (assignmentId, status) => {
  if (!assignmentId) return;
  const assignment = await DeliveryAssignment.findOneAndUpdate(
    { _id: assignmentId, status: 'active' },
    { $set: { status, completedAt: new Date() } },
    { new: true }
  );
  if (assignment) {
    await User.updateOne(
      { _id: assignment.person, activeDeliveryAssignment: assignment._id },
      { $set: { activeDeliveryAssignment: null } }
    );
  }
};

module.exports = { createAssignment, reassign, closeAssignment, clearStaleAssignmentLock };
